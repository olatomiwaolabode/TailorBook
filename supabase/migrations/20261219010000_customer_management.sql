alter table public.customers
  add column preferred_contact_method text not null default 'whatsapp'
    check (preferred_contact_method in ('whatsapp', 'phone', 'email')),
  add column avatar_path text,
  add constraint customer_avatar_path_scope_check check (
    avatar_path is null
    or left(avatar_path, length(business_id::text || '/' || id::text || '/'))
      = business_id::text || '/' || id::text || '/'
  );

create or replace function public.generate_customer_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_number text;
begin
  if nullif(btrim(new.customer_number), '') is not null then
    return new;
  end if;

  loop
    v_number := 'CUS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (
      select 1
      from public.customers as c
      where c.business_id = new.business_id
        and c.customer_number = v_number
    );
  end loop;

  new.customer_number := v_number;
  return new;
end;
$$;

create trigger customers_generate_customer_number
  before insert on public.customers
  for each row execute function public.generate_customer_number();

create table public.customer_notes (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null,
  created_by uuid not null,
  content text not null check (char_length(btrim(content)) between 1 and 4000),
  created_at timestamptz not null default now(),
  foreign key (business_id, customer_id)
    references public.customers (business_id, id) on delete cascade,
  foreign key (business_id, created_by)
    references public.business_memberships (business_id, user_id)
);

create table public.customer_reminders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null,
  created_by uuid not null,
  reminder_type text not null check (reminder_type in ('fitting', 'follow_up', 'delivery')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  note text check (char_length(note) <= 1000),
  due_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (business_id, customer_id)
    references public.customers (business_id, id) on delete cascade,
  foreign key (business_id, created_by)
    references public.business_memberships (business_id, user_id)
);

create table public.customer_style_entries (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null,
  created_by uuid not null,
  category text not null check (category in ('style', 'fabric', 'colour', 'instruction', 'reference')),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text check (char_length(description) <= 2000),
  image_path text,
  created_at timestamptz not null default now(),
  check (
    image_path is null
    or left(image_path, length(business_id::text || '/' || customer_id::text || '/'))
      = business_id::text || '/' || customer_id::text || '/'
  ),
  foreign key (business_id, customer_id)
    references public.customers (business_id, id) on delete cascade,
  foreign key (business_id, created_by)
    references public.business_memberships (business_id, user_id)
);

create index customer_notes_business_customer_created_idx
  on public.customer_notes (business_id, customer_id, created_at desc);
create index customer_reminders_business_customer_due_idx
  on public.customer_reminders (business_id, customer_id, due_at);
create index customer_style_entries_business_customer_created_idx
  on public.customer_style_entries (business_id, customer_id, created_at desc);
create index customers_business_created_idx
  on public.customers (business_id, created_at desc);
create index customers_business_email_idx
  on public.customers (business_id, email);
create index orders_business_customer_created_idx
  on public.orders (business_id, customer_id, created_at desc);
create index payments_business_customer_paid_idx
  on public.payments (business_id, customer_id, paid_at desc);
create index measurements_business_customer_taken_idx
  on public.measurement_profiles (business_id, customer_id, taken_at desc);
create index activity_business_entity_created_idx
  on public.activity_logs (business_id, entity_type, entity_id, created_at desc);

