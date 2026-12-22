
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import LogoutButton from "../../components/LogoutButton";
import DashboardProfileHeader from "../components/DashboardProfileHeader";

type CropCategory =
  | "vegetables"
  | "fruits"
  | "grains"
  | "spices"
  | "pulses"
  | "other";

interface Crop {
  _id: string;
  name: string;
  slug: string;
  category: CropCategory;
  description: string;
  image?: string;
  unit: "kg";
  isActive: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface CropFormData {
  name: string;
  category: CropCategory;
  description: string;
  image: string;
  unit: "kg";
}

const initialForm: CropFormData = {
  name: "",
  category: "vegetables",
  description: "",
  image: "",
  unit: "kg",
};

const categories: CropCategory[] = [
  "vegetables",
  "fruits",
  "grains",
  "spices",
  "pulses",
  "other",
];

export default function AdminDashboardPage() {
  const { data: session, isPending: sessionLoading } = useSession();

  const currentUser = session?.user as
    | { name?: string; email?: string; role?: string }
    | undefined;

  const isAdmin = currentUser?.role === "admin";

  const [crops, setCrops] = useState<Crop[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [editingCrop, setEditingCrop] = useState<Crop | null>(null);
  const [form, setForm] = useState<CropFormData>(initialForm);

  const [notice, setNotice] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [actionId, setActionId] = useState<string | null>(null);

  const showNotice = (
    type: "success" | "error",
    message: string
  ) => {
    setNotice({ type, message });
  };

  const loadCrops = useCallback(async () => {
    setLoading(true);

    try {
      const response = await api.get<ApiResponse<Crop[]>>(
        "/api/crops/admin/all"
      );

      setCrops(
        Array.isArray(response.data) ? response.data : []
      );
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error
          ? error.message
          : "Unable to load crops."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void loadCrops();
    } else if (!sessionLoading) {
      setLoading(false);
    }
  }, [isAdmin, sessionLoading, loadCrops]);

  const activeCount = crops.filter((crop) => crop.isActive).length;
  const inactiveCount = crops.length - activeCount;

  const filteredCrops = useMemo(() => {
    return crops.filter((crop) => {
      const searchMatch =
        crop.name.toLowerCase().includes(search.toLowerCase()) ||
        crop.category.toLowerCase().includes(search.toLowerCase()) ||
        crop.description.toLowerCase().includes(search.toLowerCase());

      const statusMatch =
        statusFilter === "all" ||
        (statusFilter === "active" && crop.isActive) ||
        (statusFilter === "inactive" && !crop.isActive);

      const categoryMatch =
        categoryFilter === "all" ||
        crop.category === categoryFilter;

      return searchMatch && statusMatch && categoryMatch;
    });
  }, [crops, search, statusFilter, categoryFilter]);

  const openCreateForm = () => {
    setEditingCrop(null);
    setForm(initialForm);
    setShowForm(true);
    setNotice(null);
  };

  const openEditForm = (crop: Crop) => {
    setEditingCrop(crop);

    setForm({
      name: crop.name,
      category: crop.category,
      description: crop.description,
      image: crop.image || "",
      unit: crop.unit || "kg",
    });

    setShowForm(true);
    setNotice(null);
  };

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingCrop(null);
    setForm(initialForm);
  };

  const handleFormChange = (
    field: keyof CropFormData,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!form.name.trim()) {
      showNotice("error", "Please enter a crop name.");
      return;
    }

    if (!form.description.trim()) {
      showNotice("error", "Please enter a crop description.");
      return;
    }

    setSaving(true);
    setNotice(null);

    const payload = {
      name: form.name.trim(),
      category: form.category,
      description: form.description.trim(),
      image: form.image.trim(),
      unit: "kg" as const,
    };

    try {
      if (editingCrop) {
        await api.patch(
          `/api/crops/${editingCrop._id}`,
          payload
        );

        showNotice("success", "Crop updated successfully.");
      } else {
        await api.post("/api/crops", payload);

        showNotice("success", "New crop created successfully.");
      }

      setShowForm(false);
      setEditingCrop(null);
      setForm(initialForm);

      await loadCrops();
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error
          ? error.message
          : "Unable to save crop."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (crop: Crop) => {
    const nextStatus = !crop.isActive;

    const confirmed = window.confirm(
      `Are you sure you want to ${
        nextStatus ? "activate" : "deactivate"
      } ${crop.name}?`
    );

    if (!confirmed) return;

    setActionId(crop._id);
    setNotice(null);

    try {
      await api.patch(
        `/api/crops/${crop._id}/status`,
        { isActive: nextStatus }
      );

      showNotice(
        "success",
        `${crop.name} ${
          nextStatus ? "activated" : "deactivated"
        } successfully.`
      );

      await loadCrops();
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error
          ? error.message
          : "Unable to update crop status."
      );
    } finally {
      setActionId(null);
    }
  };

  const handleDelete = async (crop: Crop) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete ${crop.name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setActionId(crop._id);
    setNotice(null);

    try {
      await api.delete(`/api/crops/${crop._id}`);

      setCrops((previous) =>
        previous.filter((item) => item._id !== crop._id)
      );

      showNotice("success", "Crop deleted successfully.");
    } catch (error) {
      showNotice(
        "error",
        error instanceof Error
          ? error.message
          : "Unable to delete crop. It may be used by a harvest batch."
      );
    } finally {
      setActionId(null);
    }
  };

  if (sessionLoading || loading) {
    return (
      <main className="min-h-screen bg-[#f8f8f1] px-5 py-12">
        <div className="mx-auto max-w-7xl animate-pulse space-y-6">
          <div className="h-9 w-64 rounded-lg bg-gray-200" />
          <div className="grid gap-4 sm:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-28 rounded-2xl bg-gray-200"
              />
            ))}
          </div>
          <div className="h-96 rounded-2xl bg-gray-200" />
        </div>
      </main>
    );
  }

  if (!currentUser) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f1] px-5">
        <div className="max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">🔐</div>
          <h1 className="text-2xl font-bold text-[#174b35]">
            Login Required
          </h1>
          <p className="mt-3 text-sm text-gray-600">
            Please log in to access the KrishiHaat dashboard.
          </p>
          <a
            href="/login"
            className="mt-6 inline-block rounded-xl bg-[#174b35] px-6 py-3 font-semibold text-white transition hover:bg-[#103b29]"
          >
            Go to Login
          </a>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f8f8f1] px-5">
        <div className="max-w-md rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
          <div className="mb-4 text-4xl">🚫</div>
          <h1 className="text-2xl font-bold text-gray-900">
            Access Denied
          </h1>
          <p className="mt-3 text-sm text-gray-600">
            You do not have administrator permission to access this page.
          </p>
          <a
            href="/dashboard"
            className="mt-6 inline-block rounded-xl bg-[#174b35] px-6 py-3 font-semibold text-white transition hover:bg-[#103b29]"
          >
            Back to Dashboard
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f8f1] px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Page heading */}
        <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm font-semibold uppercase tracking-[0.18em] text-[#6c8a70]">
              KrishiHaat Administration
            </p>

            <h1 className="text-3xl font-extrabold tracking-tight text-[#174b35] sm:text-4xl">
              Admin Dashboard
              <DashboardProfileHeader />
            </h1>

            <p className="mt-2 text-sm text-gray-600">
              Manage crops and monitor your platform&apos;s crop catalogue.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href="/dashboard"
              className="rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
            >
              Back to Dashboard
            </a>

            <LogoutButton />

            <button
              onClick={openCreateForm}
              className="rounded-xl bg-[#174b35] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#103b29]"
            >
              + Add New Crop
            </button>
          </div>
        </div>

        {/* Notifications */}
        {notice && (
          <div
            role="status"
            className={`mb-6 flex items-center justify-between gap-4 rounded-xl border px-4 py-3 text-sm ${
              notice.type === "success"
                ? "border-green-200 bg-green-50 text-green-800"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            <p>{notice.message}</p>

            <button
              onClick={() => setNotice(null)}
              className="font-bold"
              aria-label="Dismiss notification"
            >
              ✕
            </button>
          </div>
        )}

        {/* Statistics */}
        <section className="mb-8 grid gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Crops"
            value={crops.length}
            icon="🌾"
            description="All registered crops"
          />

          <StatCard
            title="Active Crops"
            value={activeCount}
            icon="🌱"
            description="Available for new batches"
          />

          <StatCard
            title="Inactive Crops"
            value={inactiveCount}
            icon="⏸️"
            description="Currently unavailable"
          />
        </section>

        {/* Crop management */}
        <section className="overflow-hidden rounded-2xl border border-[#e5e8df] bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <h2 className="text-xl font-bold text-[#174b35]">
                Crop Management
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Add, update, and manage your crop catalogue.
              </p>
            </div>

            <button
              onClick={() => void loadCrops()}
              disabled={loading}
              className="rounded-lg border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              ↻ Refresh
            </button>
          </div>

          {/* Filters */}
          <div className="grid gap-3 border-b border-gray-100 bg-[#fcfcf8] p-5 md:grid-cols-3">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search crops..."
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#174b35] focus:ring-2 focus:ring-[#174b35]/10"
            />

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-[#174b35]"
            >
              <option value="all">All statuses</option>
              <option value="active">Active only</option>
              <option value="inactive">Inactive only</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(event) =>
                setCategoryFilter(event.target.value)
              }
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm capitalize outline-none focus:border-[#174b35]"
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </div>

          {/* Crop list */}
          {filteredCrops.length === 0 ? (
            <div className="px-6 py-20 text-center">
              <div className="mb-4 text-5xl">🌾</div>

              <h3 className="text-lg font-bold text-gray-800">
                No crops found
              </h3>

              <p className="mt-2 text-sm text-gray-500">
                {crops.length === 0
                  ? "Start by adding your first crop."
                  : "Try changing your search or filters."}
              </p>

              {crops.length === 0 && (
                <button
                  onClick={openCreateForm}
                  className="mt-5 rounded-xl bg-[#174b35] px-5 py-3 text-sm font-semibold text-white hover:bg-[#103b29]"
                >
                  Add Your First Crop
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden overflow-x-auto md:block">
                <table className="w-full text-left">
                  <thead className="bg-[#f8f8f1] text-xs uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-4 font-semibold">Crop</th>
                      <th className="px-6 py-4 font-semibold">Category</th>
                      <th className="px-6 py-4 font-semibold">Unit</th>
                      <th className="px-6 py-4 font-semibold">Status</th>
                      <th className="px-6 py-4 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {filteredCrops.map((crop) => (
                      <tr
                        key={crop._id}
                        className="transition hover:bg-[#fcfcf8]"
                      >
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            {crop.image ? (
                              <img
                                src={crop.image}
                                alt={crop.name}
                                className="h-12 w-12 rounded-xl object-cover"
                              />
                            ) : (
                              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eaf1e8] text-xl">
                                🌱
                              </div>
                            )}

                            <div>
                              <p className="font-semibold text-gray-900">
                                {crop.name}
                              </p>
                              <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                                {crop.description}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-4">
                          <span className="rounded-lg bg-[#f1f4ec] px-3 py-1.5 text-xs font-medium capitalize text-[#476b4e]">
                            {crop.category}
                          </span>
                        </td>

                        <td className="px-6 py-4 text-sm text-gray-600">
                          {crop.unit}
                        </td>

                        <td className="px-6 py-4">
                          <StatusBadge active={crop.isActive} />
                        </td>

                        <td className="px-6 py-4">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => openEditForm(crop)}
                              disabled={actionId === crop._id}
                              className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() =>
                                void handleStatusChange(crop)
                              }
                              disabled={actionId === crop._id}
                              className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                            >
                              {actionId === crop._id
                                ? "Please wait..."
                                : crop.isActive
                                  ? "Deactivate"
                                  : "Activate"}
                            </button>

                            <button
                              onClick={() => void handleDelete(crop)}
                              disabled={actionId === crop._id}
                              className="rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="grid gap-4 p-4 md:hidden">
                {filteredCrops.map((crop) => (
                  <article
                    key={crop._id}
                    className="rounded-xl border border-gray-200 p-4"
                  >
                    <div className="flex items-start gap-3">
                      {crop.image ? (
                        <img
                          src={crop.image}
                          alt={crop.name}
                          className="h-14 w-14 rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#eaf1e8] text-2xl">
                          🌱
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-900">
                          {crop.name}
                        </h3>
                        <p className="mt-1 text-xs capitalize text-gray-500">
                          {crop.category} · {crop.unit}
                        </p>
                        <div className="mt-2">
                          <StatusBadge active={crop.isActive} />
                        </div>
                      </div>
                    </div>

                    <p className="mt-3 text-sm text-gray-600">
                      {crop.description}
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button
                        onClick={() => openEditForm(crop)}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => void handleStatusChange(crop)}
                        disabled={actionId === crop._id}
                        className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 disabled:opacity-50"
                      >
                        {crop.isActive ? "Deactivate" : "Activate"}
                      </button>

                      <button
                        onClick={() => void handleDelete(crop)}
                        disabled={actionId === crop._id}
                        className="col-span-2 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 disabled:opacity-50"
                      >
                        Delete Crop
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}

          <div className="border-t border-gray-100 px-5 py-4 text-sm text-gray-500">
            Showing {filteredCrops.length} of {crops.length} crops
          </div>
        </section>
      </div>

      {/* Create / Edit modal */}
      {showForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <div className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
              <div>
                <h2 className="text-xl font-bold text-[#174b35]">
                  {editingCrop ? "Edit Crop" : "Add New Crop"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Enter the crop information below.
                </p>
              </div>

              <button
                onClick={closeForm}
                disabled={saving}
                className="rounded-lg px-3 py-2 text-gray-500 hover:bg-gray-100 disabled:opacity-50"
                aria-label="Close form"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-6">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Crop Name *
                </label>

                <input
                  required
                  maxLength={100}
                  value={form.name}
                  onChange={(event) =>
                    handleFormChange("name", event.target.value)
                  }
                  placeholder="Example: Fresh Tomato"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#174b35] focus:ring-2 focus:ring-[#174b35]/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Category *
                </label>

                <select
                  required
                  value={form.category}
                  onChange={(event) =>
                    handleFormChange(
                      "category",
                      event.target.value
                    )
                  }
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm capitalize outline-none focus:border-[#174b35]"
                >
                  {categories.map((category) => (
                    <option
                      key={category}
                      value={category}
                      className="capitalize"
                    >
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description *
                </label>

                <textarea
                  required
                  maxLength={1000}
                  rows={4}
                  value={form.description}
                  onChange={(event) =>
                    handleFormChange(
                      "description",
                      event.target.value
                    )
                  }
                  placeholder="Describe this crop..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#174b35] focus:ring-2 focus:ring-[#174b35]/10"
                />

                <p className="mt-1 text-right text-xs text-gray-400">
                  {form.description.length}/1000
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Image URL (optional)
                </label>

                <input
                  type="url"
                  value={form.image}
                  onChange={(event) =>
                    handleFormChange("image", event.target.value)
                  }
                  placeholder="https://example.com/crop-image.jpg"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#174b35] focus:ring-2 focus:ring-[#174b35]/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Measurement Unit
                </label>

                <input
                  value="Kilogram (kg)"
                  disabled
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-500"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-100 pt-5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeForm}
                  disabled={saving}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#174b35] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#103b29] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? "Saving..."
                    : editingCrop
                      ? "Save Changes"
                      : "Create Crop"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({
  title,
  value,
  icon,
  description,
}: {
  title: string;
  value: number;
  icon: string;
  description: string;
}) {
  return (
    <div className="rounded-2xl border border-[#e5e8df] bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="mt-3 text-3xl font-extrabold text-[#174b35]">
            {value}
          </p>
          <p className="mt-1 text-xs text-gray-500">{description}</p>
        </div>

        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#edf3e9] text-2xl">
          {icon}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
        active
          ? "bg-green-50 text-green-700"
          : "bg-gray-100 text-gray-600"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          active ? "bg-green-600" : "bg-gray-400"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
}
