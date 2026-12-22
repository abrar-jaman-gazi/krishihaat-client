"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import LogoutButton from "../../components/LogoutButton";


const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

interface Batch {
  _id?: string;
  title?: string;
  harvestDate?: string;
  district?: string;
  location?: string;
}

interface Order {
  _id: string;
  quantityKg?: number;
  totalAmount?: number;
  status?: string;
  paymentStatus?: string;
  batchId?: Batch | string;
  createdAt?: string;
}

interface Payment {
  _id: string;
  amount: number;
  currency?: string;
  method?: string;
  status: string;
  stripeCheckoutSessionId?: string;
  stripePaymentIntentId?: string;
  paidAt?: string;
  createdAt: string;
  updatedAt?: string;
  orderId?: Order | string;
}

interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface PaymentResponse {
  success?: boolean;
  data?: Payment[];
  meta?: PaginationMeta;
  message?: string;
}

const formatDate = (value?: string) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatMoney = (amount: number, currency = "BDT") => {
  const formatted = Number(amount || 0).toLocaleString("en-BD");

  return currency.toUpperCase() === "BDT"
    ? `৳${formatted}`
    : `${currency.toUpperCase()} ${formatted}`;
};

const getStatusStyle = (status: string) => {
  switch (status) {
    case "succeeded":
      return "bg-green-100 text-green-800";

    case "pending":
      return "bg-amber-100 text-amber-800";

    case "failed":
      return "bg-red-100 text-red-800";

    case "refund_pending":
      return "bg-orange-100 text-orange-800";

    case "refunded":
      return "bg-blue-100 text-blue-800";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

export default function PaymentHistoryPage() {
  const router = useRouter();

  const [payments, setPayments] = useState<Payment[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/payments/my-payments?page=${currentPage}&limit=9`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const result: PaymentResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace(
          `/login?redirect=${encodeURIComponent("/dashboard/payments")}`
        );
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load your payment history."
        );
      }

      setPayments(Array.isArray(result.data) ? result.data : []);

      if (result.meta) {
        setMeta(result.meta);
      } else {
        setMeta({
          page: currentPage,
          limit: 9,
          total: 0,
          totalPages: 0,
        });
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [currentPage, router]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const successfulPayments = payments.filter(
    (payment) => payment.status === "succeeded"
  );

  const pendingPayments = payments.filter(
    (payment) => payment.status === "pending"
  );

  const refundedPayments = payments.filter(
    (payment) =>
      payment.status === "refunded" ||
      payment.status === "refund_pending"
  );

  const totalSuccessfulAmount = successfulPayments.reduce(
    (total, payment) => total + Number(payment.amount || 0),
    0
  );

  return (
    <main className="min-h-screen bg-[#f8f8f1]">
      {/* Header */}
      <header className="border-b border-[#e8ebe3] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Link
            href="/"
            className="text-2xl font-extrabold tracking-tight text-[#174b35]"
          >
            🌱 KrishiHaat
          </Link>

          <nav className="flex items-center gap-4 text-sm font-semibold text-[#174b35]">
            <Link href="/batches" className="hover:text-[#78934e]">
              Harvests
            </Link>

            <Link href="/dashboard" className="hover:text-[#78934e]">
              Dashboard
            </Link>
            <LogoutButton />
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Page heading */}
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-[#78915e] hover:text-[#174b35]"
          >
            ← Back to Dashboard
          </Link>

          <div className="mt-5">
            <p className="text-xs font-bold tracking-[3px] text-[#78915e]">
              PAYMENT MANAGEMENT
            </p>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#174b35] sm:text-4xl">
              Payment History
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-gray-500">
              View your previous payments, transaction details, and the
              payment status of your harvest orders.
            </p>
          </div>
        </div>

        {/* Summary cards */}
        <div className="mb-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            title="Total Payments"
            value={meta.total.toString()}
            description="All recorded transactions"
            icon="💳"
          />

          <SummaryCard
            title="Successful"
            value={successfulPayments.length.toString()}
            description="Successful payments on this page"
            icon="✓"
          />

          <SummaryCard
            title="Pending"
            value={pendingPayments.length.toString()}
            description="Pending payments on this page"
            icon="⌛"
          />

          <SummaryCard
            title="Successfully Paid"
            value={formatMoney(totalSuccessfulAmount)}
            description="Successful amount on this page"
            icon="৳"
          />
        </div>

        {/* Additional payment information */}
        {refundedPayments.length > 0 && (
          <div className="mb-7 rounded-xl border border-blue-200 bg-blue-50 p-5">
            <p className="font-bold text-blue-900">
              Refund information
            </p>

            <p className="mt-2 text-sm leading-6 text-blue-800">
              You have {refundedPayments.length} payment
              {refundedPayments.length > 1 ? "s" : ""} with a refunded
              or refund-pending status on this page.
            </p>
          </div>
        )}

        {/* Payment list */}
        <section className="rounded-2xl border border-[#e8ebe3] bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-extrabold text-[#174b35]">
                Your Transactions
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Latest payments appear first.
              </p>
            </div>

            <button
              onClick={loadPayments}
              disabled={loading}
              className="rounded-md border border-[#dce5d8] px-5 py-3 text-sm font-bold text-[#174b35] transition hover:bg-[#f4f7f1] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="flex min-h-72 flex-col items-center justify-center">
              <div className="h-12 w-12 animate-spin rounded-full border-4 border-[#e0e9d9] border-t-[#174b35]" />

              <p className="mt-5 text-sm font-medium text-gray-500">
                Loading your payment history...
              </p>
            </div>
          ) : error ? (
            <div className="mt-8 rounded-xl border border-red-200 bg-red-50 p-7 text-center">
              <p className="font-bold text-red-800">
                Unable to load payments
              </p>

              <p className="mt-2 text-sm text-red-700">{error}</p>

              <button
                onClick={loadPayments}
                className="mt-5 rounded-md bg-[#174b35] px-5 py-3 text-sm font-bold text-white hover:bg-[#103b2a]"
              >
                Try Again
              </button>
            </div>
          ) : payments.length === 0 ? (
            <div className="flex min-h-80 flex-col items-center justify-center text-center">
              <div className="text-6xl">💳</div>

              <h3 className="mt-5 text-xl font-extrabold text-[#174b35]">
                No payments yet
              </h3>

              <p className="mt-3 max-w-md text-sm leading-6 text-gray-500">
                Your payment history will appear here after you place
                an order and complete a payment.
              </p>

              <Link
                href="/batches"
                className="mt-6 rounded-md bg-[#174b35] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#103b2a]"
              >
                Explore Harvests
              </Link>
            </div>
          ) : (
            <>
              <div className="mt-8 space-y-5">
                {payments.map((payment) => {
                  const order =
                    typeof payment.orderId === "object" &&
                    payment.orderId
                      ? payment.orderId
                      : null;

                  const batch =
                    order &&
                    typeof order.batchId === "object" &&
                    order.batchId
                      ? order.batchId
                      : null;

                  return (
                    <article
                      key={payment._id}
                      className="rounded-xl border border-[#e8ebe3] p-5 transition hover:border-[#c9d9c1] hover:shadow-sm sm:p-6"
                    >
                      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                        <div>
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="text-2xl">💳</span>

                            <h3 className="text-lg font-extrabold text-[#174b35]">
                              {formatMoney(
                                payment.amount,
                                payment.currency || "BDT"
                              )}
                            </h3>

                            <span
                              className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${getStatusStyle(
                                payment.status
                              )}`}
                            >
                              {payment.status.replaceAll("_", " ")}
                            </span>
                          </div>

                          <p className="mt-3 break-all text-xs text-gray-400">
                            Payment ID: {payment._id}
                          </p>
                        </div>

                        <div className="sm:text-right">
                          <p className="text-xs font-semibold text-gray-400">
                            Payment date
                          </p>

                          <p className="mt-2 text-sm font-bold text-gray-700">
                            {formatDate(
                              payment.paidAt || payment.createdAt
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="my-5 border-t border-[#edf0e9]" />

                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                            Harvest batch
                          </p>

                          <p className="mt-2 text-sm font-bold text-[#174b35]">
                            {batch?.title || "Harvest information unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {batch?.district || "District unavailable"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                            Order information
                          </p>

                          <p className="mt-2 text-sm font-bold text-gray-700">
                            {order
                              ? `${order.quantityKg || 0} kg`
                              : "Order unavailable"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            {order
                              ? `Order total: ${formatMoney(
                                  order.totalAmount || 0
                                )}`
                              : "No order details available"}
                          </p>
                        </div>

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                            Payment method
                          </p>

                          <p className="mt-2 text-sm font-bold capitalize text-gray-700">
                            {payment.method || "Not available"}
                          </p>

                          <p className="mt-1 text-xs text-gray-500">
                            Currency: {payment.currency || "BDT"}
                          </p>
                        </div>
                      </div>

                      {order && (
                        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0e9] pt-5">
                          <p className="break-all text-xs text-gray-400">
                            Order ID: {order._id}
                          </p>

                          <Link
                            href={`/dashboard/orders/${order._id}`}
                            className="inline-flex items-center rounded-md bg-[#edf3e9] px-4 py-2.5 text-xs font-bold text-[#174b35] transition hover:bg-[#dfead8]"
                          >
                            View Order Details →
                          </Link>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>

              {/* Pagination */}
              {meta.totalPages > 1 && (
                <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-[#edf0e9] pt-6 sm:flex-row">
                  <p className="text-sm text-gray-500">
                    Page {meta.page} of {meta.totalPages} · {meta.total}{" "}
                    total payments
                  </p>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() =>
                        setCurrentPage((page) => Math.max(1, page - 1))
                      }
                      disabled={currentPage <= 1 || loading}
                      className="rounded-md border border-[#dce5d8] px-4 py-2.5 text-sm font-bold text-[#174b35] transition hover:bg-[#f4f7f1] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ← Previous
                    </button>

                    <button
                      onClick={() =>
                        setCurrentPage((page) =>
                          Math.min(meta.totalPages, page + 1)
                        )
                      }
                      disabled={
                        currentPage >= meta.totalPages || loading
                      }
                      className="rounded-md bg-[#174b35] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#103b2a] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Next →
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      <footer className="mt-10 border-t border-[#e8ebe3] bg-white py-7 text-center text-xs text-gray-400">
        © 2026 KrishiHaat. Fresh from farm to home.
      </footer>
    </main>
  );
}

function SummaryCard({
  title,
  value,
  description,
  icon,
}: {
  title: string;
  value: string;
  description: string;
  icon: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e8ebe3] bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-500">{title}</p>

        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf3e9] text-xl text-[#174b35]">
          {icon}
        </span>
      </div>

      <p className="mt-4 break-words text-2xl font-extrabold text-[#174b35]">
        {value}
      </p>

      <p className="mt-2 text-xs text-gray-400">{description}</p>
    </div>
  );
}
