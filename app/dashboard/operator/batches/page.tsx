"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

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
  cropId?: {
    _id: string;
    name: string;
  } | string;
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

type EditForm = {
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

const statuses = [
  { value: "all", label: "All batches" },
  { value: "open", label: "Open" },
  { value: "sold_out", label: "Sold out" },
  { value: "dispatched", label: "Dispatched" },
  { value: "delivered", label: "Delivered" },
];

function currency(value: number) {
  return `৳${(value || 0).toLocaleString("en-BD")}`;
}

function date(value: string) {
  return new Date(value).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function cropName(batch: Batch) {
  return typeof batch.cropId === "object"
    ? batch.cropId.name
    : "Harvest";
}

function statusStyle(status: string) {
  switch (status) {
    case "open":
      return "bg-green-100 text-green-700";
    case "sold_out":
      return "bg-blue-100 text-blue-700";
    case "dispatched":
      return "bg-indigo-100 text-indigo-700";
    case "delivered":
      return "bg-purple-100 text-purple-700";
    case "cancelled":
      return "bg-red-100 text-red-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function initialEditForm(batch: Batch): EditForm {
  return {
    title: batch.title,
    description: batch.description,
    harvestDate: new Date(batch.harvestDate).toISOString().slice(0, 10),
    totalKg: String(batch.totalKg),
    minOrderKg: String(batch.minOrderKg),
    pricePerKg: String(batch.pricePerKg),
    image: batch.image || "",
    district: batch.district,
    location: batch.location,
  };
}

export default function OperatorBatchesPage() {
  const router = useRouter();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);
  const [editForm, setEditForm] = useState<EditForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const statusList =
        selectedStatus === "all"
          ? ["open", "sold_out", "dispatched", "delivered"]
          : [selectedStatus];

      const responses = await Promise.all(
        statusList.map((status) =>
          fetch(
            `${API_BASE_URL}/api/batches/operator/my-batches?status=${status}&page=1&limit=50`,
            {
              credentials: "include",
              cache: "no-store",
            }
          )
        )
      );

      if (responses.some((response) => response.status === 401)) {
        router.replace("/login?redirect=/dashboard/operator/batches");
        return;
      }

      if (responses.some((response) => response.status === 403)) {
        throw new Error(
          "You need an active, verified operator account to manage batches."
        );
      }

      if (responses.some((response) => !response.ok)) {
        throw new Error("Could not load your batches.");
      }

      const results = await Promise.all(
        responses.map((response) => response.json())
      ) as ApiResponse<Batch[]>[];

      if (results.some((result) => !result.success)) {
        throw new Error("The server could not retrieve your batches.");
      }

      const allBatches = results.flatMap((result) =>
        Array.isArray(result.data) ? result.data : []
      );

      const uniqueBatches = Array.from(
        new Map(allBatches.map((batch) => [batch._id, batch])).values()
      );

      uniqueBatches.sort(
        (a, b) =>
          new Date(b.harvestDate).getTime() -
          new Date(a.harvestDate).getTime()
      );

      setBatches(uniqueBatches);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, [selectedStatus, router]);

  useEffect(() => {
    loadBatches();
  }, [loadBatches]);

  function openEdit(batch: Batch) {
    setEditingBatch(batch);
    setEditForm(initialEditForm(batch));
    setError("");
    setSuccess("");
  }

  function closeEdit() {
    if (saving) return;
    setEditingBatch(null);
    setEditForm(null);
  }

  function updateField(
    field: keyof EditForm,
    value: string
  ) {
    setEditForm((previous) =>
      previous ? { ...previous, [field]: value } : previous
    );
  }

  async function saveChanges(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingBatch || !editForm) return;

    const totalKg = Number(editForm.totalKg);
    const minOrderKg = Number(editForm.minOrderKg);
    const pricePerKg = Number(editForm.pricePerKg);

    if (!Number.isInteger(totalKg) || totalKg < 1) {
      setError("Total quantity must be a positive whole number.");
      return;
    }

    if (!Number.isInteger(minOrderKg) || minOrderKg < 1) {
      setError("Minimum order must be a positive whole number.");
      return;
    }

    if (minOrderKg > totalKg) {
      setError("Minimum order cannot exceed total quantity.");
      return;
    }

    if (totalKg < editingBatch.soldKg) {
      setError(
        `Total quantity cannot be less than the ${editingBatch.soldKg} kg already sold.`
      );
      return;
    }

    if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
      setError("Price per kg must be greater than zero.");
      return;
    }

    if (new Date(`${editForm.harvestDate}T23:59:59`).getTime() <= Date.now()) {
      setError("Please select a future harvest date.");
      return;
    }

    const payload = {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      harvestDate: new Date(`${editForm.harvestDate}T12:00:00`).toISOString(),
      totalKg,
      minOrderKg,
      pricePerKg,
      image: editForm.image.trim(),
      district: editForm.district.trim(),
      location: editForm.location.trim(),
    };

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/batches/${editingBatch._id}`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        router.replace("/login?redirect=/dashboard/operator/batches");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not update this batch.");
      }

      setSuccess("Your harvest batch was updated successfully.");
      setEditingBatch(null);
      setEditForm(null);
      await loadBatches();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update the batch."
      );
    } finally {
      setSaving(false);
    }
  }

  async function cancelBatch(batch: Batch) {
    if (
      !window.confirm(
        `Are you sure you want to cancel "${batch.title}"? This action cannot be undone.`
      )
    ) {
      return;
    }

    setCancellingId(batch._id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/batches/${batch._id}/cancel`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const result = await response.json();

      if (response.status === 401) {
        router.replace("/login?redirect=/dashboard/operator/batches");
        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not cancel this batch.");
      }

      setSuccess("The harvest batch was cancelled successfully.");
      await loadBatches();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to cancel the batch."
      );
    } finally {
      setCancellingId(null);
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-green-700">
              Operator Panel
            </p>
            <h1 className="mt-2 text-3xl font-bold text-gray-900">
              My Harvest Batches
            </h1>
            <p className="mt-2 text-gray-500">
              View and manage your published harvests.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              href="/dashboard/operator"
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-100"
            >
              ← Dashboard
            </Link>
            <Link
              href="/dashboard/operator/create"
              className="rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white hover:bg-green-800"
            >
              + Create Batch
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
            {success}
          </div>
        )}

        <section className="mb-6 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-bold text-gray-900">Filter batches</h2>
              <p className="mt-1 text-sm text-gray-500">
                Select a status to find specific harvests.
              </p>
            </div>

            <select
              value={selectedStatus}
              onChange={(event) => setSelectedStatus(event.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-green-600"
            >
              {statuses.map((status) => (
                <option key={status.value} value={status.value}>
                  {status.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {loading ? (
          <div className="rounded-2xl bg-white py-16 text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-green-100 border-t-green-700" />
            <p className="mt-4 text-sm text-gray-500">
              Loading your batches...
            </p>
          </div>
        ) : batches.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <span className="text-5xl">🌾</span>
            <h2 className="mt-4 text-xl font-bold text-gray-900">
              No batches found
            </h2>
            <p className="mt-2 text-sm text-gray-500">
              There are no batches under this status.
            </p>
            <Link
              href="/dashboard/operator/create"
              className="mt-6 inline-flex rounded-xl bg-green-700 px-5 py-3 text-sm font-bold text-white hover:bg-green-800"
            >
              Publish a harvest
            </Link>
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-gray-500">
              Showing {batches.length} batch{batches.length === 1 ? "" : "es"}.
            </p>

            <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
              {batches.map((batch) => (
                <article
                  key={batch._id}
                  className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"
                >
                  {batch.image ? (
                    <div className="h-44 overflow-hidden bg-gray-100">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={batch.image}
                        alt={batch.title}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-36 items-center justify-center bg-green-50 text-5xl">
                      🌱
                    </div>
                  )}

                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-green-700">
                          {cropName(batch)}
                        </p>
                        <h2 className="mt-2 text-lg font-bold text-gray-900">
                          {batch.title}
                        </h2>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(batch.status)}`}
                      >
                        {batch.status.replace("_", " ")}
                      </span>
                    </div>

                    <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray-500">
                      {batch.description}
                    </p>

                    <div className="mt-4 space-y-2 border-t border-gray-100 pt-4 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Location</span>
                        <span className="font-medium text-gray-800">
                          {batch.district}, {batch.location}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Harvest date</span>
                        <span className="font-medium text-gray-800">
                          {date(batch.harvestDate)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Total quantity</span>
                        <span className="font-medium text-gray-800">
                          {batch.totalKg} kg
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Available</span>
                        <span className="font-semibold text-green-700">
                          {batch.availableKg} kg
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Sold</span>
                        <span className="font-medium text-gray-800">
                          {batch.soldKg} kg
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Minimum order</span>
                        <span className="font-medium text-gray-800">
                          {batch.minOrderKg} kg
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Price per kg</span>
                        <span className="font-bold text-gray-900">
                          {currency(batch.pricePerKg)}
                        </span>
                      </div>
                    </div>

                    <div className="mt-5 border-t border-gray-100 pt-4">
                      <Link
                        href={`/dashboard/operator/batches/${batch._id}/orders`}
                        className="flex w-full items-center justify-center rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-bold text-green-700 transition hover:border-green-300 hover:bg-green-100"
                      >
                        View Orders →
                      </Link>
                    </div>

                    {batch.status === "open" && (
                      <div className="mt-3 flex gap-3">
                        <button
                          onClick={() => openEdit(batch)}
                          className="flex-1 rounded-xl bg-green-700 px-4 py-3 text-sm font-bold text-white hover:bg-green-800"
                        >
                          Edit batch
                        </button>
                        <button
                          onClick={() => cancelBatch(batch)}
                          disabled={cancellingId === batch._id}
                          className="flex-1 rounded-xl border border-red-200 px-4 py-3 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          {cancellingId === batch._id
                            ? "Cancelling..."
                            : "Cancel"}
                        </button>
                      </div>
                    )}

                    {batch.status !== "open" && (
                      <p className="mt-5 border-t border-gray-100 pt-4 text-xs text-gray-400">
                        Editing and cancellation are unavailable for this batch status.
                      </p>
                    )}
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </div>

      {editingBatch && editForm && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <div className="mx-auto my-6 max-w-2xl rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-6 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900">
                  Edit harvest batch
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Update the information for {editingBatch.title}.
                </p>
              </div>
              <button
                onClick={closeEdit}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-xl text-gray-500 hover:bg-gray-100"
                aria-label="Close edit form"
              >
                ×
              </button>
            </div>

            <form onSubmit={saveChanges} className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Batch title
                </label>
                <input
                  required
                  minLength={3}
                  maxLength={150}
                  value={editForm.title}
                  onChange={(event) =>
                    updateField("title", event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Description
                </label>
                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={4}
                  value={editForm.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    Harvest date
                  </label>
                  <input
                    type="date"
                    required
                    value={editForm.harvestDate}
                    onChange={(event) =>
                      updateField("harvestDate", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    Price per kg (৳)
                  </label>
                  <input
                    type="number"
                    required
                    min="0.01"
                    step="0.01"
                    value={editForm.pricePerKg}
                    onChange={(event) =>
                      updateField("pricePerKg", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    Total quantity (kg)
                  </label>
                  <input
                    type="number"
                    required
                    min={Math.max(1, editingBatch.soldKg)}
                    step="1"
                    value={editForm.totalKg}
                    onChange={(event) =>
                      updateField("totalKg", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                  <p className="mt-1 text-xs text-gray-400">
                    Already sold: {editingBatch.soldKg} kg
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    Minimum order (kg)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="1"
                    value={editForm.minOrderKg}
                    onChange={(event) =>
                      updateField("minOrderKg", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    District
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={editForm.district}
                    onChange={(event) =>
                      updateField("district", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-semibold text-gray-700">
                    Location
                  </label>
                  <input
                    required
                    minLength={2}
                    maxLength={300}
                    value={editForm.location}
                    onChange={(event) =>
                      updateField("location", event.target.value)
                    }
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-gray-700">
                  Image URL (optional)
                </label>
                <input
                  type="url"
                  value={editForm.image}
                  onChange={(event) =>
                    updateField("image", event.target.value)
                  }
                  placeholder="https://example.com/harvest.jpg"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-green-600"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeEdit}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-green-700 px-6 py-3 text-sm font-bold text-white hover:bg-green-800 disabled:opacity-50"
                >
                  {saving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
