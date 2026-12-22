"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

interface Order {
  _id: string;
  status: string;
  paymentStatus: string;
  quantityKg: number;
  totalAmount: number;
  stripeCheckoutSessionId?: string;
  createdAt: string;
  batchId?: {
    title?: string;
    district?: string;
    harvestDate?: string;
  };
}

export default function PaymentSuccessPage() {
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function verifyPayment() {
      const sessionId = new URLSearchParams(
        window.location.search
      ).get("session_id");

      if (!sessionId) {
        setError("The payment session ID is missing.");
        setLoading(false);
        return;
      }

      try {
        // Give the webhook a little time to update the database.
        for (let attempt = 0; attempt < 5; attempt++) {
          const response = await fetch(
            `${API_BASE_URL}/api/orders/my-orders?page=1&limit=50`,
            {
              method: "GET",
              credentials: "include",
              cache: "no-store",
            }
          );

          const result = await response.json().catch(() => null);

          if (!response.ok) {
            throw new Error(
              result?.message ||
                "Unable to verify your order. Please sign in again."
            );
          }

          const orders: Order[] = Array.isArray(result?.data)
            ? result.data
            : [];

          const matchingOrder = orders.find(
            (item) => item.stripeCheckoutSessionId === sessionId
          );

          if (matchingOrder) {
            if (cancelled) return;

            if (
              matchingOrder.paymentStatus === "paid" &&
              matchingOrder.status === "confirmed"
            ) {
              setOrder(matchingOrder);
              setLoading(false);
              return;
            }

            if (
              matchingOrder.paymentStatus === "refund_pending" ||
              matchingOrder.paymentStatus === "refunded"
            ) {
              setError(
                "Your payment needs further attention. Please contact our support team."
              );
              setLoading(false);
              return;
            }
          }

          if (attempt < 4) {
            await new Promise((resolve) => setTimeout(resolve, 2000));
          }
        }

        if (!cancelled) {
          setError(
            "We could not confirm your payment yet. Please check your orders before trying to pay again."
          );
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while verifying your payment."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    verifyPayment();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#f8f8f1] px-5 py-16">
      <div className="mx-auto max-w-xl">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-2 text-xl font-extrabold text-[#174b35]"
        >
          <span>🌱</span>
          KrishiHaat
        </Link>

        <section className="rounded-2xl border border-[#e8ebe3] bg-white p-8 text-center shadow-sm sm:p-12">
          {loading ? (
            <>
              <div className="mx-auto mb-6 h-16 w-16 animate-spin rounded-full border-4 border-[#eaf1e8] border-t-[#174b35]" />
              <h1 className="text-2xl font-bold text-[#174b35]">
                Verifying your payment
              </h1>
              <p className="mt-3 text-sm leading-7 text-gray-500">
                Please wait while we confirm your order with our payment
                system. Do not make another payment.
              </p>
            </>
          ) : order ? (
            <>
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#eaf5e9] text-4xl text-[#174b35]">
                ✓
              </div>

              <p className="text-xs font-bold tracking-[3px] text-[#78915e]">
                PAYMENT CONFIRMED
              </p>

              <h1 className="mt-4 text-3xl font-extrabold text-[#174b35]">
                Thank you for your order!
              </h1>

              <p className="mt-3 text-sm leading-7 text-gray-500">
                Your payment has been verified and your harvest pre-order
                is confirmed.
              </p>

              <div className="mt-8 rounded-xl bg-[#f8f8f1] p-6 text-left">
                <div className="flex justify-between gap-4 border-b border-[#e5e9df] pb-4">
                  <span className="text-sm text-gray-500">Order ID</span>
                  <span className="max-w-[60%] break-all text-right text-sm font-semibold text-[#174b35]">
                    {order._id}
                  </span>
                </div>

                <div className="flex justify-between gap-4 border-b border-[#e5e9df] py-4">
                  <span className="text-sm text-gray-500">Harvest</span>
                  <span className="text-right text-sm font-semibold text-[#174b35]">
                    {order.batchId?.title || "Farm harvest"}
                  </span>
                </div>

                <div className="flex justify-between gap-4 border-b border-[#e5e9df] py-4">
                  <span className="text-sm text-gray-500">Quantity</span>
                  <span className="text-sm font-semibold text-[#174b35]">
                    {order.quantityKg} kg
                  </span>
                </div>

                <div className="flex justify-between gap-4 border-b border-[#e5e9df] py-4">
                  <span className="text-sm text-gray-500">Payment status</span>
                  <span className="text-sm font-bold text-green-700">
                    Paid
                  </span>
                </div>

                <div className="flex justify-between gap-4 pt-4">
                  <span className="text-sm text-gray-500">Total paid</span>
                  <span className="text-lg font-extrabold text-[#174b35]">
                    ৳{order.totalAmount.toLocaleString("en-BD")}
                  </span>
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard"
                  className="flex-1 rounded-md bg-[#174b35] px-6 py-4 text-sm font-bold text-white transition hover:bg-[#103b2a]"
                >
                  View My Orders
                </Link>

                <Link
                  href="/batches"
                  className="flex-1 rounded-md border border-[#174b35] px-6 py-4 text-sm font-bold text-[#174b35] transition hover:bg-[#eaf1e8]"
                >
                  Explore More Harvests
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-4xl">
                !
              </div>

              <h1 className="text-2xl font-extrabold text-[#174b35]">
                Payment verification pending
              </h1>

              <p className="mt-4 text-sm leading-7 text-gray-500">
                {error}
              </p>

              <p className="mt-3 text-sm font-semibold text-amber-700">
                Please do not pay again until you check your order status.
              </p>

              <Link
                href="/dashboard"
                className="mt-8 inline-flex rounded-md bg-[#174b35] px-7 py-4 text-sm font-bold text-white hover:bg-[#103b2a]"
              >
                Check My Orders
              </Link>
            </>
          )}
        </section>

        <p className="mt-8 text-center text-xs text-gray-400">
          © 2026 KrishiHaat. Fresh from farm to home.
        </p>
      </div>
    </main>
  );
}
