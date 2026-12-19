-- T-09: private CV library metadata and Storage access.
-- Every object path is <auth.uid()>/<document UUID>/<sanitized filename>.
-- Never make this bucket public: public buckets bypass download RLS.

create table public.cv_documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null unique,
  file_name text not null check (length(trim(file_name)) between 1 and 255),
  mime_type text not null check (
    mime_type in (
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword'
    )
  ),
  file_size bigint not null check (file_size between 1 and 5242880),
  document_type text not null default 'master'
    check (document_type in ('master', 'variant')),
  target_role text check (target_role is null or length(target_role) <= 180),
  language text check (language is null or length(language) <= 80),
  created_at timestamptz not null default now(),
  constraint cv_documents_storage_path_owner_check
    check (storage_path like user_id::text || '/' || id::text || '/%')
);

create index cv_documents_user_created_idx
  on public.cv_documents (user_id, created_at desc);

alter table public.cv_documents enable row level security;

create policy "Users can read their own CV metadata"
  on public.cv_documents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can add their own CV metadata"
  on public.cv_documents for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own CV metadata"
  on public.cv_documents for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.cv_documents from anon, authenticated;
grant select, insert, delete on public.cv_documents to authenticated;

insert into storage.buckets (
  id, name, public, file_size_limit, allowed_mime_types
) values (
  'cv-documents',
  'cv-documents',
  false,
  5242880,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword'
  ]::text[]
)
on conflict (id) do update
set
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Users can read their own CV objects"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cv-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users can upload their own CV objects"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cv-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );

create policy "Users can delete their own CV objects"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cv-documents'
    and (storage.foldername(name))[1] = (select auth.uid()::text)
  );
