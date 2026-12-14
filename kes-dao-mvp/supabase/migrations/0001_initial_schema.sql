-- Private application data. Never put names, emails, attendance or other personal data
-- into public blockchain storage.
create extension if not exists pgcrypto;

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  wallet_address text unique,
  role text not null default 'member' check (role in ('member','admin','moderator')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  reward_kes numeric(20,0) not null default 10 check (reward_kes >= 0),
  qr_secret_hash text,
  is_published boolean not null default false,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references activities(id),
  profile_id uuid not null references profiles(id),
  method text not null check (method in ('qr','manual')),
  status text not null default 'pending' check (status in ('pending','validated','rejected')),
  validated_by uuid references profiles(id),
  validated_at timestamptz,
  created_at timestamptz not null default now(),
  unique (activity_id, profile_id)
);

create table if not exists reward_ledger (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id),
  activity_id uuid references activities(id),
  amount_kes numeric(20,0) not null check (amount_kes > 0),
  reason text not null,
  status text not null default 'pending_chain' check (status in ('pending_chain','confirmed','failed','reversed')),
  tx_hash text,
  created_by uuid references profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  action text not null,
  target_type text not null,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Enable RLS now; add narrowly scoped policies before connecting the client.
alter table profiles enable row level security;
alter table activities enable row level security;
alter table attendance enable row level security;
alter table reward_ledger enable row level security;
alter table audit_log enable row level security;
