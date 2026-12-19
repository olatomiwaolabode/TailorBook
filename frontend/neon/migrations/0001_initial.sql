create extension if not exists pgcrypto;

create table public."user" (
  id uuid primary key,
  name text not null,
  email text not null unique,
  "emailVerified" boolean not null default false,
  image text,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null
);

create table public.session (
  id uuid primary key,
  "expiresAt" timestamptz not null,
  token text not null unique,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null,
  "ipAddress" text,
  "userAgent" text,
  "userId" uuid not null references public."user"(id) on delete cascade
);

create table public.account (
  id uuid primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" uuid not null references public."user"(id) on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" timestamptz,
  "refreshTokenExpiresAt" timestamptz,
  scope text,
  password text,
  "createdAt" timestamptz not null,
  "updatedAt" timestamptz not null
);

create table public.verification (
  id uuid primary key,
  identifier text not null,
  value text not null,
  "expiresAt" timestamptz not null,
  "createdAt" timestamptz,
  "updatedAt" timestamptz
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_name text,
  email text,
  phone text,
  address text,
  state text,
  city text,
  category text,
  currency text not null default 'NGN',
  timezone text not null default 'Africa/Lagos',
  measurement_unit text not null default 'in',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_profiles (
  id uuid primary key references public."user"(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  permissions jsonb not null default '{}'::jsonb,
  unique (business_id, name)
);

create table public.business_memberships (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.user_profiles(id) on delete cascade,
  role_id uuid references public.roles(id),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (business_id, user_id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_number text not null,
  full_name text not null,
  phone text,
  alternative_phone text,
  email text,
  gender text,
  date_of_birth date,
  address text,
  state text,
  city text,
  notes text,
  is_archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, customer_number)
);

create table public.measurement_field_definitions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  category text not null,
  sort_order integer not null default 0,
  is_custom boolean not null default false,
  unique (business_id, name)
);

create table public.measurement_profiles (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade,
  name text not null,
  garment_type text,
  unit text not null check (unit in ('in','cm')),
  notes text,
  taken_by uuid references public.user_profiles(id),
  taken_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.measurement_values (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  profile_id uuid not null references public.measurement_profiles(id) on delete cascade,
  field_id uuid not null references public.measurement_field_definitions(id),
  value numeric(10,2) not null,
  unit text not null check (unit in ('in','cm')),
  created_at timestamptz not null default now()
);

create table public.garment_categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  unique (business_id, name)
);

create table public.garments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category_id uuid references public.garment_categories(id),
  name text not null,
  description text,
  base_price_minor bigint not null default 0,
  estimated_duration_days integer,
  is_active boolean not null default true
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id),
  order_number text not null,
  status text not null default 'Enquiry',
  priority text not null default 'Normal',
  order_date date not null default current_date,
  expected_delivery_date date,
  fabric_description text,
  fabric_supplied_by text,
  special_instructions text,
  total_minor bigint not null default 0,
  discount_minor bigint not null default 0,
  additional_charges_minor bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, order_number)
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  garment_id uuid references public.garments(id),
  measurement_profile_id uuid references public.measurement_profiles(id),
  description text,
  quantity integer not null default 1 check (quantity > 0),
  unit_price_minor bigint not null default 0
);

create table public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  order_id uuid not null references public.orders(id) on delete cascade,
  status text not null,
  changed_by uuid references public.user_profiles(id),
  note text,
  created_at timestamptz not null default now()
);

create table public.fitting_appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  order_id uuid references public.orders(id),
  customer_id uuid not null references public.customers(id),
  scheduled_at timestamptz not null,
  fitting_type text not null,
  assigned_to uuid references public.user_profiles(id),
  status text not null default 'Scheduled',
  notes text
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id),
  order_id uuid references public.orders(id),
  amount_minor bigint not null check (amount_minor >= 0),
  method text not null,
  reference text,
  status text not null default 'Recorded',
  paid_at timestamptz not null default now(),
  recorded_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  category text not null,
  description text,
  amount_minor bigint not null check (amount_minor >= 0),
  incurred_at date not null default current_date,
  created_by uuid references public.user_profiles(id)
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  sku text,
  category text not null,
  quantity numeric(12,2) not null default 0,
  unit text not null,
  cost_price_minor bigint not null default 0,
  supplier text,
  minimum_stock numeric(12,2) not null default 0,
  storage_location text,
  unique (business_id, sku)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  item_id uuid not null references public.inventory_items(id) on delete cascade,
  movement_type text not null,
  quantity numeric(12,2) not null,
  reason text,
  created_by uuid references public.user_profiles(id),
  created_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references public.user_profiles(id),
  type text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references public.user_profiles(id),
  entity_type text not null,
  entity_id uuid,
  action text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index customers_business_id_id_key on public.customers (business_id, id);
