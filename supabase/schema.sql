-- =====================================================================
-- Digital Chain of Custody — Supabase database setup
-- Paste this whole file into Supabase → SQL Editor → New query → Run.
-- Safe to run once on a new project.
-- =====================================================================

-- ---------- Users (profile + role) ----------
create table if not exists public.profiles (
  id         uuid primary key references auth.users on delete cascade,
  name       text not null,
  role       text not null check (role in (
               'Admin','Dokter Forensik (Rumah Sakit)','Penyidik Polisi',
               'Petugas Laboratorium','Kejaksaan','Pengadilan')),
  created_at timestamptz not null default now()
);

-- New sign-ups get a profile automatically. Nobody can sign themselves up
-- as Admin; promote an account to Admin with the UPDATE at the bottom.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r text := new.raw_user_meta_data->>'role';
begin
  if r is null or r not in ('Dokter Forensik (Rumah Sakit)','Penyidik Polisi',
                            'Petugas Laboratorium','Kejaksaan','Pengadilan') then
    r := 'Penyidik Polisi';
  end if;
  insert into public.profiles (id, name, role)
  values (new.id,
          coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)),
          r);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'Admin');
$$;

create or replace function public.my_name()
returns text language sql stable security definer set search_path = public as $$
  select name from public.profiles where id = auth.uid();
$$;

-- ---------- Evidence (barang bukti) ----------
create table if not exists public.items (
  code           text primary key check (code ~ '^BB-[0-9]{3,}$'),
  type           text not null,
  description    text not null,
  location       text not null,
  collected_date date not null,
  officer        text not null,
  photo_path     text,
  created_by     uuid default auth.uid() references auth.users on delete set null,
  created_at     timestamptz not null default now()
);

-- ---------- Transfers (chain of custody log) — append-only ----------
create table if not exists public.transfers (
  id         bigint generated always as identity primary key,
  code       text not null references public.items(code) on delete cascade,
  from_loc   text not null,
  to_loc     text not null,
  officer    text not null,
  moved_date date not null,
  moved_time text not null check (moved_time ~ '^[0-2][0-9]:[0-5][0-9]$'),
  note       text,
  created_by uuid default auth.uid() references auth.users on delete set null,
  created_at timestamptz not null default now(),
  check (from_loc <> to_loc)
);
create index if not exists transfers_code_idx on public.transfers (code);

-- ---------- Activity feed (dashboard + notifications) ----------
create table if not exists public.activity (
  id         bigint generated always as identity primary key,
  message    text not null,
  kind       text not null default 'info',
  by_name    text,
  created_at timestamptz not null default now()
);

-- A transfer moves the item and is logged automatically.
create or replace function public.on_transfer_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.items set location = new.to_loc where code = new.code;
  insert into public.activity (message, kind, by_name)
  values (new.code || ' dipindahkan ke ' || new.to_loc, 'transfer', public.my_name());
  return new;
end $$;
drop trigger if exists transfers_after_insert on public.transfers;
create trigger transfers_after_insert
  after insert on public.transfers for each row execute function public.on_transfer_insert();

create or replace function public.on_item_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.activity (message, kind, by_name)
    values (new.code || ' (' || new.type || ') ditambahkan', 'add', public.my_name());
    return new;
  else
    insert into public.activity (message, kind, by_name)
    values (old.code || ' dihapus', 'del', public.my_name());
    return old;
  end if;
end $$;
drop trigger if exists items_after_change on public.items;
create trigger items_after_change
  after insert or delete on public.items for each row execute function public.on_item_change();

-- ---------- Row Level Security ----------
alter table public.profiles  enable row level security;
alter table public.items     enable row level security;
alter table public.transfers enable row level security;
alter table public.activity  enable row level security;

drop policy if exists "profiles readable by users" on public.profiles;
create policy "profiles readable by users" on public.profiles
  for select to authenticated using (true);

drop policy if exists "items readable by users" on public.items;
create policy "items readable by users" on public.items
  for select to authenticated using (true);
drop policy if exists "users add items" on public.items;
create policy "users add items" on public.items
  for insert to authenticated with check (created_by = auth.uid());
drop policy if exists "admins delete items" on public.items;
create policy "admins delete items" on public.items
  for delete to authenticated using (public.is_admin());
-- No UPDATE policy: location only changes through a recorded transfer.

