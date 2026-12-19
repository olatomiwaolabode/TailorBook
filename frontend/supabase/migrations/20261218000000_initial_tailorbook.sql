create extension if not exists pgcrypto;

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
  id uuid primary key references auth.users(id) on delete cascade,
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

create index customers_business_name_idx on public.customers (business_id, full_name);
create index customers_business_phone_idx on public.customers (business_id, phone);
create index orders_business_status_idx on public.orders (business_id, status);
create index payments_business_paid_idx on public.payments (business_id, paid_at);
create index activity_business_created_idx on public.activity_logs (business_id, created_at desc);

create or replace function public.current_business_ids()
returns setof uuid language sql stable security definer set search_path = public as $$
  select bm.business_id
  from public.business_memberships bm
  where bm.user_id = auth.uid() and bm.is_active
$$;

alter table public.businesses enable row level security;
alter table public.user_profiles enable row level security;
alter table public.roles enable row level security;
alter table public.business_memberships enable row level security;
alter table public.customers enable row level security;
alter table public.measurement_field_definitions enable row level security;
alter table public.measurement_profiles enable row level security;
alter table public.measurement_values enable row level security;
alter table public.garment_categories enable row level security;
alter table public.garments enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_status_history enable row level security;
alter table public.fitting_appointments enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.notifications enable row level security;
alter table public.activity_logs enable row level security;

create policy "members see own profile" on public.user_profiles
  for all using (id = auth.uid()) with check (id = auth.uid());

create policy "business tenant isolation" on public.customers
  for all using (business_id in (select public.current_business_ids()))
  with check (business_id in (select public.current_business_ids()));

create policy "business tenant isolation" on public.orders
  for all using (business_id in (select public.current_business_ids()))
  with check (business_id in (select public.current_business_ids()));

do $$
declare
  tenant_table text;
begin
  foreach tenant_table in array array[
    'roles',
    'measurement_field_definitions',
    'measurement_profiles',
    'measurement_values',
    'garment_categories',
    'garments',
    'order_items',
    'order_status_history',
    'fitting_appointments',
    'payments',
    'expenses',
    'inventory_items',
    'inventory_movements',
    'notifications',
    'activity_logs'
  ] loop
    execute format(
      'create policy "business tenant isolation" on public.%I
       for all using (business_id in (select public.current_business_ids()))
       with check (business_id in (select public.current_business_ids()))',
      tenant_table
    );
  end loop;
end;
$$;

create policy "members see own memberships" on public.business_memberships
  for select using (user_id = auth.uid());

create policy "members see their businesses" on public.businesses
  for select using (id in (select public.current_business_ids()));