create unique index measurement_profiles_business_id_id_key on public.measurement_profiles (business_id, id);
create unique index measurement_fields_business_id_id_key on public.measurement_field_definitions (business_id, id);
create unique index garment_categories_business_id_id_key on public.garment_categories (business_id, id);
create unique index garments_business_id_id_key on public.garments (business_id, id);
create unique index roles_business_id_id_key on public.roles (business_id, id);
create unique index orders_business_id_id_key on public.orders (business_id, id);
create unique index inventory_items_business_id_id_key on public.inventory_items (business_id, id);

alter table public.business_memberships
  add constraint business_memberships_business_role_fkey
  foreign key (business_id, role_id) references public.roles (business_id, id);
alter table public.measurement_profiles
  add constraint measurement_profiles_business_customer_fkey
  foreign key (business_id, customer_id) references public.customers (business_id, id) on delete cascade;
alter table public.measurement_values
  add constraint measurement_values_business_profile_fkey
    foreign key (business_id, profile_id) references public.measurement_profiles (business_id, id) on delete cascade,
  add constraint measurement_values_business_field_fkey
    foreign key (business_id, field_id) references public.measurement_field_definitions (business_id, id);
alter table public.garments
  add constraint garments_business_category_fkey
  foreign key (business_id, category_id) references public.garment_categories (business_id, id);
alter table public.orders
  add constraint orders_business_customer_fkey
  foreign key (business_id, customer_id) references public.customers (business_id, id);
alter table public.order_items
  add constraint order_items_business_order_fkey
    foreign key (business_id, order_id) references public.orders (business_id, id) on delete cascade,
  add constraint order_items_business_garment_fkey
    foreign key (business_id, garment_id) references public.garments (business_id, id),
  add constraint order_items_business_measurement_fkey
    foreign key (business_id, measurement_profile_id) references public.measurement_profiles (business_id, id);
alter table public.order_status_history
  add constraint order_status_history_business_order_fkey
    foreign key (business_id, order_id) references public.orders (business_id, id) on delete cascade,
  add constraint order_status_history_business_user_fkey
    foreign key (business_id, changed_by) references public.business_memberships (business_id, user_id);
alter table public.fitting_appointments
  add constraint fittings_business_order_fkey
    foreign key (business_id, order_id) references public.orders (business_id, id),
  add constraint fittings_business_customer_fkey
    foreign key (business_id, customer_id) references public.customers (business_id, id),
  add constraint fittings_business_assignee_fkey
    foreign key (business_id, assigned_to) references public.business_memberships (business_id, user_id);
alter table public.payments
  add constraint payments_business_customer_fkey
    foreign key (business_id, customer_id) references public.customers (business_id, id),
  add constraint payments_business_order_fkey
    foreign key (business_id, order_id) references public.orders (business_id, id),
  add constraint payments_business_recorder_fkey
    foreign key (business_id, recorded_by) references public.business_memberships (business_id, user_id);
alter table public.expenses
  add constraint expenses_business_creator_fkey
  foreign key (business_id, created_by) references public.business_memberships (business_id, user_id);
alter table public.inventory_movements
  add constraint inventory_movements_business_item_fkey
    foreign key (business_id, item_id) references public.inventory_items (business_id, id) on delete cascade,
  add constraint inventory_movements_business_creator_fkey
    foreign key (business_id, created_by) references public.business_memberships (business_id, user_id);
alter table public.notifications
  add constraint notifications_business_user_fkey
  foreign key (business_id, user_id) references public.business_memberships (business_id, user_id);
alter table public.activity_logs
  add constraint activity_business_user_fkey
  foreign key (business_id, user_id) references public.business_memberships (business_id, user_id);