drop policy if exists "transfers readable by users" on public.transfers;
create policy "transfers readable by users" on public.transfers
  for select to authenticated using (true);
drop policy if exists "users add transfers" on public.transfers;
create policy "users add transfers" on public.transfers
  for insert to authenticated with check (created_by = auth.uid());
-- No UPDATE/DELETE policy: the custody log cannot be edited.

drop policy if exists "activity readable by users" on public.activity;
create policy "activity readable by users" on public.activity
  for select to authenticated using (true);
drop policy if exists "users log login/logout" on public.activity;
create policy "users log login/logout" on public.activity
  for insert to authenticated with check (kind in ('login', 'logout'));

-- ---------- API permissions (RLS above decides which rows) ----------
grant usage on schema public to anon, authenticated;
grant select on public.profiles to authenticated;
grant select, insert, delete on public.items to authenticated;
grant select, insert on public.transfers to authenticated;
grant select, insert on public.activity to authenticated;
grant execute on function public.is_admin(), public.my_name() to authenticated;

-- ---------- Photo storage (private bucket) ----------
insert into storage.buckets (id, name, public)
values ('evidence-photos', 'evidence-photos', false)
on conflict (id) do nothing;

drop policy if exists "users read evidence photos" on storage.objects;
create policy "users read evidence photos" on storage.objects
  for select to authenticated using (bucket_id = 'evidence-photos');
drop policy if exists "users upload evidence photos" on storage.objects;
create policy "users upload evidence photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'evidence-photos');

-- ---------- Admin approval for new accounts ----------

alter table public.profiles add column if not exists approved boolean not null default false;
alter table public.profiles add column if not exists email text;
update public.profiles p set email = u.email from auth.users u where u.id = p.id and p.email is null;

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r text := new.raw_user_meta_data->>'role';
begin
  if r is null or r not in ('Dokter Forensik (Rumah Sakit)','Penyidik Polisi',
                            'Petugas Laboratorium','Kejaksaan','Pengadilan') then
    r := 'Penyidik Polisi';
  end if;
  insert into public.profiles (id, name, role, email, approved)
  values (new.id,
          coalesce(nullif(trim(new.raw_user_meta_data->>'name'), ''), split_part(new.email, '@', 1)),
          r, new.email, false);
  return new;
end $$;

create or replace function public.is_approved()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and approved);
$$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'Admin' and approved);
$$;

-- profiles: see your own row always; approved users see everyone; admins approve / set roles
drop policy if exists "profiles readable by users" on public.profiles;
create policy "profiles readable by users" on public.profiles
  for select to authenticated using (id = auth.uid() or public.is_approved());
drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
grant update (approved, role) on public.profiles to authenticated;

drop policy if exists "items readable by users" on public.items;
create policy "items readable by users" on public.items
  for select to authenticated using (public.is_approved());
drop policy if exists "users add items" on public.items;
create policy "users add items" on public.items
  for insert to authenticated with check (public.is_approved() and created_by = auth.uid());

drop policy if exists "transfers readable by users" on public.transfers;
create policy "transfers readable by users" on public.transfers
  for select to authenticated using (public.is_approved());
drop policy if exists "users add transfers" on public.transfers;
create policy "users add transfers" on public.transfers
  for insert to authenticated with check (public.is_approved() and created_by = auth.uid());

drop policy if exists "activity readable by users" on public.activity;
create policy "activity readable by users" on public.activity
  for select to authenticated using (public.is_approved());
drop policy if exists "users log login/logout" on public.activity;
create policy "users log login/logout" on public.activity
  for insert to authenticated with check (public.is_approved() and kind in ('login', 'logout'));

drop policy if exists "users read evidence photos" on storage.objects;
create policy "users read evidence photos" on storage.objects
  for select to authenticated using (bucket_id = 'evidence-photos' and public.is_approved());
drop policy if exists "users upload evidence photos" on storage.objects;
create policy "users upload evidence photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'evidence-photos' and public.is_approved());

grant execute on function public.is_approved() to authenticated;

