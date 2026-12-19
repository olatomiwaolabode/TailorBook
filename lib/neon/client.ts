import "server-only";
import { Pool } from "@neondatabase/serverless";

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) throw new Error("Set DATABASE_URL to your Neon PostgreSQL connection string.");

export const neonPool = new Pool({ connectionString: databaseUrl });

type QueryResult = { data: any; count: number | null; error: { code: string; message: string; name?: string } | null };

const safeIdentifier = (value: string) => {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(value)) throw new Error(`Invalid SQL identifier: ${value}`);
  return `"${value}"`;
};

class QueryBuilder {
  private action: "select" | "insert" | "update" | "delete" = "select";
  private selected = "*";
  private values: Record<string, unknown> | Record<string, unknown>[] | null = null;
  private filters: Array<{ column: string; operator: string; value: unknown }> = [];
  private orders: Array<{ column: string; ascending: boolean }> = [];
  private rangeLimit: number | null = null;
  private countExact = false;
  private headOnly = false;
  private rangeOffset: number | null = null;

  constructor(private table: string) {}

  select(columns = "*", options?: { count?: "exact"; head?: boolean }) {
    if (this.action === "select") this.selected = columns;
    this.countExact = options?.count === "exact";
    this.headOnly = options?.head === true;
    return this;
  }

  insert(values: Record<string, unknown> | Record<string, unknown>[]) {
    this.action = "insert";
    this.values = values;
    return this;
  }

  update(values: Record<string, unknown>) {
    this.action = "update";
    this.values = values;
    return this;
  }

  delete() {
    this.action = "delete";
    return this;
  }

  eq(column: string, value: unknown) { this.filters.push({ column, operator: "=", value }); return this; }
  neq(column: string, value: unknown) { this.filters.push({ column, operator: "<>", value }); return this; }
  gt(column: string, value: unknown) { this.filters.push({ column, operator: ">", value }); return this; }
  gte(column: string, value: unknown) { this.filters.push({ column, operator: ">=", value }); return this; }
  lt(column: string, value: unknown) { this.filters.push({ column, operator: "<", value }); return this; }
  lte(column: string, value: unknown) { this.filters.push({ column, operator: "<=", value }); return this; }
  in(column: string, values: unknown[]) { this.filters.push({ column, operator: "IN", value: values }); return this; }
  ilike(column: string, value: unknown) { this.filters.push({ column, operator: "ILIKE", value }); return this; }
  is(column: string, value: unknown) { this.filters.push({ column, operator: value === null ? "IS" : "=", value }); return this; }
  or(expression: string) {
    const parts = expression.split(",");
    for (const part of parts) {
      const match = /^([^\.]+)\.(ilike|eq)\.(.+)$/.exec(part);
      if (!match) continue;
      const value = match[3].replace(/^%|%$/g, "");
      this.filters.push({ column: match[1], operator: match[2] === "ilike" ? "ILIKE" : "=", value: match[2] === "ilike" ? `%${value}%` : value });
    }
    return this;
  }
  order(column: string, options?: { ascending?: boolean }) {
    this.orders.push({ column, ascending: options?.ascending !== false });
    return this;
  }
  limit(value: number) { this.rangeLimit = value; return this; }
  range(start: number, end: number) {
    this.rangeOffset = start;
    this.rangeLimit = end - start + 1;
    return this;
  }

  private buildWhere(parameters: unknown[]) {
    if (!this.filters.length) return { sql: "", parameters };
    const clauses: string[] = [];
    for (const filter of this.filters) {
      if (filter.operator === "IN") {
        const values = filter.value as unknown[];
        const placeholders = values.map((value) => { parameters.push(value); return `$${parameters.length}`; });
        clauses.push(`${safeIdentifier(filter.column)} IN (${placeholders.join(", ")})`);
      } else if (filter.value === null) {
        clauses.push(`${safeIdentifier(filter.column)} ${filter.operator === "=" ? "IS" : "IS NOT"} NULL`);
      } else if (filter.operator === "ILIKE") {
        parameters.push(filter.value);
        clauses.push(`${safeIdentifier(filter.column)} ILIKE $${parameters.length}`);
      } else {
        parameters.push(filter.value);
        clauses.push(`${safeIdentifier(filter.column)} ${filter.operator} $${parameters.length}`);
      }
    }
    return { sql: ` WHERE ${clauses.join(" AND ")}`, parameters };
  }

