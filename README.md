# Digital Chain of Custody

Bukti Medikolegal Tracking System — web app for tracking medico-legal evidence (barang bukti) from collection to court.

Live: https://thelegokid4455.github.io/chain-of-custody/

## Features
- User accounts (register / login) with roles: Admin, Dokter Forensik, Penyidik Polisi, Petugas Laboratorium, Kejaksaan, Pengadilan
- Dashboard: stats, recent evidence, activity feed, notifications, quick actions
- Tambah Barang Bukti with photo upload (stored privately)
- Daftar Barang Bukti with search and filters
- Detail page with custody history and a QR code (print / download) that opens the item when scanned
- Perpindahan: record transfers; the item's location updates automatically
- Log Chain of Custody with per-item filter and CSV export
- Serah terima: every transfer names the receiver (system user or outside party); system users confirm receipt in the app with condition and seal check
- Packaging, seal number and condition recorded at entry and at every handover
- Server timestamps (WITA) for entries, transfers and receipts; users cannot edit them
- Tamper resistance: no deletes or edits (enforced by database triggers); every event goes into a SHA-256 hash-chained ledger
- Validasi integritas: in-browser re-check of the hash chain, every record against the ledger, and the photo's SHA-256
- Printable Formulir Chain of Custody per item and a Laporan Rekap (print or save as PDF)
- Access log (view / print / verify / QR) visible to Admins; final status changes (archived, returned, destroyed) by Admin with a reason

## Database (Supabase)
The site is static (GitHub Pages); data lives in Supabase.

1. Create a project at https://supabase.com.
2. SQL Editor → run `supabase/schema.sql` (and `supabase/seed.sql` for demo data, optional).
3. Project Settings → API → copy the Project URL and the anon/publishable key into `js/config.js`.
4. Authentication → URL Configuration → set Site URL to the live site URL.
5. Register on the site, confirm your email, then make yourself Admin with the UPDATE at the bottom of `schema.sql`.
6. New accounts wait for Admin approval (menu: Kelola Pengguna).

Security rules (enforced in the database):
- New accounts must be approved by an Admin before they can see or record anything; photos are in a private bucket.
- A location changes only through a recorded transfer.
- The custody log is append-only — no edits or deletes.
- Evidence, transfers, receipts, the ledger and the access log cannot be edited or deleted, even from the SQL editor, unless someone deliberately disables the triggers; the integrity check would then flag the change.
- Only the current holder (or an Admin) can hand evidence on, and only after the previous receiver has confirmed.
- Nobody can self-register as Admin.

Existing databases: run `supabase/migrations/003_coc_revisi.sql` once (it backfills the ledger with the existing data).

With `js/config.js` left empty the app runs in local demo mode (data in this browser only).
