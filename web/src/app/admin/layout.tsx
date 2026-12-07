"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, ShoppingBag, LogOut, Star, Menu, X, Package,
  Search, ExternalLink, Telescope, BookOpenCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";
import NotificationCenter from "@/components/admin/NotificationCenter";

type Counts = { orders: number; capsules: number };

const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard, hint: "Vue d'ensemble de l'activité" },
  { href: "/admin/orders", label: "Commandes", icon: ShoppingBag, hint: "Suivi, statuts et documents", count: "orders" as const },
  { href: "/admin/capsules", label: "Capsules", icon: Package, hint: "Capsules temporelles", count: "capsules" as const },
];

const LINKS = [
  { href: "/", label: "Voir le site", icon: ExternalLink },
  { href: "/lookup", label: "Registre public", icon: BookOpenCheck },
  { href: "/sky-view", label: "Sky View", icon: Telescope },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [counts, setCounts] = useState<Counts>({ orders: 0, capsules: 0 });
  const [q, setQ] = useState("");

  useEffect(() => {
    if (pathname === "/admin/login") {
      setAuthed(false);
      return;
    }
    fetch("/api/admin/auth")
      .then(r => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(d => {
        if (!d.authenticated) router.replace("/admin/login");
        else setAuthed(true);
      })
      .catch(() => router.replace("/admin/login"));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sidebar badges: what needs action (real counts), refreshed every minute
  useEffect(() => {
    if (!authed) return;
    const load = () =>
      fetch("/api/admin/dashboard?range=7", { cache: "no-store" })
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          if (!d?.pipeline) return;
          const p = d.pipeline;
          setCounts({ orders: p.toConfirm + p.toShip, capsules: p.capsulesAwaitingPayment });
        })
        .catch(() => {});
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [authed]);

  // ⌘K / Ctrl+K focuses the search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.getElementById("admin-search")?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (pathname === "/admin/login") return <>{children}</>;

  if (authed === null) {
    return (
      <div className="min-h-screen bg-[#07070c] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-[#c9a84c]/25 border-t-[#c9a84c] rounded-full animate-spin" />
          <span className="text-white/40 text-xs tracking-wide">Chargement…</span>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.replace("/admin/login");
  };

  const isActive = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(href));
  const current = NAV.find(i => isActive(i.href)) ?? NAV[0];

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const v = q.trim();
    if (!v) return;
    // Full navigation so the orders page reads the query on load
    window.location.href = `/admin/orders?search=${encodeURIComponent(v)}`;
  };

  return (
    <div className="min-h-screen bg-[#07070c] text-white flex admin-root">
      {/* Ambient light */}
      <div aria-hidden className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_500px_at_85%_-10%,rgba(201,168,76,0.09),transparent_60%),radial-gradient(700px_500px_at_-10%_110%,rgba(90,70,160,0.08),transparent_60%)]" />

      {/* ═══ SIDEBAR ═══ */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-[252px] bg-[#0a0a11]/95 backdrop-blur-xl border-r border-white/[0.06] flex flex-col transition-transform duration-300 lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="px-5 h-[68px] flex items-center border-b border-white/[0.06]">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="relative w-9 h-9 rounded-xl bg-gradient-to-br from-[#f0d78c] via-[#c9a84c] to-[#8a6d22] p-[1px] shadow-[0_0_20px_rgba(201,168,76,0.25)]">
              <div className="w-full h-full rounded-[11px] bg-[#0b0b12] flex items-center justify-center">
                <Star className="w-4 h-4 text-[#f0d78c]" fill="currentColor" />
              </div>
            </div>
            <div className="leading-tight">
              <span className="block font-semibold text-[15px] tracking-tight text-white">StarNomina</span>
              <span className="block text-[10px] text-[#c9a84c]/80 uppercase tracking-[0.22em]">Console admin</span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 px-3 py-5 overflow-y-auto">
          <p className="px-3 mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30">Gestion</p>
          <div className="space-y-1">
            {NAV.map(item => {
              const active = isActive(item.href);
              const badge = item.count ? counts[item.count] : 0;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  className={cn(
                    "relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] transition-all",
                    active
                      ? "bg-gradient-to-r from-[#c9a84c]/[0.16] to-[#c9a84c]/[0.03] text-[#f0d78c] font-medium border border-[#c9a84c]/20"
                      : "text-white/55 hover:text-white hover:bg-white/[0.04] border border-transparent"
                  )}
                >
                  <item.icon className="w-[18px] h-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  {badge > 0 && (
                    <span className="min-w-[22px] h-[20px] px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center bg-[#c9a84c]/20 text-[#f0d78c] border border-[#c9a84c]/30" title="À traiter">
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <p className="px-3 mt-7 mb-2 text-[10px] uppercase tracking-[0.2em] text-white/30">Raccourcis</p>
          <div className="space-y-1">
            {LINKS.map(l => (
              <Link key={l.href} href={l.href} target="_blank" className="flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] text-white/45 hover:text-white hover:bg-white/[0.04] transition-colors">
                <l.icon className="w-4 h-4" />
                <span className="flex-1">{l.label}</span>
                <span className="text-[10px] text-white/25">↗</span>
              </Link>
            ))}
          </div>
        </nav>

        <div className="px-3 pb-4 pt-3 border-t border-white/[0.06]">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.05] mb-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c]/40 to-[#5b4aa0]/30 border border-white/10 flex items-center justify-center text-xs font-bold">A</div>
            <div className="flex-1 min-w-0">
              <p className="text-[12.5px] font-medium text-white leading-none">Administrateur</p>
              <p className="text-[10.5px] text-white/40 mt-1">Session sécurisée · 2FA</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-xl text-[13px] text-white/45 hover:bg-red-500/10 hover:text-red-300 transition-all w-full"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ═══ MAIN ═══ */}
      <div className="relative flex-1 lg:ml-[252px] min-h-screen min-w-0">
        <header className="sticky top-0 z-20 bg-[#07070c]/80 backdrop-blur-xl border-b border-white/[0.06] px-4 lg:px-8 h-[68px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden w-10 h-10 rounded-xl flex items-center justify-center bg-white/[0.03] border border-white/[0.07] text-white/70"
              aria-label="Menu"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <div className="min-w-0">
              <h1 className="text-[15px] sm:text-base font-semibold text-white truncate">{current.label}</h1>
              <p className="text-[11.5px] text-white/40 hidden sm:block truncate">{current.hint}</p>
            </div>
          </div>

          <form onSubmit={submitSearch} className="hidden md:flex items-center gap-2 bg-white/[0.03] border border-white/[0.07] focus-within:border-[#c9a84c]/40 rounded-xl px-3 h-10 w-full max-w-[360px] transition-colors">
            <Search className="w-4 h-4 text-white/35" />
            <input
              id="admin-search"
              type="search"
              value={q}
              onChange={e => setQ(e.target.value)}
              placeholder="Code SR-…, client, e-mail, nom d'étoile"
              className="bg-transparent text-[13px] text-white placeholder:text-white/30 outline-none w-full"
            />
            <kbd className="text-[10px] text-white/30 border border-white/10 rounded px-1.5 py-0.5 whitespace-nowrap shrink-0">Ctrl K</kbd>
          </form>

          <div className="flex items-center gap-2">
            <NotificationCenter />
          </div>
        </header>

        <main className="relative p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
