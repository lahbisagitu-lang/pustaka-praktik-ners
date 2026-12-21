create table if not exists public.catatan (
  id uuid primary key default gen_random_uuid(),
  jenis text not null check (jenis in ('obat', 'alat')),
  nama text not null check (char_length(trim(nama)) > 0),
  fungsi text not null check (char_length(trim(fungsi)) > 0),
  perhatian text,
  catatan_saya text,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.catatan enable row level security;

drop policy if exists "Semua orang boleh membaca" on public.catatan;
drop policy if exists "Pemilik boleh menambah" on public.catatan;
drop policy if exists "Pemilik boleh mengubah" on public.catatan;
drop policy if exists "Pemilik boleh menghapus" on public.catatan;

create policy "Semua orang boleh membaca" on public.catatan
  for select using (true);

create policy "Pemilik boleh menambah" on public.catatan
  for insert to authenticated with check (auth.uid() = user_id);

create policy "Pemilik boleh mengubah" on public.catatan
  for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Pemilik boleh menghapus" on public.catatan
  for delete to authenticated using (auth.uid() = user_id);
