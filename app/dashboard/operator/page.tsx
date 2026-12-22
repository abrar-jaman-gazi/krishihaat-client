"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoutButton from "../../components/LogoutButton";
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Crop = {
  _id: string;
  name: string;
  category?: string;
};

type Batch = {
  _id: string;
  title: string;
  description?: string;
  totalKg: number;
  availableKg: number;
  soldKg: number;
  pricePerKg: number;
  status: string;
  harvestDate: string;
  district: string;
  location: string;
  cropId?: Crop | string;
};

type Buyer = {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
};

type OrderBatch = {
  _id: string;
  title?: string;
  harvestDate?: string;
  district?: string;
};

type OperatorOrder = {
  _id: string;
  quantityKg: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  createdAt: string;
  buyerId?: Buyer | string;
  batchId?: OrderBatch | string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type DashboardData = {
  batches: Batch[];
  orders: OperatorOrder[];
};

const batchStatuses = [
  "open",
  "sold_out",
  "dispatched",
  "delivered",
] as const;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatCurrency(value: number) {
  return `৳${(value || 0).toLocaleString("en-BD")}`;
}

function getCropName(batch: Batch) {
  return typeof batch.cropId === "object"
    ? batch.cropId.name
    : "Harvest";
}

function getBuyerName(order: OperatorOrder) {
  return typeof order.buyerId === "object"
    ? order.buyerId.name || order.buyerId.email || "Customer"
    : "Customer";
}

function getBatchTitle(order: OperatorOrder) {
  return typeof order.batchId === "object"
    ? order.batchId.title || "Harvest"
    : "Harvest";
}

function statusClass(status: string) {
  switch (status.toLowerCase()) {
    case "open":
    case "confirmed":
    case "paid":
    case "delivered":
      return "bg-green-100 text-green-700";
    case "pending":
      return "bg-amber-100 text-amber-700";
    case "sold_out":
    case "dispatched":
      return "bg-blue-100 text-blue-700";
    case "cancelled":
    case "failed":
    case "refunded":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function StatCard({
  label,
  value,
  description,
  icon,
}: {
  label: string;
  value: string;
  description: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-gray-500">{label}</p>
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-50 text-xl">
          {icon}
        </span>
      </div>
      <p className="mt-4 text-3xl font-bold tracking-tight text-gray-900">
        {value}
      </p>
      <p className="mt-2 text-xs text-gray-500">{description}</p>
    </div>
  );
}

export default function OperatorDashboardPage() {
  const router = useRouter();

  const [data, setData] = useState<DashboardData>({
    batches: [],
    orders: [],
  });

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const batchRequests = batchStatuses.map((status) =>
        fetch(
          `${API_BASE_URL}/api/batches/operator/my-batches?status=${status}&page=1&limit=50`,
          {
            credentials: "include",
            cache: "no-store",
          }
        )
      );

      const orderRequest = fetch(
        `${API_BASE_URL}/api/orders/operator/orders?page=1&limit=50`,
        {
          credentials: "include",
          cache: "no-store",
        }
      );

      const responses = await Promise.all([
        ...batchRequests,
        orderRequest,
      ]);

      if (responses.some((response) => response.status === 401)) {
        router.replace("/login?redirect=/dashboard/operator");
        return;
      }

      if (responses.some((response) => response.status === 403)) {
        throw new Error(
          "Your account does not have permission to access the operator dashboard. Make sure you are logged in with a verified operator account."
        );
      }

      if (responses.some((response) => !response.ok)) {
        throw new Error("Unable to retrieve your dashboard information.");
      }

      const results = await Promise.all(
        responses.map((response) => response.json())
      );

      const batchResults = results.slice(0, batchStatuses.length) as
        ApiResponse<Batch[]>[];

      const orderResult = results[
        batchStatuses.length
      ] as ApiResponse<OperatorOrder[]>;

      if (
        batchResults.some((result) => !result.success) ||
        !orderResult.success
      ) {
        throw new Error("The server could not load all dashboard information.");
      }

      const allBatches = batchResults.flatMap((result) =>
        Array.isArray(result.data) ? result.data : []
      );

      const uniqueBatches = Array.from(
        new Map(allBatches.map((batch) => [batch._id, batch])).values()
      );

      setData({
        batches: uniqueBatches,
        orders: Array.isArray(orderResult.data) ? orderResult.data : [],
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading your dashboard."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [router]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const totalBatches = data.batches.length;

  const openBatches = data.batches.filter(
    (batch) => batch.status === "open"
  ).length;

  const totalAvailable = data.batches.reduce(
    (sum, batch) => sum + batch.availableKg,
    0
  );

  const totalSold = data.batches.reduce(
    (sum, batch) => sum + batch.soldKg,
    0
  );

  const paidOrders = data.orders.filter(
    (order) => order.paymentStatus === "paid"
  );

  const pendingOrders = data.orders.filter(
    (order) =>
      order.status === "pending" ||
      order.paymentStatus === "pending"
  );

  const paidOrderValue = paidOrders.reduce(
    (sum, order) => sum + (order.totalAmount || 0),
    0
  );

  const recentOrders = [...data.orders]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() -
        new Date(a.createdAt).getTime()
    )
    .slice(0, 5);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-green-100 border-t-green-700" />
          <p className="mt-4 font-medium text-gray-700">
            Loading operator dashboard...
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-green-700">
              KrishiHaat Operator Panel
            </p>
            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              Operator Dashboard
            </h1>
            <p className="mt-2 text-gray-500">
              Manage your harvests and monitor customer orders.
            </p>
          </div>



<div className="flex flex-wrap gap-3">
  <button
    onClick={() => loadDashboard(true)}
    disabled={refreshing}
    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
  >
    {refreshing ? "Refreshing..." : "↻ Refresh"}
  </button>

  <Link
    href="/dashboard/operator/batches"
    className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-800 transition hover:bg-green-100"
  >
    My Batches
  </Link>

  <Link
    href="/dashboard/operator/orders"
    className="rounded-xl border border-green-200 bg-green-50 px-4 py-2.5 text-sm font-semibold text-green-800 transition hover:bg-green-100"
  >
    Manage Orders
  </Link>

  <Link
    href="/dashboard"
    className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
  >
    Buyer Dashboard
  </Link>

  <LogoutButton />
</div>


        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p className="font-semibold">Dashboard error</p>
            <p className="mt-1">{error}</p>
            <button
              onClick={() => loadDashboard()}
              className="mt-3 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total batches"
            value={String(totalBatches)}
            description={`${openBatches} currently open for pre-order`}
            icon="🌾"
          />
          <StatCard
            label="Available stock"
            value={`${totalAvailable.toLocaleString("en-BD")} kg`}
            description="Quantity remaining across your batches"
            icon="📦"
          />
          <StatCard
            label="Total quantity sold"
            value={`${totalSold.toLocaleString("en-BD")} kg`}
            description="Recorded sold quantity across your batches"
            icon="🚜"
          />
          <StatCard
            label="Customer orders"
            value={String(data.orders.length)}
            description={`${pendingOrders.length} pending or awaiting payment`}
            icon="🧾"
          />
        </section>

        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  Harvest performance
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Overview of your recorded harvest quantities.
                </p>
              </div>
              <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-semibold text-green-700">
                All loaded batches
              </span>
            </div>

            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-500">Available stock</span>
                  <strong className="text-gray-900">
                    {totalAvailable.toLocaleString("en-BD")} kg
                  </strong>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-green-600"
                    style={{
                      width:
                        totalAvailable + totalSold > 0
                          ? `${(totalAvailable / (totalAvailable + totalSold)) * 100}%`
                          : "0%",
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-2 flex justify-between text-sm">
                  <span className="text-gray-500">Sold quantity</span>
                  <strong className="text-gray-900">
                    {totalSold.toLocaleString("en-BD")} kg
                  </strong>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-blue-600"
                    style={{
                      width:
                        totalAvailable + totalSold > 0
                          ? `${(totalSold / (totalAvailable + totalSold)) * 100}%`
                          : "0%",
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 grid grid-cols-2 gap-4 border-t border-gray-100 pt-5">
              <div>
                <p className="text-sm text-gray-500">Successful payments</p>
                <p className="mt-1 text-2xl font-bold text-gray-900">
                  {paidOrders.length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">
                  Value of paid orders
                </p>
                <p className="mt-1 text-2xl font-bold text-green-700">
                  {formatCurrency(paidOrderValue)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-gray-400">
              Order figures reflect the latest 50 orders returned by the API.
              Quantity figures reflect the batches loaded by the API.
            </p>
          </div>

          <div className="rounded-2xl bg-green-800 p-6 text-white shadow-sm">
            <span className="text-3xl">🌱</span>
            <h2 className="mt-4 text-xl font-bold">
              Grow your farm business
            </h2>
            <p className="mt-2 text-sm leading-6 text-green-100">
              Publish your upcoming harvests on KrishiHaat and connect
              directly with customers.
            </p>
            <Link
              href="/batches"
              className="mt-6 inline-flex rounded-xl bg-white px-4 py-3 text-sm font-bold text-green-800 transition hover:bg-green-50"
            >
              View public harvests →
            </Link>
          </div>
        </section>

        <section className="mt-8 rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-6 py-5">
            <div>
              <h2 className="text-lg font-bold text-gray-900">
                Recent customer orders
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                The latest orders placed for your harvests.
              </p>
            </div>
            <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600">
              {data.orders.length} loaded
            </span>
          </div>

          {recentOrders.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <span className="text-4xl">📋</span>
              <h3 className="mt-3 font-semibold text-gray-900">
                No customer orders yet
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Orders for your harvests will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left">
                <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                  <tr>
                    <th className="px-6 py-4 font-semibold">Customer</th>
                    <th className="px-6 py-4 font-semibold">Harvest</th>
                    <th className="px-6 py-4 font-semibold">Quantity</th>
                    <th className="px-6 py-4 font-semibold">Amount</th>
                    <th className="px-6 py-4 font-semibold">Order status</th>
                    <th className="px-6 py-4 font-semibold">Payment</th>
                    <th className="px-6 py-4 font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentOrders.map((order) => (
                    <tr key={order._id} className="text-sm">
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        {getBuyerName(order)}
                      </td>
                      <td className="px-6 py-4 text-gray-600">
                        {getBatchTitle(order)}
                      </td>
                      <td className="px-6 py-4 text-gray-700">
                        {order.quantityKg} kg
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-900">
                        {formatCurrency(order.totalAmount)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(order.status)}`}
                        >
                          {order.status.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(order.paymentStatus)}`}
                        >
                          {order.paymentStatus.replace("_", " ")}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {formatDate(order.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-gray-900">
              Your harvest batches
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              A quick look at the harvests you have published.
            </p>
          </div>

          {data.batches.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
              <span className="text-4xl">��</span>
              <h3 className="mt-3 font-semibold text-gray-900">
                No harvest batches found
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Your published harvests will appear here.
              </p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.batches.slice(0, 6).map((batch) => (
                <article
                  key={batch._id}
                  className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
                        {getCropName(batch)}
                      </p>
                      <h3 className="mt-2 font-bold text-gray-900">
                        {batch.title}
                      </h3>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(batch.status)}`}
                    >
                      {batch.status.replace("_", " ")}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-gray-500">
                    {batch.district}, {batch.location}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-500">Available</p>
                      <p className="mt-1 font-bold text-gray-900">
                        {batch.availableKg} kg
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Sold</p>
                      <p className="mt-1 font-bold text-gray-900">
                        {batch.soldKg} kg
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Price per kg</p>
                      <p className="mt-1 font-bold text-gray-900">
                        {formatCurrency(batch.pricePerKg)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Harvest date</p>
                      <p className="mt-1 font-bold text-gray-900">
                        {formatDate(batch.harvestDate)}
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <footer className="mt-10 border-t border-gray-200 pt-5 text-center text-xs text-gray-400">
          KrishiHaat Operator Dashboard · Manage your harvest responsibly.
        </footer>
      </div>
    </main>
  );
}
