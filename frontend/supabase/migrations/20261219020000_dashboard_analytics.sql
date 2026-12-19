create index if not exists orders_business_delivery_date_idx
  on public.orders (business_id, expected_delivery_date)
  where expected_delivery_date is not null;

create index if not exists orders_business_created_at_idx
  on public.orders (business_id, created_at desc);

create index if not exists payments_business_status_paid_at_idx
  on public.payments (business_id, status, paid_at desc);

create index if not exists payments_business_created_at_idx
  on public.payments (business_id, created_at desc);

create index if not exists measurement_profiles_business_created_at_idx
  on public.measurement_profiles (business_id, created_at desc);

create index if not exists order_status_history_business_created_at_idx
  on public.order_status_history (business_id, created_at desc);

create index if not exists activity_logs_business_type_created_at_idx
  on public.activity_logs (business_id, entity_type, created_at desc);

create or replace function public.get_dashboard_snapshot(p_period text default 'month')
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_business_id uuid;
  v_business_count bigint;
  v_business_name text;
  v_user_name text;
  v_timezone text;
  v_today date;
  v_local_now timestamp without time zone;
  v_bucket_unit text;
  v_bucket_interval interval;
  v_bucket_start timestamp without time zone;
  v_customer_count bigint;
  v_active_order_count bigint;
  v_completed_order_count bigint;
  v_overdue_order_count bigint;
  v_order_value_minor numeric;
  v_revenue_minor numeric;
  v_outstanding_minor numeric;
  v_revenue jsonb;
  v_recent_customers jsonb;
  v_recent_orders jsonb;
  v_upcoming_deliveries jsonb;
  v_overdue_orders jsonb;
  v_recent_activity jsonb;
  v_orders_by_status jsonb;