create or replace function public.seed_measurement_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.measurement_field_definitions (business_id, name, category, sort_order)
  values
    (new.id, 'Neck', 'Upper body', 10),
    (new.id, 'Shoulder', 'Upper body', 20),
    (new.id, 'Chest', 'Upper body', 30),
    (new.id, 'Bust', 'Upper body', 40),
    (new.id, 'Underbust', 'Upper body', 50),
    (new.id, 'Waist', 'Upper body', 60),
    (new.id, 'Sleeve length', 'Upper body', 70),
    (new.id, 'Blouse length', 'Upper body', 80),
    (new.id, 'Shirt length', 'Upper body', 90),
    (new.id, 'Hip', 'Lower body', 10),
    (new.id, 'Thigh', 'Lower body', 20),
    (new.id, 'Knee', 'Lower body', 30),
    (new.id, 'Calf', 'Lower body', 40),
    (new.id, 'Ankle', 'Lower body', 50),
    (new.id, 'Trouser length', 'Lower body', 60),
    (new.id, 'Inseam', 'Lower body', 70),
    (new.id, 'Rise', 'Lower body', 80),
    (new.id, 'Agbada length', 'Traditional clothing', 10),
    (new.id, 'Kaftan length', 'Traditional clothing', 20),
    (new.id, 'Senator wear length', 'Traditional clothing', 30),
    (new.id, 'Buba length', 'Traditional clothing', 40),
    (new.id, 'Iro length', 'Traditional clothing', 50),
    (new.id, 'Wrapper length', 'Traditional clothing', 60),
    (new.id, 'Gown length', 'Traditional clothing', 70),
    (new.id, 'Cap measurement', 'Traditional clothing', 80)
  on conflict (business_id, name) do nothing;
  return new;
end;
$$;

create trigger businesses_seed_measurement_fields
  after insert on public.businesses
  for each row execute function public.seed_measurement_fields();

insert into public.measurement_field_definitions (business_id, name, category, sort_order)
select b.id, fields.name, fields.category, fields.sort_order
from public.businesses as b
cross join (
  values
    ('Neck', 'Upper body', 10),
    ('Shoulder', 'Upper body', 20),
    ('Chest', 'Upper body', 30),
    ('Bust', 'Upper body', 40),
    ('Underbust', 'Upper body', 50),
    ('Waist', 'Upper body', 60),
    ('Sleeve length', 'Upper body', 70),
    ('Blouse length', 'Upper body', 80),
    ('Shirt length', 'Upper body', 90),
    ('Hip', 'Lower body', 10),
    ('Thigh', 'Lower body', 20),
    ('Knee', 'Lower body', 30),
    ('Calf', 'Lower body', 40),
    ('Ankle', 'Lower body', 50),
    ('Trouser length', 'Lower body', 60),
    ('Inseam', 'Lower body', 70),
    ('Rise', 'Lower body', 80),
    ('Agbada length', 'Traditional clothing', 10),
    ('Kaftan length', 'Traditional clothing', 20),
    ('Senator wear length', 'Traditional clothing', 30),
    ('Buba length', 'Traditional clothing', 40),
    ('Iro length', 'Traditional clothing', 50),
    ('Wrapper length', 'Traditional clothing', 60),
    ('Gown length', 'Traditional clothing', 70),
    ('Cap measurement', 'Traditional clothing', 80)
) as fields(name, category, sort_order)
on conflict (business_id, name) do nothing;

create or replace function public.generate_order_number()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_number text;
begin
  if nullif(btrim(new.order_number), '') is not null then
    return new;
  end if;

  loop
    v_number := 'ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
    exit when not exists (
      select 1
      from public.orders as o
      where o.business_id = new.business_id
        and o.order_number = v_number
    );
  end loop;

  new.order_number := v_number;
  return new;
end;
$$;

create trigger orders_generate_order_number
  before insert on public.orders
  for each row execute function public.generate_order_number();

