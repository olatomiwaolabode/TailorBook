alter table public.user_profiles
  add column phone text;

alter table public.businesses
  add column onboarding_completed_at timestamptz;

create unique index customers_business_id_id_key
  on public.customers (business_id, id);
create unique index measurement_profiles_business_id_id_key
  on public.measurement_profiles (business_id, id);
create unique index measurement_fields_business_id_id_key
  on public.measurement_field_definitions (business_id, id);
create unique index garment_categories_business_id_id_key
  on public.garment_categories (business_id, id);
create unique index garments_business_id_id_key
  on public.garments (business_id, id);
create unique index roles_business_id_id_key
  on public.roles (business_id, id);
create unique index orders_business_id_id_key
  on public.orders (business_id, id);
create unique index inventory_items_business_id_id_key
  on public.inventory_items (business_id, id);

alter table public.business_memberships
  add constraint business_memberships_business_role_fkey
  foreign key (business_id, role_id)
  references public.roles (business_id, id)
  not valid;

alter table public.measurement_profiles
  add constraint measurement_profiles_business_customer_fkey
  foreign key (business_id, customer_id)
  references public.customers (business_id, id)
  on delete cascade
  not valid;

alter table public.measurement_values
  add constraint measurement_values_business_profile_fkey
  foreign key (business_id, profile_id)
  references public.measurement_profiles (business_id, id)
  on delete cascade
  not valid,
  add constraint measurement_values_business_field_fkey
  foreign key (business_id, field_id)
  references public.measurement_field_definitions (business_id, id)
  not valid;

alter table public.garments
  add constraint garments_business_category_fkey
  foreign key (business_id, category_id)
  references public.garment_categories (business_id, id)
  not valid;

alter table public.orders
  add constraint orders_business_customer_fkey
  foreign key (business_id, customer_id)
  references public.customers (business_id, id)
  not valid;

alter table public.order_items
  add constraint order_items_business_order_fkey
  foreign key (business_id, order_id)
  references public.orders (business_id, id)
  on delete cascade
  not valid,
  add constraint order_items_business_garment_fkey
  foreign key (business_id, garment_id)
  references public.garments (business_id, id)
  not valid,
  add constraint order_items_business_measurement_fkey
  foreign key (business_id, measurement_profile_id)
  references public.measurement_profiles (business_id, id)
  not valid;

alter table public.order_status_history
  add constraint order_status_history_business_order_fkey
  foreign key (business_id, order_id)
  references public.orders (business_id, id)
  on delete cascade
  not valid,
  add constraint order_status_history_business_user_fkey
  foreign key (business_id, changed_by)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.fitting_appointments
  add constraint fittings_business_order_fkey
  foreign key (business_id, order_id)
  references public.orders (business_id, id)
  not valid,
  add constraint fittings_business_customer_fkey
  foreign key (business_id, customer_id)
  references public.customers (business_id, id)
  not valid,
  add constraint fittings_business_assignee_fkey
  foreign key (business_id, assigned_to)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.payments
  add constraint payments_business_customer_fkey
  foreign key (business_id, customer_id)
  references public.customers (business_id, id)
  not valid,
  add constraint payments_business_order_fkey
  foreign key (business_id, order_id)
  references public.orders (business_id, id)
  not valid,
  add constraint payments_business_recorder_fkey
  foreign key (business_id, recorded_by)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.expenses
  add constraint expenses_business_creator_fkey
  foreign key (business_id, created_by)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.inventory_movements
  add constraint inventory_movements_business_item_fkey
  foreign key (business_id, item_id)
  references public.inventory_items (business_id, id)
  on delete cascade
  not valid,
  add constraint inventory_movements_business_creator_fkey
  foreign key (business_id, created_by)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.notifications
  add constraint notifications_business_user_fkey
  foreign key (business_id, user_id)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.activity_logs
  add constraint activity_logs_business_user_fkey
  foreign key (business_id, user_id)
  references public.business_memberships (business_id, user_id)
  not valid;

alter table public.business_memberships
  validate constraint business_memberships_business_role_fkey;
alter table public.measurement_profiles
  validate constraint measurement_profiles_business_customer_fkey;
