
"use client";

import Link from "next/link";
import { Suspense, useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

const API_ROOT = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001"
).replace(/\/+$/, "");

const API_BASE_URL = API_ROOT.endsWith("/api")
  ? API_ROOT
  : `${API_ROOT}/api`;

interface Batch {
  _id?: string;
  title?: string;
  description?: string;
  image?: string;
  harvestDate?: string;
  district?: string;
  location?: string;
  pricePerKg?: number;
}

interface Buyer {
  _id?: string;
  name?: string;
  email?: string;
  phone?: string;
}

interface Order {
  _id: string;
  quantityKg: number;
  pricePerKg: number;
  totalAmount: number;
  status: string;
  paymentStatus: string;
  deliveryAddress: string;
  district: string;
  contactPhone: string;
  cancellationReason?: string;
  createdAt: string;
  updatedAt?: string;
  paidAt?: string;
  cancelledAt?: string;
  refundedAt?: string;
  dispatchedAt?: string;
  deliveredAt?: string;
  batchId?: Batch | string;
  buyerId?: Buyer | string;
}

interface OrderResponse {
  success?: boolean;
  data?: Order;
  message?: string;
}

interface CancellationResponse {
  success?: boolean;
  data?: {
    message?: string;
    refundStatus?: string;
    paymentStatus?: string;
  };
  message?: string;
}

