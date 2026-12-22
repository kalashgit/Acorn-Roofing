-- Acorn Roofing Stage 3: enquiries, private photos, admin access and notification audit.
create extension if not exists pgcrypto with schema extensions;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default (
    'AC-' || to_char(timezone('utc', now()), 'YYMMDD') || '-' ||
    upper(substr(encode(extensions.gen_random_bytes(4), 'hex'), 1, 8))
  ),
  name text not null check (char_length(name) between 2 and 100),
  email text not null check (char_length(email) between 5 and 254),
  phone text not null check (char_length(phone) between 7 and 30),
  address text not null check (char_length(address) between 5 and 240),
  postcode text not null default '' check (char_length(postcode) <= 10),
  property_type text not null,
  issue_zone_id text not null check (issue_zone_id in ('01','02','03','04','05')),
  issue_name text not null,
  urgency text not null,
  message text not null default '' check (char_length(message) <= 3000),
  status text not null default 'NEW' check (status in ('NEW','REVIEWING','CONTACTED','INSPECTION SCHEDULED','QUOTE SENT','COMPLETED','CLOSED')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.enquiry_photos (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  storage_path text not null unique,
  original_name text not null,
  content_type text not null check (content_type in ('image/jpeg','image/png','image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 8388608),
  created_at timestamptz not null default now()
);

create table if not exists public.enquiry_status_history (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  previous_status text,
  new_status text not null,
  changed_by uuid references auth.users(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.notification_records (
  id uuid primary key default gen_random_uuid(),
  enquiry_id uuid not null references public.enquiries(id) on delete cascade,
  channel text not null default 'email' check (channel in ('email')),
  provider text not null default 'resend',
  recipient text,
  status text not null check (status in ('sent','failed','not_configured')),
  provider_message_id text,
  error_message text,
  created_at timestamptz not null default now()
);

create table if not exists public.enquiry_rate_limits (
  fingerprint text primary key,
  window_started_at timestamptz not null,
  request_count integer not null default 1,
  updated_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

create or replace function public.consume_enquiry_rate_limit(p_fingerprint text)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_row public.enquiry_rate_limits%rowtype;
begin
  insert into public.enquiry_rate_limits (fingerprint, window_started_at, request_count)
  values (p_fingerprint, now(), 1)
  on conflict (fingerprint) do nothing;

  select * into current_row
  from public.enquiry_rate_limits
  where fingerprint = p_fingerprint
  for update;

  if current_row.window_started_at < now() - interval '15 minutes' then
    update public.enquiry_rate_limits
    set window_started_at = now(), request_count = 1, updated_at = now()
    where fingerprint = p_fingerprint;
    return true;
  end if;

  if current_row.request_count >= 5 then
    return false;
  end if;

  update public.enquiry_rate_limits
  set request_count = request_count + 1, updated_at = now()
  where fingerprint = p_fingerprint;
  return true;
end;
$$;

revoke all on function public.consume_enquiry_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_enquiry_rate_limit(text) to service_role;

alter table public.profiles enable row level security;
alter table public.enquiries enable row level security;
alter table public.enquiry_photos enable row level security;
alter table public.enquiry_status_history enable row level security;
alter table public.notification_records enable row level security;
alter table public.enquiry_rate_limits enable row level security;

drop policy if exists "Admins can read profiles" on public.profiles;
create policy "Admins can read profiles" on public.profiles
  for select to authenticated using (public.is_admin());
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles
  for select to authenticated using (id = (select auth.uid()));

drop policy if exists "Admins can read enquiries" on public.enquiries;
create policy "Admins can read enquiries" on public.enquiries
  for select to authenticated using (public.is_admin());
drop policy if exists "Admins can update enquiries" on public.enquiries;
create policy "Admins can update enquiries" on public.enquiries
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins can read enquiry photos" on public.enquiry_photos;
create policy "Admins can read enquiry photos" on public.enquiry_photos
  for select to authenticated using (public.is_admin());
drop policy if exists "Admins can read status history" on public.enquiry_status_history;
create policy "Admins can read status history" on public.enquiry_status_history
  for select to authenticated using (public.is_admin());
drop policy if exists "Admins can add status history" on public.enquiry_status_history;
create policy "Admins can add status history" on public.enquiry_status_history
  for insert to authenticated with check (public.is_admin());
drop policy if exists "Admins can read notification records" on public.notification_records;
create policy "Admins can read notification records" on public.notification_records
  for select to authenticated using (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('enquiry-photos', 'enquiry-photos', false, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = 8388608, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins can read private enquiry photos" on storage.objects;
create policy "Admins can read private enquiry photos" on storage.objects
  for select to authenticated
  using (bucket_id = 'enquiry-photos' and public.is_admin());

-- The Edge Function uses the service role. No anonymous direct table writes or public bucket access are granted.