  async execute(): Promise<QueryResult> {
    try {
      const table = safeIdentifier(this.table);
      let parameters: unknown[] = [];
      if (this.action === "insert") {
        const rows = Array.isArray(this.values) ? this.values : [this.values];
        if (!rows.length) return { data: null, count: null, error: null };
        const firstRow = rows[0];
        if (!firstRow) return { data: null, count: null, error: null };
        const keys = Object.keys(firstRow);
        const placeholders: string[] = [];
        (rows as Record<string, unknown>[]).forEach((row) => {
          const rowPlaceholders = keys.map((key) => {
            parameters.push(row[key] === undefined ? null : row[key]);
            return `$${parameters.length}`;
          });
          placeholders.push(`(${rowPlaceholders.join(", ")})`);
        });
        const sql = `INSERT INTO ${table} (${keys.map(safeIdentifier).join(", ")}) VALUES ${placeholders.join(", ")} RETURNING *`;
        const result = await neonPool.query(sql, parameters);
        return { data: Array.isArray(this.values) ? result.rows : (result.rows[0] ?? null), count: result.rowCount, error: null };
      }
      if (this.action === "update") {
        const values = this.values as Record<string, unknown>;
        const assignments = Object.entries(values).map(([key, value]) => {
          parameters.push(value);
          return `${safeIdentifier(key)} = $${parameters.length}`;
        });
        const where = this.buildWhere(parameters);
        const result = await neonPool.query(`UPDATE ${table} SET ${assignments.join(", ")}${where.sql} RETURNING *`, where.parameters);
        return { data: result.rows, count: result.rowCount, error: null };
      }
      if (this.action === "delete") {
        const where = this.buildWhere(parameters);
        const result = await neonPool.query(`DELETE FROM ${table}${where.sql} RETURNING *`, where.parameters);
        return { data: result.rows, count: result.rowCount, error: null };
      }

      const where = this.buildWhere(parameters);
      let sql = `SELECT ${this.selected} FROM ${table}${where.sql}`;
      if (this.orders.length) {
        sql += ` ORDER BY ${this.orders.map((order) => `${safeIdentifier(order.column)} ${order.ascending ? "ASC" : "DESC"}`).join(", ")}`;
      }
      if (this.rangeLimit !== null) {
        parameters.push(this.rangeLimit);
        sql += ` LIMIT $${parameters.length}`;
      }
      if (this.rangeOffset !== null) {
        parameters.push(this.rangeOffset);
        sql += ` OFFSET $${parameters.length}`;
      }
      if (this.headOnly) sql = `SELECT 1 FROM ${table}${where.sql} LIMIT 1`;

      const result = await neonPool.query(sql, parameters);
      let count: number | null = null;
      if (this.countExact) {
        const countSql = `SELECT count(*)::int AS count FROM ${table}${where.sql}`;
        const countResult = await neonPool.query(countSql, where.parameters);
        count = countResult.rows[0]?.count ?? null;
      }
      return { data: result.rows, count, error: null };
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Database query failed";
      return { data: null, count: null, error: { code: "NEON_QUERY_ERROR", message, name: "NeonQueryError" } };
    }
  }

