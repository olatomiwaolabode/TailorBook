"use client";

import { useEffect } from "react";
import Link from "next/link";
import { CircleAlert } from "lucide-react";

export default function DashboardError({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error("Dashboard rendering failed", { digest: error.digest });
  }, [error]);

  return (
    <main className="dashboard-error">
      <span className="dashboard-error-icon"><CircleAlert size={22} /></span>
      <p className="eyebrow">STUDIO OVERVIEW</p>
      <h1>We couldn’t load your dashboard</h1>
      <p>Your studio data is still safe. Check your connection and try again.</p>
      <div>
        <button type="button" className="button button-primary" onClick={() => retry()}>Try again</button>
        <Link href="/customers" className="button button-secondary">Go to customers</Link>
      </div>
    </main>
  );
}
