
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Buyer = {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
};

type Batch = {
  _id?: string;
  title?: string;
  image?: string;
  harvestDate?: string;
  district?: string;
};

type OperatorOrder = {
  _id: string;
  buyerId?: Buyer | string;
  batchId?: Batch | string;
  quantityKg: number;
  pricePerKg: number;
  totalAmount: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  paymentStatus:
    | "pending"
    | "paid"
    | "failed"
    | "refund_pending"
    | "refunded";
  deliveryAddress: string;
  district: string;
  contactPhone: string;
  createdAt: string;
};

type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type OrdersResponse = {
  success: boolean;
  message?: string;
  data?: OperatorOrder[];
  meta?: PaginationMeta;
};

const statusOptions = [
  { value: "all", label: "All Orders" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function getStatusStyle(status: string) {
  switch (status) {
    case "confirmed":
    case "paid":
      return "bg-green-100 text-green-700";
    case "completed":
    case "succeeded":
      return "bg-blue-100 text-blue-700";
    case "pending":
      return "bg-yellow-100 text-yellow-700";
    case "cancelled":
    case "failed":
      return "bg-red-100 text-red-700";
    case "refund_pending":
      return "bg-orange-100 text-orange-700";
    case "refunded":
      return "bg-purple-100 text-purple-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function getBuyer(order: OperatorOrder): Buyer {
  return typeof order.buyerId === "object" && order.buyerId !== null
    ? order.buyerId
    : {};
}

function getBatch(order: OperatorOrder): Batch {
  return typeof order.batchId === "object" && order.batchId !== null
    ? order.batchId
    : {};
}

function formatDate(value?: string) {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(value: number) {
  return `৳${Number(value || 0).toLocaleString("en-BD")}`;
}

export default function OperatorOrdersPage() {
  const [orders, setOrders] = useState<OperatorOrder[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [selectedStatus, setSelectedStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [completingOrderId, setCompletingOrderId] = useState<string | null>(
    null
  );
  const [actionMessage, setActionMessage] = useState("");

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(currentPage),
        limit: "10",
      });

      if (selectedStatus !== "all") {
        params.set("status", selectedStatus);
      }

      const response = await fetch(
        `${API_BASE_URL}/api/orders/operator/orders?${params.toString()}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      if (response.status === 401 || response.status === 403) {
        window.location.href = "/login?redirect=/dashboard/operator/orders";
        return;
      }

      const result: OrdersResponse = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load customer orders.");
      }

      setOrders(Array.isArray(result.data) ? result.data : []);
      setMeta(
        result.meta || {
          page: currentPage,
          limit: 10,
          total: 0,
          totalPages: 1,
        }
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading orders."
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, selectedStatus]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  async function handleCompleteOrder(orderId: string) {
    const confirmed = window.confirm(
      "Are you sure you want to mark this order as completed?"
    );

    if (!confirmed) return;

    try {
      setCompletingOrderId(orderId);
      setActionMessage("");
      setError("");

      const response = await fetch(
        `${API_BASE_URL}/api/orders/operator/orders/${orderId}/complete`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not complete this order.");
      }

      setActionMessage("Order marked as completed successfully.");
      await fetchOrders();
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setCompletingOrderId(null);
    }
  }

  function handleStatusChange(status: string) {
    setSelectedStatus(status);
    setCurrentPage(1);
  }

  const paidOrders = orders.filter(
    (order) => order.paymentStatus === "paid"
  );

  const pendingOrders = orders.filter(
    (order) => order.status === "pending"
  );

  const pageRevenue = paidOrders.reduce(
    (total, order) => total + Number(order.totalAmount || 0),
    0
  );

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-semibold text-green-700">
              OPERATOR DASHBOARD
            </p>
            <h1 className="text-3xl font-bold text-gray-900">
              Customer Orders
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              View customer orders placed for your harvest batches.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/operator"
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
            >
              Dashboard
            </Link>

            <button
              type="button"
              onClick={fetchOrders}
              disabled={loading}
              className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </div>

        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Orders on this page</p>
            <p className="mt-2 text-3xl font-bold text-gray-900">
              {orders.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">
              Pending orders on this page
            </p>
            <p className="mt-2 text-3xl font-bold text-yellow-600">
              {pendingOrders.length}
            </p>
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-gray-500">Paid amount on this page</p>
            <p className="mt-2 text-3xl font-bold text-green-700">
              {formatCurrency(pageRevenue)}
            </p>
          </div>
        </section>

        <section className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-gray-900">Filter orders</h2>
              <p className="mt-1 text-sm text-gray-500">
                {meta.total} order{meta.total === 1 ? "" : "s"} found
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {statusOptions.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handleStatusChange(option.value)}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                    selectedStatus === option.value
                      ? "bg-green-700 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {error && (
          <div className="mb-6 flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 sm:flex-row sm:items-center">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={fetchOrders}
              className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              Try again
            </button>
          </div>
        )}

        {actionMessage && (
          <div
            className={`mb-6 rounded-xl border p-4 text-sm ${
              actionMessage.includes("successfully")
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {actionMessage}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-5 py-4">
            <h2 className="font-semibold text-gray-900">Order list</h2>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-green-700 border-t-transparent" />
              <p className="mt-4 text-sm text-gray-500">
                Loading customer orders...
              </p>
            </div>
          ) : error ? (
            <div className="p-10 text-center text-sm text-gray-500">
              Orders could not be displayed.
            </div>
          ) : orders.length === 0 ? (
            <div className="px-5 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-50 text-2xl">
                📦
              </div>
              <h3 className="mt-4 text-lg font-semibold text-gray-900">
                No orders found
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Customer orders for your batches will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {orders.map((order) => {
                const buyer = getBuyer(order);
                const batch = getBatch(order);

                return (
                  <article
                    key={order._id}
                    className="p-5 transition hover:bg-gray-50"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                      <div className="min-w-0 flex-1">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-gray-500">
                            ORDER #{order._id.slice(-8).toUpperCase()}
                          </span>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                              order.status
                            )}`}
                          >
                            {order.status.replace("_", " ")}
                          </span>

                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${getStatusStyle(
                              order.paymentStatus
                            )}`}
                          >
                            Payment: {order.paymentStatus.replace("_", " ")}
                          </span>
                        </div>

                        <h3 className="text-lg font-bold text-gray-900">
                          {batch.title || "Harvest batch"}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          Harvest date: {formatDate(batch.harvestDate)}
                          {batch.district ? ` · ${batch.district}` : ""}
                        </p>

                        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                              Customer
                            </p>
                            <p className="mt-1 font-semibold text-gray-800">
                              {buyer.name || "Customer"}
                            </p>
                            <p className="mt-1 break-all text-sm text-gray-500">
                              {buyer.email || "Email not available"}
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                              {buyer.phone ||
                                order.contactPhone ||
                                "Phone not available"}
                            </p>
                          </div>

                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                              Delivery information
                            </p>
                            <p className="mt-1 text-sm text-gray-700">
                              {order.deliveryAddress}
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                              District: {order.district}
                            </p>
                            <p className="mt-1 text-sm text-gray-500">
                              Contact: {order.contactPhone}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="w-full rounded-lg bg-gray-50 p-4 lg:w-56">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Order summary
                        </p>

                        <div className="mt-3 flex justify-between text-sm">
                          <span className="text-gray-500">Quantity</span>
                          <span className="font-semibold text-gray-800">
                            {order.quantityKg} kg
                          </span>
                        </div>

                        <div className="mt-2 flex justify-between text-sm">
                          <span className="text-gray-500">Price/kg</span>
                          <span className="font-semibold text-gray-800">
                            {formatCurrency(order.pricePerKg)}
                          </span>
                        </div>

                        <div className="mt-3 border-t border-gray-200 pt-3">
                          <p className="text-xs text-gray-500">Total amount</p>
                          <p className="mt-1 text-2xl font-bold text-green-700">
                            {formatCurrency(order.totalAmount)}
                          </p>
                        </div>

                        <p className="mt-3 text-xs text-gray-400">
                          Ordered: {formatDate(order.createdAt)}
                        </p>

                        {batch._id && (
                          <Link
                            href={`/batches/${batch._id}`}
                            className="mt-4 inline-flex w-full items-center justify-center rounded-lg border border-green-700 px-3 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-50"
                          >
                            View batch
                          </Link>
                        )}

                        {order.status === "confirmed" &&
                          order.paymentStatus === "paid" && (
                            <button
                              type="button"
                              onClick={() => handleCompleteOrder(order._id)}
                              disabled={completingOrderId === order._id}
                              className="mt-3 inline-flex w-full items-center justify-center rounded-lg bg-green-700 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {completingOrderId === order._id
                                ? "Completing..."
                                : "Mark Completed"}
                            </button>
                          )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && !error && meta.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 border-t border-gray-200 px-5 py-4 sm:flex-row">
              <p className="text-sm text-gray-500">
                Page {meta.page} of {meta.totalPages} · {meta.total} total orders
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((page) => page - 1)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentPage >= meta.totalPages}
                  onClick={() => setCurrentPage((page) => page + 1)}
                  className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>

        <p className="mt-5 text-xs text-gray-400">
          Summary figures show the orders on the current page. Use the filters
          and pagination to view other orders.
        </p>
      </div>
    </main>
  );
}
