-- DemoForge initial schema
-- Run against Supabase or any Postgres 16+ instance

-- ─── Users (extends Supabase auth.users) ──────────────────────────

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null,
  display_name  text,
  avatar_url    text,
  plan          text not null default 'free' check (plan in ('free', 'pro', 'team')),
  org_id        uuid,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─── Projects ─────────────────────────────────────────────────────

create table if not exists public.projects (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles(id) on delete cascade,
  name          text not null,
  app_url       text not null,
  brand_preset  text not null default 'dark',
  status        text not null default 'created'
                  check (status in ('created','scripted','planned','capturing','rendering','completed','failed')),
  walkthrough   jsonb,       -- full Walkthrough JSON
  voice_config  jsonb,       -- VoiceConfig
  output_config jsonb,       -- OutputConfig
  brand_config  jsonb,       -- BrandConfig
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

alter table public.projects enable row level security;

create policy "Users can CRUD own projects"
  on public.projects for all
  using (auth.uid() = user_id);

create index idx_projects_user on public.projects(user_id);
create index idx_projects_status on public.projects(status);

-- ─── Scenes ───────────────────────────────────────────────────────

create table if not exists public.scenes (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  scene_id        text not null,             -- user-facing slug
  position        int not null default 0,    -- ordering
  intent          text,
  narration       text,
  actions         jsonb not null default '[]',
  focus_targets   jsonb not null default '[]',
  camera_behavior text not null default 'steady_hold',
  transition_type text default 'fade',
  transition_ms   int default 400,
  duration_override_sec float,
  -- Planned output (populated after planning)
  planned         jsonb,                     -- full PlannedScene JSON
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  unique (project_id, scene_id)
);

alter table public.scenes enable row level security;

create policy "Users can CRUD scenes via project ownership"
  on public.scenes for all
  using (
    exists (
      select 1 from public.projects
      where projects.id = scenes.project_id
        and projects.user_id = auth.uid()
    )
  );

create index idx_scenes_project on public.scenes(project_id, position);

-- ─── Captures ─────────────────────────────────────────────────────

create table if not exists public.captures (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  scene_id        text,
  video_url       text,           -- S3/Supabase storage path
  screenshots     jsonb default '[]',  -- array of { label, url }
  dom_boxes       jsonb default '[]',  -- array of DomBox
  action_log      jsonb default '[]',
  duration_ms     int,
  created_at      timestamptz not null default now()
);

alter table public.captures enable row level security;

create policy "Users can read own captures"
  on public.captures for all
  using (
    exists (
      select 1 from public.projects
      where projects.id = captures.project_id
        and projects.user_id = auth.uid()
    )
  );

-- ─── Renders ──────────────────────────────────────────────────────

create table if not exists public.renders (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  format          text not null default 'full'
                    check (format in ('full','short_clip','square','vertical')),
  status          text not null default 'queued'
                    check (status in ('queued','rendering','completed','failed')),
  output_url      text,
  thumbnail_url   text,
  duration_sec    float,
  scene_count     int,
  file_size_bytes bigint,
  error           text,
  created_at      timestamptz not null default now(),
  completed_at    timestamptz
);

alter table public.renders enable row level security;

create policy "Users can read own renders"
  on public.renders for all
  using (
    exists (
      select 1 from public.projects
      where projects.id = renders.project_id
        and projects.user_id = auth.uid()
    )
  );

-- ─── Jobs ─────────────────────────────────────────────────────────

create table if not exists public.jobs (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  type            text not null check (type in ('capture','render','pipeline')),
  status          text not null default 'queued'
                    check (status in ('queued','running','completed','failed')),
  progress        float default 0,
  current_stage   text,
  options         jsonb default '{}',
  result          jsonb,
  error           text,
  created_at      timestamptz not null default now(),
  completed_at    timestamptz
);

alter table public.jobs enable row level security;

create policy "Users can read own jobs"
  on public.jobs for all
  using (
    exists (
      select 1 from public.projects
      where projects.id = jobs.project_id
        and projects.user_id = auth.uid()
    )
  );

create index idx_jobs_project on public.jobs(project_id, created_at desc);

-- ─── Updated_at triggers ──────────────────────────────────────────

create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_projects_updated_at
  before update on public.projects
  for each row execute procedure update_updated_at();

create trigger set_scenes_updated_at
  before update on public.scenes
  for each row execute procedure update_updated_at();

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute procedure update_updated_at();
