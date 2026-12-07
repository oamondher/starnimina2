"use client";
import { useEffect, useState, useCallback } from "react";
import {
  Search, ChevronLeft, ChevronRight, Eye, Truck, CheckCircle,
  XCircle, Package, Filter, Download, RefreshCw, Phone, PhoneCall,
  FileText, Map, Image, Heart,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Order = {
  id: string;
  registrationCode: string;
  starName: string;
  dedicatedTo: string | null;
  personalMessage: string | null;
  occasion: string;
  dedicationDate: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string | null;
  packageType: string;
  deliveryType: string;
  certificateDesign: string;
  price: number;
  currency: string;
  paymentStatus: string;
  paymentMethod: string | null;
  orderStatus: string;
  trackingNumber: string | null;
  shippingName: string | null;
  shippingAddress: string | null;
  shippingCity: string | null;
  shippingCountry: string | null;
  shippingZip: string | null;
  secondStarId: string | null;
  createdAt: string;
  star: {
    id: string;
    ra: number;
    dec: number;
    mag: number;
    constellation: string | null;
    properName: string | null;
    hipId: number | null;
  };
};

const paymentBadge: Record<string, { cls: string; label: string }> = {
  paid: { cls: "bg-green-500/10 text-green-400 border-green-500/20", label: "Paid" },
  pending: { cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20", label: "Pending" },
  refunded: { cls: "bg-red-500/10 text-red-400 border-red-500/20", label: "Refunded" },
};

const paymentMethodLabel: Record<string, { name: string; color: string }> = {
  flouci: { name: "Flouci", color: "text-[#FFD700]" },
  binance: { name: "Binance Pay", color: "text-[#F0B90B]" },
  virement: { name: "Virement Bancaire", color: "text-blue-400" },
  cod: { name: "Cash à la livraison", color: "text-green-400" },
  stripe: { name: "Stripe", color: "text-purple-400" },
};

const orderBadge: Record<string, { cls: string; label: string }> = {
  pending_confirmation: { cls: "bg-orange-500/10 text-orange-400 border-orange-500/20", label: "Awaiting Call" },
  processing: { cls: "bg-blue-500/10 text-blue-400 border-blue-500/20", label: "Processing" },
  shipped: { cls: "bg-purple-500/10 text-purple-400 border-purple-500/20", label: "Shipped" },
  delivered: { cls: "bg-green-500/10 text-green-400 border-green-500/20", label: "Delivered" },
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [updating, setUpdating] = useState(false);

  // Deep links from the dashboard / notifications: ?search=SR-… &status=… &orderStatus=…
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const s = p.get("search"); if (s) setSearch(s);
    const st = p.get("status"); if (st) setStatusFilter(st);
    const os = p.get("orderStatus"); if (os) setOrderStatusFilter(os);
  }, []);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: page.toString(), limit: "15" });
    if (search) params.set("search", search);
    if (statusFilter) params.set("status", statusFilter);
    if (orderStatusFilter) params.set("orderStatus", orderStatusFilter);

    try {
      const res = await fetch(`/api/admin/orders?${params}`);
      const data = await res.json();
      setOrders(data.orders ?? []);
      setTotalPages(data.totalPages ?? 1);
      setTotal(data.total ?? 0);
    } catch {
      console.error("Failed to fetch orders");
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, orderStatusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const updateOrder = async (id: string, data: Record<string, string>) => {
    setUpdating(true);
    try {
      const res = await fetch("/api/admin/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...data }),
      });
      const result = await res.json();
      if (result.order) {
        setOrders(prev => prev.map(o => o.id === id ? result.order : o));
        if (selectedOrder?.id === id) setSelectedOrder(result.order);
      }
    } catch {
      console.error("Failed to update order");
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Orders</h1>
          <p className="text-gray-500 text-sm mt-0.5">{total} total orders</p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/api/admin/guide"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 text-xs font-semibold hover:bg-yellow-400/20 transition-all"
          >
            <FileText className="w-3.5 h-3.5" /> Star Guide
          </a>
          <button onClick={fetchOrders} className="p-2 rounded-lg hover:bg-white/5 text-gray-400">
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
          <input
            type="text"
            value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name, email, code, star..."
            className="w-full bg-white/5 border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-yellow-400/50"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
        >
          <option value="">All Payments</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
        </select>
        <select
          value={orderStatusFilter}
          onChange={e => { setOrderStatusFilter(e.target.value); setPage(1); }}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="pending_confirmation">Awaiting Call</option>
          <option value="processing">Processing</option>
          <option value="shipped">Shipped</option>
          <option value="delivered">Delivered</option>
        </select>
      </div>

      {/* Orders table */}
      <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/5 text-gray-500 text-xs uppercase">
                <th className="text-left px-4 py-3">Code</th>
                <th className="text-left px-4 py-3">Star / Customer</th>
                <th className="text-left px-4 py-3">Type</th>
                <th className="text-left px-4 py-3">Payment</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Amount</th>
                <th className="text-left px-4 py-3">Date</th>
                <th className="text-right px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-500">
                    <div className="animate-spin w-5 h-5 border-2 border-yellow-400 border-t-transparent rounded-full mx-auto" />
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-gray-500">
                    <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No orders found
                  </td>
                </tr>
              ) : (
                orders.map(order => {
                  const pb = paymentBadge[order.paymentStatus] ?? paymentBadge.pending;
                  const ob = orderBadge[order.orderStatus] ?? orderBadge.processing;
                  return (
                    <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-yellow-400">{order.registrationCode}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium truncate max-w-[180px]">{order.starName}</p>
                        <p className="text-xs text-gray-500 truncate max-w-[180px]">{order.buyerName} · {order.buyerEmail}</p>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className="capitalize text-xs bg-white/5 px-2 py-1 rounded-lg">{order.packageType}</span>
                          {order.deliveryType === "giftbox" && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20">COD</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", pb.cls)}>{pb.label}</span>
                          {order.paymentMethod && (
                            <span className={cn("text-[10px]", paymentMethodLabel[order.paymentMethod]?.color || "text-gray-400")}>
                              {paymentMethodLabel[order.paymentMethod]?.name || order.paymentMethod}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={cn("text-[10px] px-2 py-0.5 rounded-full border", ob.cls)}>{ob.label}</span>
                      </td>
                      <td className="px-4 py-3 font-bold">{order.price} TND</td>
                      <td className="px-4 py-3 text-gray-400 text-xs">
                        {new Date(order.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {order.deliveryType === "giftbox" && order.buyerPhone && order.orderStatus === "pending_confirmation" && (
                            <a
                              href={`tel:${order.buyerPhone}`}
                              className="p-1.5 rounded-lg hover:bg-green-500/10 text-green-400 transition-colors"
                              title={`Call ${order.buyerPhone}`}
                            >
                              <PhoneCall className="w-4 h-4" />
                            </a>
                          )}
                          <button
                            onClick={() => setSelectedOrder(order)}
                            className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
                            title="View details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-white/5">
            <p className="text-xs text-gray-500">
              Page {page} of {totalPages} ({total} total)
            </p>
            <div className="flex gap-1">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Order detail drawer */}
      {selectedOrder && (
        <OrderDetailDrawer
          order={selectedOrder}
          onClose={() => setSelectedOrder(null)}
          onUpdate={updateOrder}
          updating={updating}
        />
      )}
    </div>
  );
}

/* ─── Order detail side drawer ─── */
function OrderDetailDrawer({
  order,
  onClose,
  onUpdate,
  updating,
}: {
  order: Order;
  onClose: () => void;
  onUpdate: (id: string, data: Record<string, string>) => Promise<void>;
  updating: boolean;
}) {
  const [trackingInput, setTrackingInput] = useState(order.trackingNumber ?? "");

  const pb = paymentBadge[order.paymentStatus] ?? paymentBadge.pending;
  const ob = orderBadge[order.orderStatus] ?? orderBadge.processing;

  /** Download a PDF endpoint as a PNG image by rendering onto a canvas via pdf.js */
  const downloadAsPng = async (pdfUrl: string, filename: string) => {
    try {
      // Dynamically load pdf.js
      const pdfjsLib = await import("pdfjs-dist");
      pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

      const res = await fetch(pdfUrl);
      const arrayBuffer = await res.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const pdfPage = await pdf.getPage(1);

      const scale = 3; // High-res
      const viewport = pdfPage.getViewport({ scale });

      const canvas = document.createElement("canvas");
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d")!;

      await pdfPage.render({ canvasContext: ctx, viewport, canvas } as never).promise;

      canvas.toBlob((blob) => {
        if (!blob) return;
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${filename}.png`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      }, "image/png");
    } catch (err) {
      console.error("PNG export failed:", err);
      alert("PNG export failed. The PDF will download instead.");
      window.open(pdfUrl, "_blank");
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-50 bg-black/70" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-xl bg-[#0d1117] border-l border-white/[0.06] overflow-y-auto shadow-2xl">
        <div className="p-6 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs text-[#c9a84c] font-medium">{order.registrationCode}</p>
              <h2 className="text-xl font-bold mt-0.5 text-white">{order.starName}</h2>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/[0.06] border border-white/[0.08]">
              <XCircle className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Badges + Visual Timeline */}
          <div className="flex gap-2 flex-wrap">
            <span className={cn("text-xs px-2.5 py-1 rounded-full border", pb.cls)}>{pb.label}</span>
            <span className={cn("text-xs px-2.5 py-1 rounded-full border", ob.cls)}>{ob.label}</span>
            <span className="text-xs px-2.5 py-1 rounded-full border border-white/10 bg-white/5 capitalize">
              {order.packageType}
            </span>
          </div>

          {/* ═══ VISUAL TIMELINE ═══ */}
          <div className="bg-white/[0.02] border border-white/[0.06] rounded-xl p-4">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-3 font-medium">Progression de la commande</p>
            <div className="flex items-center gap-0">
              {[
                { key: "created", label: "Créée", done: true },
                { key: "paid", label: "Payée", done: order.paymentStatus === "paid" },
                { key: "processing", label: "Validée", done: ["processing", "shipped", "delivered"].includes(order.orderStatus) },
                { key: "shipped", label: "Expédiée", done: ["shipped", "delivered"].includes(order.orderStatus) },
                { key: "delivered", label: "Livrée", done: order.orderStatus === "delivered" },
              ].map((step, i, arr) => (
                <div key={step.key} className="flex items-center flex-1">
                  <div className="flex flex-col items-center gap-1.5">
                    <div className={cn(
                      "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border-2 transition-all",
                      step.done
                        ? "bg-[#c9a84c] border-[#c9a84c] text-black"
                        : "border-white/20 text-gray-600"
                    )}>
                      {step.done ? "✓" : i + 1}
                    </div>
                    <span className={cn("text-[10px] whitespace-nowrap", step.done ? "text-white" : "text-gray-600")}>{step.label}</span>
                  </div>
                  {i < arr.length - 1 && (
                    <div className={cn("flex-1 h-[2px] mx-1 rounded-full transition-all", step.done ? "bg-[#c9a84c]" : "bg-white/10")} />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* ═══ LIVE DOCUMENT PREVIEW ═══ */}
          <div className="border-t border-white/5 pt-4">
            <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-3">Aperçu des documents</h3>
            <div className="grid grid-cols-2 gap-3">
              {/* Certificate preview */}
              <div className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-white/[0.08] bg-[#030612]">
                <iframe
                  src={`/api/admin/certificate/${order.id}`}
                  className="absolute inset-0 w-full h-full scale-[0.5] origin-top-left pointer-events-none"
                  style={{ width: "200%", height: "200%" }}
                  title="Certificate Preview"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                  <span className="text-[10px] text-white font-medium">📜 Certificat</span>
                </div>
              </div>
              {/* Star Map preview */}
              <div className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-white/[0.08] bg-[#030612]">
                <iframe
                  src={`/api/admin/starmap/${order.id}`}
                  className="absolute inset-0 w-full h-full scale-[0.5] origin-top-left pointer-events-none"
                  style={{ width: "200%", height: "200%" }}
                  title="Star Map Preview"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                  <span className="text-[10px] text-white font-medium">🌌 Carte du Ciel</span>
                </div>
              </div>
              {/* Keepsake Card preview */}
              <div className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-white/[0.08] bg-[#030612]">
                <iframe
                  src={`/api/admin/keepsakecard/${order.id}`}
                  className="absolute inset-0 w-full h-full scale-[0.5] origin-top-left pointer-events-none"
                  style={{ width: "200%", height: "200%" }}
                  title="Keepsake Card Preview"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                  <span className="text-[10px] text-white font-medium">💳 Keepsake Card</span>
                </div>
              </div>
              {/* Binary Card (if applicable) */}
              {order.secondStarId && (
                <div className="group relative aspect-[3/4] rounded-xl overflow-hidden border border-white/[0.08] bg-[#030612]">
                  <iframe
                    src={`/api/admin/binarycard/${order.id}`}
                    className="absolute inset-0 w-full h-full scale-[0.5] origin-top-left pointer-events-none"
                    style={{ width: "200%", height: "200%" }}
                    title="Binary Card Preview"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                    <span className="text-[10px] text-white font-medium">⭐ Binary Card</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Star Info */}
          <Section title="Star Details">
            <Field label="Star Name" value={order.starName} />
            {order.dedicatedTo && <Field label="Dedicated To" value={order.dedicatedTo} />}
            <Field label="Occasion" value={order.occasion} />
            <Field label="Dedication Date" value={new Date(order.dedicationDate).toLocaleDateString()} />
            <Field label="Coordinates" value={`RA ${order.star.ra.toFixed(4)}h · Dec ${order.star.dec.toFixed(4)}°`} />
            <Field label="Constellation" value={order.star.constellation ?? "—"} />
            <Field label="Magnitude" value={order.star.mag.toFixed(2)} />
            {order.star.hipId && <Field label="HIP ID" value={order.star.hipId.toString()} />}
            {order.personalMessage && <Field label="Personal Message" value={order.personalMessage} />}
          </Section>

          {/* Customer Info */}
          <Section title="Customer">
            <Field label="Name" value={order.buyerName} />
            <Field label="Email" value={order.buyerEmail} />
            {order.buyerPhone && <Field label="Phone" value={order.buyerPhone} />}
            {order.deliveryType && <Field label="Delivery" value={order.deliveryType === "giftbox" ? "📦 Gift Box (COD)" : "⚡ Digital"} />}
          </Section>

          {/* COD Call & Confirm action — prominent for pending orders */}
          {order.deliveryType === "giftbox" && order.buyerPhone && (
            <div className="bg-gradient-to-br from-orange-500/5 to-amber-500/5 border border-orange-500/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-orange-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Call Customer</p>
                  <p className="text-[11px] text-gray-500">Confirm order & arrange delivery</p>
                </div>
              </div>
              <a
                href={`tel:${order.buyerPhone}`}
                className="flex items-center justify-center gap-2 w-full bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg py-2.5 text-sm font-semibold hover:bg-green-500/20 transition-all"
              >
                <PhoneCall className="w-4 h-4" />
                {order.buyerPhone}
              </a>
              {order.orderStatus === "pending_confirmation" && (
                <button
                  onClick={() => onUpdate(order.id, { orderStatus: "processing", paymentStatus: "paid" })}
                  disabled={updating}
                  className="w-full flex items-center justify-center gap-2 bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 rounded-lg py-2.5 text-sm font-semibold hover:bg-yellow-400/20 transition-all disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4" />
                  Confirm Order (Called & Verified)
                </button>
              )}
            </div>
          )}

          {/* Validate Manual Payment — for flouci/binance/virement orders */}
          {order.paymentMethod && ["flouci", "binance", "virement"].includes(order.paymentMethod) && order.paymentStatus !== "paid" && (
            <div className="bg-gradient-to-br from-amber-500/5 to-yellow-500/5 border border-amber-500/20 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-amber-400" />
                <div>
                  <p className="text-sm font-semibold text-white">Valider le paiement</p>
                  <p className="text-[11px] text-gray-500">
                    Méthode : <span className={paymentMethodLabel[order.paymentMethod]?.color || "text-white"}>
                      {paymentMethodLabel[order.paymentMethod]?.name || order.paymentMethod}
                    </span>
                  </p>
                </div>
              </div>
              <div className="bg-black/20 rounded-lg p-3 text-xs text-gray-400 space-y-1">
                <p><strong className="text-white">Client :</strong> {order.buyerName}</p>
                <p><strong className="text-white">Email :</strong> {order.buyerEmail}</p>
                <p><strong className="text-white">Montant :</strong> {order.price} {order.currency}</p>
                <p><strong className="text-white">Code :</strong> <span className="text-yellow-400 font-mono">{order.registrationCode}</span></p>
              </div>
              <button
                onClick={() => onUpdate(order.id, { paymentStatus: "paid", orderStatus: "processing" })}
                disabled={updating}
                className="w-full flex items-center justify-center gap-2 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg py-3 text-sm font-bold hover:bg-green-500/20 transition-all disabled:opacity-50"
              >
                <CheckCircle className="w-5 h-5" />
                ✅ Paiement reçu — Valider la commande
              </button>
            </div>
          )}

          {/* Shipping */}
          {order.shippingName && (
            <Section title="Shipping">
              <Field label="Name" value={order.shippingName} />
              <Field label="Address" value={order.shippingAddress ?? "—"} />
              <Field label="City" value={order.shippingCity ?? "—"} />
              <Field label="Country" value={order.shippingCountry ?? "—"} />
              <Field label="ZIP" value={order.shippingZip ?? "—"} />
            </Section>
          )}

          {/* Payment */}
          <Section title="Payment">
            <Field label="Amount" value={`${order.price} ${order.currency}`} />
            <Field label="Design" value={order.certificateDesign} />
            <Field label="Order Date" value={new Date(order.createdAt).toLocaleString()} />
          </Section>

          {/* Actions */}
          <Section title="Actions">
            {/* Payment status */}
            <div className="space-y-2">
              <label className="text-xs text-gray-500">Payment Status</label>
              <div className="flex gap-2">
                {["pending", "paid", "refunded"].map(s => (
                  <button
                    key={s}
                    disabled={updating || order.paymentStatus === s}
                    onClick={() => onUpdate(order.id, { paymentStatus: s })}
                    className={cn(
                      "text-xs px-3 py-1.5 rounded-lg border transition-all capitalize",
                      order.paymentStatus === s
                        ? "border-yellow-400 bg-yellow-400/10 text-yellow-400"
                        : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30"
                    )}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Order status */}
            <div className="space-y-2 mt-4">
              <label className="text-xs text-gray-500">Order Status</label>
              <div className="flex gap-2 flex-wrap">
                {["pending_confirmation", "processing", "shipped", "delivered"].map(s => (
                  <button
                    key={s}
                    disabled={updating || order.orderStatus === s}
                    onClick={() => onUpdate(order.id, { orderStatus: s })}
                    className={cn(
                      "text-xs px-3 py-1.5 rounded-lg border transition-all capitalize flex items-center gap-1",
                      order.orderStatus === s
                        ? "border-yellow-400 bg-yellow-400/10 text-yellow-400"
                        : "border-white/10 bg-white/5 text-gray-400 hover:border-white/30"
                    )}
                  >
                    {s === "shipped" && <Truck className="w-3 h-3" />}
                    {s === "delivered" && <CheckCircle className="w-3 h-3" />}
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Tracking number */}
            <div className="space-y-2 mt-4">
              <label className="text-xs text-gray-500">Tracking Number</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={trackingInput}
                  onChange={e => setTrackingInput(e.target.value)}
                  placeholder="Enter tracking number"
                  className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-yellow-400/50"
                />
                <button
                  onClick={() => onUpdate(order.id, { trackingNumber: trackingInput })}
                  disabled={updating}
                  className="px-3 py-2 bg-yellow-400/10 border border-yellow-400/30 rounded-lg text-yellow-400 text-xs hover:bg-yellow-400/20 disabled:opacity-50"
                >
                  Save
                </button>
              </div>
            </div>
          </Section>

          {/* Downloads — Certificate & Star Map (PDF + PNG) */}
          <Section title="Downloads">
            <p className="text-[11px] text-gray-500 mb-3">Download certificate and star map to include in the gift box delivery.</p>

            {/* Certificate */}
            <div className="space-y-2 mb-4">
              <p className="text-xs font-semibold text-white/80 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-yellow-400" /> Certificate</p>
              <div className="flex gap-2">
                <a
                  href={`/api/admin/certificate/${order.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-yellow-400/10 border border-yellow-400/30 text-yellow-400 rounded-lg py-2.5 hover:bg-yellow-400/20 transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </a>
                <button
                  onClick={() => downloadAsPng(`/api/admin/certificate/${order.id}`, `Certificate-${order.registrationCode}`)}
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-indigo-400/10 border border-indigo-400/30 text-indigo-400 rounded-lg py-2.5 hover:bg-indigo-400/20 transition-all"
                >
                  <Image className="w-3.5 h-3.5" /> PNG
                </button>
              </div>
            </div>

            {/* Star Map */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white/80 flex items-center gap-1.5"><Map className="w-3.5 h-3.5 text-purple-400" /> Star Map</p>
              <div className="flex gap-2">
                <a
                  href={`/api/admin/starmap/${order.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-purple-400/10 border border-purple-400/30 text-purple-400 rounded-lg py-2.5 hover:bg-purple-400/20 transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </a>
                <button
                  onClick={() => downloadAsPng(`/api/admin/starmap/${order.id}`, `StarMap-${order.registrationCode}`)}
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-indigo-400/10 border border-indigo-400/30 text-indigo-400 rounded-lg py-2.5 hover:bg-indigo-400/20 transition-all"
                >
                  <Image className="w-3.5 h-3.5" /> PNG
                </button>
              </div>
            </div>

            {/* Keepsake Card — for all packages */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white/80 flex items-center gap-1.5"><Heart className="w-3.5 h-3.5 text-pink-400" /> Keepsake Card</p>
              <div className="flex gap-2">
                <a
                  href={`/api/admin/keepsakecard/${order.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-pink-400/10 border border-pink-400/30 text-pink-400 rounded-lg py-2.5 hover:bg-pink-400/20 transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </a>
                <button
                  onClick={() => downloadAsPng(`/api/admin/keepsakecard/${order.id}`, `KeepsakeCard-${order.registrationCode}`)}
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-indigo-400/10 border border-indigo-400/30 text-indigo-400 rounded-lg py-2.5 hover:bg-indigo-400/20 transition-all"
                >
                  <Image className="w-3.5 h-3.5" /> PNG
                </button>
              </div>
            </div>

            {/* Star Guide Booklet */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-white/80 flex items-center gap-1.5"><FileText className="w-3.5 h-3.5 text-emerald-400" /> Star Guide</p>
              <div className="flex gap-2">
                <a
                  href="/api/admin/guide"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-emerald-400/10 border border-emerald-400/30 text-emerald-400 rounded-lg py-2.5 hover:bg-emerald-400/20 transition-all"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </a>
                <button
                  onClick={() => downloadAsPng(`/api/admin/guide`, `StarGuide`)}
                  className="flex-1 flex items-center justify-center gap-2 text-xs font-semibold bg-indigo-400/10 border border-indigo-400/30 text-indigo-400 rounded-lg py-2.5 hover:bg-indigo-400/20 transition-all"
                >
                  <Image className="w-3.5 h-3.5" /> PNG
                </button>
              </div>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-white/5 pt-4">
      <h3 className="text-xs text-gray-500 uppercase tracking-wider mb-3">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-white text-right max-w-[60%] break-words">{value}</span>
    </div>
  );
}
