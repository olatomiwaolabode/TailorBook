"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, ChevronDown, Command, LayoutDashboard, Menu, Moon, Package,
  Ruler, Scissors, Search, Settings, Sun, Users, X, CreditCard,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/customers", label: "Clients", icon: Users },
  { href: "/orders", label: "Orders", icon: Scissors },
  { href: "/measurements", label: "Measurements", icon: Ruler },
  { href: "/payments", label: "Payments", icon: CreditCard },
  { href: "/inventory", label: "Materials", icon: Package },
];

const routeNames: Record<string, string> = {
  "/dashboard": "Overview",
  "/customers": "Clients",
  "/customers/new": "New client",
  "/orders": "Orders",
  "/orders/new": "New order",
  "/measurements": "Measurements",
  "/measurements/new": "New measurements",
  "/payments": "Payments",
  "/payments/new": "Record payment",
  "/inventory": "Materials",
  "/settings": "Settings",
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("aso-atelier-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    setDarkMode(savedTheme ? savedTheme === "dark" : prefersDark);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
    window.localStorage.setItem("aso-atelier-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setMobileMenuOpen(false);
        setNotificationsOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const matchingRoutes = useMemo(
    () => navItems.filter((item) => item.label.toLowerCase().includes(query.toLowerCase())),
    [query],
  );
  const pageTitle = routeNames[pathname] ?? "Studio";

  return (
    <div className="app-shell">
      {mobileMenuOpen && <button className="drawer-backdrop" aria-label="Close navigation" onClick={() => setMobileMenuOpen(false)} />}
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`} aria-label="Primary navigation">
        <div className="brand-row">
          <Link href="/dashboard" className="brand" aria-label="Aso Atelier home" onClick={() => setMobileMenuOpen(false)}>
              <span className="brand-mark"><Scissors size={19} strokeWidth={1.8} /></span>
              <span className="brand-lockup"><span className="brand-name">aso atelier</span><span className="brand-caption">STUDIO MANAGEMENT</span></span>
          </Link>
          <button className="sidebar-close" aria-label="Close menu" onClick={() => setMobileMenuOpen(false)}><X size={18} /></button>
        </div>
        <div className="nav-section-label">WORKSPACE</div>
        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${active ? "active" : ""}`} aria-current={active ? "page" : undefined} onClick={() => setMobileMenuOpen(false)}>
                <Icon size={18} strokeWidth={1.8} />
                <span className="nav-label">{item.label}</span>
                {active && <span className="nav-indicator" />}
              </Link>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="studio-note"><span className="status-dot" /><span><b>Your studio</b><small>Workspace overview</small></span><ChevronDown size={15} /></div>
          <Link href="/settings" className={`nav-link settings-link ${pathname === "/settings" ? "active" : ""}`}><Settings size={18} strokeWidth={1.8} /><span className="nav-label">Settings</span></Link>
          <div className="profile-chip"><span className="avatar">AA</span><span className="profile-copy"><b>Atelier account</b><small>Studio owner</small></span><button aria-label="Account menu" className="quiet-icon"><ChevronDown size={16} /></button></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)}><Menu size={19} /></button>
          <div className="breadcrumb"><span>Studio</span><span className="breadcrumb-slash">/</span><b>{pageTitle}</b></div>
          <div className="top-actions">
            <button className="command-search" aria-label="Search pages" onClick={() => { setSearchOpen(true); setQuery(""); }}>
              <Search size={16} /><span>Search anything</span><kbd><Command size={11} /> K</kbd>
            </button>
            <span className="topbar-divider" />
            <button className="icon-button theme-toggle" aria-label={`Switch to ${darkMode ? "light" : "dark"} theme`} onClick={() => setDarkMode((value) => !value)}>
              {darkMode ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <div className="notification-wrap">
              <button className="icon-button notification-button" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen((value) => !value)}><Bell size={18} /></button>
              {notificationsOpen && <div className="notification-popover"><b>You’re all caught up</b><span>Studio reminders will appear here when you have orders and fittings underway.</span></div>}
            </div>
          </div>
        </header>
        <main className="content" id="main-content">{children}</main>
      </div>

      {searchOpen && (
        <div className="command-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="command-dialog" role="dialog" aria-modal="true" aria-label="Search studio pages">
            <div className="command-input-row"><Search size={18} /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search pages and tools..." aria-label="Search pages and tools" /><button className="quiet-icon" onClick={() => setSearchOpen(false)} aria-label="Close search"><X size={18} /></button></div>
            <p className="command-label">WORKSPACE</p>
            <div className="command-results">
              {matchingRoutes.map(({ href, label, icon: Icon }) => (
                <Link href={href} key={href} onClick={() => setSearchOpen(false)} className="command-result"><Icon size={17} /><span>{label}</span><span className="result-arrow">↵</span></Link>
              ))}
              {matchingRoutes.length === 0 && <p className="command-empty">No workspace pages match “{query}”.</p>}
            </div>
            <div className="command-footer"><span><kbd>ESC</kbd> to close</span><span>Quick navigation</span></div>
          </section>
        </div>
      )}
    </div>
  );
}
