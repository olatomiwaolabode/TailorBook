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