-- =====================================================================
-- 003 — Revisi unsur chain of custody (Tabel 2)
--   * Pihak penerima + konfirmasi serah-terima oleh penerima
--   * Kondisi, kemasan, dan nomor segel (saat input & setiap serah-terima)
--   * Stempel waktu otomatis dari server (tidak dapat diubah pengguna)
--   * Ketahanan terhadap perubahan: tidak ada penghapusan / pengeditan,
--     ledger hash berantai SHA-256 untuk setiap peristiwa
--   * Jejak akses (lihat / cetak / verifikasi / QR)
--   * Perubahan status akhir (diarsipkan, dikembalikan, dimusnahkan) oleh Admin
-- Aman dijalankan ulang. Tidak menghapus data yang sudah ada.
-- =====================================================================

-- Zona waktu aplikasi untuk stempel waktu tampilan (WITA)
create or replace function public.app_tz()
returns text language sql immutable as $$ select 'Asia/Makassar'::text $$;

-- ---------- 1. Kolom baru ----------
alter table public.items add column if not exists packaging      text;
alter table public.items add column if not exists seal_number    text;
alter table public.items add column if not exists condition      text;
alter table public.items add column if not exists condition_note text;
alter table public.items add column if not exists photo_sha256   text;
alter table public.items add column if not exists status         text not null default 'Aktif';
alter table public.items add column if not exists status_reason  text;
alter table public.items drop constraint if exists items_status_check;
alter table public.items add constraint items_status_check
  check (status in ('Aktif', 'Diarsipkan', 'Dikembalikan', 'Dimusnahkan'));

alter table public.transfers add column if not exists receiver_id   uuid references auth.users on delete set null;
alter table public.transfers add column if not exists receiver_name text;
alter table public.transfers add column if not exists receiver_org  text;
alter table public.transfers add column if not exists condition     text;
alter table public.transfers add column if not exists seal_intact   boolean;
alter table public.transfers add column if not exists seal_number   text;

-- Riwayat perpindahan tidak lagi ikut terhapus bersama barang bukti
alter table public.transfers drop constraint if exists transfers_code_fkey;
alter table public.transfers add constraint transfers_code_fkey
  foreign key (code) references public.items(code) on delete restrict;

-- ---------- 2. Konfirmasi penerimaan (serah-terima) ----------
create table if not exists public.transfer_receipts (
  id            bigint generated always as identity primary key,
  transfer_id   bigint not null unique references public.transfers(id) on delete restrict,
  received_by   uuid default auth.uid() references auth.users on delete set null,
  receiver_name text,
  condition     text not null,
  seal_intact   boolean not null,
  note          text,
  received_at   timestamptz not null default now()
);

-- ---------- 3. Jejak akses ----------
create table if not exists public.access_log (
  id         bigint generated always as identity primary key,
  code       text not null,
  action     text not null,
  user_id    uuid,
  user_name  text,
  created_at timestamptz not null default now()
);
create index if not exists access_log_code_idx on public.access_log (code);

-- ---------- 4. Ledger hash berantai ----------
create table if not exists public.ledger (
  seq        bigint primary key,
  event      text not null,
  code       text,
  ref_id     bigint,
  actor_id   uuid,
  actor_name text,
  payload    text not null,          -- teks JSON yang di-hash (persis)
  prev_hash  text not null,
  hash       text not null unique,   -- sha256(prev_hash || '|' || payload)
  created_at timestamptz not null
);
create index if not exists ledger_code_idx on public.ledger (code);

create or replace function public.ledger_append(p_event text, p_code text, p_ref bigint, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_seq     bigint;
  v_prev    text;
  v_now     timestamptz := clock_timestamp();
  v_actor   text := public.my_name();
  v_payload text;
begin
  perform pg_advisory_xact_lock(hashtext('coc_ledger'));
  select seq, hash into v_seq, v_prev from public.ledger order by seq desc limit 1;
  v_seq  := coalesce(v_seq, 0) + 1;
  v_prev := coalesce(v_prev, repeat('0', 64));
  v_payload := jsonb_build_object(
    'seq', v_seq, 'event', p_event, 'code', p_code, 'ref', p_ref, 'actor', v_actor,
    'ts', to_char(v_now at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
    'data', p_data)::text;
  insert into public.ledger (seq, event, code, ref_id, actor_id, actor_name, payload, prev_hash, hash, created_at)
  values (v_seq, p_event, p_code, p_ref, auth.uid(), v_actor, v_payload, v_prev,
          encode(sha256(convert_to(v_prev || '|' || v_payload, 'UTF8')), 'hex'), v_now);
end $$;
revoke execute on function public.ledger_append(text, text, bigint, jsonb) from public, anon, authenticated;

create or replace function public.item_ledger_data(i public.items)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'type', i.type, 'description', i.description, 'collected_date', i.collected_date,
    'location', i.location, 'officer', i.officer, 'packaging', i.packaging,
    'seal_number', i.seal_number, 'condition', i.condition, 'condition_note', i.condition_note,
    'photo_path', i.photo_path, 'photo_sha256', i.photo_sha256);
$$;

create or replace function public.transfer_ledger_data(t public.transfers)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'from_loc', t.from_loc, 'to_loc', t.to_loc, 'officer', t.officer,
    'receiver_id', t.receiver_id, 'receiver_name', t.receiver_name, 'receiver_org', t.receiver_org,
    'condition', t.condition, 'seal_intact', t.seal_intact, 'seal_number', t.seal_number,
    'note', t.note, 'moved_date', t.moved_date, 'moved_time', t.moved_time);
