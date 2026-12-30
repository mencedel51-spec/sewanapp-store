-- Perbaikan pencatat unduhan APK Konsultan Seller (30 Des 2026)
-- Penyebab kosong: tabel unduhan_apk ada, tetapi peran anon belum
-- diberi izin INSERT sehingga pencatatan dari Pages Function ditolak
-- (401 permission denied) dan kesalahan itu ditelan diam-diam.
-- Jalankan sekali di Supabase proyek sewanapp-store > SQL Editor > Run.

create table if not exists public.unduhan_apk (
  id bigint generated always as identity primary key,
  aplikasi text not null default 'konsultan-seller',
  dibuat_pada timestamptz not null default now()
);

alter table public.unduhan_apk
  add column if not exists aplikasi text default 'konsultan-seller';
alter table public.unduhan_apk
  add column if not exists dibuat_pada timestamptz default now();

alter table public.unduhan_apk enable row level security;

drop policy if exists "anon boleh mencatat unduhan" on public.unduhan_apk;
create policy "anon boleh mencatat unduhan"
  on public.unduhan_apk
  for insert
  to anon
  with check (true);

grant insert on public.unduhan_apk to anon;
grant usage, select on all sequences in schema public to anon;

-- Sesudah Run, uji: buka https://sewanapp-store.pages.dev/unduh/konsultan-seller
-- lalu jalankan query ini, harus muncul 1 baris baru:
-- select * from public.unduhan_apk order by dibuat_pada desc limit 20;
