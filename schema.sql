-- Run this in the Supabase SQL editor (Project > SQL Editor > New query)

create table if not exists users (
  email text primary key,
  name text,
  role text not null default 'user' check (role in ('user', 'super_admin')),
  status text not null default 'active' check (status in ('active', 'blocked')),
  login_count integer not null default 0,
  last_login_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists login_events (
  id bigserial primary key,
  email text not null,
  ip_address text,
  user_agent text,
  result text not null check (result in ('success', 'blocked')),
  created_at timestamptz not null default now()
);

create index if not exists idx_login_events_email on login_events(email);
create index if not exists idx_login_events_created_at on login_events(created_at desc);

-- Row Level Security: block all direct client access.
-- The app only ever talks to Supabase using the service_role key from
-- serverless functions, never from the browser, so RLS can stay locked down.
alter table users enable row level security;
alter table login_events enable row level security;