$$;

create or replace function public.receipt_ledger_data(r public.transfer_receipts)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'transfer_id', r.transfer_id, 'received_by', r.received_by, 'receiver_name', r.receiver_name,
    'condition', r.condition, 'seal_intact', r.seal_intact, 'note', r.note);
$$;

create or replace function public.profile_ledger_data(p public.profiles)
returns jsonb language sql stable as $$
  select jsonb_build_object('user_id', p.id, 'name', p.name, 'email', p.email,
                            'role', p.role, 'approved', p.approved);
$$;

-- ---------- 5. Tidak ada penghapusan / pengeditan ----------
create or replace function public.forbid_change()
returns trigger language plpgsql as $$
begin
  raise exception '% bersifat append-only: data tidak dapat diubah atau dihapus', tg_table_name;
end $$;

drop trigger if exists ledger_no_change on public.ledger;
create trigger ledger_no_change before update or delete on public.ledger
  for each row execute function public.forbid_change();
drop trigger if exists ledger_no_truncate on public.ledger;
create trigger ledger_no_truncate before truncate on public.ledger
  for each statement execute function public.forbid_change();

drop trigger if exists access_log_no_change on public.access_log;
create trigger access_log_no_change before update or delete on public.access_log
  for each row execute function public.forbid_change();

drop trigger if exists receipts_no_change on public.transfer_receipts;
create trigger receipts_no_change before delete on public.transfer_receipts
  for each row execute function public.forbid_change();

-- Perpindahan: hanya kolom akun (diset NULL saat akun dihapus) yang boleh berubah
create or replace function public.transfers_guard()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Riwayat perpindahan tidak dapat dihapus';
  end if;
  if (new.id, new.code, new.from_loc, new.to_loc, new.officer, new.moved_date, new.moved_time, new.note,
      new.receiver_name, new.receiver_org, new.condition, new.seal_intact, new.seal_number, new.created_at)
     is distinct from
     (old.id, old.code, old.from_loc, old.to_loc, old.officer, old.moved_date, old.moved_time, old.note,
      old.receiver_name, old.receiver_org, old.condition, old.seal_intact, old.seal_number, old.created_at) then
    raise exception 'Riwayat perpindahan tidak dapat diubah';
  end if;
  return new;
end $$;
drop trigger if exists transfers_guard on public.transfers;
create trigger transfers_guard before update or delete on public.transfers
  for each row execute function public.transfers_guard();
drop trigger if exists transfers_no_truncate on public.transfers;
create trigger transfers_no_truncate before truncate on public.transfers
  for each statement execute function public.forbid_change();

create or replace function public.receipts_guard()
returns trigger language plpgsql as $$
begin
  if (new.id, new.transfer_id, new.receiver_name, new.condition, new.seal_intact, new.note, new.received_at)
     is distinct from
     (old.id, old.transfer_id, old.receiver_name, old.condition, old.seal_intact, old.note, old.received_at) then
    raise exception 'Konfirmasi penerimaan tidak dapat diubah';
  end if;
  return new;
end $$;
drop trigger if exists receipts_guard on public.transfer_receipts;
create trigger receipts_guard before update on public.transfer_receipts
  for each row execute function public.receipts_guard();

