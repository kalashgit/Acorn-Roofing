-- Stage 4: audit trigger, admin status history writes and indexes.
create index if not exists enquiries_created_at_idx on public.enquiries (created_at desc);
create index if not exists enquiries_status_created_at_idx on public.enquiries (status, created_at desc);
create index if not exists enquiry_photos_enquiry_id_idx on public.enquiry_photos (enquiry_id);
create index if not exists notification_records_enquiry_id_created_at_idx on public.notification_records (enquiry_id, created_at desc);
create index if not exists enquiry_status_history_enquiry_id_created_at_idx on public.enquiry_status_history (enquiry_id, created_at desc);

create or replace function public.set_enquiry_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists enquiries_set_updated_at on public.enquiries;
create trigger enquiries_set_updated_at
before update on public.enquiries
for each row execute function public.set_enquiry_updated_at();

drop policy if exists "Admins can add notification records" on public.notification_records;
create policy "Admins can add notification records" on public.notification_records
  for insert to authenticated with check (public.is_admin());

-- The dashboard can read and update enquiries only after the profile role is admin.
-- Photo access remains private and is issued as short-lived signed URLs after the same admin check.
