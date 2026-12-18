import { AppShell } from "@/components/app-shell";
import { Plus, ShoppingBag } from "lucide-react";
import Link from "next/link";

export default function OrdersPage() {
  return (
    <AppShell>
      <div className="page-heading">
        <div><p className="eyebrow">Production workflow</p><h1>Orders</h1></div>
        <Link href="/orders/new" className="button button-primary"><Plus size={17} /> Create order</Link>
      </div>
      <section className="card table-card">
        <div className="table-toolbar"><h2>All orders</h2><button className="button button-secondary">View: List</button></div>
        <div className="empty-state"><ShoppingBag size={30} /><h2>No orders yet</h2><p>Create an order to begin tracking production and delivery.</p></div>
      </section>
    </AppShell>
  );
}
