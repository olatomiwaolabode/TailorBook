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