const formatDate = (value?: string) => {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const formatMoney = (value: number) =>
  `৳${Number(value || 0).toLocaleString("en-BD")}`;

const normalizeStatus = (status?: string) =>
  (status || "unknown").toLowerCase().replaceAll("_", " ").trim();

const getStatusStyle = (status?: string) => {
  switch (normalizeStatus(status)) {
    case "confirmed":
    case "delivered":
      return "bg-green-100 text-green-800";

    case "pending":
      return "bg-amber-100 text-amber-800";

    case "dispatched":
      return "bg-blue-100 text-blue-800";

    case "cancelled":
    case "failed":
      return "bg-red-100 text-red-800";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

const getPaymentStyle = (status?: string) => {
  switch (normalizeStatus(status)) {
    case "paid":
    case "succeeded":
      return "bg-green-100 text-green-800";

    case "pending":
    case "unpaid":
      return "bg-amber-100 text-amber-800";

    case "refund pending":
      return "bg-orange-100 text-orange-800";

    case "refunded":
      return "bg-blue-100 text-blue-800";

    case "failed":
      return "bg-red-100 text-red-800";

    default:
      return "bg-gray-100 text-gray-700";
  }
};

function OrderDetailsContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const orderId = params.id;

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [cancelling, setCancelling] = useState(false);
  const [showCancelConfirmation, setShowCancelConfirmation] =
    useState(false);

  const [cancellationMessage, setCancellationMessage] = useState("");
  const [cancellationError, setCancellationError] = useState("");

  const loadOrder = useCallback(async () => {
    if (!orderId) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/my-orders/${orderId}`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      const result: OrderResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace(
          `/login?redirect=${encodeURIComponent(
            `/dashboard/orders/${orderId}`
          )}`
        );
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to load order details."
        );
      }

      if (!result.data) {
        throw new Error("Order information was not found.");
      }

      setOrder(result.data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, [orderId, router]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    if (!order) return;

    setCancelling(true);
    setCancellationError("");
    setCancellationMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/orders/my-orders/${order._id}/cancel`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      const result: CancellationResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        router.replace(
          `/login?redirect=${encodeURIComponent(
            `/dashboard/orders/${order._id}`
          )}`
        );
        return;
      }

      if (!response.ok) {
        throw new Error(
          result.message || "Unable to cancel this order."
        );
      }

      setShowCancelConfirmation(false);

      setCancellationMessage(
        result.data?.message ||
          result.message ||
          "Your cancellation request has been processed."
      );

      await loadOrder();
    } catch (err) {
      setCancellationError(
        err instanceof Error
          ? err.message
          : "Something went wrong while cancelling your order."
      );
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f1] px-5">
        <div className="text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-[#e0e9d9] border-t-[#174b35]" />

          <p className="mt-5 text-sm font-medium text-gray-500">
            Loading your order details...
          </p>
        </div>
      </main>
    );
  }

  if (error || !order) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f1] px-5">
        <div className="w-full max-w-lg rounded-2xl border border-[#e8ebe3] bg-white p-8 text-center shadow-sm">
          <div className="text-5xl">📦</div>

          <h1 className="mt-5 text-2xl font-extrabold text-[#174b35]">
            Order not available
          </h1>

          <p className="mt-3 text-sm leading-6 text-gray-500">
            {error || "We could not find this order."}
          </p>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={loadOrder}
              className="rounded-md bg-[#174b35] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#103b2a]"
            >
              Try Again
            </button>

            <Link
              href="/dashboard"
              className="rounded-md border border-[#dce5d8] px-5 py-3 text-sm font-bold text-[#174b35] transition hover:bg-[#f4f7f1]"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const batch =
    typeof order.batchId === "object" && order.batchId
      ? order.batchId
      : null;

  const buyer =
    typeof order.buyerId === "object" && order.buyerId
      ? order.buyerId
      : null;

  const status = normalizeStatus(order.status);
  const paymentStatus = normalizeStatus(order.paymentStatus);

  const isCancelled = status === "cancelled";
  const isFailed = status === "failed";
  const isDelivered = status === "delivered";

  // Match the backend's buyer-cancellation eligibility.
  // The server remains responsible for final validation.
  const canCancel = ["pending", "confirmed"].includes(status);

  const trackingSteps = [
    {
      title: "Order placed",
      description: "Your order has been created.",
      completed: true,
      date: order.createdAt,
    },
    {
      title: "Order confirmed",
      description: "The order has been confirmed.",
      completed: ["confirmed", "dispatched", "delivered"].includes(status),
      date: undefined,
    },
    {
      title: "Order dispatched",
      description: "Your harvest order is on its way.",
      completed: ["dispatched", "delivered"].includes(status),
      date: order.dispatchedAt,
    },
    {
      title: "Order delivered",
      description: "Your harvest order has been delivered.",
      completed: isDelivered,
      date: order.deliveredAt,
    },
  ];

  return (
    <main className="min-h-screen bg-[#f8f8f1]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8">
        {/* Page heading */}
        <div className="mb-8">
          <Link
            href="/dashboard"
            className="text-sm font-semibold text-[#78915e] transition hover:text-[#174b35]"
          >
            ← Back to Dashboard
          </Link>

          <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold tracking-[3px] text-[#78915e]">
                ORDER INFORMATION
              </p>

              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#174b35] sm:text-4xl">
                Order Details
              </h1>

              <p className="mt-3 text-sm text-gray-500">
                Track your harvest order and check its payment information.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span
                className={`rounded-full px-4 py-2 text-xs font-bold capitalize ${getStatusStyle(
                  order.status
                )}`}
              >
                {normalizeStatus(order.status)}
              </span>

              <span
                className={`rounded-full px-4 py-2 text-xs font-bold capitalize ${getPaymentStyle(
                  order.paymentStatus
                )}`}
              >
                Payment: {paymentStatus}
              </span>
            </div>
          </div>
        </div>

        {/* Cancellation success */}
        {cancellationMessage && (
          <div
            role="status"
            className="mb-7 rounded-xl border border-green-200 bg-green-50 p-5"
          >
            <h2 className="font-bold text-green-800">
              Cancellation request processed
            </h2>

            <p className="mt-2 text-sm leading-6 text-green-700">
              {cancellationMessage}
            </p>
          </div>
        )}

        {/* Cancellation error */}
        {cancellationError && (
          <div
            role="alert"
            className="mb-7 rounded-xl border border-red-200 bg-red-50 p-5"
          >
            <h2 className="font-bold text-red-800">
              Unable to cancel order
            </h2>

            <p className="mt-2 text-sm leading-6 text-red-700">
              {cancellationError}
            </p>
          </div>
        )}

        {/* Cancelled order notice */}
        {isCancelled && (
          <div className="mb-7 rounded-xl border border-red-200 bg-red-50 p-5">
            <h2 className="font-bold text-red-800">
              This order has been cancelled
            </h2>

            <p className="mt-2 text-sm leading-6 text-red-700">
              {order.cancellationReason ||
                "This order is no longer active."}
            </p>

            {order.cancelledAt && (
              <p className="mt-2 text-xs text-red-600">
                Cancelled on: {formatDate(order.cancelledAt)}
              </p>
            )}
          </div>
        )}

        {/* Failed order notice */}
        {isFailed && (
          <div className="mb-7 rounded-xl border border-red-200 bg-red-50 p-5">
            <h2 className="font-bold text-red-800">
              This order could not be completed
            </h2>

            <p className="mt-2 text-sm leading-6 text-red-700">
              Please review the payment status below or contact support
              if you need assistance.
            </p>
          </div>
        )}

        <div className="grid gap-7 lg:grid-cols-[1.5fr_1fr]">
          {/* Left column */}
          <div className="space-y-7">
            {/* Order summary */}
            <section className="rounded-2xl border border-[#e8ebe3] bg-white p-6 shadow-sm sm:p-8">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div>
                  <p className="text-xs font-bold tracking-wider text-gray-400">
                    ORDER ID
                  </p>

                  <p className="mt-2 break-all font-mono text-sm font-semibold text-[#174b35]">
                    {order._id}
                  </p>
                </div>

                <div className="sm:text-right">
                  <p className="text-xs font-semibold text-gray-400">
                    Order placed on
                  </p>

                  <p className="mt-2 text-sm font-bold text-gray-700">
                    {formatDate(order.createdAt)}
                  </p>
                </div>
              </div>

              <div className="my-7 border-t border-[#edf0e9]" />

              <div className="flex flex-col gap-5 sm:flex-row">
                {batch?.image ? (
                  <img
                    src={batch.image}
                    alt={batch.title || "Harvest"}
                    className="h-36 w-full rounded-xl object-cover sm:w-44"
                  />
                ) : (
                  <div className="flex h-36 w-full items-center justify-center rounded-xl bg-[#edf3e9] text-5xl sm:w-44">
                    🌾
                  </div>
                )}

                <div className="flex-1">
                  <p className="text-xs font-bold tracking-wider text-[#78915e]">
                    HARVEST BATCH
                  </p>

                  <h2 className="mt-2 text-xl font-extrabold text-[#174b35]">
                    {batch?.title || "Harvest information unavailable"}
                  </h2>

                  <p className="mt-2 text-sm text-gray-500">
                    📍 {batch?.location || "Location unavailable"}
                    {batch?.district ? `, ${batch.district}` : ""}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    🌱 Harvest date: {formatDate(batch?.harvestDate)}
                  </p>
                </div>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-4 rounded-xl bg-[#f8faf6] p-5">
                <div>
                  <p className="text-xs text-gray-500">
                    Quantity ordered
                  </p>

                  <p className="mt-2 text-xl font-extrabold text-[#174b35]">
                    {order.quantityKg} kg
                  </p>
                </div>

                <div>
                  <p className="text-xs text-gray-500">
                    Price per kg
                  </p>

                  <p className="mt-2 text-xl font-extrabold text-[#174b35]">
                    {formatMoney(order.pricePerKg)}
                  </p>
                </div>
              </div>
            </section>

            {/* Order tracking */}
            <section className="rounded-2xl border border-[#e8ebe3] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-extrabold text-[#174b35]">
                Order Tracking
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Follow the progress of your order.
              </p>

              {isCancelled || isFailed ? (
                <div
                  className={`mt-7 rounded-xl p-5 ${
                    isCancelled ? "bg-red-50" : "bg-amber-50"
                  }`}
                >
                  <p
                    className={`font-bold ${
                      isCancelled ? "text-red-800" : "text-amber-800"
                    }`}
                  >
                    {isCancelled ? "Order cancelled" : "Order failed"}
                  </p>

                  <p
                    className={`mt-2 text-sm ${
                      isCancelled ? "text-red-700" : "text-amber-700"
                    }`}
                  >
                    The normal order tracking process has stopped.
                  </p>
                </div>
              ) : (
                <div className="mt-8 space-y-7">
                  {trackingSteps.map((step, index) => (
                    <div key={step.title} className="flex gap-4">
                      <div className="flex flex-col items-center">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                            step.completed
                              ? "bg-[#174b35] text-white"
                              : "bg-gray-100 text-gray-400"
                          }`}
                        >
                          {step.completed ? "✓" : index + 1}
                        </div>

                        {index !== trackingSteps.length - 1 && (
                          <div
                            className={`mt-2 min-h-8 w-0.5 ${
                              step.completed
                                ? "bg-[#174b35]"
                                : "bg-gray-200"
                            }`}
                          />
                        )}
                      </div>

                      <div className="pb-3">
                        <h3
                          className={`font-bold ${
                            step.completed
                              ? "text-[#174b35]"
                              : "text-gray-400"
                          }`}
                        >
                          {step.title}
                        </h3>

                        <p className="mt-1 text-sm text-gray-500">
                          {step.description}
                        </p>

                        {step.completed && step.date && (
                          <p className="mt-2 text-xs font-medium text-[#78915e]">
                            {formatDate(step.date)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <p className="mt-5 rounded-lg bg-[#f8faf6] p-4 text-xs leading-5 text-gray-500">
                Order tracking reflects the status currently available
                in the system. Delivery progress depends on operator updates.
              </p>
            </section>

            {/* Delivery information */}
            <section className="rounded-2xl border border-[#e8ebe3] bg-white p-6 shadow-sm sm:p-8">
              <h2 className="text-xl font-extrabold text-[#174b35]">
                Delivery Information
              </h2>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <InfoItem
                  label="Delivery district"
                  value={order.district}
                />

                <InfoItem
                  label="Contact phone"
                  value={order.contactPhone}
                />

                <InfoItem
                  label="Buyer name"
                  value={buyer?.name || "Not available"}
                />

                <InfoItem
                  label="Buyer email"
                  value={buyer?.email || "Not available"}
                />

                <div className="sm:col-span-2">
                  <InfoItem
                    label="Delivery address"
                    value={order.deliveryAddress}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right column */}
          <aside className="space-y-7">
            {/* Payment summary */}
            <section className="rounded-2xl border border-[#e8ebe3] bg-white p-6 shadow-sm sm:p-7">
              <h2 className="text-xl font-extrabold text-[#174b35]">
                Payment Summary
              </h2>

              <div className="mt-6 space-y-4">
                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-gray-500">Price per kg</span>

                  <span className="font-semibold text-gray-700">
                    {formatMoney(order.pricePerKg)}
                  </span>
                </div>

                <div className="flex justify-between gap-4 text-sm">
                  <span className="text-gray-500">Quantity</span>

                  <span className="font-semibold text-gray-700">
                    {order.quantityKg} kg
                  </span>
                </div>

                <div className="border-t border-dashed border-gray-200 pt-4">
                  <div className="flex justify-between gap-4">
                    <span className="font-bold text-[#174b35]">
                      Total amount
                    </span>

                    <span className="text-2xl font-extrabold text-[#174b35]">
                      {formatMoney(order.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl bg-[#f8faf6] p-4">
                <p className="text-xs font-semibold text-gray-500">
                  PAYMENT STATUS
                </p>

                <p className="mt-2 font-bold capitalize text-[#174b35]">
                  {paymentStatus}
                </p>

                {order.paidAt && (
                  <p className="mt-2 text-xs text-gray-500">
                    Paid on: {formatDate(order.paidAt)}
                  </p>
                )}

                {order.refundedAt && (
                  <p className="mt-2 text-xs text-blue-700">
                    Refunded on: {formatDate(order.refundedAt)}
                  </p>
                )}

                {paymentStatus === "refund pending" && (
                  <p className="mt-2 text-xs leading-5 text-orange-700">
                    Your refund is being processed through Stripe.
                    Please allow time for your payment provider to
                    complete it.
                  </p>
                )}

                {paymentStatus === "refunded" && (
                  <p className="mt-2 text-xs leading-5 text-blue-700">
                    Your payment has been refunded successfully.
                  </p>
                )}

                {paymentStatus === "failed" && (
                  <p className="mt-2 text-xs leading-5 text-red-700">
                    The payment was unsuccessful.
                  </p>
                )}
              </div>
            </section>

            {/* Buyer cancellation */}
            {canCancel && (
              <section className="rounded-2xl border border-red-200 bg-white p-6 shadow-sm">
                <h3 className="font-extrabold text-red-800">
                  Cancel this order
                </h3>

                <p className="mt-3 text-sm leading-6 text-gray-600">
                  You can request cancellation while your order is
                  pending or confirmed. If payment has already been
                  completed, the refund will be handled through Stripe.
                </p>

                {!showCancelConfirmation ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCancellationError("");
                      setShowCancelConfirmation(true);
                    }}
                    className="mt-5 w-full rounded-lg bg-red-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-red-700"
                  >
                    Cancel Order
                  </button>
                ) : (
                  <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4">
                    <p className="font-bold text-red-800">
                      Confirm cancellation?
                    </p>

                    <p className="mt-2 text-sm leading-5 text-red-700">
                      This action will submit a cancellation request
                      for this order.
                    </p>

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                      <button
                        type="button"
                        onClick={handleCancelOrder}
                        disabled={cancelling}
                        className="flex-1 rounded-md bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {cancelling
                          ? "Processing..."
                          : "Yes, Cancel"}
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setShowCancelConfirmation(false)
                        }
                        disabled={cancelling}
                        className="flex-1 rounded-md border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 transition hover:bg-gray-100 disabled:opacity-50"
                      >
                        Keep Order
                      </button>
                    </div>
                  </div>
                )}

                <p className="mt-3 text-xs leading-5 text-gray-400">
                  Final cancellation eligibility is checked by the server.
                </p>
              </section>
            )}

            {/* Help section */}
            <section className="rounded-2xl border border-[#e0e9d9] bg-[#edf3e9] p-6">
              <h3 className="font-extrabold text-[#174b35]">
                Need help?
              </h3>

              <p className="mt-3 text-sm leading-6 text-gray-600">
                If you have questions about your order or payment,
                contact the KrishiHaat support team.
              </p>

              <Link
                href="/about"
                className="mt-5 inline-flex items-center text-sm font-bold text-[#174b35] transition hover:text-[#78934e]"
              >
                Learn more about KrishiHaat →
              </Link>
            </section>

            <Link
              href="/dashboard"
              className="flex w-full items-center justify-center rounded-md bg-[#174b35] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#103b2a]"
            >
              Back to My Dashboard
            </Link>
          </aside>
        </div>
      </div>

      <footer className="mt-10 border-t border-[#e8ebe3] bg-white py-7 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} KrishiHaat. Fresh from farm to home.
      </footer>
    </main>
  );
}

function InfoItem({
  label,
  value,
}: {
  label: string;
  value?: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-semibold leading-6 text-gray-700">
        {value || "Not available"}
      </p>
    </div>
  );
}

export default function OrderDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f8f8f1]">
          <p className="text-sm font-medium text-gray-500">
            Loading order details...
          </p>
        </main>
      }
    >
      <OrderDetailsContent />
    </Suspense>
  );
}
