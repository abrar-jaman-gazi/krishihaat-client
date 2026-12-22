import Link from "next/link";

export default function PaymentCancelPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f8f8f1] px-5 py-16">
      <section className="w-full max-w-xl rounded-2xl border border-[#e8ebe3] bg-white p-8 text-center shadow-sm sm:p-12">
        <Link
          href="/"
          className="text-xl font-extrabold text-[#174b35]"
        >
          🌱 KrishiHaat
        </Link>

        <div className="mx-auto mt-10 flex h-20 w-20 items-center justify-center rounded-full bg-amber-50 text-4xl">
          !
        </div>

        <p className="mt-7 text-xs font-bold tracking-[3px] text-amber-700">
          CHECKOUT CANCELLED
        </p>

        <h1 className="mt-4 text-3xl font-extrabold text-[#174b35]">
          Your payment was not completed
        </h1>

        <p className="mt-4 text-sm leading-7 text-gray-500">
          You left the Stripe checkout before completing your payment.
          No successful payment confirmation has been received for this
          checkout.
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/dashboard"
            className="flex-1 rounded-md bg-[#174b35] px-6 py-4 text-sm font-bold text-white hover:bg-[#103b2a]"
          >
            View My Orders
          </Link>

          <Link
            href="/batches"
            className="flex-1 rounded-md border border-[#174b35] px-6 py-4 text-sm font-bold text-[#174b35] hover:bg-[#eaf1e8]"
          >
            Browse Harvests
          </Link>
        </div>

        <p className="mt-8 text-xs text-gray-400">
          If you believe you were charged, check your order status before
          trying again.
        </p>
      </section>
    </main>
  );
}