alter table public.measurement_values
  validate constraint measurement_values_business_profile_fkey,
  validate constraint measurement_values_business_field_fkey;
alter table public.garments
  validate constraint garments_business_category_fkey;
alter table public.orders
  validate constraint orders_business_customer_fkey;
alter table public.order_items
  validate constraint order_items_business_order_fkey,
  validate constraint order_items_business_garment_fkey,
  validate constraint order_items_business_measurement_fkey;
alter table public.order_status_history
  validate constraint order_status_history_business_order_fkey,
  validate constraint order_status_history_business_user_fkey;
alter table public.fitting_appointments
  validate constraint fittings_business_order_fkey,
  validate constraint fittings_business_customer_fkey,
  validate constraint fittings_business_assignee_fkey;
alter table public.payments
  validate constraint payments_business_customer_fkey,
  validate constraint payments_business_order_fkey,
  validate constraint payments_business_recorder_fkey;
alter table public.expenses
  validate constraint expenses_business_creator_fkey;
alter table public.inventory_movements
  validate constraint inventory_movements_business_item_fkey,
  validate constraint inventory_movements_business_creator_fkey;
alter table public.notifications
  validate constraint notifications_business_user_fkey;
alter table public.activity_logs
  validate constraint activity_logs_business_user_fkey;

create or replace function public.current_business_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select bm.business_id
  from public.business_memberships as bm
  where bm.user_id = (select auth.uid())
    and bm.is_active
$$;

create or replace function public.current_owned_business_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select bm.business_id
  from public.business_memberships as bm
  join public.roles as r
    on r.id = bm.role_id
   and r.business_id = bm.business_id
  where bm.user_id = (select auth.uid())
    and bm.is_active
    and r.name = 'Owner'
$$;

revoke all on function public.current_business_ids() from public, anon;
revoke all on function public.current_owned_business_ids() from public, anon;
grant execute on function public.current_business_ids() to authenticated;
grant execute on function public.current_owned_business_ids() to authenticated;

create or replace function public.provision_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_display_name text;
  v_business_name text;
  v_phone text;
  v_business_id uuid;
  v_owner_role_id uuid;
begin
  if exists (
    select 1
    from public.business_memberships as bm
    where bm.user_id = new.id
  ) then
    return new;
  end if;

  v_display_name := left(
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, 'Tailor'), '@', 1)),
    120
  );
  v_business_name := left(
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'business_name'), ''), v_display_name || '''s Studio'),
    120
  );
  v_phone := nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), 32), '');

  insert into public.user_profiles (id, display_name, phone)
  values (new.id, v_display_name, v_phone)
  on conflict (id) do nothing;

  insert into public.businesses (name, owner_name, email, phone)
  values (v_business_name, v_display_name, lower(new.email), v_phone)
  returning id into v_business_id;

  insert into public.roles (business_id, name)
  values (v_business_id, 'Owner')
  returning id into v_owner_role_id;

  insert into public.business_memberships (business_id, user_id, role_id)
  values (v_business_id, new.id, v_owner_role_id);

  return new;
end;
$$;

revoke all on function public.provision_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_provision_workspace on auth.users;
create trigger on_auth_user_created_provision_workspace
  after insert on auth.users
  for each row execute function public.provision_auth_user();

drop policy if exists "members see their businesses" on public.businesses;
create policy "members can read their businesses" on public.businesses
  for select using (id in (select public.current_business_ids()));
create policy "owners can update their businesses" on public.businesses
  for update
  using (id in (select public.current_owned_business_ids()))
  with check (id in (select public.current_owned_business_ids()));

drop policy if exists "business tenant isolation" on public.roles;
create policy "members can read business roles" on public.roles
  for select using (business_id in (select public.current_business_ids()));
create policy "owners can manage business roles" on public.roles
  for all
  using (business_id in (select public.current_owned_business_ids()))
  with check (business_id in (select public.current_owned_business_ids()));

create policy "owners can read business memberships" on public.business_memberships
  for select using (business_id in (select public.current_owned_business_ids()));

drop policy if exists "business tenant isolation" on public.activity_logs;
create policy "members can read business activity" on public.activity_logs
  for select using (business_id in (select public.current_business_ids()));
