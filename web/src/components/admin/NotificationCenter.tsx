"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, BellRing, CheckCircle2, CreditCard, Package, ShoppingBag, Truck, Send, Smartphone, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Bell in the admin top bar: recent real events (polled every minute) with
 * an unread count, and the switch to receive browser push alerts on this device.
 */

export type Activity = {
  id: string;
  type: "order" | "paid" | "shipped" | "delivered" | "capsule";
  title: string;
  detail: string;
  at: string;
  href: string;
};

const SEEN_KEY = "sn_admin_seen_at";

const ICONS = { order: ShoppingBag, paid: CreditCard, shipped: Truck, delivered: CheckCircle2, capsule: Package } as const;

export function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "à l'instant";
  if (s < 3600) return `il y a ${Math.floor(s / 60)} min`;
  if (s < 86400) return `il y a ${Math.floor(s / 3600)} h`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "hier" : `il y a ${d} j`;
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
}

type PushState = "unsupported" | "denied" | "off" | "on" | "busy";

export default function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Activity[]>([]);
  const [seenAt, setSeenAt] = useState<string>("");
  const [push, setPush] = useState<PushState>("off");
  const [devices, setDevices] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // ── activity feed (real events), refreshed every minute ──
  const load = useCallback(() => {
    fetch("/api/admin/dashboard?range=7", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d?.activity) setItems(d.activity); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setSeenAt(localStorage.getItem(SEEN_KEY) || "");
    load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  // ── push state of this device ──
  const refreshPush = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
      setPush("unsupported");
      return;
    }
    if (Notification.permission === "denied") { setPush("denied"); return; }
    const reg = await navigator.serviceWorker.getRegistration("/admin/");
    const sub = await reg?.pushManager.getSubscription();
    setPush(sub ? "on" : "off");
    fetch("/api/admin/push").then((r) => r.json()).then((d) => setDevices(d.devices?.length ?? 0)).catch(() => {});
  }, []);

  useEffect(() => { refreshPush(); }, [refreshPush]);

  // close on outside click / Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (panelRef.current && !panelRef.current.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const unread = items.filter((i) => !seenAt || i.at > seenAt).length;

  const toggleOpen = () => {
    setOpen((o) => {
      if (!o && items[0]) {
        // opening marks everything as seen
        localStorage.setItem(SEEN_KEY, items[0].at);
        setTimeout(() => setSeenAt(items[0].at), 1500);
      }
      return !o;
    });
  };

  const enablePush = async () => {
    setMsg(null);
    setPush("busy");
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") { setPush(perm === "denied" ? "denied" : "off"); return; }
      const reg = await navigator.serviceWorker.register("/admin-sw.js", { scope: "/admin/" });
      await navigator.serviceWorker.ready;
      const { publicKey } = await fetch("/api/admin/push").then((r) => r.json());
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(publicKey) });
      const ua = navigator.userAgent;
      const device = /Android/i.test(ua) ? "Android" : /iPhone|iPad/i.test(ua) ? "iPhone / iPad" : /Mac/i.test(ua) ? "Mac" : /Windows/i.test(ua) ? "Windows" : "Navigateur";
      const res = await fetch("/api/admin/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: sub.toJSON(), device }) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setMsg("Alertes activées sur cet appareil.");
    } catch (err) {
      console.error(err);
      setMsg("Impossible d'activer les alertes sur ce navigateur.");
    } finally {
      refreshPush();
    }
  };

  const disablePush = async () => {
    setPush("busy");
    const reg = await navigator.serviceWorker.getRegistration("/admin/");
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await fetch("/api/admin/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) }).catch(() => {});
      await sub.unsubscribe().catch(() => {});
    }
    setMsg("Alertes désactivées sur cet appareil.");
    refreshPush();
  };

  const test = async () => {
    setMsg(null);
    const r = await fetch("/api/admin/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ test: true }) }).then((x) => x.json()).catch(() => null);
    setMsg(r?.sent ? `Test envoyé à ${r.sent} appareil${r.sent > 1 ? "s" : ""}.` : "Aucun appareil n'a reçu le test.");
  };

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        onClick={toggleOpen}
        aria-label={unread ? `Notifications (${unread} non lues)` : "Notifications"}
        aria-expanded={open}
        className={cn(
          "relative w-10 h-10 rounded-xl flex items-center justify-center border transition-all",
          open ? "bg-[#c9a84c]/15 border-[#c9a84c]/40 text-[#f0d78c]" : "bg-white/[0.03] border-white/[0.07] text-white/60 hover:text-white hover:border-white/15",
        )}
      >
        {unread ? <BellRing className="w-[18px] h-[18px]" /> : <Bell className="w-[18px] h-[18px]" />}
        {unread > 0 && (
          <span className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-[#f0d78c] to-[#c9a84c] text-[#0b0b12] text-[10px] font-bold flex items-center justify-center shadow-[0_0_12px_rgba(201,168,76,0.6)]">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="absolute end-0 mt-2 w-[min(380px,calc(100vw-24px))] rounded-2xl border border-white/[0.08] bg-[#0e0e17]/95 backdrop-blur-xl shadow-[0_24px_60px_rgba(0,0,0,0.6)] overflow-hidden z-50"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06]">
              <p className="text-sm font-semibold text-white">Notifications</p>
              <button onClick={() => setOpen(false)} className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/5" aria-label="Fermer"><X className="w-4 h-4" /></button>
            </div>

            {/* Push on this device */}
            <div className="px-4 py-3 border-b border-white/[0.06] bg-gradient-to-r from-[#c9a84c]/[0.07] to-transparent">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#c9a84c]/15 border border-[#c9a84c]/25 flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4 text-[#f0d78c]" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-white">Alertes sur cet appareil</p>
                  <p className="text-[11px] text-white/50 leading-snug mt-0.5">
                    {push === "on" && `Activées · ${devices} appareil${devices > 1 ? "s" : ""} au total. Vous êtes alerté à chaque commande et paiement, même onglet fermé.`}
                    {push === "off" && "Recevez une notification à chaque nouvelle commande et paiement, même onglet fermé."}
                    {push === "busy" && "Un instant…"}
                    {push === "denied" && "Bloquées par le navigateur : autorisez les notifications pour starnomina.com dans les réglages du site."}
                    {push === "unsupported" && "Ce navigateur ne gère pas les notifications push (sur iPhone : ajoutez d'abord l'admin à l'écran d'accueil)."}
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {push === "off" && (
                      <button onClick={enablePush} className="px-3 py-1.5 rounded-lg text-[12px] font-semibold text-[#0b0b12] bg-gradient-to-r from-[#f0d78c] to-[#c9a84c] hover:brightness-110">Activer</button>
                    )}
                    {push === "on" && (
                      <>
                        <button onClick={test} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#f0d78c] border border-[#c9a84c]/35 hover:bg-[#c9a84c]/10"><Send className="w-3 h-3" />Envoyer un test</button>
                        <button onClick={disablePush} className="px-3 py-1.5 rounded-lg text-[12px] text-white/50 hover:text-white hover:bg-white/5">Désactiver</button>
                      </>
                    )}
                  </div>
                  {msg && <p className="text-[11px] text-[#f0d78c] mt-2">{msg}</p>}
                </div>
              </div>
            </div>

            {/* Feed */}
            <div className="max-h-[360px] overflow-y-auto">
              {items.length === 0 ? (
                <div className="px-4 py-10 text-center">
                  <Bell className="w-6 h-6 mx-auto text-white/20" />
                  <p className="text-[13px] text-white/50 mt-2">Rien de nouveau pour l&apos;instant.</p>
                </div>
              ) : (
                items.map((it) => {
                  const Icon = ICONS[it.type];
                  const isNew = !seenAt || it.at > seenAt;
                  return (
                    <Link key={it.id} href={it.href} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 hover:bg-white/[0.03] border-b border-white/[0.04] last:border-0">
                      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border", isNew ? "bg-[#c9a84c]/12 border-[#c9a84c]/30 text-[#f0d78c]" : "bg-white/[0.03] border-white/[0.06] text-white/45")}>
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={cn("text-[13px] truncate", isNew ? "text-white font-medium" : "text-white/75")}>{it.title}</p>
                        <p className="text-[11px] text-white/45 truncate">{it.detail}</p>
                      </div>
                      <span className="text-[10px] text-white/35 whitespace-nowrap pt-0.5">{timeAgo(it.at)}</span>
                    </Link>
                  );
                })
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
