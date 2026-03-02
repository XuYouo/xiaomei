-- Enable UUID generation in Supabase Postgres
create extension if not exists pgcrypto;

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text default '',
  weights jsonb not null default '{
    "intentAccuracy": 0.2,
    "taskCompletion": 0.2,
    "responseRelevance": 0.2,
    "interactionFluency": 0.2,
    "infoAccuracy": 0.2
  }'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'analyzing', 'completed', 'failed')),
  screenshot_count integer not null default 0,
  completed_count integer not null default 0,
  avg_score numeric(4,2) not null default 0,
  latest_job_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists provider_configs (
  id uuid primary key default gen_random_uuid(),
  provider text not null unique,
  base_url text not null,
  model text not null,
  concurrency integer not null default 5,
  prompt_template text not null,
  api_key_encrypted text,
  redaction_enabled boolean not null default true,
  retention_days integer not null default 30,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists screenshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  file_name text not null,
  mime_type text not null,
  file_size bigint not null,
  sha256 text not null,
  storage_path text not null,
  thumb_path text,
  meta jsonb not null default '{}'::jsonb,
  status text not null default 'uploaded' check (status in ('uploaded', 'analyzing', 'completed', 'failed')),
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (project_id, sha256)
);

create table if not exists analysis_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'running', 'completed', 'failed')),
  mode text not null default 'full' check (mode in ('full', 'retry_failed')),
  total_count integer not null default 0,
  processed_count integer not null default 0,
  failed_count integer not null default 0,
  concurrency integer not null default 5,
  started_at timestamptz,
  finished_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists analysis_results (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references analysis_jobs(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  screenshot_id uuid not null references screenshots(id) on delete cascade,
  scores jsonb not null,
  overall_score numeric(4,2) not null,
  issue_category text not null,
  issue_reason text not null,
  advice text not null,
  confidence numeric(4,3) not null,
  raw_model_json jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (job_id, screenshot_id)
);

create table if not exists report_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  job_id uuid not null references analysis_jobs(id) on delete cascade,
  report_json jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_analysis_jobs_status_created on analysis_jobs(status, created_at);
create index if not exists idx_screenshots_project_status on screenshots(project_id, status);
create index if not exists idx_analysis_results_job_score on analysis_results(job_id, overall_score);
create index if not exists idx_report_snapshots_project_created on report_snapshots(project_id, created_at desc);
