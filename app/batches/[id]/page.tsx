"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import {
  FormEvent,
  Suspense,
  useEffect,
  useMemo,
  useState,
} from "react";
import styles from "./details.module.css";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Crop = {
  _id: string;
  name: string;
  category?: string;
  image?: string;
};

type Operator = {
  _id: string;
  name?: string;
  farmName?: string;
  farmDescription?: string;
  district?: string;
};

type Batch = {
  _id: string;
  title: string;
  description: string;
  harvestDate: string;
  totalKg: number;
  availableKg: number;
  soldKg: number;
  minOrderKg: number;
  pricePerKg: number;
  status: string;
  image?: string;
  district: string;
  location: string;
  cropId: Crop | string;
  operatorId: Operator | string;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
};

type OrderResponse = {
  orderId: string;
  paymentId: string;
  checkoutUrl: string | null;
  sessionId: string;
  amount: number;
  currency: string;
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

const getCrop = (batch: Batch): Crop | null =>
  typeof batch.cropId === "object" ? batch.cropId : null;

const getOperator = (batch: Batch): Operator | null =>
  typeof batch.operatorId === "object" ? batch.operatorId : null;

function BatchDetailsContent() {
  const params = useParams<{ id: string }>();
  const batchId = params.id;

  const [batch, setBatch] = useState<Batch | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [quantity, setQuantity] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [district, setDistrict] = useState("");
  const [contactPhone, setContactPhone] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!batchId) return;

    const controller = new AbortController();

    const loadBatch = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(
          `${API_BASE_URL}/api/batches/${batchId}`,
          { signal: controller.signal }
        );

        const result: ApiResponse<Batch> = await response.json();

        if (!response.ok || !result.success || !result.data) {
          throw new Error(result.message || "Could not load this harvest.");
        }

        setBatch(result.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading this harvest."
        );
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    loadBatch();

    return () => controller.abort();
  }, [batchId]);

  const crop = batch ? getCrop(batch) : null;
  const operator = batch ? getOperator(batch) : null;

  const quantityNumber = Number(quantity);

  const estimatedTotal = useMemo(() => {
    if (!batch || !Number.isInteger(quantityNumber) || quantityNumber < 1) {
      return 0;
    }

    return batch.pricePerKg * quantityNumber;
  }, [batch, quantityNumber]);

  const quantityError = useMemo(() => {
    if (!batch || quantity.trim() === "") return "";

    if (!Number.isInteger(quantityNumber)) {
      return "Please enter a whole number of kilograms.";
    }

    if (quantityNumber < batch.minOrderKg) {
      return `Minimum order is ${batch.minOrderKg} kg.`;
    }

    if (quantityNumber > batch.availableKg) {
      return `Only ${batch.availableKg} kg is currently available.`;
    }

    return "";
  }, [batch, quantity, quantityNumber]);

  const isAvailable =
    batch?.status === "open" &&
    batch.availableKg > 0 &&
    new Date(batch.harvestDate).getTime() > Date.now();

  const handleOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");
    setFormMessage("");

    if (!batch || !isAvailable) {
      setFormError("This harvest is not currently available for pre-order.");
      return;
    }

    if (!Number.isInteger(quantityNumber) || quantityNumber < 1) {
      setFormError("Please enter a valid whole-number quantity.");
      return;
    }

    if (quantityError) {
      setFormError(quantityError);
      return;
    }

    if (deliveryAddress.trim().length < 5) {
      setFormError("Please enter a complete delivery address.");
      return;
    }

    if (district.trim().length < 2) {
      setFormError("Please enter your district.");
      return;
    }

    if (!/^(\+?8801|01)[3-9]\d{8}$/.test(contactPhone.trim())) {
      setFormError("Please enter a valid Bangladesh mobile number.");
      return;
    }

    setSubmitting(true);
    setFormMessage("Creating your order. Please wait...");

    try {
      const response = await fetch(`${API_BASE_URL}/api/orders`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          batchId: batch._id,
          quantityKg: quantityNumber,
          deliveryAddress: deliveryAddress.trim(),
          district: district.trim(),
          contactPhone: contactPhone.trim(),
        }),
      });

      const result: ApiResponse<OrderResponse> = await response.json();

      if (!response.ok || !result.success) {
        if (response.status === 401) {
          throw new Error(
            "Please log in to your buyer account before placing an order."
          );
        }

        throw new Error(result.message || "Could not create your order.");
      }

      if (!result.data?.checkoutUrl) {
        throw new Error(
          "Your order was created, but the checkout link was not returned. Please check your orders before trying again."
        );
      }

      setFormMessage("Order created. Redirecting to secure checkout...");

      window.location.assign(result.data.checkoutUrl);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
      setFormMessage("");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className={styles.statePage}>
        <div className={styles.spinner} />
        <h2>Loading harvest details...</h2>
        <p>Please wait while we retrieve the harvest information.</p>
      </main>
    );
  }

  if (error || !batch) {
    return (
      <main className={styles.statePage}>
        <div className={styles.stateIcon}>!</div>
        <h2>Harvest not found</h2>
        <p>{error || "This harvest could not be found."}</p>
        <Link href="/batches" className={styles.primaryButton}>
          Back to harvests
        </Link>
      </main>
    );
  }

  const soldPercentage =
    batch.totalKg > 0
      ? Math.min(100, (batch.soldKg / batch.totalKg) * 100)
      : 0;

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/batches" className={styles.backLink}>
          ← Back to all harvests
        </Link>

        <div className={styles.layout}>
          <section className={styles.mainColumn}>
            <div className={styles.imagePanel}>
              {batch.image || crop?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={batch.image || crop?.image}
                  alt={batch.title}
                  className={styles.heroImage}
                />
              ) : (
                <div className={styles.imagePlaceholder}>
                  <span>🌾</span>
                  <strong>{crop?.name || "Fresh harvest"}</strong>
                  <small>Fresh from local farms</small>
                </div>
              )}

              <span
                className={`${styles.status} ${
                  batch.status === "open"
                    ? styles.statusOpen
                    : styles.statusOther
                }`}
              >
                {batch.status.replace("_", " ")}
              </span>
            </div>

            <div className={styles.detailsCard}>
              <div className={styles.category}>
                {crop?.category || "Fresh produce"}
                {crop?.name ? ` · ${crop.name}` : ""}
              </div>

              <h1>{batch.title}</h1>
              <p className={styles.description}>{batch.description}</p>

              <div className={styles.location}>
                <span>⌖</span>
                <div>
                  <strong>{batch.location}</strong>
                  <small>{batch.district}, Bangladesh</small>
                </div>
              </div>

              <div className={styles.divider} />

              <h2>Harvest information</h2>

              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <span>Harvest date</span>
                  <strong>{formatDate(batch.harvestDate)}</strong>
                </div>

                <div className={styles.infoItem}>
                  <span>Total quantity</span>
                  <strong>{batch.totalKg} kg</strong>
                </div>

                <div className={styles.infoItem}>
                  <span>Available quantity</span>
                  <strong>{batch.availableKg} kg</strong>
                </div>

                <div className={styles.infoItem}>
                  <span>Minimum order</span>
                  <strong>{batch.minOrderKg} kg</strong>
                </div>

                <div className={styles.infoItem}>
                  <span>Price per kg</span>
                  <strong>৳{batch.pricePerKg}</strong>
                </div>

                <div className={styles.infoItem}>
                  <span>Already reserved</span>
                  <strong>{batch.soldKg} kg</strong>
                </div>
              </div>

              <div className={styles.stockSection}>
                <div className={styles.stockHeading}>
                  <strong>Harvest availability</strong>
                  <span>{Math.round(soldPercentage)}% reserved</span>
                </div>
                <div className={styles.stockTrack}>
                  <span style={{ width: `${soldPercentage}%` }} />
                </div>
                <small>
                  {batch.availableKg} kg remaining out of {batch.totalKg} kg.
                </small>
              </div>
            </div>

            <div className={styles.farmerCard}>
              <div className={styles.farmerAvatar}>
                {operator?.name?.charAt(0) || "F"}
              </div>

              <div>
                <span>Grown and supplied by</span>
                <h2>
                  {operator?.farmName || operator?.name || "Local farmer"}
                </h2>
                <p>
                  {operator?.farmDescription ||
                    "A local farming partner on KrishiHaat."}
                </p>
                {operator?.district && (
                  <small>{operator.district}, Bangladesh</small>
                )}
              </div>
            </div>
          </section>

          <aside className={styles.orderColumn}>
            <div className={styles.orderCard}>
              <span className={styles.orderEyebrow}>PRE-ORDER HARVEST</span>
              <div className={styles.price}>
                <strong>৳{batch.pricePerKg}</strong>
                <span>/ kg</span>
              </div>

              <p className={styles.orderIntro}>
                Choose how much you need and provide your delivery information.
              </p>

              {!isAvailable ? (
                <div className={styles.unavailable}>
                  <strong>Pre-order unavailable</strong>
                  <p>
                    This batch is not currently accepting new pre-orders.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleOrder} className={styles.orderForm}>
                  <label htmlFor="quantity">Quantity (kg)</label>
                  <input
                    id="quantity"
                    type="number"
                    min={batch.minOrderKg}
                    max={batch.availableKg}
                    step="1"
                    placeholder={`Minimum ${batch.minOrderKg} kg`}
                    value={quantity}
                    onChange={(event) => setQuantity(event.target.value)}
                    required
                  />

                  <small className={styles.fieldHint}>
                    Minimum {batch.minOrderKg} kg · Maximum {batch.availableKg} kg
                  </small>

                  {quantityError && (
                    <p className={styles.inlineError}>{quantityError}</p>
                  )}

                  <div className={styles.totalBox}>
                    <span>Estimated total</span>
                    <strong>৳{estimatedTotal.toLocaleString("en-BD")}</strong>
                  </div>

                  <div className={styles.formDivider} />

                  <h3>Delivery information</h3>

                  <label htmlFor="deliveryAddress">Delivery address</label>
                  <textarea
                    id="deliveryAddress"
                    rows={3}
                    minLength={5}
                    maxLength={500}
                    placeholder="House, road, area, and other details"
                    value={deliveryAddress}
                    onChange={(event) =>
                      setDeliveryAddress(event.target.value)
                    }
                    required
                  />

                  <label htmlFor="district">District</label>
                  <input
                    id="district"
                    type="text"
                    placeholder="e.g. Dhaka"
                    value={district}
                    onChange={(event) => setDistrict(event.target.value)}
                    required
                  />

                  <label htmlFor="contactPhone">Mobile number</label>
                  <input
                    id="contactPhone"
                    type="tel"
                    placeholder="01XXXXXXXXX"
                    value={contactPhone}
                    onChange={(event) => setContactPhone(event.target.value)}
                    required
                  />

                  {formError && (
                    <div className={styles.errorMessage}>{formError}</div>
                  )}

                  {formMessage && (
                    <div className={styles.successMessage}>{formMessage}</div>
                  )}

                  <button
                    type="submit"
                    className={styles.submitButton}
                    disabled={
                      submitting ||
                      Boolean(quantityError) ||
                      !quantity ||
                      quantityNumber < batch.minOrderKg ||
                      quantityNumber > batch.availableKg
                    }
                  >
                    {submitting ? "Creating order..." : "Continue to payment →"}
                  </button>

                  <p className={styles.secureNote}>
                    🔒 Secure payment powered by Stripe
                  </p>
                </form>
              )}
            </div>

            <div className={styles.notice}>
              <strong>How it works</strong>
              <p>
                Submit your pre-order, complete payment through Stripe, and
                receive your harvest when it is ready.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default function BatchDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className={styles.statePage}>
          <div className={styles.spinner} />
          <h2>Loading harvest details...</h2>
          <p>Please wait while we retrieve the harvest information.</p>
        </main>
      }
    >
      <BatchDetailsContent />
    </Suspense>
  );
}