  then<TResult1 = QueryResult, TResult2 = never>(
    onfulfilled?: ((value: QueryResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ) {
    return this.execute().then(onfulfilled, onrejected);
  }

  async maybeSingle() {
    const result = await this.execute();
    return { ...result, data: result.error ? null : (result.data?.[0] ?? null) };
  }
  async single() {
    const result = await this.execute();
    if (result.error) return { ...result, data: null };
    const rows = Array.isArray(result.data) ? result.data : result.data === null ? [] : [result.data];
    if (rows.length !== 1) {
      return { ...result, data: null, error: { code: "PGRST116", message: "Expected exactly one row.", name: "NotSingleRowError" } };
    }
    return { ...result, data: rows[0] };
  }
}

async function dashboardSnapshot(period: string) {
  const businessIdArg = arguments.length ? undefined : undefined;
  return null;
}

export function createClient() {
  return {
    from(table: string) { return new QueryBuilder(table); },
    storage: {
      from(_bucket: string) {
        return {
          async upload(path: string, bytes: Uint8Array, options?: { contentType?: string; upsert?: boolean }) {
            try {
              await neonPool.query(
                `INSERT INTO customer_assets(path, content_type, data) VALUES ($1, $2, $3) ON CONFLICT (path) DO UPDATE SET content_type = EXCLUDED.content_type, data = EXCLUDED.data`,
                [path, options?.contentType ?? "application/octet-stream", Buffer.from(bytes)],
              );
              return { data: { path }, error: null };
            } catch (error) {
              return { data: null, error: { name: "StorageError", message: error instanceof Error ? error.message : "Upload failed" } };
            }
          },
          async remove(paths: string[]) {
            await neonPool.query(`DELETE FROM customer_assets WHERE path = ANY($1::text[])`, [paths]);
            return { data: null, error: null as { name: string; message: string } | null };
          },
          async createSignedUrl(path: string, _expiresIn: number) {
            return {
              data: { signedUrl: `/api/customer-assets/${encodeURIComponent(path)}` },
              error: null as { name: string; message: string } | null,
            };
          },
        };
      },
    },
    async rpc(name: string, args: Record<string, unknown>) {
      try {
        if (name === "create_customer_order") {
          const client = await neonPool.connect();
          try {
            await client.query("BEGIN");
            const customer = await client.query(`SELECT business_id FROM customers WHERE id = $1 AND business_id = $2 AND is_archived = false`, [args.p_customer_id, args.p_business_id]);
            if (!customer.rows[0]) throw new Error("Customer not found");
            const orderNumber = `ORD-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
            const total = BigInt(String(args.p_unit_price_minor)) * BigInt(String(args.p_quantity));
            const order = await client.query(
              `INSERT INTO orders(business_id, customer_id, order_number, status, expected_delivery_date, fabric_description, special_instructions, total_minor, discount_minor, additional_charges_minor) VALUES ($1,$2,$3,'Enquiry',$4,$5,$6,$7,0,0) RETURNING id`,
              [args.p_business_id, args.p_customer_id, orderNumber, args.p_expected_delivery_date, args.p_fabric_description, args.p_special_instructions, total.toString()],
            );
            await client.query(
              `INSERT INTO order_items(business_id, order_id, description, quantity, unit_price_minor) VALUES ($1,$2,$3,$4,$5)`,
              [args.p_business_id, order.rows[0].id, args.p_description, args.p_quantity, args.p_unit_price_minor],
            );
            if (BigInt(String(args.p_deposit_minor)) > BigInt(0)) {
              await client.query(
                `INSERT INTO payments(business_id, customer_id, order_id, amount_minor, method, status, recorded_by) VALUES ($1,$2,$3,$4,$5,'Recorded',$6)`,
                [args.p_business_id, args.p_customer_id, order.rows[0].id, args.p_deposit_minor, args.p_payment_method, args.p_created_by],
              );
            }
            await client.query("COMMIT");
            return { data: order.rows[0].id, error: null };
          } catch (error) {
            await client.query("ROLLBACK");
            throw error;
          } finally {
            client.release();
          }
        }
        if (name === "create_measurement_session") {
          const client = await neonPool.connect();
          try {
            await client.query("BEGIN");
            const profile = await client.query(
              `INSERT INTO measurement_profiles(business_id, customer_id, name, garment_type, unit, notes, taken_by) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
              [args.p_business_id, args.p_customer_id, args.p_name, args.p_garment_type, args.p_unit, args.p_notes, args.p_created_by],
            );
            for (const measurement of args.p_measurements as Array<{ fieldId: string; value: number }>) {
              await client.query(
                `INSERT INTO measurement_values(business_id, profile_id, field_id, value, unit) VALUES ($1,$2,$3,$4,$5)`,
                [args.p_business_id, profile.rows[0].id, measurement.fieldId, measurement.value, args.p_unit],
              );
            }
            await client.query("COMMIT");
            return { data: profile.rows[0].id, error: null };
          } catch (error) {
            await client.query("ROLLBACK");
            throw error;
          } finally {
            client.release();
          }
        }
        if (name === "get_dashboard_snapshot") {
          const businessId = args.p_business_id as string;
          const [business, profile, customers, active, completed, overdue, orders, payments, recentCustomers, recentOrders] = await Promise.all([
            neonPool.query(`SELECT name, timezone FROM businesses WHERE id=$1`, [businessId]),
            neonPool.query(`SELECT display_name FROM user_profiles WHERE id=$1`, [args.p_user_id]),
            neonPool.query(`SELECT count(*)::int FROM customers WHERE business_id=$1 AND is_archived=false`, [businessId]),
            neonPool.query(`SELECT count(*)::int FROM orders WHERE business_id=$1 AND lower(status) NOT IN ('completed','delivered','cancelled','canceled')`, [businessId]),
            neonPool.query(`SELECT count(*)::int FROM orders WHERE business_id=$1 AND lower(status) IN ('completed','delivered')`, [businessId]),
            neonPool.query(`SELECT count(*)::int FROM orders WHERE business_id=$1 AND expected_delivery_date < CURRENT_DATE AND lower(status) NOT IN ('completed','delivered','cancelled','canceled')`, [businessId]),
            neonPool.query(`SELECT coalesce(sum(total_minor+additional_charges_minor-discount_minor),0)::text AS value FROM orders WHERE business_id=$1`, [businessId]),
            neonPool.query(`SELECT coalesce(sum(amount_minor),0)::text AS value FROM payments WHERE business_id=$1`, [businessId]),
            neonPool.query(`SELECT id, full_name AS name, customer_number AS number, created_at FROM customers WHERE business_id=$1 AND is_archived=false ORDER BY created_at DESC LIMIT 5`, [businessId]),
            neonPool.query(`SELECT o.id,o.order_number AS number,o.status,o.customer_id,c.full_name AS "customerName",o.expected_delivery_date AS "expectedDeliveryDate",coalesce(o.fabric_description,'') AS description,(o.total_minor+o.additional_charges_minor-o.discount_minor)::text AS "totalMinor",o.created_at AS "createdAt" FROM orders o JOIN customers c ON c.id=o.customer_id WHERE o.business_id=$1 ORDER BY o.created_at DESC LIMIT 5`, [businessId]),
          ]);
          const today = new Date().toISOString().slice(0, 10);
          return {
            data: {
              userName: profile.rows[0]?.display_name ?? "Studio owner",
              businessName: business.rows[0]?.name ?? "",
              timezone: business.rows[0]?.timezone ?? "Africa/Lagos",
              today,
              metrics: {
                customerCount: customers.rows[0]?.count ?? 0,
                activeOrderCount: active.rows[0]?.count ?? 0,
                completedOrderCount: completed.rows[0]?.count ?? 0,
                overdueOrderCount: overdue.rows[0]?.count ?? 0,
                orderValueMinor: orders.rows[0]?.value ?? "0",
                revenueMinor: payments.rows[0]?.value ?? "0",
                outstandingMinor: "0",
              },
              revenue: [],
              recentCustomers: recentCustomers.rows.map((row) => ({ id: row.id, name: row.name, number: row.number, createdAt: row.created_at })),
              recentOrders: recentOrders.rows.map((row) => ({ id: row.id, number: row.number, status: row.status, customerId: row.customer_id, customerName: row.customerName, expectedDeliveryDate: row.expectedDeliveryDate, description: row.description, totalMinor: row.totalMinor, createdAt: row.createdAt })),
              upcomingDeliveries: [],
              overdueOrders: [],
              recentActivity: [],
              ordersByStatus: [],
            },
            error: null,
          };
        }

        const result = await neonPool.query(`SELECT * FROM public.${name}($1)`, [args]);
        return { data: result.rows[0] ?? null, error: null };
      } catch (error) {
        return { data: null, error: { code: "NEON_RPC_ERROR", message: error instanceof Error ? error.message : "RPC failed" } };
      }
    },
  };
}

export async function createReadOnlyClient() {
  return createClient();
}
