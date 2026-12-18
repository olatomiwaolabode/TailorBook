import Link from "next/link";
import { AppLayout } from "@/components/app-layout";
import { CustomerForm } from "@/components/customers/customer-form";
import { ChevronRight, UserRound } from "lucide-react";

export default function NewCustomerPage() {
  return (
    <AppLayout>
      <div className="page-heading">
        <div><p className="eyebrow"><Link href="/customers" className="crumb-link">Customers</Link><ChevronRight size={12} /> NEW CUSTOMER</p><h1>Add customer</h1></div>
      </div>
      <div className="form-layout">
        <CustomerForm />
        <aside className="card form-aside">
          <span className="aside-icon"><UserRound size={17} /></span>
          <h2>Start with what helps you stay in touch.</h2>
          <p>Only a name and phone number are required. You can add measurements, orders and style preferences later.</p>
          <div className="aside-rule" />
          <span className="aside-footnote">We check for matching phone numbers and emails before saving.</span>
        </aside>
      </div>
    </AppLayout>
  );
}
