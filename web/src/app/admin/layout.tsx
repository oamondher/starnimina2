"use client";
import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import {
  LayoutDashboard, ShoppingBag, LogOut, Star, Menu, X,
  Package, Users, CreditCard, Truck, FileText, Tag, BarChart3,
  Settings, Bell, Search, Plus, ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_SECTIONS = [
  {
    items: [
      { href: "/admin", label: "Tableau de bord", icon: LayoutDashboard },
      { href: "/admin/orders", label: "Commandes", icon: ShoppingBag },
    ],
  },
  {
    items: [
      { href: "/admin/stars", label: "Étoiles", icon: Star },
      { href: "/admin/capsules", label: "Capsules", icon: Package },
      { href: "/admin/clients", label: "Clients", icon: Users },
    ],
  },
  {
    items: [
      { href: "/admin/payments", label: "Paiements", icon: CreditCard },
      { href: "/admin/deliveries", label: "Livraisons", icon: Truck },
      { href: "/admin/documents", label: "Documents", icon: FileText },
    ],
  },
  {
    items: [
      { href: "/admin/coupons", label: "Coupons", icon: Tag },
      { href: "/admin/reports", label: "Rapports", icon: BarChart3 },
      { href: "/admin/settings", label: "Paramètres", icon: Settings },
    ],
  },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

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

  if (pathname === "/admin/login") return <>{children}</>;

  if (authed === null) {
    return (
      <div className="min-h-screen bg-[#0a0e1a] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-[#c9a84c]/30 border-t-[#c9a84c] rounded-full animate-spin" />
          <span className="text-gray-500 text-xs">Chargement...</span>
        </div>
      </div>
    );
  }

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    router.replace("/admin/login");
  };

  return (
    <div className="min-h-screen bg-[#0a0e1a] text-white flex">
      {/* ═══ SIDEBAR ═══ */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-40 w-[240px] bg-[#0d1117] border-r border-white/[0.06] flex flex-col transition-transform lg:translate-x-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        {/* Logo */}
        <div className="px-5 py-5 border-b border-white/[0.06]">
          <Link href="/admin" className="flex items-center gap-3 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#c9a84c]/20 to-[#c9a84c]/5 border border-[#c9a84c]/20 flex items-center justify-center">
              <Star className="w-4.5 h-4.5 text-[#c9a84c]" fill="currentColor" />
            </div>
            <div>
              <span className="font-bold text-sm text-white tracking-tight">StarNomina</span>
              <span className="text-[10px] text-gray-500 block uppercase tracking-[0.15em]">STAR REGISTRY</span>
            </div>
          </Link>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
          {NAV_SECTIONS.map((section, si) => (
            <div key={si} className="space-y-0.5">
              {section.items.map(item => {
                const active = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] transition-all group relative",
                      active
                        ? "bg-[#c9a84c]/10 text-[#c9a84c] font-medium"
                        : "text-gray-400 hover:bg-white/[0.04] hover:text-white"
                    )}
                  >
                    {active && (
                      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 bg-[#c9a84c] rounded-r-full" />
                    )}
                    <item.icon className="w-[18px] h-[18px]" />
                    <span className="flex-1">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Plan info card */}
        <div className="px-3 pb-3">
          <div className="bg-[#141b27] rounded-xl p-3.5 border border-white/[0.06]">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#c9a84c]/20 to-transparent flex items-center justify-center">
                <Star className="w-3.5 h-3.5 text-[#c9a84c]" fill="currentColor" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">StarNomina Premium</p>
                <p className="text-[10px] text-[#c9a84c]">Plan Entreprise</p>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-gray-400">Stockage utilisé</span>
                <span className="text-gray-300 font-medium">72%</span>
              </div>
              <div className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-[#c9a84c] to-[#f59e0b] rounded-full" style={{ width: "72%" }} />
              </div>
              <p className="text-[10px] text-gray-500">72 Go / 100 Go</p>
            </div>
          </div>
        </div>

        {/* View site + logout */}
        <div className="px-3 pb-4 border-t border-white/[0.06] pt-3 space-y-1">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] text-gray-400 hover:bg-white/[0.04] hover:text-white transition-all"
          >
            <ExternalLink className="w-4 h-4" />
            <span>StarNomina Registry</span>
            <span className="text-[10px] text-gray-600 ml-auto">Voir le site ↗</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] text-gray-400 hover:bg-red-500/10 hover:text-red-400 transition-all w-full"
          >
            <LogOut className="w-4 h-4" />
            <span>Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}

      {/* ═══ MAIN CONTENT ═══ */}
      <div className="flex-1 lg:ml-[240px] min-h-screen">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-[#0a0e1a]/95 backdrop-blur-md border-b border-white/[0.06] px-4 lg:px-6 h-[60px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg hover:bg-white/[0.04] text-gray-400"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-base font-semibold text-white hidden lg:block">
              {NAV_SECTIONS.flatMap(s => s.items).find(i => pathname === i.href || (i.href !== "/admin" && pathname.startsWith(i.href)))?.label || "Tableau de bord"}
              {pathname === "/admin" && <span className="ml-2 text-[#c9a84c]">✦</span>}
            </h1>
            <p className="text-xs text-gray-500 hidden lg:block ml-2">
              Vue d&apos;ensemble de votre activité StarNomina
            </p>
          </div>

          {/* Search */}
          <div className="hidden md:flex items-center gap-2 bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2 w-full max-w-[300px]">
            <Search className="w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Rechercher..."
              className="bg-transparent text-sm text-white placeholder:text-gray-500 outline-none w-full"
            />
            <kbd className="text-[10px] text-gray-600 border border-white/10 rounded px-1.5 py-0.5">⌘K</kbd>
          </div>

          {/* Right */}
          <div className="flex items-center gap-2">
            <Link
              href="/admin/orders?new=1"
              className="hidden sm:flex items-center gap-1.5 bg-[#c9a84c] hover:bg-[#d4b55c] text-black font-semibold text-xs px-3.5 py-2 rounded-lg transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Nouvelle commande
            </Link>
            <button className="relative p-2 rounded-lg hover:bg-white/[0.04] text-gray-400 hover:text-white transition-colors">
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-[#c9a84c] rounded-full border-2 border-[#0a0e1a]" />
            </button>
            <div className="flex items-center gap-2.5 ml-1 pl-3 border-l border-white/[0.06]">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#c9a84c]/30 to-purple-500/20 border border-white/10 flex items-center justify-center">
                <span className="text-xs font-bold text-white">A</span>
              </div>
              <div className="hidden lg:block">
                <p className="text-xs font-medium text-white leading-none">Admin</p>
                <p className="text-[10px] text-gray-500 mt-0.5">Super Admin</p>
              </div>
            </div>
          </div>
        </header>

        <main className="p-4 lg:p-6">{children}</main>
      </div>
    </div>
  );
}
