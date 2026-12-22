
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import LogoutButton from "../components/LogoutButton";
import DashboardProfileHeader from "./components/DashboardProfileHeader";

const API_ROOT = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const API_BASE_URL = API_ROOT.endsWith("/api")
  ? API_ROOT
  : `${API_ROOT}/api`;

interface Batch {
  _id?: string;
  title?: string;
  district?: string;
  image?: string;
  harvestDate?: string;
}

interface Order {
  _id: string;
  status: string;
  paymentStatus: string;
  quantityKg: number;
  pricePerKg: number;
  totalAmount: number;
  createdAt: string;
  batchId?: Batch | string;
}

interface OrderResponse {
  success?: boolean;
  data?: Order[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  message?: string;
}

const formatDate = (value: string) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (value: number) =>
  `৳${(Number(value) || 0).toLocaleString("en-BD")}`;

const paymentStyle = (status: string) => {
  switch (status?.toLowerCase()) {
    case "paid":
    case "succeeded":
      return "bg-green-100 text-green-800";

    case "pending":
    case "unpaid":
      return "bg-amber-100 text-amber-800";

    case "refund_pending":
      return "bg-orange-100 text-orange-800";

    case "refunded":
      return "bg-blue-100 text-blue-800";

    case "failed":
      return "bg-red-100 text-red-800";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

const orderStyle = (status: string) => {
  switch (status?.toLowerCase()) {
    case "confirmed":
      return "bg-green-100 text-green-800";

    case "dispatched":
      return "bg-blue-100 text-blue-800";

    case "delivered":
    case "completed":
      return "bg-emerald-100 text-emerald-800";

    case "pending":
      return "bg-amber-100 text-amber-800";

    case "cancelled":
    case "failed":
      return "bg-red-100 text-red-800";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

const orderFilters = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "dispatched", label: "Dispatched" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "failed", label: "Failed" },
];

export default function DashboardPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/my-orders?page=1&limit=50`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const result: OrderResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        window.location.assign("/login?redirect=/dashboard");
        return;
      }

      if (!response.ok || result.success === false) {
        throw new Error(
          result.message || "Unable to load your orders."
        );
      }

      setOrders(Array.isArray(result.data) ? result.data : []);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const filteredOrders =
    filter === "all"
      ? orders
      : orders.filter(
          (order) => order.status?.toLowerCase() === filter
        );

  // Orders that are still in progress.
  const activeOrders = orders.filter((order) =>
    ["pending", "confirmed", "dispatched"].includes(
      order.status?.toLowerCase()
    )
  );

  // Only successfully paid orders count toward spending.
  const paidOrders = orders.filter((order) =>
    ["paid", "succeeded"].includes(
      order.paymentStatus?.toLowerCase()
    )
  );

  const totalSpent = paidOrders.reduce(
    (total, order) => total + (Number(order.totalAmount) || 0),
    0
  );

  const totalKgPurchased = paidOrders.reduce(
    (total, order) => total + (Number(order.quantityKg) || 0),
    0
  );

  const pendingPayments = orders.filter((order) =>
    ["pending", "unpaid"].includes(
      order.paymentStatus?.toLowerCase()
    )
  ).length;

  return (
    <main className="min-h-screen bg-[#f8f8f1] text-[#1c2c22]">
      {/* Global Navbar is already provided by app/layout.tsx */}

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
        {/* Page Heading */}
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-[3px] text-[#78915e]">
              BUYER ACCOUNT
            </p>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#174b35] sm:text-4xl">
              My Dashboard
              <DashboardProfileHeader />
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              Manage your harvest pre-orders and track your payments.
            </p>
          </div>

          <Link
            href="/batches"
            className="inline-flex w-fit items-center justify-center rounded-md bg-[#174b35] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#103b2a]"
          >
            + Explore Harvests
          </Link>
        </div>

        {/* Error Message */}
        {error && (
          <div
            role="alert"
            className="mt-8 flex flex-col justify-between gap-4 rounded-lg border border-red-200 bg-red-50 p-5 text-sm text-red-700 sm:flex-row sm:items-center"
          >
            <span>{error}</span>

            <button
              type="button"
              onClick={() => void loadOrders()}
              disabled={loading}
              className="w-fit rounded-md border border-red-200 px-4 py-2 font-bold transition hover:bg-red-100 disabled:opacity-50"
            >
              Try again
            </button>
          </div>
        )}

        {/* Dashboard Statistics */}
        <section
          aria-label="Order statistics"
          className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          <SummaryCard
            label="Total Orders"
            value={orders.length.toString()}
            icon="📦"
            loading={loading}
          />

          <SummaryCard
            label="Active Orders"
            value={activeOrders.length.toString()}
            icon="🚚"
            loading={loading}
          />

          <SummaryCard
            label="Total Kg Purchased"
            value={`${totalKgPurchased.toLocaleString("en-BD")} kg`}
            icon="🌾"
            loading={loading}
          />

          <SummaryCard
            label="Total Spent"
            value={formatCurrency(totalSpent)}
            icon="৳"
            loading={loading}
          />
        </section>

        {/* Additional Payment Information */}
        <section className="mt-5 grid gap-5 sm:grid-cols-2">
          <div className="rounded-xl border border-[#e8ebe3] bg-white p-5">
            <p className="text-xs font-semibold text-gray-500">
              Pending Payments
            </p>

            <p className="mt-2 text-2xl font-extrabold text-amber-600">
              {loading ? "—" : pendingPayments}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Orders waiting for payment completion.
            </p>
          </div>

          <div className="rounded-xl border border-[#e8ebe3] bg-white p-5">
            <p className="text-xs font-semibold text-gray-500">
              Successfully Paid Orders
            </p>

            <p className="mt-2 text-2xl font-extrabold text-green-700">
              {loading ? "—" : paidOrders.length}
            </p>

            <p className="mt-1 text-xs text-gray-400">
              Orders with successful payment status.
            </p>
          </div>
        </section>

        {/* Orders Section */}
        <section className="mt-12 overflow-hidden rounded-xl border border-[#e8ebe3] bg-white">
          <div className="flex flex-col justify-between gap-5 border-b border-[#e8ebe3] p-6 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-extrabold text-[#174b35]">
                My Orders
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Your harvest pre-orders and their latest statuses.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void loadOrders()}
              disabled={loading}
              className="rounded-md border border-[#dce5d8] px-4 py-3 text-sm font-bold text-[#174b35] transition hover:bg-[#eaf1e8] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {/* Order Filters */}
          <div className="flex flex-wrap gap-2 border-b border-[#e8ebe3] px-6 py-4">
            {orderFilters.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setFilter(item.value)}
                aria-pressed={filter === item.value}
                className={`rounded-full px-4 py-2 text-xs font-bold transition ${
                  filter === item.value
                    ? "bg-[#174b35] text-white"
                    : "bg-[#f4f6f0] text-gray-600 hover:bg-[#eaf1e8]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Loading State */}
          {loading ? (
            <div
              className="p-12 text-center text-sm text-gray-500"
              role="status"
            >
              Loading your orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            /* Empty State */
            <div className="px-6 py-16 text-center">
              <div className="text-5xl" aria-hidden="true">
                🌾
              </div>

              <h3 className="mt-5 text-lg font-bold text-[#174b35]">
                No orders found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {filter === "all"
                  ? "You have not placed any harvest pre-orders yet."
                  : `There are no ${filter} orders.`}
              </p>

              <Link
                href="/batches"
                className="mt-6 inline-flex rounded-md bg-[#174b35] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#103b2a]"
              >
                Browse Harvests
              </Link>
            </div>
          ) : (
            /* Order List */
            <div className="divide-y divide-[#e8ebe3]">
              {filteredOrders.map((order) => {
                const batch =
                  typeof order.batchId === "object" &&
                  order.batchId !== null
                    ? order.batchId
                    : null;

                return (
                  <article
                    key={order._id}
                    className="flex flex-col gap-5 p-6 transition hover:bg-[#fcfcf8] sm:flex-row sm:items-center sm:justify-between"
                  >
                    {/* Order Information */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-bold text-[#174b35]">
                          {batch?.title || "Harvest order"}
                        </h3>

                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${paymentStyle(
                            order.paymentStatus
                          )}`}
                        >
                          {order.paymentStatus?.replace(/_/g, " ") ||
                            "Unknown"}
                        </span>

                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold uppercase ${orderStyle(
                            order.status
                          )}`}
                        >
                          {order.status || "Unknown"}
                        </span>
                      </div>

                      <p className="mt-2 break-all text-xs text-gray-500">
                        Order #{order._id}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-gray-500">
                        <span>🛒 {order.quantityKg} kg</span>

                        <span>
                          📍 {batch?.district || "Location unavailable"}
                        </span>

                        <span>📅 {formatDate(order.createdAt)}</span>
                      </div>

                      {batch?.harvestDate && (
                        <p className="mt-2 text-xs text-[#78915e]">
                          Harvest date: {formatDate(batch.harvestDate)}
                        </p>
                      )}
                    </div>

                    {/* Order Amount and Details */}
                    <div className="flex flex-wrap items-center justify-between gap-5 sm:justify-end">
                      <div className="text-left sm:text-right">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          Order total
                        </p>

                        <p className="mt-1 text-xl font-extrabold text-[#174b35]">
                          {formatCurrency(order.totalAmount)}
                        </p>

                        <p className="mt-1 text-xs text-gray-400">
                          {order.quantityKg} kg ×{" "}
                          {formatCurrency(order.pricePerKg)}/kg
                        </p>
                      </div>

                      <Link
                        href={`/dashboard/orders/${order._id}`}
                        className="inline-flex items-center justify-center rounded-md border border-[#dce5d8] px-4 py-3 text-xs font-bold text-[#174b35] transition hover:bg-[#eaf1e8]"
                      >
                        View Details →
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Payment Help */}
        <div className="mt-8 rounded-xl border border-[#e0e9d9] bg-[#edf3e9] p-6">
          <h3 className="font-bold text-[#174b35]">
            Need help with an order?
          </h3>

          <p className="mt-2 text-sm leading-6 text-gray-600">
            If your payment is pending or you notice an incorrect
            order status, check your order details before attempting
            another payment.
          </p>

          <Link
            href="/dashboard/payments"
            className="mt-4 inline-flex text-sm font-bold text-[#174b35] transition hover:text-[#78934e]"
          >
            View Payment History →
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-[#e8ebe3] bg-white py-7 text-center text-xs text-gray-400">
        © 2026 KrishiHaat. Fresh from farm to home.
      </footer>
    </main>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  loading,
}: {
  label: string;
  value: string;
  icon: string;
  loading: boolean;
}) {
  return (
    <div className="rounded-xl border border-[#e8ebe3] bg-white p-6">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-gray-500">
          {label}
        </p>

        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#eaf1e8] text-lg text-[#174b35]">
          {icon}
        </span>
      </div>

      <p className="mt-5 text-2xl font-extrabold text-[#174b35]">
        {loading ? "—" : value}
      </p>
    </div>
  );
}
