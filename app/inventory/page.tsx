import { AppShell } from "@/components/app-shell";
import { Package, Plus } from "lucide-react";

export default function InventoryPage() {
  return (
    <AppShell>
      <div className="page-heading"><div><p className="eyebrow">Materials and stock</p><h1>Inventory</h1></div><button className="button button-primary"><Plus size={17} /> Add item</button></div>
      <section className="card table-card">
        <div className="table-toolbar"><h2>Stock items</h2><button className="button button-secondary">Low stock</button></div>
        <div className="empty-state"><Package size={30} /><h2>No inventory items</h2><p>Add fabrics, accessories and materials to start tracking stock.</p></div>
      </section>
    </AppShell>
  );
}
