create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  phone text,
  age integer,
  job_applied text not null,
  desired_salary text,
  resume_path text,
  id_card_path text,
  income_proof_paths text[] not null default '{}',
  status text not null default 'pending', -- pending | accepted | rejected
  visa_stage text not null default 'not_started', -- not_started | in_progress | approved
  stage_note text,
  reference_code text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_applications_email_code on applications(email, reference_code);
create index if not exists idx_applications_status on applications(status);

-- Row Level Security: locked down. The Netlify functions talk to this table
-- using the service_role key, which bypasses RLS entirely, so no policies
-- are needed for the app to work. Enabling RLS with no policies just means
-- nobody can read/write this table directly from a browser using the
-- public anon key, which is what we want.
alter table applications enable row level security;
