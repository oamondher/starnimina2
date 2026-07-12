"use client";
import { useEffect, useState } from "react";
import { Lock, Unlock, Search, Package, Clock, Shield, HardDrive } from "lucide-react";
import { cn } from "@/lib/utils";

type CapsuleSummary = {
  id: string;
  slug: string;
  title: string;
  recipientName: string;
  recipientEmail: string;
  senderName: string;
  status: string;
  opensAt: string;
  createdAt: string;
  storageUsedBytes: number;
  isDisabled: boolean;
  _count: { items: number };
};

function formatBytes(b: number) {
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / 1024 / 1024).toFixed(1)} MB`;
}

const STATUS_COLORS: Record<string, string> = {
  draft:     "text-gray-400 bg-gray-400/10 border-gray-400/20",
  scheduled: "text-yellow-400 bg-yellow-400/10 border-yellow-400/20",
  opened:    "text-green-400 bg-green-400/10 border-green-400/20",
  expired:   "text-red-400 bg-red-400/10 border-red-400/20",
  disabled:  "text-red-500 bg-red-500/10 border-red-500/20",
};

export default function AdminCapsules() {
  const [capsules, setCapsules] = useState<CapsuleSummary[]>([]);
  const [stats, setStats] = useState<{ status: string; _count: number }[]>([]);
  const [totalStorage, setTotalStorage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const load = async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (filterStatus) params.set("status", filterStatus);
    const res = await fetch(`/api/admin/capsules?${params}`);
    const data = await res.json();
    setCapsules(data.capsules ?? []);
    setStats(data.stats ?? []);
    setTotalStorage(data.totalStorage ?? 0);
    setLoading(false);
  };

  useEffect(() => { load(); }, [filterStatus]); // eslint-disable-line

  const toggle = async (capsule: CapsuleSummary) => {
    await fetch("/api/admin/capsules", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: capsule.id, isDisabled: !capsule.isDisabled }),
    });
    load();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white mb-1">Capsules Temporelles</h1>
        <p className="text-gray-500 text-sm">Gestion et modération</p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total", value: capsules.length, icon: Package, color: "text-gray-400" },
          { label: "Scellées", value: stats.find(s => s.status === "scheduled")?._count ?? 0, icon: Lock, color: "text-yellow-400" },
          { label: "Ouvertes", value: stats.find(s => s.status === "opened")?._count ?? 0, icon: Unlock, color: "text-green-400" },
          { label: "Stockage", value: formatBytes(totalStorage), icon: HardDrive, color: "text-blue-400" },
        ].map(stat => (
          <div key={stat.label} className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-3">
            <stat.icon className={cn("w-8 h-8", stat.color)} />
            <div>
              <p className={cn("text-xl font-bold", stat.color)}>{stat.value}</p>
              <p className="text-xs text-gray-500">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400/40"
            placeholder="Rechercher titre, email, slug…"
            value={q}
            onChange={e => setQ(e.target.value)}
            onKeyDown={e => e.key === "Enter" && load()}
          />
        </div>
        <select
          value={filterStatus}
          onChange={e => setFilterStatus(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none"
        >
          <option value="">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="scheduled">Scellée</option>
          <option value="opened">Ouverte</option>
          <option value="expired">Expirée</option>
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full" />
        </div>
      ) : (
        <div className="bg-white/[0.03] border border-white/10 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-white/10">
                  {["Slug", "Titre", "De / Pour", "Statut", "Ouverture", "Items", "Stockage", "Actions"].map(h => (
                    <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {capsules.map((cap, i) => (
                  <tr key={cap.id} className={cn("border-b border-white/5 hover:bg-white/[0.02] transition-colors", i % 2 === 0 ? "" : "bg-white/[0.01]")}>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-yellow-400/80">{cap.slug}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-white font-medium max-w-[180px] truncate">{cap.title}</div>
                      <div className="text-xs text-gray-500">{new Date(cap.createdAt).toLocaleDateString()}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-xs text-gray-300">{cap.senderName}</div>
                      <div className="text-xs text-gray-500">{cap.recipientEmail}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-[10px] px-2 py-1 rounded-full border font-semibold", STATUS_COLORS[cap.isDisabled ? "disabled" : cap.status] ?? STATUS_COLORS.draft)}>
                        {cap.isDisabled ? "Désactivée" : cap.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">
                      {new Date(cap.opensAt).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-300">{cap._count.items}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{formatBytes(cap.storageUsedBytes)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggle(cap)}
                        className={cn("flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border transition-all",
                          cap.isDisabled
                            ? "border-green-500/30 text-green-400 hover:bg-green-500/10"
                            : "border-red-500/30 text-red-400 hover:bg-red-500/10"
                        )}>
                        {cap.isDisabled ? <><Unlock className="w-3 h-3" /> Activer</> : <><Shield className="w-3 h-3" /> Désactiver</>}
                      </button>
                    </td>
                  </tr>
                ))}
                {capsules.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-12 text-gray-500">Aucune capsule trouvée</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
