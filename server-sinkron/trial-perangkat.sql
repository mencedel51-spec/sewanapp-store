-- SewanApp Store: trial 5x pakai sekali per perangkat (Konsultan Seller).
-- Langsung coba TANPA daftar: jatah menempel ke HP, akun hanya perlu
-- saat trial habis atau mau aktivasi. Pengguna berbayar masuk akun.
-- PERUBAHAN 31 Des 2026 (3x -> 5x): jalankan ulang berkas ini SEKALI di
-- Supabase proyek sewanapp-store supaya HP lama yang jatahnya masih 3
-- ikut naik jadi 5 (terpakai tidak dihapus, sisa = 5 - terpakai).
-- HP baru langsung dapat 5 dari aplikasi walau SQL ini belum dijalankan.
-- Jalankan SEKALI di Supabase proyek sewanapp-store:
-- Dashboard Supabase > SQL Editor > tempel semua > Run.
-- Aman dijalankan ulang (tidak menghapus catatan yang sudah ada).
--
-- Cara kerja: aplikasi mengirim hash tanda pengenal HP (bukan nomor HP,
-- bukan Android ID mentah). Baris pertama untuk HP itu mencatat jatah
-- 5x pakai. Setiap hasil hitungan/impor selesai, aplikasi memanggil
-- pakai_trial_perangkat yang mengurangi jatah secara atomik di server.
-- Ganti nomor/akun atau hapus data aplikasi tidak mengembalikan jatah,
-- karena catatannya menempel ke HP, bukan ke akun.
-- Pengguna berbayar tidak dipengaruhi tabel ini: paid_until di tabel
-- licenses tetap yang menentukan akses berbayar (Rp19.000/bulan
-- sepuasnya atau Rp99.000 selamanya, aktivasi manual WhatsApp).

create table if not exists public.trial_perangkat (
  app_slug text not null,
  sidik_perangkat text not null,
  jatah integer not null default 5,
  terpakai integer not null default 0,
  user_id_pertama uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (app_slug, sidik_perangkat),
  check (jatah >= 0 and terpakai >= 0)
);

alter table public.trial_perangkat enable row level security;
-- Sengaja TANPA policy select/insert/update untuk anon/authenticated:
-- akses hanya lewat dua fungsi di bawah, supaya jatah perangkat orang
-- lain tidak bisa dibaca/diubah/dikembalikan dari aplikasi.

create or replace function public.klaim_trial_perangkat(
  p_app text,
  p_sidik text,
  p_jatah integer default 5
)
returns table (sisa_jatah integer, terpakai integer, sudah_pernah boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  -- Jatah Konsultan Seller dikunci server 5x: klien lama (3) tidak
  -- menurunkan, klien nakal tidak bisa meminta lebih.
  v_jatah integer := case when p_app = 'hitung-bep' then 5
                          else least(greatest(coalesce(p_jatah, 5), 0), 100) end;
  v_baru boolean;
begin
  if p_app is null or p_app !~ '^[a-z0-9-]{2,60}$' then
    raise exception 'app tidak valid';
  end if;
  if p_sidik is null or length(p_sidik) < 16 or length(p_sidik) > 128 then
    raise exception 'sidik perangkat tidak valid';
  end if;

  insert into public.trial_perangkat (app_slug, sidik_perangkat, jatah, terpakai, user_id_pertama)
  values (p_app, p_sidik, v_jatah, 0, auth.uid())
  on conflict (app_slug, sidik_perangkat) do update
    set jatah = greatest(public.trial_perangkat.jatah, excluded.jatah),
        updated_at = now()
  returning (xmax = 0) into v_baru;

  return query
    select greatest(t.jatah - t.terpakai, 0), t.terpakai, coalesce(not v_baru, true)
    from public.trial_perangkat t
    where t.app_slug = p_app and t.sidik_perangkat = p_sidik;
end;
$$;

create or replace function public.pakai_trial_perangkat(
  p_app text,
  p_sidik text,
  p_jatah integer default 5
)
returns table (sisa_jatah integer, terpakai integer, boleh boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  -- Jatah Konsultan Seller dikunci server 5x: klien lama (3) tidak
  -- menurunkan, klien nakal tidak bisa meminta lebih.
  v_jatah integer := case when p_app = 'hitung-bep' then 5
                          else least(greatest(coalesce(p_jatah, 5), 0), 100) end;
  v_terpakai integer;
  v_total integer;
begin
  if p_app is null or p_app !~ '^[a-z0-9-]{2,60}$' then
    raise exception 'app tidak valid';
  end if;
  if p_sidik is null or length(p_sidik) < 16 or length(p_sidik) > 128 then
    raise exception 'sidik perangkat tidak valid';
  end if;

  insert into public.trial_perangkat (app_slug, sidik_perangkat, jatah, terpakai, user_id_pertama)
  values (p_app, p_sidik, v_jatah, 0, auth.uid())
  on conflict (app_slug, sidik_perangkat) do update
    set jatah = greatest(public.trial_perangkat.jatah, excluded.jatah),
        updated_at = now();

  -- Kurangi jatah hanya bila masih ada sisa; atomik, tidak bisa
  -- dipakai melebihi jatah walau dipanggil bersamaan.
  update public.trial_perangkat t
     set terpakai = t.terpakai + 1, updated_at = now()
   where t.app_slug = p_app and t.sidik_perangkat = p_sidik
     and t.terpakai < t.jatah
  returning t.terpakai, t.jatah into v_terpakai, v_total;

  if v_terpakai is null then
    select t.terpakai, t.jatah into v_terpakai, v_total
      from public.trial_perangkat t
     where t.app_slug = p_app and t.sidik_perangkat = p_sidik;
    return query select 0, v_terpakai, false;
    return;
  end if;

  return query select greatest(v_total - v_terpakai, 0), v_terpakai, true;
end;
$$;

revoke all on function public.klaim_trial_perangkat(text, text, integer) from public;
revoke all on function public.pakai_trial_perangkat(text, text, integer) from public;
grant execute on function public.klaim_trial_perangkat(text, text, integer) to anon, authenticated;
grant execute on function public.pakai_trial_perangkat(text, text, integer) to anon, authenticated;

-- Pemilik yang perlu memberi jatah ulang ke HP tertentu (mis. HP
-- keluarga berganti pemilik) cukup hapus barisnya di Table Editor:
--   delete from public.trial_perangkat
--   where app_slug = 'hitung-bep' and sidik_perangkat = '<hash>';
-- Aktivasi berbayar manual tetap lewat licenses.paid_until seperti biasa.