create or replace function public.create_measurement_session(
  p_customer_id uuid,
  p_name text,
  p_garment_type text,
  p_unit text,
  p_notes text,
  p_measurements jsonb
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_business_id uuid;
  v_profile_id uuid;
  v_item jsonb;
  v_field_id uuid;
  v_value numeric;
begin
  select c.business_id into v_business_id
  from public.customers as c
  where c.id = p_customer_id
    and not c.is_archived
    and c.business_id in (select public.current_business_ids());

  if v_business_id is null then
    raise exception 'Customer is not available in your studio.' using errcode = 'P0002';
  end if;
  if p_name is null or char_length(btrim(p_name)) not between 1 and 120 then
    raise exception 'Measurement profile name is invalid.' using errcode = '22023';
  end if;
  if p_unit is null or p_unit not in ('in', 'cm') then
    raise exception 'Measurement unit is invalid.' using errcode = '22023';
  end if;
  if jsonb_typeof(coalesce(p_measurements, '[]'::jsonb)) <> 'array' then
    raise exception 'Measurement values are invalid.' using errcode = '22023';
  end if;
  if jsonb_array_length(coalesce(p_measurements, '[]'::jsonb)) = 0 then
    raise exception 'Enter at least one measurement.' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(coalesce(p_measurements, '[]'::jsonb)) as items(item)
    group by items.item ->> 'fieldId'
    having count(*) > 1
  ) then
    raise exception 'A measurement field may only be entered once.' using errcode = '22023';
  end if;

  insert into public.measurement_profiles (
    business_id, customer_id, name, garment_type, unit, notes, taken_by
  )
  values (
    v_business_id,
    p_customer_id,
    btrim(p_name),
    nullif(btrim(p_garment_type), ''),
    p_unit,
    nullif(btrim(p_notes), ''),
    (select auth.uid())
  )
  returning id into v_profile_id;

  for v_item in select value from jsonb_array_elements(coalesce(p_measurements, '[]'::jsonb))
  loop
    if jsonb_typeof(v_item) <> 'object' then
      raise exception 'Measurement values are invalid.' using errcode = '22023';
    end if;
    v_field_id := nullif(v_item ->> 'fieldId', '')::uuid;
    v_value := nullif(v_item ->> 'value', '')::numeric;
    if v_field_id is null or v_value is null or v_value < 0 or v_value > 99999999.99 then
      raise exception 'Measurement value is outside the allowed range.' using errcode = '22023';
    end if;
    if not exists (
      select 1
      from public.measurement_field_definitions as f
      where f.id = v_field_id and f.business_id = v_business_id
    ) then
      raise exception 'Measurement field is not available in your studio.' using errcode = '23503';
    end if;

    insert into public.measurement_values (business_id, profile_id, field_id, value, unit)
    values (v_business_id, v_profile_id, v_field_id, v_value, p_unit);
  end loop;

  return v_profile_id;
end;
$$;

revoke all on function public.create_measurement_session(uuid, text, text, text, text, jsonb) from public, anon;
grant execute on function public.create_measurement_session(uuid, text, text, text, text, jsonb) to authenticated;

