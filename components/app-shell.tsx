"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Bell, CircleDollarSign, LayoutDashboard, Menu, Package,
  Ruler, Scissors, Search, Settings, Users, CalendarDays
} from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/customers", label: "Customers", icon: Users },
  { href: "/orders", label: "Orders", icon: Scissors },
  { href: "/payments", label: "Payments", icon: CircleDollarSign },
  { href: "/inventory", label: "Inventory", icon: Package },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Primary navigation">
        <Link href="/dashboard" className="brand" aria-label="TailorBook dashboard">
          <span className="brand-mark"><Scissors size={19} /></span>
          <span className="brand-name">TailorBook</span>
        </Link>
        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link key={item.href} href={item.href} className={`nav-link ${active ? "active" : ""}`}>
                <Icon size={18} />
                <span className="nav-label">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="main-column">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open menu"><Menu size={19} /></button>
          <button className="search" aria-label="Global search">
            <Search size={17} />
            <span>Search customers, orders...</span>
          </button>
          <div className="top-actions">
            <button className="icon-button" aria-label="Notifications"><Bell size={18} /></button>
            <Link className="icon-button" href="/settings" aria-label="Settings"><Settings size={18} /></Link>
            <div className="avatar" aria-label="User profile">AO</div>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