begin
  if auth.uid() is null then
    raise exception 'Authentication is required.' using errcode = '28000';
  end if;
  if p_period is null or p_period not in ('day', 'week', 'month', 'year') then
    raise exception 'Revenue period is invalid.' using errcode = '22023';
  end if;

  select count(*), min(ids.business_id)
    into v_business_count, v_business_id
  from public.current_business_ids() as ids(business_id);

  if v_business_count <> 1 or v_business_id is null then
    raise exception 'An active studio workspace is required.' using errcode = 'P0002';
  end if;

  select
    b.name,
    b.timezone,
    coalesce(nullif(btrim(up.display_name), ''), 'Studio owner')
  into v_business_name, v_timezone, v_user_name
  from public.businesses as b
  left join public.user_profiles as up
    on up.id = (select auth.uid())
  where b.id = v_business_id;

  if v_business_name is null or v_timezone is null then
    raise exception 'Studio settings are unavailable.' using errcode = 'P0002';
  end if;

  v_local_now := now() at time zone v_timezone;
  v_today := v_local_now::date;
  v_bucket_unit := p_period;

  if p_period = 'day' then
    v_bucket_interval := interval '1 day';
    v_bucket_start := date_trunc('day', v_local_now) - interval '13 days';
  elsif p_period = 'week' then
    v_bucket_interval := interval '1 week';
    v_bucket_start := date_trunc('week', v_local_now) - interval '11 weeks';
  elsif p_period = 'month' then
    v_bucket_interval := interval '1 month';
    v_bucket_start := date_trunc('month', v_local_now) - interval '11 months';
  else
    v_bucket_interval := interval '1 year';
    v_bucket_start := date_trunc('year', v_local_now) - interval '4 years';
  end if;

  select count(*)
  into v_customer_count
  from public.customers as c
  where c.business_id = v_business_id
    and not c.is_archived;

  select
    count(*) filter (
      where lower(btrim(o.status)) not in ('completed', 'delivered', 'cancelled', 'canceled')
    ),
    count(*) filter (
      where lower(btrim(o.status)) in ('completed', 'delivered')
    ),
    count(*) filter (
      where o.expected_delivery_date < v_today
        and lower(btrim(o.status)) not in ('completed', 'delivered', 'cancelled', 'canceled')
    ),
    coalesce(sum(greatest(
      0::numeric,
      o.total_minor::numeric + o.additional_charges_minor::numeric - o.discount_minor::numeric
    )), 0)
  into
    v_active_order_count,
    v_completed_order_count,
    v_overdue_order_count,
    v_order_value_minor
  from public.orders as o
  join public.customers as c
    on c.business_id = o.business_id
    and c.id = o.customer_id
  where o.business_id = v_business_id
    and not c.is_archived;

  select coalesce(sum(p.amount_minor::numeric), 0)
  into v_revenue_minor
  from public.payments as p
  where p.business_id = v_business_id
    and p.paid_at <= now()
    and lower(btrim(p.status)) in ('recorded', 'paid', 'completed', 'succeeded', 'success', 'settled');

  with customer_billed as (
    select
      c.id as customer_id,
      coalesce(sum(greatest(
        0::numeric,
        o.total_minor::numeric + o.additional_charges_minor::numeric - o.discount_minor::numeric
      )), 0) as billed_minor
    from public.customers as c
    left join public.orders as o
      on o.business_id = c.business_id
      and o.customer_id = c.id
    where c.business_id = v_business_id
      and not c.is_archived
    group by c.id
  ),
  customer_paid as (
    select p.customer_id, sum(p.amount_minor::numeric) as paid_minor
    from public.payments as p
    where p.business_id = v_business_id
      and p.paid_at <= now()
      and lower(btrim(p.status)) in ('recorded', 'paid', 'completed', 'succeeded', 'success', 'settled')
    group by p.customer_id
  )
  select coalesce(sum(greatest(0::numeric, b.billed_minor - coalesce(p.paid_minor, 0))), 0)
  into v_outstanding_minor
  from customer_billed as b
  left join customer_paid as p on p.customer_id = b.customer_id;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'bucketAt', buckets.bucket_at,
        'amountMinor', coalesce(payments.amount_minor, 0)::text
      )
      order by buckets.bucket_start
    ),
    '[]'::jsonb
  )
  into v_revenue
  from (
    select generated.bucket_start, generated.bucket_start at time zone v_timezone as bucket_at
    from generate_series(
      v_bucket_start,
      date_trunc(v_bucket_unit, v_local_now),
      v_bucket_interval
    ) as generated(bucket_start)
  ) as buckets
  left join lateral (
    select sum(p.amount_minor::numeric) as amount_minor
    from public.payments as p
    where p.business_id = v_business_id
      and p.paid_at <= now()
      and p.paid_at >= (buckets.bucket_start at time zone v_timezone)
      and p.paid_at < ((buckets.bucket_start + v_bucket_interval) at time zone v_timezone)
      and lower(btrim(p.status)) in ('recorded', 'paid', 'completed', 'succeeded', 'success', 'settled')
  ) as payments on true;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', recent.id,
        'name', recent.full_name,
        'number', recent.customer_number,
        'createdAt', recent.created_at
      )
      order by recent.created_at desc
    ),
    '[]'::jsonb
  )
  into v_recent_customers
  from (
    select c.id, c.full_name, c.customer_number, c.created_at
    from public.customers as c
    where c.business_id = v_business_id
      and not c.is_archived
    order by c.created_at desc, c.id
    limit 5
  ) as recent;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', recent.id,
        'number', recent.order_number,
        'status', recent.status,
        'customerId', recent.customer_id,
        'customerName', recent.customer_name,
        'expectedDeliveryDate', recent.expected_delivery_date,
        'description', recent.description,
        'totalMinor', recent.total_minor::text,
        'createdAt', recent.created_at
      )
      order by recent.created_at desc
    ),
    '[]'::jsonb
  )
  into v_recent_orders
  from (
    select
      o.id,
      o.order_number,
      o.status,
      o.customer_id,
      c.full_name as customer_name,
      o.expected_delivery_date,
      coalesce(
        (
          select string_agg(nullif(btrim(oi.description), ''), ', ' order by oi.id)
          from public.order_items as oi
          where oi.business_id = o.business_id
            and oi.order_id = o.id
        ),
        nullif(btrim(o.fabric_description), ''),
        'Custom garment'
      ) as description,
      greatest(
        0::numeric,
        o.total_minor::numeric + o.additional_charges_minor::numeric - o.discount_minor::numeric
      ) as total_minor,
      o.created_at
    from public.orders as o
    join public.customers as c
      on c.business_id = o.business_id
      and c.id = o.customer_id
    where o.business_id = v_business_id
      and not c.is_archived
    order by o.created_at desc, o.id
    limit 5
  ) as recent;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', deliveries.id,
        'number', deliveries.order_number,
        'status', deliveries.status,
        'customerId', deliveries.customer_id,
        'customerName', deliveries.customer_name,
        'expectedDeliveryDate', deliveries.expected_delivery_date,
        'description', deliveries.description,
        'totalMinor', deliveries.total_minor::text,
        'createdAt', deliveries.created_at
      )
      order by deliveries.expected_delivery_date, deliveries.order_number
    ),
    '[]'::jsonb
  )
  into v_upcoming_deliveries
  from (
    select
      o.id,
      o.order_number,
      o.status,
      o.customer_id,
      c.full_name as customer_name,
      o.expected_delivery_date,
      coalesce(
        (
          select string_agg(nullif(btrim(oi.description), ''), ', ' order by oi.id)
          from public.order_items as oi
          where oi.business_id = o.business_id
            and oi.order_id = o.id
        ),
        nullif(btrim(o.fabric_description), ''),
        'Custom garment'
      ) as description,
      greatest(
        0::numeric,
        o.total_minor::numeric + o.additional_charges_minor::numeric - o.discount_minor::numeric
      ) as total_minor,
      o.created_at
    from public.orders as o
    join public.customers as c
      on c.business_id = o.business_id
      and c.id = o.customer_id
    where o.business_id = v_business_id
      and o.expected_delivery_date between v_today and v_today + 30
      and not c.is_archived
      and lower(btrim(o.status)) not in ('completed', 'delivered', 'cancelled', 'canceled')
    order by o.expected_delivery_date, o.order_number
    limit 5
  ) as deliveries;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', overdue.id,
        'number', overdue.order_number,
        'status', overdue.status,
        'customerId', overdue.customer_id,
        'customerName', overdue.customer_name,
        'expectedDeliveryDate', overdue.expected_delivery_date,
        'description', overdue.description,
        'totalMinor', overdue.total_minor::text,
        'createdAt', overdue.created_at
      )
      order by overdue.expected_delivery_date, overdue.order_number
    ),
    '[]'::jsonb
  )
  into v_overdue_orders
  from (
    select
      o.id,
      o.order_number,
      o.status,
      o.customer_id,
      c.full_name as customer_name,
      o.expected_delivery_date,
      coalesce(
        (
          select string_agg(nullif(btrim(oi.description), ''), ', ' order by oi.id)
          from public.order_items as oi
          where oi.business_id = o.business_id
            and oi.order_id = o.id
        ),
        nullif(btrim(o.fabric_description), ''),
        'Custom garment'
      ) as description,
      greatest(
        0::numeric,
        o.total_minor::numeric + o.additional_charges_minor::numeric - o.discount_minor::numeric
      ) as total_minor,
      o.created_at
    from public.orders as o
    join public.customers as c
      on c.business_id = o.business_id
      and c.id = o.customer_id
    where o.business_id = v_business_id
      and o.expected_delivery_date < v_today
      and not c.is_archived
      and lower(btrim(o.status)) not in ('completed', 'delivered', 'cancelled', 'canceled')
    order by o.expected_delivery_date, o.order_number
    limit 5
  ) as overdue;

  select coalesce(
    jsonb_agg(
      jsonb_build_object('status', status_counts.status, 'count', status_counts.order_count)
      order by status_counts.order_count desc, status_counts.status
    ),
    '[]'::jsonb
  )
  into v_orders_by_status
  from (
    select o.status, count(*) as order_count
    from public.orders as o
    join public.customers as c
      on c.business_id = o.business_id
      and c.id = o.customer_id
    where o.business_id = v_business_id
      and not c.is_archived
    group by o.status
  ) as status_counts;

  with events as (
    (
    select
      'activity-' || activity.id::text as id,
      activity.created_at as occurred_at,
      case
        when activity.action = 'created' then 'customer'
        when activity.action = 'note_added' then 'note'
        when activity.action = 'reminder_added' then 'reminder'
        when activity.action = 'style_added' then 'style'
        else 'customer'
      end as kind,
      case
        when activity.action = 'created' then 'Customer added'
        when activity.action = 'updated' then 'Customer details updated'
        when activity.action = 'note_added' then 'Customer note added'
        when activity.action = 'reminder_added' then 'Customer reminder added'
        when activity.action = 'style_added' then 'Style reference saved'
        else 'Customer activity'
      end as title,
      null::text as detail,
      activity.entity_id as customer_id,
      customer.full_name as customer_name,
      null::uuid as order_id,
      null::text as order_number,
      null::text as amount_minor
    from public.activity_logs as activity
    left join public.customers as customer
      on customer.business_id = activity.business_id
      and customer.id = activity.entity_id
    where activity.business_id = v_business_id
      and activity.entity_type in ('customer', 'customer_note')
    order by activity.created_at desc, activity.id desc
    limit 8
    )

    union all

    (
    select
      'order-' || o.id::text,
      o.created_at,
      'order',
      'Order created',
      nullif(btrim(o.status), ''),
      o.customer_id,
      c.full_name,
      o.id,
      o.order_number,
      null::text
    from public.orders as o
    join public.customers as c
      on c.business_id = o.business_id
      and c.id = o.customer_id
    where o.business_id = v_business_id
    order by o.created_at desc, o.id desc
    limit 8
    )

    union all

    (
    select
      'status-' || history.id::text,
      history.created_at,
      'order',
      'Order status updated',
      o.order_number || ' · ' || history.status,
      o.customer_id,
      c.full_name,
      o.id,
      o.order_number,
      null::text
    from public.order_status_history as history
    join public.orders as o
      on o.business_id = history.business_id
      and o.id = history.order_id
    join public.customers as c
      on c.business_id = o.business_id
      and c.id = o.customer_id
    where history.business_id = v_business_id
      and lower(btrim(history.status)) <> 'enquiry'
    order by history.created_at desc, history.id desc
    limit 8
    )

    union all

    (
    select
      'payment-' || payment.id::text,
      payment.created_at,
      'payment',
      'Payment recorded',
      payment.method,
      payment.customer_id,
      c.full_name,
      payment.order_id,
      o.order_number,
      payment.amount_minor::text
    from public.payments as payment
    join public.customers as c
      on c.business_id = payment.business_id
      and c.id = payment.customer_id
    left join public.orders as o
      on o.business_id = payment.business_id
      and o.id = payment.order_id
    where payment.business_id = v_business_id
    order by payment.created_at desc, payment.id desc
    limit 8
    )

    union all

    (
    select
      'measurement-' || profile.id::text,
      profile.created_at,
      'measurement',
      'Measurements recorded',
      concat_ws(' · ', nullif(btrim(profile.name), ''), nullif(btrim(profile.garment_type), '')),
      profile.customer_id,
      c.full_name,
      null::uuid,
      null::text,
      null::text
    from public.measurement_profiles as profile
    join public.customers as c
      on c.business_id = profile.business_id
      and c.id = profile.customer_id
    where profile.business_id = v_business_id
    order by profile.created_at desc, profile.id desc
    limit 8
    )
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', events.id,
        'kind', events.kind,
        'title', events.title,
        'detail', events.detail,
        'customerId', events.customer_id,
        'customerName', events.customer_name,
        'orderId', events.order_id,
        'orderNumber', events.order_number,
        'amountMinor', events.amount_minor,
        'occurredAt', events.occurred_at
      )
      order by events.occurred_at desc, events.id
    ),
    '[]'::jsonb
  )
  into v_recent_activity
  from (
    select *
    from events
    order by occurred_at desc, id
    limit 8
  ) as events;

  return jsonb_build_object(
    'userName', v_user_name,
    'businessName', v_business_name,
    'timezone', v_timezone,
    'today', v_today,
    'metrics', jsonb_build_object(
      'customerCount', v_customer_count,
      'activeOrderCount', v_active_order_count,
      'completedOrderCount', v_completed_order_count,
      'overdueOrderCount', v_overdue_order_count,
      'orderValueMinor', v_order_value_minor::text,
      'revenueMinor', v_revenue_minor::text,
      'outstandingMinor', v_outstanding_minor::text
    ),
    'revenue', v_revenue,
    'recentCustomers', v_recent_customers,
    'recentOrders', v_recent_orders,
    'upcomingDeliveries', v_upcoming_deliveries,
    'overdueOrders', v_overdue_orders,
    'recentActivity', v_recent_activity,
    'ordersByStatus', v_orders_by_status
  );
end;
$$;

revoke all on function public.get_dashboard_snapshot(text) from public, anon;
grant execute on function public.get_dashboard_snapshot(text) to authenticated;
