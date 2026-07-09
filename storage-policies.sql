-- Run this AFTER creating a bucket named "documents" (Storage -> New bucket,
-- leave it PRIVATE / not public).
--
-- This policy lets anyone (anon key, i.e. the public apply form) UPLOAD
-- files into the "documents" bucket, but does NOT let them read, list, or
-- delete files. Only the service_role key (used by the admin functions,
-- server-side only) can read files back out, via signed URLs.

create policy "Public can upload application documents"
on storage.objects
for insert
to anon
with check (bucket_id = 'documents');
