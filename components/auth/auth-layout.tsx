import Link from "next/link";
import { Scissors } from "lucide-react";

export function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth-page">
      <header className="auth-art">
        <Link href="/login" className="brand auth-brand" aria-label="Aso Atelier sign in">
          <span className="brand-mark"><Scissors size={19} /></span>
          <span className="brand-lockup"><span className="brand-name">aso atelier</span><span className="brand-caption">STUDIO MANAGEMENT</span></span>
        </Link>
      </header>
      <section className="auth-main">{children}</section>
    </main>
  );
}