-- Barang bukti: tidak dapat dihapus; identitasnya tidak dapat diubah.
-- Hanya lokasi (lewat perpindahan) dan status (lewat Admin) yang berubah.
create or replace function public.items_guard()
returns trigger language plpgsql as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Barang bukti tidak dapat dihapus. Gunakan perubahan status (Admin).';
  end if;
  if (new.code, new.type, new.description, new.collected_date, new.officer, new.packaging, new.seal_number,
      new.condition, new.condition_note, new.photo_path, new.photo_sha256, new.created_at)
     is distinct from
     (old.code, old.type, old.description, old.collected_date, old.officer, old.packaging, old.seal_number,
      old.condition, old.condition_note, old.photo_path, old.photo_sha256, old.created_at) then
    raise exception 'Data identitas barang bukti tidak dapat diubah';
  end if;
  return new;
end $$;
drop trigger if exists items_guard on public.items;
create trigger items_guard before update or delete on public.items
  for each row execute function public.items_guard();
drop trigger if exists items_no_truncate on public.items;
create trigger items_no_truncate before truncate on public.items
  for each statement execute function public.forbid_change();

drop policy if exists "admins delete items" on public.items;
revoke delete on public.items from authenticated, anon;

-- ---------- 6. Stempel waktu server + aturan saat input ----------
create or replace function public.items_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.created_at    := now();
  new.status        := 'Aktif';
  new.status_reason := null;
  if auth.uid() is not null then
    new.created_by := auth.uid();
    new.officer    := coalesce(public.my_name(), new.officer);
    if coalesce(trim(new.packaging), '') = '' then raise exception 'Jenis kemasan wajib diisi'; end if;
    if coalesce(trim(new.seal_number), '') = '' then raise exception 'Nomor segel wajib diisi'; end if;
    if coalesce(trim(new.condition), '') = '' then raise exception 'Kondisi barang bukti wajib diisi'; end if;
  end if;
  return new;
end $$;
drop trigger if exists items_before_insert on public.items;
create trigger items_before_insert before insert on public.items
  for each row execute function public.items_before_insert();

create or replace function public.on_item_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.activity (message, kind, by_name)
  values (new.code || ' (' || new.type || ') ditambahkan', 'add', public.my_name());
  perform public.ledger_append('ITEM_CREATED', new.code, null, public.item_ledger_data(new));
  return new;
end $$;
drop trigger if exists items_after_change on public.items;
create trigger items_after_change
  after insert on public.items for each row execute function public.on_item_change();

create or replace function public.transfers_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_item     public.items;
  v_last_id  bigint;
  v_last_rcv uuid;
  v_last_ok  boolean;
  v_name     text;
  v_role     text;
begin
  select * into v_item from public.items where code = new.code for update;
  if not found then raise exception 'Barang bukti % tidak ditemukan', new.code; end if;
  if v_item.status <> 'Aktif' then
    raise exception 'Barang bukti % berstatus %, perpindahan tidak diizinkan', new.code, v_item.status;
  end if;

  new.from_loc   := v_item.location;          -- lokasi asal selalu lokasi terakhir
  new.created_at := now();
  if new.to_loc = new.from_loc then raise exception 'Lokasi tujuan sama dengan lokasi saat ini'; end if;

  if auth.uid() is not null then
    new.created_by := auth.uid();
    new.officer    := coalesce(public.my_name(), new.officer);
    new.moved_date := (now() at time zone public.app_tz())::date;
    new.moved_time := to_char(now() at time zone public.app_tz(), 'HH24:MI');

    -- Pemegang saat ini: penerima (akun sistem) dari perpindahan terakhir
    select t.id, t.receiver_id, (r.id is not null)
      into v_last_id, v_last_rcv, v_last_ok
      from public.transfers t left join public.transfer_receipts r on r.transfer_id = t.id
     where t.code = new.code order by t.id desc limit 1;
    if v_last_rcv is not null and not public.is_admin() then
      if not v_last_ok then
        raise exception 'Serah terima sebelumnya belum dikonfirmasi oleh penerima';
      end if;
      if v_last_rcv <> auth.uid() then
        raise exception 'Hanya pemegang barang bukti saat ini atau Admin yang dapat memindahkannya';
      end if;
    end if;

    if new.receiver_id is not null then
      select name, role into v_name, v_role from public.profiles where id = new.receiver_id and approved;
      if v_name is null then raise exception 'Penerima tidak valid atau belum disetujui'; end if;
      if new.receiver_id = auth.uid() then raise exception 'Penerima tidak boleh sama dengan penyerah'; end if;
      new.receiver_name := v_name;
      new.receiver_org  := coalesce(nullif(trim(new.receiver_org), ''), v_role);
    end if;
    if coalesce(trim(new.receiver_name), '') = '' then raise exception 'Nama penerima wajib diisi'; end if;
    if coalesce(trim(new.condition), '') = '' then raise exception 'Kondisi saat serah terima wajib diisi'; end if;
    if new.seal_intact is null then raise exception 'Keadaan segel wajib diisi'; end if;
    if coalesce(trim(new.seal_number), '') = '' then raise exception 'Nomor segel wajib diisi'; end if;
  end if;
  return new;