create index customers_business_name_idx on public.customers (business_id, full_name);
create index customers_business_phone_idx on public.customers (business_id, phone);
create index orders_business_status_idx on public.orders (business_id, status);
create index payments_business_paid_idx on public.payments (business_id, paid_at);
create index activity_business_created_idx on public.activity_logs (business_id, created_at desc);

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

alter table public.user_profiles add column if not exists phone text;
alter table public.businesses add column if not exists onboarding_completed_at timestamptz;
alter table public.customers add column if not exists preferred_contact_method text not null default 'whatsapp';
alter table public.customers add column if not exists avatar_path text;

create table if not exists public.customer_notes (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade, created_by uuid not null references public.user_profiles(id),
  content text not null, created_at timestamptz not null default now()
);
create table if not exists public.customer_reminders (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade, created_by uuid not null references public.user_profiles(id),
  reminder_type text not null, title text not null, note text, due_at timestamptz not null, completed_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.customer_style_entries (
  id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete cascade, created_by uuid not null references public.user_profiles(id),
  category text not null, title text not null, description text, image_path text, created_at timestamptz not null default now()
);
create table if not exists public.customer_assets (
  path text primary key, content_type text not null, data bytea not null, created_at timestamptz not null default now()
);

create or replace function public.seed_measurement_fields()
returns trigger
language plpgsql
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

create or replace view public.customer_directory as
with order_summary as (
  select business_id, customer_id, count(*)::bigint order_count,
    count(*) filter (where lower(status) not in ('completed','delivered','cancelled','canceled'))::bigint active_order_count,
    sum(greatest(0,total_minor+additional_charges_minor-discount_minor))::bigint billed_minor,
    max(order_date)::timestamptz last_order_at,
    max(greatest(created_at,updated_at)) last_order_activity_at
  from public.orders group by business_id, customer_id
), payment_summary as (
  select business_id, customer_id,
    sum(amount_minor) filter (where lower(status) not in ('void','voided','cancelled','canceled','failed'))::bigint paid_minor,
    max(greatest(created_at,paid_at)) last_payment_at
  from public.payments group by business_id, customer_id
), measurement_summary as (
  select business_id, customer_id, max(taken_at) last_measurement_at from public.measurement_profiles group by business_id, customer_id
), note_summary as (
  select business_id, customer_id, max(created_at) last_note_at from public.customer_notes group by business_id, customer_id
), event_summary as (
  select business_id, entity_id customer_id, max(created_at) last_event_at from public.activity_logs where entity_type='customer' group by business_id, entity_id
)
select c.id,c.business_id,c.customer_number,c.full_name,c.phone,c.alternative_phone,c.email,c.gender,c.date_of_birth,c.address,c.state,c.city,c.notes,c.preferred_contact_method,c.avatar_path,c.is_archived,c.created_at,c.updated_at,
 coalesce(o.order_count,0)::bigint order_count,
 coalesce(o.active_order_count,0)::bigint active_order_count,
 coalesce(p.paid_minor,0)::bigint total_spent_minor,
 greatest(0,coalesce(o.billed_minor,0)-coalesce(p.paid_minor,0))::bigint outstanding_balance_minor,
 o.last_order_at,
 greatest(c.created_at,c.updated_at,coalesce(o.last_order_activity_at,c.created_at),coalesce(p.last_payment_at,c.created_at),coalesce(m.last_measurement_at,c.created_at),coalesce(n.last_note_at,c.created_at),coalesce(a.last_event_at,c.created_at)) last_activity_at
from public.customers c
left join order_summary o on o.business_id=c.business_id and o.customer_id=c.id
left join payment_summary p on p.business_id=c.business_id and p.customer_id=c.id
left join measurement_summary m on m.business_id=c.business_id and m.customer_id=c.id
left join note_summary n on n.business_id=c.business_id and n.customer_id=c.id
left join event_summary a on a.business_id=c.business_id and a.customer_id=c.id;

create index if not exists customers_business_created_idx on public.customers(business_id,created_at desc);
create index if not exists orders_business_customer_created_idx on public.orders(business_id,customer_id,created_at desc);
create index if not exists payments_business_customer_paid_idx on public.payments(business_id,customer_id,paid_at desc);
create index if not exists customer_notes_business_customer_created_idx on public.customer_notes(business_id,customer_id,created_at desc);
