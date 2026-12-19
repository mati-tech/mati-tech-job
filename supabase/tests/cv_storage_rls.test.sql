begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('30000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'cv-a@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now()),
  ('40000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'cv-b@example.test', '', now(), '{"provider":"email","providers":["email"]}', '{}', now(), now());

select is((select public from storage.buckets where id = 'cv-documents'), false, 'CV bucket is private');
select is((select file_size_limit from storage.buckets where id = 'cv-documents'), 5242880::bigint, 'CV bucket enforces a 5 MiB limit');
select is((select cardinality(allowed_mime_types) from storage.buckets where id = 'cv-documents'), 3, 'CV bucket allows only PDF, DOCX and DOC MIME types');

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
values (
  'cv-documents',
  '40000000-0000-4000-8000-000000000004/40000000-0000-4000-8000-000000000014/bob.docx',
  '40000000-0000-4000-8000-000000000004',
  '{"mimetype":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","size":2000}'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000003', true);
select set_config('request.jwt.claims', '{"sub":"30000000-0000-4000-8000-000000000003","role":"authenticated"}', true);

select is((select count(*) from public.cv_documents), 1::bigint, 'User A sees only their CV metadata');
select lives_ok($$insert into public.cv_documents (id, user_id, storage_path, file_name, mime_type, file_size) values ('30000000-0000-4000-8000-000000000015', auth.uid(), auth.uid()::text || '/30000000-0000-4000-8000-000000000015/new.pdf', 'new.pdf', 'application/pdf', 1500)$$, 'User A can add own CV metadata');
select throws_ok($$insert into public.cv_documents (id, user_id, storage_path, file_name, mime_type, file_size) values ('40000000-0000-4000-8000-000000000016', '40000000-0000-4000-8000-000000000004', '40000000-0000-4000-8000-000000000004/40000000-0000-4000-8000-000000000016/forged.pdf', 'forged.pdf', 'application/pdf', 1000)$$, '42501', null, 'User A cannot add metadata for User B');
select throws_ok($insert into public.cv_documents (id, user_id, storage_path, file_name, mime_type, file_size) values ('30000000-0000-4000-8000-000000000019', auth.uid(), '40000000-0000-4000-8000-000000000004/30000000-0000-4000-8000-000000000019/foreign.pdf', 'foreign.pdf', 'application/pdf', 1000)$, '23514', null, 'Metadata path must be inside the owner folder');
select throws_ok($update public.cv_documents set file_name = 'renamed.pdf' where id = '30000000-0000-4000-8000-000000000013'$, '42501', null, 'CV metadata cannot be updated in place');
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('cv-documents', auth.uid()::text || '/30000000-0000-4000-8000-000000000017/upload.pdf', auth.uid()::text, '{"mimetype":"application/pdf","size":1000}')$$, 'User A can upload into their own object folder');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents' and (storage.foldername(name))[1] = auth.uid()::text), 1::bigint, 'User A lists only their own CV objects');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents' and (storage.foldername(name))[1] = '40000000-0000-4000-8000-000000000004'), 0::bigint, 'User A cannot read User B CV objects');

select set_config('request.jwt.claim.sub', '40000000-0000-4000-8000-000000000004', true);
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000004","role":"authenticated"}', true);

select is((select count(*) from public.cv_documents), 1::bigint, 'User B sees only their CV metadata');
select is((select count(*) from public.cv_documents where user_id = '30000000-0000-4000-8000-000000000003'), 0::bigint, 'User B cannot read User A CV metadata');
select throws_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('cv-documents', '30000000-0000-4000-8000-000000000003/forged.pdf', auth.uid()::text, '{"mimetype":"application/pdf","size":1000}')$$, '42501', null, 'User B cannot upload into User A object folder');
select lives_ok($$insert into storage.objects (bucket_id, name, owner_id, metadata) values ('cv-documents', auth.uid()::text || '/40000000-0000-4000-8000-000000000018/own.pdf', auth.uid()::text, '{"mimetype":"application/pdf","size":1000}')$$, 'User B can upload into their own object folder');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents' and (storage.foldername(name))[1] = '30000000-0000-4000-8000-000000000003'), 0::bigint, 'User B cannot read User A CV objects');

delete from public.cv_documents
where id = '30000000-0000-4000-8000-000000000013';
delete from storage.objects
where bucket_id = 'cv-documents'
  and name = '30000000-0000-4000-8000-000000000003/30000000-0000-4000-8000-000000000013/alice.pdf';

reset role;
select is((select count(*) from public.cv_documents where id = '30000000-0000-4000-8000-000000000013'), 1::bigint, 'User B cannot delete User A CV metadata');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents' and name = '30000000-0000-4000-8000-000000000003/30000000-0000-4000-8000-000000000013/alice.pdf'), 1::bigint, 'User B cannot delete User A CV object');

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.cv_documents$$, '42501', null, 'Anonymous role cannot read CV metadata');
select is((select count(*) from storage.objects where bucket_id = 'cv-documents'), 0::bigint, 'Anonymous role cannot read private CV objects');
select throws_ok($$insert into storage.objects (bucket_id, name, metadata) values ('cv-documents', 'anonymous/file.pdf', '{"mimetype":"application/pdf","size":1000}')$$, '42501', null, 'Anonymous role cannot upload CV objects');

reset role;
select * from finish();
rollback;
