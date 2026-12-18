import { AppShell } from "@/components/app-shell";
import { Plus, ReceiptText } from "lucide-react";
import Link from "next/link";

export default function PaymentsPage() {
  return (
    <AppShell>
      <div className="page-heading">
        <div><p className="eyebrow">Financial records</p><h1>Payments</h1></div>
        <Link href="/payments/new" className="button button-primary"><Plus size={17} /> Record payment</Link>
      </div>
      <section className="card table-card">
        <div className="table-toolbar"><h2>Payment history</h2><button className="button button-secondary">Export</button></div>
        <div className="empty-state"><ReceiptText size={30} /><h2>No payments recorded</h2><p>Deposits and completed payments will appear here.</p></div>
      </section>
    </AppShell>
  );
}
