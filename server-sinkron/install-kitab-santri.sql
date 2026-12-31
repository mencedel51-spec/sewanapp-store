-- Pencatat install anonim KITAB SANTRI (31 Des 2026)
-- Jalankan sekali di Supabase proyek sewanapp-store > SQL Editor > Run.
-- Hanya hash perangkat anonim + versi + tanggal. Tanpa nama/nomor.
create table if not exists public.install_kitab_santri (
  id bigint generated always as identity primary key,
  perangkat_hash text not null unique,
  versi text not null default '',
  dibuat_pada timestamptz not null default now()
);
alter table public.install_kitab_santri enable row level security;
drop policy if exists "anon boleh mencatat install kitab santri" on public.install_kitab_santri;
create policy "anon boleh mencatat install kitab santri"
  on public.install_kitab_santri for insert to anon with check (true);
grant insert on public.install_kitab_santri to anon;
grant usage, select on all sequences in schema public to anon;
-- Lihat jumlah perangkat install:
-- select count(*) as jumlah_perangkat from public.install_kitab_santri;
-- select * from public.install_kitab_santri order by dibuat_pada desc limit 20;
