create table if not exists public.files (
  id text primary key,
  filename text not null,
  storage_path text not null,
  content_type text,
  size bigint not null,
  expires_at bigint not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists files_expires_at_idx on public.files (expires_at);

alter table public.files enable row level security;

drop policy if exists "Allow anon insert" on public.files;
drop policy if exists "Allow anon select" on public.files;
drop policy if exists "Allow anon delete" on public.files;

insert into storage.buckets (id, name, public, file_size_limit)
values ('zelorafiles', 'zelorafiles', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "Allow anon upload to zelorafiles" on storage.objects;
drop policy if exists "Allow anon read zelorafiles" on storage.objects;
drop policy if exists "Allow anon delete from zelorafiles" on storage.objects;
