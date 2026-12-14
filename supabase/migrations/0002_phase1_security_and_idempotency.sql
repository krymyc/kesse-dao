-- KES DAO Phase 1 foundation.
-- Private identity/attendance data stays off-chain. Apply only to a Supabase dev project
-- after reviewing the RLS policies with the project owner.

create extension if not exists pgcrypto;

-- Link the private profile to Supabase Auth without exposing auth identifiers publicly.
alter table public.profiles
  add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null,
  add column if not exists display_name text,
  add column if not exists updated_at timestamptz not null default now();

alter table public.activities
  add column if not exists attendance_opens_at timestamptz,
  add column if not exists attendance_closes_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

alter table public.attendance
  add column if not exists checkin_source text not null default 'staff'
    check (checkin_source in ('member_qr','staff_qr','manual')),
  add column if not exists correction_of uuid references public.attendance(id),
  add column if not exists notes text;

alter table public.reward_ledger
  add column if not exists idempotency_key text,
  add column if not exists confirmed_at timestamptz;

create unique index if not exists reward_ledger_idempotency_key_uidx
  on public.reward_ledger(idempotency_key)
  where idempotency_key is not null;

-- One attendance reward per member/activity. Corrections must be compensating entries,
-- never deletion or mutation of the original reward.
create unique index if not exists reward_ledger_one_attendance_reward_uidx
  on public.reward_ledger(activity_id, profile_id)
  where activity_id is not null and reason = 'activity_attendance';

create index if not exists attendance_profile_created_idx
  on public.attendance(profile_id, created_at desc);
create index if not exists attendance_activity_status_idx
  on public.attendance(activity_id, status);
create index if not exists reward_ledger_profile_created_idx
  on public.reward_ledger(profile_id, created_at desc);

-- Opaque, revocable QR credentials. Only hashes are persisted.
create table if not exists public.member_qr_credentials (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_qr_credentials (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid not null references public.activities(id) on delete cascade,
  token_hash text not null unique,
  valid_from timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  check (expires_at > valid_from)
);

create index if not exists member_qr_profile_active_idx
  on public.member_qr_credentials(profile_id, expires_at)
  where revoked_at is null;
create index if not exists activity_qr_activity_active_idx
  on public.activity_qr_credentials(activity_id, expires_at)
  where revoked_at is null;

-- Proposals and ballots are private application records in Phase 1. Voting weight
-- remains configurable per proposal; no default tier schedule is silently activated.
create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  status text not null default 'draft'
    check (status in ('draft','open','closed','cancelled')),
  voting_mode text not null default 'one_member_one_vote'
    check (voting_mode in ('one_member_one_vote','hybrid_snapshot')),
  opens_at timestamptz,
  closes_at timestamptz,
  snapshot_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (closes_at is null or opens_at is null or closes_at > opens_at)
);

create table if not exists public.proposal_votes (
  id uuid primary key default gen_random_uuid(),
  proposal_id uuid not null references public.proposals(id) on delete cascade,
  profile_id uuid not null references public.profiles(id),
  choice text not null check (choice in ('yes','no','abstain')),
  weight_snapshot integer not null default 1 check (weight_snapshot between 1 and 5),
  cast_at timestamptz not null default now(),
  unique (proposal_id, profile_id)
);

create index if not exists proposals_status_window_idx
  on public.proposals(status, opens_at, closes_at);
create index if not exists proposal_votes_proposal_idx
  on public.proposal_votes(proposal_id);

-- Manual check-in is a separate staff-only path: no member QR token is required,
-- but a reason is mandatory and the action is audited.
create or replace function public.kes_staff_manual_checkin(
  p_profile_id uuid,
  p_activity_id uuid,
  p_notes text
)
returns table(attendance_id uuid, profile_id uuid, was_duplicate boolean)
language plpgsql security definer
set search_path = public, auth
as $$
declare
  v_actor uuid;
  v_attendance_id uuid;
  v_existing boolean := false;
  v_now timestamptz := now();
  v_reward numeric(20,0);
