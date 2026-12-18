import Link from "next/link";
import { ArrowRight, Scissors, ShieldCheck } from "lucide-react";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-art">
        <Link href="/dashboard" className="brand auth-brand"><span className="brand-mark"><Scissors size={19} /></span><span className="brand-lockup"><span className="brand-name">aso atelier</span><span className="brand-caption">STUDIO MANAGEMENT</span></span></Link>
        <div className="auth-art-copy"><p className="hero-kicker">CRAFT, IN GOOD COMPANY</p><h1>For the hands that make something <em>beautiful.</em></h1><p>A little more space for the creativity, care and craft behind every piece.</p></div>
        <div className="auth-art-bottom"><ShieldCheck size={15} /> A private workspace for your studio</div>
      </section>
      <section className="auth-main">
        <form className="auth-form">
          <p className="eyebrow">WELCOME BACK</p>
          <h1>Sign in to your studio</h1>
          <p className="auth-subtitle">Pick up where your craft left off.</p>
          <div className="auth-fields">
            <div className="field"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" required placeholder="you@yourstudio.com" /></div>
            <div className="field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" required placeholder="Enter your password" /><span className="field-hint">Ask your studio owner if you need help signing in.</span></div>
          </div>
          <button type="submit" className="button button-primary auth-submit">Sign in <ArrowRight size={15} /></button>
          <p className="auth-privacy"><ShieldCheck size={14} /> Your studio information stays private.</p>
        </form>
        <p className="auth-footer">A considered workspace for the work you do.</p>
      </section>
    </main>
  );
}