end $$;
drop trigger if exists transfers_before_insert on public.transfers;
create trigger transfers_before_insert before insert on public.transfers
  for each row execute function public.transfers_before_insert();

create or replace function public.on_transfer_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.items set location = new.to_loc where code = new.code;
  insert into public.activity (message, kind, by_name)
  values (new.code || ' diserahkan ke ' || coalesce(new.receiver_name, '-') || ' (' || new.to_loc || ')',
          'transfer', public.my_name());
  if new.seal_intact is false then
    insert into public.activity (message, kind, by_name)
    values (new.code || ': segel dilaporkan TIDAK utuh saat diserahkan', 'warning', public.my_name());
  end if;
  perform public.ledger_append('TRANSFER', new.code, new.id, public.transfer_ledger_data(new));
  return new;
end $$;

create or replace function public.receipts_before_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_rcv uuid;
begin
  select receiver_id into v_rcv from public.transfers where id = new.transfer_id;
  if not found then raise exception 'Perpindahan tidak ditemukan'; end if;
  if auth.uid() is not null then
    if v_rcv is distinct from auth.uid() then
      raise exception 'Hanya penerima yang ditunjuk yang dapat mengonfirmasi serah terima ini';
    end if;
    new.received_by   := auth.uid();
    new.receiver_name := public.my_name();
  end if;
  if coalesce(trim(new.condition), '') = '' then raise exception 'Kondisi saat diterima wajib diisi'; end if;
  new.received_at := now();
  return new;
end $$;
drop trigger if exists receipts_before_insert on public.transfer_receipts;
create trigger receipts_before_insert before insert on public.transfer_receipts
  for each row execute function public.receipts_before_insert();

create or replace function public.on_receipt_insert()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_code text;
begin
  select code into v_code from public.transfers where id = new.transfer_id;
  insert into public.activity (message, kind, by_name)
  values (v_code || ' diterima oleh ' || coalesce(new.receiver_name, '-'), 'receipt', public.my_name());
  if new.seal_intact is false then
    insert into public.activity (message, kind, by_name)
    values (v_code || ': segel dilaporkan TIDAK utuh saat diterima', 'warning', public.my_name());
  end if;
  perform public.ledger_append('RECEIPT', v_code, new.id, public.receipt_ledger_data(new));
  return new;
end $$;
drop trigger if exists receipts_after_insert on public.transfer_receipts;
create trigger receipts_after_insert after insert on public.transfer_receipts
  for each row execute function public.on_receipt_insert();

-- Perubahan akses pengguna (daftar, setujui, cabut, ganti role) masuk ledger
create or replace function public.on_profile_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform public.ledger_append('USER_REGISTERED', null, null, public.profile_ledger_data(new));
  elsif (new.role, new.approved) is distinct from (old.role, old.approved) then
    insert into public.activity (message, kind, by_name)
    values ('Akses ' || new.name || ': ' || new.role || ', ' ||
            case when new.approved then 'disetujui' else 'dicabut' end, 'access', public.my_name());
    perform public.ledger_append('ACCESS_CHANGE', null, null, public.profile_ledger_data(new));
  end if;
  return new;
end $$;
drop trigger if exists profiles_after_change on public.profiles;
create trigger profiles_after_change after insert or update on public.profiles
  for each row execute function public.on_profile_change();

