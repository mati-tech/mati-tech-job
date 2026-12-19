begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('30000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'cv-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('40000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'cv-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

select is((select public from storage.buckets where id = 'cv-documents'), false, 'CV bucket is private');
select is((select file_size_limit from storage.buckets where id = 'cv-documents'), 5242880::bigint, 'CV bucket enforces a 5 MiB limit');
select is((select cardinality(allowed_mime_types) from storage.buckets where id = 'cv-documents'), 3, 'CV bucket allows only PDF, DOCX and DOC MIME types');

select throws_ok(
  $$insert into public.cv_documents (id, user_id, storage_path, file_name, mime_type, file_size)
    values ('30000000-0000-4000-8000-000000000019', '30000000-0000-4000-8000-000000000003',
      '40000000-0000-4000-8000-000000000004/30000000-0000-4000-8000-000000000019/foreign.pdf',
      'foreign.pdf', 'application/pdf', 1000)$$,
  '23514', null, 'Metadata path must be inside the owner's folder'
);

insert into public.cv_documents (
  id, user_id, storage_path, file_name, mime_type, file_size, document_type
) values
  ('30000000-0000-4000-8000-000000000013', '30000000-0000-4000-8000-000000000003',
   '30000000-0000-4000-8000-000000000003/30000000-0000-4000-8000-000000000013/alice.pdf',
   'alice.pdf', 'application/pdf', 1000, 'master'),
  ('40000000-0000-4000-8000-000000000014', '40000000-0000-4000-8000-000000000004',
   '40000000-0000-4000-8000-000000000004/40000000-0000-4000-8000-000000000014/bob.docx',
   'bob.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 2000, 'variant');

insert into storage.objects (bucket_id, name, owner_id, metadata)
values
  ('cv-documents',
   '30000000-0000-4000-8000-000000000003/30000000-0000-4000-8000-000000000013/alice.pdf',
   '30000000-0000-4000-8000-000000000003',
   '{"mimetype":"application/pdf","size":1000}'),
  ('cv-documents',
   '40000000-0000-4000-8000-000000000004/40000000-0000-4000-8000-000000000014/bob.docx',
   '40000000-0000-4000-8000-000000000004',
   '{"mimetype":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","size":2000}');

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

select is((select count(*) from public.cv_documents), 1::bigint, 'User A sees only their CV metadata');
select is((select count(*) from public.cv_documents where user_id = '40000000-0000-4000-8000-000000000004'), 0::bigint, 'User A cannot read User B metadata');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents' and (storage.foldername(name))[1] = '40000000-0000-4000-8000-000000000004'), 0::bigint, 'User A cannot read User B objects');
select throws_ok(
  $$insert into public.cv_documents (user_id, storage_path, file_name, mime_type, file_size)
    values (auth.uid(), auth.uid()::text || '/new.pdf', 'new.pdf', 'application/pdf', 1000)$$,
  '42501', null, 'Browser role cannot insert CV metadata'
);
select throws_ok(
  $$update public.cv_documents set file_name = 'renamed.pdf' where id = '30000000-0000-4000-8000-000000000013'$$,
  '42501', null, 'Browser role cannot overwrite CV metadata'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('cv-documents', auth.uid()::text || '/new.pdf', '{"mimetype":"application/pdf","size":1000}')$$,
  '42501', null, 'Browser role cannot upload directly to Storage'
);

select set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000004","role":"authenticated"}', true);

select is((select count(*) from public.cv_documents), 1::bigint, 'User B sees only their CV metadata');
select is((select count(*) from public.cv_documents where user_id = '30000000-0000-4000-8000-000000000003'), 0::bigint, 'User B cannot read User A metadata');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents' and (storage.foldername(name))[1] = '30000000-0000-4000-8000-000000000003'), 0::bigint, 'User B cannot read User A objects');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('cv-documents', auth.uid()::text || '/new.pdf', '{"mimetype":"application/pdf","size":1000}')$$,
  '42501', null, 'Browser role cannot upload directly to Storage'
);
select throws_ok(
  $$delete from public.cv_documents where id = '40000000-0000-4000-8000-000000000014'$$,
  '42501', null, 'Browser role cannot delete CV metadata directly'
);
select throws_ok(
  $$delete from storage.objects where bucket_id = 'cv-documents' and name like auth.uid()::text || '/%'$$,
  '42501', null, 'Browser role cannot delete Storage objects directly'
);

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.cv_documents$$, '42501', null, 'Anonymous role cannot read CV metadata');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents'), 0::bigint, 'Anonymous role cannot read private CV objects');
select throws_ok(
  $$insert into storage.objects (bucket_id, name, metadata)
    values ('cv-documents', 'anonymous/file.pdf', '{"mimetype":"application/pdf","size":1000}')$$,
  '42501', null, 'Anonymous role cannot upload CV objects'
);
select throws_ok(
  $$insert into public.cv_documents (user_id, storage_path, file_name, mime_type, file_size)
    values ('30000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000003/anon.pdf', 'anon.pdf', 'application/pdf', 1000)$$,
  '42501', null, 'Anonymous role cannot insert CV metadata'
);

reset role;
select * from finish();
rollback;
