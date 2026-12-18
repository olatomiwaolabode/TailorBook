import { getCurrentWorkspace } from "@/lib/auth/workspace";

function csvCell(value: unknown) {
  let text = value === null || value === undefined ? "" : String(value);
  if (/^[\t\r ]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

function csvRow(values: unknown[]) {
  return `${values.map(csvCell).join(",")}\r\n`;
}

export async function GET() {
  const { supabase, businessId } = await getCurrentWorkspace();
  const encoder = new TextEncoder();
  let offset = 0;
  let headerPending = true;
  let finished = false;

  const body = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (finished) return;
      if (headerPending) {
        controller.enqueue(encoder.encode(csvRow([
          "Customer ID",
          "Full name",
          "Phone",
          "Email",
          "Address",
          "City",
          "State",
          "Preferred contact",
          "Orders",
          "Total paid (minor units)",
          "Outstanding balance (minor units)",
          "Archived",
          "Created at",
        ])));
        headerPending = false;
        return;
      }

      const { data, error } = await supabase
        .from("customer_directory")
        .select("customer_number, full_name, phone, email, address, city, state, preferred_contact_method, order_count, total_spent_minor, outstanding_balance_minor, is_archived, created_at")
        .eq("business_id", businessId)
        .order("created_at", { ascending: true })
        .range(offset, offset + 499);

      if (error) {
        console.error("Customer CSV export failed", { code: error.code });
        controller.error(new Error("Customer export failed while reading workspace records."));
        finished = true;
        return;
      }
      if (!data?.length) {
        finished = true;
        controller.close();
        return;
      }

      controller.enqueue(encoder.encode(data.map((customer) => csvRow([
        customer.customer_number,
        customer.full_name,
        customer.phone,
        customer.email,
        customer.address,
        customer.city,
        customer.state,
        customer.preferred_contact_method,
        customer.order_count,
        customer.total_spent_minor,
        customer.outstanding_balance_minor,
        customer.is_archived,
        customer.created_at,
      ])).join("")));
      offset += data.length;
      if (data.length < 500) {
        finished = true;
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="aso-atelier-customers.csv"',
      "Cache-Control": "private, no-store",
    },
  });
}