begin
  v_actor := public.kes_current_profile_id();
  if v_actor is null or not public.kes_is_staff() then
    raise exception 'staff authorization required' using errcode = '42501';
  end if;
  if nullif(trim(coalesce(p_notes, '')), '') is null then
    raise exception 'manual check-in requires a reason';
  end if;
  if not exists (select 1 from public.profiles p where p.id = p_profile_id and p.is_active = true) then
    raise exception 'member is inactive or unknown';
  end if;
  if not exists (
    select 1 from public.activities a where a.id = p_activity_id and a.is_published = true
      and (a.attendance_opens_at is null or a.attendance_opens_at <= v_now)
      and (a.attendance_closes_at is null or a.attendance_closes_at >= v_now)
  ) then
    raise exception 'activity is not accepting attendance';
  end if;

  insert into public.attendance(activity_id, profile_id, method, status, validated_by,
                                validated_at, checkin_source, notes)
  values (p_activity_id, p_profile_id, 'manual', 'validated', v_actor, v_now, 'manual', p_notes)
  on conflict (activity_id, profile_id) do nothing
  returning id into v_attendance_id;

  if v_attendance_id is null then
    v_existing := true;
    select a.id into v_attendance_id from public.attendance a
    where a.activity_id = p_activity_id and a.profile_id = p_profile_id;
  else
    select a.reward_kes into v_reward from public.activities a where a.id = p_activity_id;
    if coalesce(v_reward, 0) > 0 then
      insert into public.reward_ledger(profile_id, activity_id, amount_kes, reason, status,
                                       created_by, idempotency_key)
      values (p_profile_id, p_activity_id, v_reward, 'activity_attendance', 'pending_chain',
              v_actor, 'attendance:' || p_activity_id::text || ':' || p_profile_id::text)
      on conflict do nothing;
    end if;
    insert into public.audit_log(actor_id, action, target_type, target_id, metadata)
    values (v_actor, 'attendance.manual_checkin', 'attendance', v_attendance_id,
            jsonb_build_object('activity_id', p_activity_id, 'profile_id', p_profile_id,
                               'reason', p_notes));
  end if;
  return query select v_attendance_id, p_profile_id, v_existing;
end;
$$;

-- Helper: current authenticated profile and administrator check.
create or replace function public.kes_current_profile_id()
returns uuid
language sql stable security definer
set search_path = public, auth
as $$
  select p.id from public.profiles p where p.auth_user_id = auth.uid() and p.is_active = true limit 1;
$$;

create or replace function public.kes_is_staff()
returns boolean
language sql stable security definer
set search_path = public, auth
as $$
  select exists (
    select 1 from public.profiles p
    where p.auth_user_id = auth.uid() and p.is_active = true
      and p.role in ('admin','moderator')
  );
$$;

-- Staff QR/manual check-in. The member QR value is random opaque material; only its
-- SHA-256 hash is stored. The unique attendance constraint is the final duplicate guard.
create or replace function public.kes_staff_checkin(
  p_member_token text,
  p_activity_id uuid,
  p_method text default 'qr',
  p_notes text default null
)
returns table(attendance_id uuid, profile_id uuid, was_duplicate boolean)
language plpgsql security definer
set search_path = public, auth, extensions
as $$
declare
  v_profile_id uuid;
  v_attendance_id uuid;
  v_existing boolean := false;
  v_now timestamptz := now();
  v_actor uuid;
  v_reward numeric(20,0);
