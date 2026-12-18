import Link from "next/link";
import { Scissors } from "lucide-react";

export default function LoginPage() {
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20 }}>
      <form className="card panel" style={{ width: "min(420px,100%)" }}>
        <div className="brand" style={{ marginBottom: 20, padding: 0 }}><span className="brand-mark"><Scissors size={19} /></span><span className="brand-lockup"><span className="brand-name">aso atelier</span><span className="brand-caption">STUDIO MANAGEMENT</span></span></div>
        <p className="eyebrow">Welcome back</p>
        <h1>Sign in to your business</h1>
        <div className="form-grid" style={{ gridTemplateColumns: "1fr", marginTop: 22 }}>
          <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" required /></div>
          <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" required /></div>
        </div>
        <button type="submit" className="button button-primary" style={{ width: "100%", marginTop: 18 }}>Sign in</button>
        <p style={{ textAlign: "center", margin: "14px 0 0", fontSize: 13 }}><Link href="/reset-password" style={{ color: "var(--primary)" }}>Forgot password?</Link></p>
      </form>
    </main>
  );
}
