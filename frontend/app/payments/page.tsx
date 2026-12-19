import { AppLayout } from "@/components/app-layout";
import { ArrowDownToLine, CircleDollarSign, Plus, ReceiptText } from "lucide-react";
import Link from "next/link";

export default function PaymentsPage() {
  return (
    <AppLayout>
      <div className="page-heading">
        <div><p className="eyebrow">Financial records</p><h1>Payments</h1></div>
        <Link href="/payments/new" className="button button-primary"><Plus size={17} /> Record payment</Link>
      </div>
      <section className="card table-card">
        <div className="table-toolbar"><div><p className="eyebrow">TRANSACTION LEDGER</p><h2>Payment history</h2></div><button className="button button-secondary" disabled><ArrowDownToLine size={14} /> Export</button></div>
        <div className="empty-state"><span className="empty-state-icon"><CircleDollarSign size={21} strokeWidth={1.7} /></span><h2>A clear record, from the first payment</h2><p>Verified deposits and payments will appear here. Record a payment only after it has been confirmed.</p><Link href="/payments/new" className="button button-primary"><Plus size={15} /> Record a payment</Link></div>
      </section>
    </AppLayout>
  );
}