-- ---------- 7. Status akhir barang bukti (Admin) ----------
create or replace function public.set_item_status(p_code text, p_status text, p_reason text)
returns void language plpgsql security definer set search_path = public as $$
declare v_old text;
begin
  if not public.is_admin() then raise exception 'Hanya Admin yang dapat mengubah status barang bukti'; end if;
  if p_status not in ('Aktif', 'Diarsipkan', 'Dikembalikan', 'Dimusnahkan') then raise exception 'Status tidak valid'; end if;
  if coalesce(trim(p_reason), '') = '' then raise exception 'Alasan perubahan status wajib diisi'; end if;
  select status into v_old from public.items where code = p_code for update;
  if v_old is null then raise exception 'Barang bukti tidak ditemukan'; end if;
  if v_old = p_status then raise exception 'Status sudah %', p_status; end if;
  update public.items set status = p_status, status_reason = trim(p_reason) where code = p_code;
  insert into public.activity (message, kind, by_name)
  values (p_code || ' berstatus ' || p_status || ': ' || trim(p_reason), 'status', public.my_name());
  perform public.ledger_append('STATUS', p_code, null,
    jsonb_build_object('from', v_old, 'to', p_status, 'reason', trim(p_reason)));
end $$;
revoke execute on function public.set_item_status(text, text, text) from public, anon;
grant execute on function public.set_item_status(text, text, text) to authenticated;

-- ---------- 8. Pencatatan akses ----------
create or replace function public.log_access(p_code text, p_action text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_approved() then raise exception 'Akun belum disetujui'; end if;
  if p_action not in ('lihat', 'cetak', 'verifikasi', 'qr') then raise exception 'Aksi tidak valid'; end if;
  insert into public.access_log (code, action, user_id, user_name)
  values (p_code, p_action, auth.uid(), public.my_name());
end $$;
revoke execute on function public.log_access(text, text) from public, anon;
grant execute on function public.log_access(text, text) to authenticated;

-- ---------- 9. Hak akses (RLS) ----------
alter table public.transfer_receipts enable row level security;
alter table public.access_log        enable row level security;
alter table public.ledger            enable row level security;

drop policy if exists "receipts readable by users" on public.transfer_receipts;
create policy "receipts readable by users" on public.transfer_receipts
  for select to authenticated using (public.is_approved());
drop policy if exists "receiver confirms transfer" on public.transfer_receipts;
create policy "receiver confirms transfer" on public.transfer_receipts
  for insert to authenticated with check (
    public.is_approved() and received_by = auth.uid()
    and exists (select 1 from public.transfers t where t.id = transfer_id and t.receiver_id = auth.uid()));

drop policy if exists "admins read access log" on public.access_log;
create policy "admins read access log" on public.access_log
  for select to authenticated using (public.is_admin());

drop policy if exists "ledger readable by users" on public.ledger;
create policy "ledger readable by users" on public.ledger
  for select to authenticated using (public.is_approved());

grant select, insert on public.transfer_receipts to authenticated;
grant select on public.access_log to authenticated;
grant select on public.ledger to authenticated;

-- ---------- 10. Isi ledger dengan data yang sudah ada (sekali saja) ----------
do $$
declare
  p public.profiles;
  i public.items;
  t public.transfers;
  x public.transfer_receipts;
begin
  if exists (select 1 from public.ledger) then return; end if;
  perform public.ledger_append('GENESIS', null, null,
    jsonb_build_object('note', 'Awal ledger integritas Digital Chain of Custody'));
  for p in select * from public.profiles order by created_at, id loop
    perform public.ledger_append('MIGRATION_USER', null, null, public.profile_ledger_data(p));
  end loop;
  for i in select * from public.items order by created_at, code loop
    perform public.ledger_append('MIGRATION_ITEM', i.code, null, public.item_ledger_data(i));
  end loop;
  for t in select * from public.transfers order by id loop
    perform public.ledger_append('MIGRATION_TRANSFER', t.code, t.id, public.transfer_ledger_data(t));
  end loop;
  for x in select * from public.transfer_receipts order by id loop
    perform public.ledger_append('MIGRATION_RECEIPT',
      (select code from public.transfers where id = x.transfer_id), x.id, public.receipt_ledger_data(x));
  end loop;
end $$;

-- ---------- Make yourself Admin (run AFTER registering on the site) ----------
-- update public.profiles set role = 'Admin', approved = true
-- where email = 'YOUR_EMAIL_HERE';
