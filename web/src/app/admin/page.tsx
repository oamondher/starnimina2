"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  DollarSign, ShoppingBag, Star, TrendingUp,
  Clock, CheckCircle, Truck, Package, AlertCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Stats = {
  overview: {
    totalOrders: number;
    paidOrders: number;
    pendingOrders: number;
    refundedOrders: number;
    processingOrders: number;
    shippedOrders: number;
    deliveredOrders: number;
    todayOrders: number;
    monthOrders: number;
  };
  revenue: { total: number; month: number; currency: string };
  stars: { available: number; total: number; named: number };
  recentOrders: RecentOrder[];
};

type RecentOrder = {
  id: string;
  registrationCode: string;
  starName: string;
  buyerName: string;
  buyerEmail: string;
  packageType: string;
  price: number;
  paymentStatus: string;
  orderStatus: string;
  createdAt: string;
};

const paymentBadge: Record<string, { cls: string; label: string }> = {
  paid: { cls: "bg-green-500/10 text-green-400 border-green-500/20", label: "Paid" },
  pending: { cls: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20", label: "Pending" },
  refunded: { cls: "bg-red-500/10 text-red-400 border-red-500/20", label: "Refunded" },
};

const orderBadge: Record<string, { cls: string; label: string }> = {
  processing: { cls: "bg-blue-500/10 text-blue-400 border-blue-500/20", label: "Processing" },
  shipped: { cls: "bg-purple-500/10 text-purple-400 border-purple-500/20", label: "Shipped" },
  delivered: { cls: "bg-green-500/10 text-green-400 border-green-500/20", label: "Delivered" },
};

export default function AdminDashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/stats")
      .then(r => r.json())
      .then(d => { setStats(d); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-500">
        <div className="animate-spin w-6 h-6 border-2 border-yellow-400 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!stats) {
    return <div className="text-center text-red-400 py-12">Failed to load dashboard data</div>;
  }

  const { overview, revenue, stars, recentOrders } = stats;

  const cards = [
    { label: "Total Revenue", value: `${revenue.total.toLocaleString()} TND`, icon: DollarSign, color: "text-green-400 bg-green-400/10", sub: `${revenue.month.toLocaleString()} TND this month` },
    { label: "Total Orders", value: overview.totalOrders, icon: ShoppingBag, color: "text-blue-400 bg-blue-400/10", sub: `${overview.todayOrders} today · ${overview.monthOrders} this month` },
    { label: "Pending Payment", value: overview.pendingOrders, icon: AlertCircle, color: "text-yellow-400 bg-yellow-400/10", sub: `${overview.paidOrders} paid · ${overview.refundedOrders} refunded` },
    { label: "Stars Named", value: stars.named.toLocaleString(), icon: Star, color: "text-purple-400 bg-purple-400/10", sub: `${stars.available.toLocaleString()} / ${stars.total.toLocaleString()} available` },
  ];

  const orderCards = [
    { label: "Processing", value: overview.processingOrders, icon: Clock, color: "text-blue-400" },
    { label: "Shipped", value: overview.shippedOrders, icon: Truck, color: "text-purple-400" },
    { label: "Delivered", value: overview.deliveredOrders, icon: CheckCircle, color: "text-green-400" },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Overview of your StarNomina business</p>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(card => (
          <div key={card.label} className="bg-white/5 border border-white/10 rounded-xl p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs text-gray-500 uppercase tracking-wider">{card.label}</span>
              <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", card.color)}>
                <card.icon className="w-4 h-4" />
              </div>
            </div>
            <p className="text-2xl font-bold">{card.value}</p>
            <p className="text-xs text-gray-500 mt-1">{card.sub}</p>
          </div>
        ))}
      </div>

      {/* Order status cards */}
      <div className="grid grid-cols-3 gap-4">
        {orderCards.map(card => (
          <div key={card.label} className="bg-white/5 border border-white/10 rounded-xl p-4 flex items-center gap-3">
            <card.icon className={cn("w-5 h-5", card.color)} />
            <div>
              <p className="text-lg font-bold">{card.value}</p>
              <p className="text-xs text-gray-500">{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Recent orders */}
      <div className="bg-white/5 border border-white/10 rounded-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
          <h2 className="font-bold text-sm">Recent Orders</h2>
          <Link href="/admin/orders" className="text-xs text-yellow-400 hover:text-yellow-300">
            View all →
          </Link>
        </div>
        <div className="divide-y divide-white/5">
          {recentOrders.length === 0 ? (
            <div className="px-4 py-8 text-center text-gray-500 text-sm">
              <Package className="w-8 h-8 mx-auto mb-2 opacity-30" />
              No orders yet
            </div>
          ) : (
            recentOrders.map(order => {
              const pb = paymentBadge[order.paymentStatus] ?? paymentBadge.pending;
              const ob = orderBadge[order.orderStatus] ?? orderBadge.processing;
              return (
                <div key={order.id} className="px-4 py-3 flex items-center gap-4 hover:bg-white/[0.02] transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-mono text-xs text-yellow-400">{order.registrationCode}</span>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full border", pb.cls)}>{pb.label}</span>
                      <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full border", ob.cls)}>{ob.label}</span>
                    </div>
                    <p className="text-sm truncate">
                      <span className="text-white font-medium">{order.starName}</span>
                      <span className="text-gray-500"> — {order.buyerName}</span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-sm">{order.price} TND</p>
                    <p className="text-[10px] text-gray-500">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
