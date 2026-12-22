
"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

interface Buyer {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

interface Batch {
  _id: string;
  title?: string;
  harvestDate?: string;
  district?: string;
}

interface OperatorOrder {
  _id: string;
  buyerId: Buyer | string;
  batchId: Batch | string;
  quantityKg: number;
  pricePerKg: number;
  totalAmount: number;
  status: "pending" | "confirmed" | "cancelled" | "completed";
  paymentStatus: "pending" | "paid" | "failed" | "refund_pending" | "refunded";
  deliveryAddress: string;
  district: string;
  contactPhone: string;
  createdAt: string;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface OrdersResponse {
  success: boolean;
  message?: string;
  data: OperatorOrder[];
  meta?: PaginationMeta;
}

function getId(value: string | { _id: string }): string {
  return typeof value === "string" ? value : value?._id || "";
}

function getStatusStyle(status: string) {
  switch (status) {
    case "confirmed":
    case "completed":
    case "paid":
      return "bg-green-100 text-green-700";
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

function formatDate(date: string) {
  if (!date) return "Not available";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "Not available";

  return parsedDate.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(amount: number) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function BatchOrdersContent() {
  const params = useParams();
  const router = useRouter();
  const batchId = params.id as string;

  const [orders, setOrders] = useState<OperatorOrder[]>([]);
  const [batch, setBatch] = useState<Batch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);
  const [completingOrderId, setCompletingOrderId] = useState<string | null>(
    null
  );
  const [actionMessage, setActionMessage] = useState("");

  const loadOrders = useCallback(
    async (showRefresh = false) => {
      if (!batchId) return;

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      try {
        const firstResponse = await fetch(
          `${API_BASE_URL}/api/orders/operator/orders?page=1&limit=50`,
          {
            method: "GET",
            credentials: "include",
            cache: "no-store",
          }
        );

        if (firstResponse.status === 401) {
          router.push("/login?redirect=/dashboard/operator");
          return;
        }

        if (firstResponse.status === 403) {
          throw new Error(
            "You do not have permission to view operator orders."
          );
        }

        const firstResult: OrdersResponse = await firstResponse.json();

        if (!firstResponse.ok || !firstResult.success) {
          throw new Error(
            firstResult.message || "Could not load customer orders."
          );
        }

        const allOrders = [...(firstResult.data || [])];
        const totalPages = Math.max(1, firstResult.meta?.totalPages || 1);

        if (totalPages > 1) {
          const remainingPages = await Promise.all(
            Array.from({ length: totalPages - 1 }, (_, index) => index + 2).map(
              async (page) => {
                const response = await fetch(
                  `${API_BASE_URL}/api/orders/operator/orders?page=${page}&limit=50`,
                  {
                    method: "GET",
                    credentials: "include",
                    cache: "no-store",
                  }
                );

                if (!response.ok) {
                  throw new Error(`Could not load orders page ${page}.`);
                }

                const result: OrdersResponse = await response.json();

                if (!result.success) {
                  throw new Error(
                    result.message || `Could not load orders page ${page}.`
                  );
                }

                return result.data || [];
              }
            )
          );

          remainingPages.forEach((pageOrders) => {
            allOrders.push(...pageOrders);
          });
        }

        const matchingOrders = allOrders.filter(
          (order) => getId(order.batchId) === batchId
        );

        setOrders(matchingOrders);

        const populatedBatch = matchingOrders.find(
          (order) => typeof order.batchId !== "string"
        )?.batchId;

        if (populatedBatch && typeof populatedBatch !== "string") {
          setBatch(populatedBatch);
        } else {
          setBatch(null);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [batchId, router]
  );

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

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
      await loadOrders(true);
    } catch (err) {
      setActionMessage(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setCompletingOrderId(null);
    }
  }

  const filteredOrders =
    filter === "all"
      ? orders
      : orders.filter((order) => order.status === filter);

  const totalQuantity = orders.reduce(
    (sum, order) => sum + order.quantityKg,
    0
  );

  const totalPaid = orders
    .filter((order) => order.paymentStatus === "paid")
    .reduce((sum, order) => sum + order.totalAmount, 0);

  const paidOrders = orders.filter(
    (order) => order.paymentStatus === "paid"
  ).length;

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-10">
        <div className="mx-auto max-w-7xl animate-pulse space-y-5">
          <div className="h-8 w-64 rounded bg-gray-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div key={item} className="h-28 rounded-2xl bg-gray-200" />
            ))}
          </div>
          <div className="h-72 rounded-2xl bg-gray-200" />
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <button
          onClick={() => router.push("/dashboard/operator/batches")}
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-green-700 hover:text-green-800"
        >
          ← Back to My Batches
        </button>

        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-green-700">
              Operator Dashboard
            </p>

            <h1 className="text-3xl font-bold text-gray-900">
              Batch Orders
            </h1>

            <p className="mt-2 text-gray-600">
              View customer orders placed for this harvest batch.
            </p>

            {batch && (
              <div className="mt-4">
                <h2 className="text-lg font-semibold text-gray-900">
                  {batch.title || "Harvest Batch"}
                </h2>

                <p className="mt-1 text-sm text-gray-500">
                  {batch.district || "District not available"}
                  {batch.harvestDate &&
                    ` • Harvest: ${formatDate(batch.harvestDate)}`}
                </p>
              </div>
            )}
          </div>

          <button
            onClick={() => loadOrders(true)}
            disabled={refreshing}
            className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh"}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
            <button
              onClick={() => loadOrders()}
              className="ml-3 font-bold underline"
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

        {!error && (
          <>
            <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Total Orders</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {orders.length}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Total Ordered Quantity</p>
                <p className="mt-2 text-3xl font-bold text-gray-900">
                  {totalQuantity.toLocaleString("en-BD")} kg
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Paid Orders</p>
                <p className="mt-2 text-3xl font-bold text-green-700">
                  {paidOrders}
                </p>
              </div>

              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
                <p className="text-sm text-gray-500">Total Paid Amount</p>
                <p className="mt-2 text-3xl font-bold text-green-700">
                  {formatCurrency(totalPaid)}
                </p>
              </div>
            </div>

            <section className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">
                    Customer Orders
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    {filteredOrders.length} order
                    {filteredOrders.length === 1 ? "" : "s"} displayed
                  </p>
                </div>

                <select
                  value={filter}
                  onChange={(event) => setFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-700 outline-none focus:border-green-600"
                >
                  <option value="all">All Orders</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              {filteredOrders.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-2xl">
                    📦
                  </div>

                  <h3 className="text-lg font-semibold text-gray-900">
                    No orders found
                  </h3>

                  <p className="mt-2 text-sm text-gray-500">
                    {orders.length === 0
                      ? "Customers have not placed orders for this batch yet."
                      : "There are no orders with the selected status."}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {filteredOrders.map((order) => {
                    const buyer =
                      typeof order.buyerId === "string"
                        ? null
                        : order.buyerId;

                    return (
                      <article
                        key={order._id}
                        className="p-5 transition hover:bg-gray-50"
                      >
                        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-bold text-gray-900">
                                {buyer?.name || "Customer"}
                              </h3>

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(order.status)}`}
                              >
                                {order.status.replace("_", " ")}
                              </span>

                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${getStatusStyle(order.paymentStatus)}`}
                              >
                                Payment: {order.paymentStatus.replace("_", " ")}
                              </span>
                            </div>

                            <div className="mt-3 grid gap-3 text-sm text-gray-600 sm:grid-cols-2">
                              <div>
                                <p className="text-xs font-semibold uppercase text-gray-400">
                                  Customer Contact
                                </p>
                                <p className="mt-1">
                                  {buyer?.email || "Email unavailable"}
                                </p>
                                <p>
                                  {buyer?.phone ||
                                    order.contactPhone ||
                                    "Phone unavailable"}
                                </p>
                              </div>

                              <div>
                                <p className="text-xs font-semibold uppercase text-gray-400">
                                  Delivery Details
                                </p>
                                <p className="mt-1">
                                  {order.deliveryAddress}
                                </p>
                                <p>{order.district}</p>
                              </div>
                            </div>

                            <p className="mt-3 text-xs text-gray-400">
                              Order placed: {formatDate(order.createdAt)}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl bg-gray-50 p-4 sm:min-w-64">
                            <div>
                              <p className="text-xs text-gray-500">Quantity</p>
                              <p className="mt-1 font-bold text-gray-900">
                                {order.quantityKg} kg
                              </p>
                            </div>

                            <div>
                              <p className="text-xs text-gray-500">Price/kg</p>
                              <p className="mt-1 font-bold text-gray-900">
                                {formatCurrency(order.pricePerKg)}
                              </p>
                            </div>

                            <div className="col-span-2 border-t border-gray-200 pt-3">
                              <p className="text-xs text-gray-500">
                                Order Total
                              </p>
                              <p className="mt-1 text-xl font-bold text-green-700">
                                {formatCurrency(order.totalAmount)}
                              </p>
                            </div>

                            {order.status === "confirmed" &&
                              order.paymentStatus === "paid" && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleCompleteOrder(order._id)
                                  }
                                  disabled={
                                    completingOrderId === order._id
                                  }
                                  className="col-span-2 mt-3 inline-flex w-full items-center justify-center rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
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
            </section>

            <p className="mt-4 text-xs text-gray-500">
              Order information is retrieved from the operator orders API.
              Paid and confirmed orders can be marked as completed by the
              operator.
            </p>
          </>
        )}
      </div>
    </main>
  );
}

export default function BatchOrdersPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50 p-8 text-center text-gray-500">
          Loading batch orders...
        </div>
      }
    >
      <BatchOrdersContent />
    </Suspense>
  );
}
