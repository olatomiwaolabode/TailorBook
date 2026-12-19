import { AppLayout } from "@/components/app-layout";
import { Layers3, Package, Plus } from "lucide-react";

export default function InventoryPage() {
  return (
    <AppLayout>
      <div className="page-heading"><div><p className="eyebrow">Materials and stock</p><h1>Inventory</h1></div><button className="button button-primary"><Plus size={17} /> Add item</button></div>
      <section className="card table-card">
        <div className="table-toolbar"><div><p className="eyebrow">FABRIC &amp; FINDINGS</p><h2>Materials on hand</h2></div><button className="button button-secondary" disabled>Low stock</button></div>
        <div className="empty-state"><span className="empty-state-icon"><Layers3 size={21} strokeWidth={1.7} /></span><h2>Keep your materials in view</h2><p>When you’re ready, add fabrics, trims and studio supplies to start tracking stock movements.</p><button className="button button-primary"><Plus size={15} /> Add a material</button></div>
      </section>
    </AppLayout>
  );
}