create or replace function public.create_customer_order(
  p_customer_id uuid,
  p_description text,
  p_quantity integer,
  p_unit_price_minor bigint,
  p_expected_delivery_date date,
  p_fabric_description text,
  p_special_instructions text,
  p_deposit_minor bigint,
  p_payment_method text
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_business_id uuid;
  v_order_id uuid;
  v_order_total bigint;
begin
  select c.business_id into v_business_id
  from public.customers as c
  where c.id = p_customer_id
    and not c.is_archived
    and c.business_id in (select public.current_business_ids());

  if v_business_id is null then
    raise exception 'Customer is not available in your studio.' using errcode = 'P0002';
  end if;
  if p_description is null or char_length(btrim(p_description)) not between 1 and 240 then
    raise exception 'Garment description is invalid.' using errcode = '22023';
  end if;
  if p_quantity is null or p_quantity not between 1 and 1000
    or p_unit_price_minor is null or p_unit_price_minor < 0 then
    raise exception 'Order quantity or price is invalid.' using errcode = '22023';
  end if;
  if p_unit_price_minor > 9223372036854775807 / p_quantity then
    raise exception 'Order total is outside the allowed range.' using errcode = '22003';
  end if;
  v_order_total := p_quantity::bigint * p_unit_price_minor;
  if p_deposit_minor is null or p_deposit_minor < 0 or p_deposit_minor > v_order_total then
    raise exception 'Deposit must not exceed the order total.' using errcode = '22023';
  end if;
  if p_deposit_minor > 0 and coalesce(p_payment_method, '') not in ('Bank transfer', 'Cash', 'POS', 'Card', 'Other') then
    raise exception 'Deposit payment method is invalid.' using errcode = '22023';
  end if;

  insert into public.orders (
    business_id,
    customer_id,
    order_number,
    status,
    expected_delivery_date,
    fabric_description,
    special_instructions,
    total_minor
  )
  values (
    v_business_id,
    p_customer_id,
    '',
    'Enquiry',
    p_expected_delivery_date,
    nullif(btrim(p_fabric_description), ''),
    nullif(btrim(p_special_instructions), ''),
    v_order_total
  )
  returning id into v_order_id;

  insert into public.order_items (business_id, order_id, description, quantity, unit_price_minor)
  values (v_business_id, v_order_id, btrim(p_description), p_quantity, p_unit_price_minor);

  insert into public.order_status_history (business_id, order_id, status, changed_by)
  values (v_business_id, v_order_id, 'Enquiry', (select auth.uid()));

  if p_deposit_minor > 0 then
    insert into public.payments (
      business_id, customer_id, order_id, amount_minor, method, status, recorded_by
    )
    values (
      v_business_id, p_customer_id, v_order_id, p_deposit_minor,
      coalesce(nullif(btrim(p_payment_method), ''), 'Other'),
      'Recorded',
      (select auth.uid())
    );
  end if;

  return v_order_id;
end;
$$;

revoke all on function public.create_customer_order(uuid, text, integer, bigint, date, text, text, bigint, text) from public, anon;
grant execute on function public.create_customer_order(uuid, text, integer, bigint, date, text, text, bigint, text) to authenticated;

alter table public.customer_notes enable row level security;
alter table public.customer_reminders enable row level security;
alter table public.customer_style_entries enable row level security;

create policy "members can read customer notes" on public.customer_notes
  for select using (business_id in (select public.current_business_ids()));
create policy "members can add customer notes" on public.customer_notes
  for insert with check (
    business_id in (select public.current_business_ids())
    and created_by = (select auth.uid())
  );

create policy "members can manage customer reminders" on public.customer_reminders
  for all
  using (business_id in (select public.current_business_ids()))
  with check (
    business_id in (select public.current_business_ids())
    and created_by = (select auth.uid())
  );

create policy "members can manage customer style entries" on public.customer_style_entries
  for all
  using (business_id in (select public.current_business_ids()))
  with check (
    business_id in (select public.current_business_ids())
    and created_by = (select auth.uid())
  );

grant select, insert on public.customer_notes to authenticated;
grant select, insert, update, delete on public.customer_reminders to authenticated;
grant select, insert, update, delete on public.customer_style_entries to authenticated;

create or replace function public.log_customer_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activity_logs (business_id, user_id, entity_type, entity_id, action)
  values (
    new.business_id,
    (select auth.uid()),
    'customer',
    new.id,
    case when tg_op = 'INSERT' then 'created' else 'updated' end
  );
  return new;
end;
$$;

create trigger customers_log_activity
  after insert or update on public.customers
  for each row execute function public.log_customer_activity();

create or replace function public.log_customer_note_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activity_logs (business_id, user_id, entity_type, entity_id, action)
  values (new.business_id, new.created_by, 'customer_note', new.customer_id, 'note_added');
  return new;
end;
$$;

create trigger customer_notes_log_activity
  after insert on public.customer_notes
  for each row execute function public.log_customer_note_activity();

create or replace function public.log_customer_related_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.activity_logs (business_id, user_id, entity_type, entity_id, action)
  values (
    new.business_id,
    new.created_by,
    'customer',
    new.customer_id,
    case
      when tg_table_name = 'customer_reminders' then 'reminder_added'
      else 'style_added'
    end
  );
  return new;
end;
$$;

create trigger customer_reminders_log_activity
  after insert on public.customer_reminders
  for each row execute function public.log_customer_related_activity();
create trigger customer_style_entries_log_activity
  after insert on public.customer_style_entries
  for each row execute function public.log_customer_related_activity();

create or replace view public.customer_directory
with (security_invoker = true)
as
with order_summary as (
  select
    o.business_id,
    o.customer_id,
    count(*)::bigint as order_count,
    count(*) filter (
      where lower(o.status) not in ('completed', 'delivered', 'cancelled', 'canceled')
    )::bigint as active_order_count,
    sum(greatest(0, o.total_minor + o.additional_charges_minor - o.discount_minor))::bigint as billed_minor,
    max(o.order_date)::timestamptz as last_order_at,
    max(greatest(o.created_at, o.updated_at)) as last_order_activity_at
  from public.orders as o
  group by o.business_id, o.customer_id
),
payment_summary as (
  select
    p.business_id,
    p.customer_id,
    sum(p.amount_minor) filter (
      where lower(p.status) not in ('void', 'voided', 'cancelled', 'canceled', 'failed')
    )::bigint as paid_minor,
    max(greatest(p.created_at, p.paid_at)) as last_payment_at
  from public.payments as p
  group by p.business_id, p.customer_id
),
measurement_summary as (
  select business_id, customer_id, max(taken_at) as last_measurement_at
  from public.measurement_profiles
  group by business_id, customer_id
),
note_summary as (
  select business_id, customer_id, max(created_at) as last_note_at
  from public.customer_notes
  group by business_id, customer_id
),
event_summary as (
  select business_id, entity_id as customer_id, max(created_at) as last_event_at
  from public.activity_logs
  where entity_type = 'customer'
  group by business_id, entity_id
)
select
  c.id,
  c.business_id,
  c.customer_number,
  c.full_name,
  c.phone,
  c.email,
  c.address,
  c.state,
  c.city,
  c.notes,
  c.avatar_path,
  c.preferred_contact_method,
  c.is_archived,
  c.created_at,
  c.updated_at,
  coalesce(o.order_count, 0)::bigint as order_count,
  coalesce(o.active_order_count, 0)::bigint as active_order_count,
  coalesce(p.paid_minor, 0)::bigint as total_spent_minor,
  greatest(0, coalesce(o.billed_minor, 0) - coalesce(p.paid_minor, 0))::bigint as outstanding_balance_minor,
  o.last_order_at,
  greatest(
    c.created_at,
    c.updated_at,
    coalesce(o.last_order_activity_at, c.created_at),
    coalesce(p.last_payment_at, c.created_at),
    coalesce(m.last_measurement_at, c.created_at),
    coalesce(n.last_note_at, c.created_at),
    coalesce(a.last_event_at, c.created_at)
  ) as last_activity_at
from public.customers as c
left join order_summary as o
  on o.business_id = c.business_id and o.customer_id = c.id
left join payment_summary as p
  on p.business_id = c.business_id and p.customer_id = c.id
left join measurement_summary as m
  on m.business_id = c.business_id and m.customer_id = c.id
left join note_summary as n
  on n.business_id = c.business_id and n.customer_id = c.id
left join event_summary as a
  on a.business_id = c.business_id and a.customer_id = c.id;

grant select on public.customer_directory to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'customer-assets',
  'customer-assets',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "workspace members can read customer assets" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'customer-assets'
    and exists (
      select 1
      from public.customers as c
      where c.business_id::text = (storage.foldername(name))[1]
        and c.id::text = (storage.foldername(name))[2]
        and c.business_id in (select public.current_business_ids())
    )
  );

create policy "workspace members can upload customer assets" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'customer-assets'
    and exists (
      select 1
      from public.customers as c
      where c.business_id::text = (storage.foldername(name))[1]
        and c.id::text = (storage.foldername(name))[2]
        and c.business_id in (select public.current_business_ids())
    )
  );

create policy "workspace members can delete customer assets" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'customer-assets'
    and exists (
      select 1
      from public.customers as c
      where c.business_id::text = (storage.foldername(name))[1]
        and c.id::text = (storage.foldername(name))[2]
        and c.business_id in (select public.current_business_ids())
    )
  );