begin
  v_actor := public.kes_current_profile_id();
  if v_actor is null or not public.kes_is_staff() then
    raise exception 'staff authorization required' using errcode = '42501';
  end if;
  if p_method not in ('qr','manual') then
    raise exception 'invalid check-in method';
  end if;

  select q.profile_id into v_profile_id
  from public.member_qr_credentials q
  join public.profiles p on p.id = q.profile_id and p.is_active = true
  where q.token_hash = encode(digest(p_member_token, 'sha256'), 'hex')
    and q.revoked_at is null and q.expires_at > v_now
  limit 1;
  if v_profile_id is null then
    raise exception 'invalid or expired member QR';
  end if;

  if not exists (
    select 1 from public.activities a
    where a.id = p_activity_id and a.is_published = true
      and (a.attendance_opens_at is null or a.attendance_opens_at <= v_now)
      and (a.attendance_closes_at is null or a.attendance_closes_at >= v_now)
  ) then
    raise exception 'activity is not accepting attendance';
  end if;

  insert into public.attendance(activity_id, profile_id, method, status, validated_by,
                                validated_at, checkin_source, notes)
  values (p_activity_id, v_profile_id, p_method, 'validated', v_actor, v_now,
          case when p_method = 'manual' then 'manual' else 'staff_qr' end, p_notes)
  on conflict (activity_id, profile_id) do nothing
  returning id into v_attendance_id;

  if v_attendance_id is null then
    v_existing := true;
    select a.id into v_attendance_id from public.attendance a
    where a.activity_id = p_activity_id and a.profile_id = v_profile_id;
  else
    select a.reward_kes into v_reward from public.activities a where a.id = p_activity_id;
    if coalesce(v_reward, 0) > 0 then
      insert into public.reward_ledger(profile_id, activity_id, amount_kes, reason, status,
                                       created_by, idempotency_key)
      values (v_profile_id, p_activity_id, v_reward, 'activity_attendance', 'pending_chain',
              v_actor, 'attendance:' || p_activity_id::text || ':' || v_profile_id::text)
      on conflict do nothing;
    end if;
    insert into public.audit_log(actor_id, action, target_type, target_id, metadata)
    values (v_actor, 'attendance.checked_in', 'attendance', v_attendance_id,
            jsonb_build_object('activity_id', p_activity_id, 'profile_id', v_profile_id,
                               'method', p_method));
  end if;

  return query select v_attendance_id, v_profile_id, v_existing;
end;
$$;

revoke all on function public.kes_current_profile_id() from public;
revoke all on function public.kes_is_staff() from public;
revoke all on function public.kes_staff_checkin(text, uuid, text, text) from public;
revoke all on function public.kes_staff_manual_checkin(uuid, uuid, text) from public;
grant execute on function public.kes_current_profile_id() to authenticated;
grant execute on function public.kes_is_staff() to authenticated;
grant execute on function public.kes_staff_checkin(text, uuid, text, text) to authenticated;
grant execute on function public.kes_staff_manual_checkin(uuid, uuid, text) to authenticated;

-- RLS: authenticated users can read their own records; staff can read operational records.
alter table public.member_qr_credentials enable row level security;
alter table public.activity_qr_credentials enable row level security;
alter table public.proposals enable row level security;
alter table public.proposal_votes enable row level security;

-- Remove broad policies if this migration is re-run during development.
drop policy if exists profiles_read_self_or_staff on public.profiles;
create policy profiles_read_self_or_staff on public.profiles for select to authenticated
using (auth_user_id = auth.uid() or public.kes_is_staff());

drop policy if exists activities_read_published_or_staff on public.activities;
create policy activities_read_published_or_staff on public.activities for select to authenticated
using (is_published = true or public.kes_is_staff());

drop policy if exists attendance_read_self_or_staff on public.attendance;
create policy attendance_read_self_or_staff on public.attendance for select to authenticated
using (profile_id = public.kes_current_profile_id() or public.kes_is_staff());

drop policy if exists reward_ledger_read_self_or_staff on public.reward_ledger;
create policy reward_ledger_read_self_or_staff on public.reward_ledger for select to authenticated
using (profile_id = public.kes_current_profile_id() or public.kes_is_staff());

drop policy if exists audit_log_staff_read on public.audit_log;
create policy audit_log_staff_read on public.audit_log for select to authenticated
using (public.kes_is_staff());

drop policy if exists member_qr_self_read on public.member_qr_credentials;
create policy member_qr_self_read on public.member_qr_credentials for select to authenticated
using (profile_id = public.kes_current_profile_id() or public.kes_is_staff());

drop policy if exists activity_qr_staff_read on public.activity_qr_credentials;
create policy activity_qr_staff_read on public.activity_qr_credentials for select to authenticated
using (public.kes_is_staff());

drop policy if exists proposals_read_authenticated on public.proposals;
create policy proposals_read_authenticated on public.proposals for select to authenticated
using (status in ('open','closed') or public.kes_is_staff());

drop policy if exists proposal_votes_read_self_or_staff on public.proposal_votes;
create policy proposal_votes_read_self_or_staff on public.proposal_votes for select to authenticated
using (profile_id = public.kes_current_profile_id() or public.kes_is_staff());

-- No direct client writes to attendance, reward ledger, audit log, or QR credentials.
-- Writes must go through reviewed server-side functions using the service role or RPCs.
