import { z } from "zod";

const minorUnits = z.string().regex(/^\d+$/);
const dashboardOrderSchema = z.object({
  id: z.uuid(),
  number: z.string(),
  status: z.string(),
  customerId: z.uuid(),
  customerName: z.string(),
  expectedDeliveryDate: z.iso.date().nullable(),
  description: z.string(),
  totalMinor: minorUnits,
  createdAt: z.iso.datetime({ offset: true }),
});

export const dashboardSnapshotSchema = z.object({
  userName: z.string(),
  businessName: z.string(),
  timezone: z.string().min(1),
  today: z.iso.date(),
  metrics: z.object({
    customerCount: z.number().int().nonnegative(),
    activeOrderCount: z.number().int().nonnegative(),
    completedOrderCount: z.number().int().nonnegative(),
    overdueOrderCount: z.number().int().nonnegative(),
    orderValueMinor: minorUnits,
    revenueMinor: minorUnits,
    outstandingMinor: minorUnits,
  }),
  revenue: z.array(z.object({
    bucketAt: z.iso.datetime({ offset: true }),
    amountMinor: minorUnits,
  })),
  recentCustomers: z.array(z.object({
    id: z.uuid(),
    name: z.string(),
    number: z.string(),
    createdAt: z.iso.datetime({ offset: true }),
  })),
  recentOrders: z.array(dashboardOrderSchema),
  upcomingDeliveries: z.array(dashboardOrderSchema),
  overdueOrders: z.array(dashboardOrderSchema),
  recentActivity: z.array(z.object({
    id: z.string(),
    kind: z.enum(["customer", "note", "reminder", "style", "order", "payment", "measurement"]),
    title: z.string(),
    detail: z.string().nullable(),
    customerId: z.uuid().nullable(),
    customerName: z.string().nullable(),
    orderId: z.uuid().nullable(),
    orderNumber: z.string().nullable(),
    amountMinor: minorUnits.nullable(),
    occurredAt: z.iso.datetime({ offset: true }),
  })),
  ordersByStatus: z.array(z.object({
    status: z.string(),
    count: z.number().int().nonnegative(),
  })),
});

export type DashboardSnapshot = z.infer<typeof dashboardSnapshotSchema>;

export const dashboardPeriods = ["day", "week", "month", "year"] as const;
export type DashboardPeriod = (typeof dashboardPeriods)[number];

function isDashboardPeriod(value: string): value is DashboardPeriod {
  return dashboardPeriods.some((period) => period === value);
}

export function normalizeDashboardPeriod(value: string | string[] | undefined): DashboardPeriod {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === "string" && isDashboardPeriod(candidate) ? candidate : "month";
}
