
"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Crop = {
  _id: string;
  name: string;
  category: string;
  description?: string;
  image?: string;
  isActive: boolean;
};

type CropResponse = {
  success: boolean;
  message?: string;
  data: Crop[];
};

type BatchForm = {
  cropId: string;
  title: string;
  description: string;
  harvestDate: string;
  totalKg: string;
  minOrderKg: string;
  pricePerKg: string;
  image: string;
  district: string;
  location: string;
};

const initialForm: BatchForm = {
  cropId: "",
  title: "",
  description: "",
  harvestDate: "",
  totalKg: "",
  minOrderKg: "",
  pricePerKg: "",
  image: "",
  district: "",
  location: "",
};

export default function CreateBatchPage() {
  const router = useRouter();

  const [crops, setCrops] = useState<Crop[]>([]);
  const [form, setForm] = useState<BatchForm>(initialForm);
  const [loadingCrops, setLoadingCrops] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [minimumHarvestDate, setMinimumHarvestDate] = useState("");

  // Calculate the minimum harvest date after the component mounts.
  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);

    const year = tomorrow.getFullYear();
    const month = String(tomorrow.getMonth() + 1).padStart(2, "0");
    const day = String(tomorrow.getDate()).padStart(2, "0");

    setMinimumHarvestDate(`${year}-${month}-${day}`);
  }, []);

  // Load active crops from the backend.
  useEffect(() => {
    let active = true;

    async function loadCrops() {
      setLoadingCrops(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE_URL}/api/crops`, {
          credentials: "include",
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login?redirect=/dashboard/operator/create");
          return;
        }

        if (!response.ok) {
          throw new Error("Could not load the available crops.");
        }

        const result = (await response.json()) as CropResponse;

        if (!result.success || !Array.isArray(result.data)) {
          throw new Error("The server returned an invalid crop list.");
        }

        if (active) {
          setCrops(result.data.filter((crop) => crop.isActive !== false));
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load available crops."
          );
        }
      } finally {
        if (active) {
          setLoadingCrops(false);
        }
      }
    }

    loadCrops();

    return () => {
      active = false;
    };
  }, [router]);

  function updateField(field: keyof BatchForm, value: string) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  function validateForm() {
    if (!form.cropId) {
      return "Please select a crop.";
    }

    if (form.title.trim().length < 3) {
      return "Batch title must contain at least 3 characters.";
    }

    if (form.description.trim().length < 10) {
      return "Description must contain at least 10 characters.";
    }

    if (!form.harvestDate) {
      return "Please select a harvest date.";
    }

    if (
      new Date(`${form.harvestDate}T23:59:59`).getTime() <= Date.now()
    ) {
      return "Harvest date must be in the future.";
    }

    const totalKg = Number(form.totalKg);
    const minOrderKg = Number(form.minOrderKg);
    const pricePerKg = Number(form.pricePerKg);

    if (!Number.isInteger(totalKg) || totalKg < 1) {
      return "Total quantity must be a positive whole number.";
    }

    if (!Number.isInteger(minOrderKg) || minOrderKg < 1) {
      return "Minimum order must be a positive whole number.";
    }

    if (minOrderKg > totalKg) {
      return "Minimum order cannot exceed total quantity.";
    }

    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      return "Price per kg must be greater than zero.";
    }

    if (form.district.trim().length < 2) {
      return "Please enter a valid district.";
    }

    if (form.location.trim().length < 2) {
      return "Please enter a more specific farm location.";
    }

    if (form.image.trim()) {
      try {
        new URL(form.image.trim());
      } catch {
        return "Please enter a valid image URL.";
      }
    }

    return "";
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      setSuccess("");
      return;
    }

    setSubmitting(true);
    setError("");
    setSuccess("");

    const payload = {
      cropId: form.cropId,
      title: form.title.trim(),
      description: form.description.trim(),
      harvestDate: new Date(
        `${form.harvestDate}T12:00:00`
      ).toISOString(),
      totalKg: Number(form.totalKg),
      minOrderKg: Number(form.minOrderKg),
      pricePerKg: Number(form.pricePerKg),
      image: form.image.trim(),
      district: form.district.trim(),
      location: form.location.trim(),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/api/batches`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const result = await response.json();

      if (response.status === 401) {
        router.replace("/login?redirect=/dashboard/operator/create");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not create the batch.");
      }

      setSuccess("Your harvest batch has been published successfully!");

      setTimeout(() => {
        router.push("/dashboard/operator/batches");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while creating the batch."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8">
          <Link
            href="/dashboard/operator"
            className="text-sm font-semibold text-green-700 hover:text-green-800"
          >
            ← Back to Operator Dashboard
          </Link>

          <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-green-700">
            Operator Panel
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Publish a Harvest Batch
          </h1>

          <p className="mt-2 text-gray-500">
            Add your upcoming harvest so customers can pre-order directly
            from your farm.
          </p>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <strong>Unable to continue</strong>
            <p className="mt-1">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {success}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
        >
          <div className="border-b border-gray-100 px-6 py-5 sm:px-8">
            <h2 className="text-lg font-bold text-gray-900">
              Harvest information
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Enter the crop and basic details of your harvest.
            </p>
          </div>

          <div className="space-y-6 px-6 py-7 sm:px-8">
            <div>
              <label
                htmlFor="cropId"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Select crop <span className="text-red-500">*</span>
              </label>

              <select
                id="cropId"
                required
                disabled={loadingCrops}
                value={form.cropId}
                onChange={(event) =>
                  updateField("cropId", event.target.value)
                }
                className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-green-600 disabled:bg-gray-100"
              >
                <option value="">
                  {loadingCrops ? "Loading crops..." : "Choose a crop"}
                </option>

                {crops.map((crop) => (
                  <option key={crop._id} value={crop._id}>
                    {crop.name}
                    {crop.category ? ` (${crop.category})` : ""}
                  </option>
                ))}
              </select>

              {!loadingCrops && crops.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  No active crops are available. Please contact the
                  administrator.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="title"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Batch title <span className="text-red-500">*</span>
              </label>

              <input
                id="title"
                required
                minLength={3}
                maxLength={150}
                value={form.title}
                onChange={(event) =>
                  updateField("title", event.target.value)
                }
                placeholder="Example: Fresh Organic Tomatoes from Gazipur"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
              />
            </div>

            <div>
              <label
                htmlFor="description"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Description <span className="text-red-500">*</span>
              </label>

              <textarea
                id="description"
                required
                minLength={10}
                maxLength={2000}
                rows={5}
                value={form.description}
                onChange={(event) =>
                  updateField("description", event.target.value)
                }
                placeholder="Describe the quality, growing method, and other important details of your harvest..."
                className="w-full resize-y rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
              />

              <p className="mt-1 text-right text-xs text-gray-400">
                {form.description.length}/2000 characters
              </p>
            </div>

            <div className="border-t border-gray-100 pt-6">
              <h2 className="text-lg font-bold text-gray-900">
                Quantity and pricing
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Set how much you can supply and your price.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="totalKg"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Total quantity (kg) <span className="text-red-500">*</span>
                </label>

                <input
                  id="totalKg"
                  type="number"
                  required
                  min="1"
                  step="1"
                  value={form.totalKg}
                  onChange={(event) =>
                    updateField("totalKg", event.target.value)
                  }
                  placeholder="Example: 200"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label
                  htmlFor="minOrderKg"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Minimum order (kg) <span className="text-red-500">*</span>
                </label>

                <input
                  id="minOrderKg"
                  type="number"
                  required
                  min="1"
                  step="1"
                  value={form.minOrderKg}
                  onChange={(event) =>
                    updateField("minOrderKg", event.target.value)
                  }
                  placeholder="Example: 5"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label
                  htmlFor="pricePerKg"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Price per kg (৳) <span className="text-red-500">*</span>
                </label>

                <input
                  id="pricePerKg"
                  type="number"
                  required
                  min="0.01"
                  step="0.01"
                  value={form.pricePerKg}
                  onChange={(event) =>
                    updateField("pricePerKg", event.target.value)
                  }
                  placeholder="Example: 45"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label
                  htmlFor="harvestDate"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Expected harvest date{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="harvestDate"
                  type="date"
                  required
                  min={minimumHarvestDate}
                  value={form.harvestDate}
                  onChange={(event) =>
                    updateField("harvestDate", event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>
            </div>

            {Number(form.totalKg) > 0 &&
              Number(form.minOrderKg) > 0 &&
              Number(form.pricePerKg) > 0 && (
                <div className="rounded-xl bg-green-50 p-4">
                  <p className="text-sm font-semibold text-green-800">
                    Estimated maximum batch value
                  </p>
                  <p className="mt-1 text-2xl font-bold text-green-900">
                    ৳
                    {(
                      Number(form.totalKg) * Number(form.pricePerKg)
                    ).toLocaleString("en-BD")}
                  </p>
                  <p className="mt-1 text-xs text-green-700">
                    Based on total quantity × price per kg. This is not
                    guaranteed revenue.
                  </p>
                </div>
              )}

            <div className="border-t border-gray-100 pt-6">
              <h2 className="text-lg font-bold text-gray-900">
                Farm location
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Tell customers where the harvest is located.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="district"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  District <span className="text-red-500">*</span>
                </label>

                <input
                  id="district"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.district}
                  onChange={(event) =>
                    updateField("district", event.target.value)
                  }
                  placeholder="Example: Gazipur"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label
                  htmlFor="location"
                  className="mb-2 block text-sm font-semibold text-gray-700"
                >
                  Specific farm location{" "}
                  <span className="text-red-500">*</span>
                </label>

                <input
                  id="location"
                  required
                  minLength={2}
                  maxLength={300}
                  value={form.location}
                  onChange={(event) =>
                    updateField("location", event.target.value)
                  }
                  placeholder="Example: Kaliakair, Gazipur"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="image"
                className="mb-2 block text-sm font-semibold text-gray-700"
              >
                Harvest image URL (optional)
              </label>

              <input
                id="image"
                type="url"
                value={form.image}
                onChange={(event) =>
                  updateField("image", event.target.value)
                }
                placeholder="https://example.com/harvest.jpg"
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
              />

              <p className="mt-1 text-xs text-gray-400">
                Add a publicly accessible image URL if you have one.
              </p>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 px-6 py-5 sm:flex-row sm:justify-end sm:px-8">
            <Link
              href="/dashboard/operator/batches"
              className="rounded-xl border border-gray-200 bg-white px-6 py-3 text-center text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              Cancel
            </Link>

            <button
              type="submit"
              disabled={
                submitting ||
                loadingCrops ||
                crops.length === 0 ||
                !minimumHarvestDate
              }
              className="rounded-xl bg-green-700 px-7 py-3 text-sm font-bold text-white transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? "Publishing..." : "Publish Harvest Batch"}
            </button>
          </div>
        </form>

        <p className="mt-5 text-center text-xs text-gray-400">
          Your batch will be published with open status after successful
          validation by the server.
        </p>
      </div>
    </main>
  );
}
