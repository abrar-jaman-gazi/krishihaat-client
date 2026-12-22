
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

const DISTRICTS = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal",
  "Bhola", "Bogura", "Brahmanbaria", "Chandpur",
  "Chapainawabganj", "Chattogram", "Chuadanga",
  "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur",
  "Faridpur", "Feni", "Gaibandha", "Gazipur",
  "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat",
  "Khagrachhari", "Khulna", "Kishoreganj", "Kurigram",
  "Kushtia", "Lakshmipur", "Lalmonirhat", "Madaripur",
  "Magura", "Manikganj", "Meherpur", "Moulvibazar",
  "Munshiganj", "Mymensingh", "Naogaon", "Narail",
  "Narayanganj", "Narsingdi", "Natore", "Netrokona",
  "Nilphamari", "Noakhali", "Pabna", "Panchagarh",
  "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi",
  "Rangamati", "Rangpur", "Satkhira", "Shariatpur",
  "Sherpur", "Sirajganj", "Sunamganj", "Sylhet",
  "Tangail", "Thakurgaon",
];

type UserRole = "user" | "operator" | "admin";

interface Profile {
  _id: string;
  name: string;
  email: string;
  image?: string;
  role: UserRole;
  phone?: string;
  district?: string;
  address?: string;
  farmName?: string;
  isVerified: boolean;
  createdAt?: string;
}

interface ProfileResponse {
  success: boolean;
  message: string;
  data: Profile;
}

interface ProfileForm {
  name: string;
  image: string;
  phone: string;
  district: string;
  address: string;
  farmName: string;
}

const emptyForm: ProfileForm = {
  name: "",
  image: "",
  phone: "",
  district: "",
  address: "",
  farmName: "",
};

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-100";

const labelClass =
  "mb-2 block text-sm font-semibold text-gray-700";

export default function ProfilePage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get<ProfileResponse>(
        "/api/users/me"
      );

      const user = response.data;

      setProfile(user);
      setForm({
        name: user.name || "",
        image: user.image || "",
        phone: user.phone || "",
        district: user.district || "",
        address: user.address || "",
        farmName: user.farmName || "",
      });
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.href = "/login?redirect=/dashboard/profile";
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load your profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const updateField = (
    field: keyof ProfileForm,
    value: string
  ) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));

    setSuccess("");
  };

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (form.name.trim().length < 2) {
      setError("Name must contain at least 2 characters.");
      return;
    }

    setSaving(true);

    try {
      const payload = {
        name: form.name.trim(),
        image: form.image.trim(),
        phone: form.phone.trim(),
        district: form.district,
        address: form.address.trim(),
        ...(profile?.role === "operator"
          ? { farmName: form.farmName.trim() }
          : {}),
      };

      const response = await api.patch<ProfileResponse>(
        "/api/users/me",
        payload
      );

      setProfile(response.data);

      setForm({
        name: response.data.name || "",
        image: response.data.image || "",
        phone: response.data.phone || "",
        district: response.data.district || "",
        address: response.data.address || "",
        farmName: response.data.farmName || "",
      });

      setSuccess("Your profile has been updated successfully.");
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        window.location.href = "/login?redirect=/dashboard/profile";
        return;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to update your profile."
      );
    } finally {
      setSaving(false);
    }
  };

  const roleLabel = (role?: UserRole) => {
    if (role === "operator") return "Farmer / Operator";
    if (role === "admin") return "Administrator";
    return "Buyer";
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-gray-50 px-4 py-12">
        <div className="mx-auto max-w-5xl animate-pulse space-y-6">
          <div className="h-9 w-56 rounded-lg bg-gray-200" />
          <div className="h-48 rounded-2xl bg-gray-200" />
          <div className="h-96 rounded-2xl bg-gray-200" />
        </div>
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="flex min-h-[65vh] items-center justify-center bg-gray-50 px-4">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-gray-900">
            Profile unavailable
          </h1>
          <p className="mt-3 text-sm text-gray-500">
            {error || "We could not retrieve your profile."}
          </p>
          <button
            onClick={() => void loadProfile()}
            className="mt-6 rounded-xl bg-green-700 px-6 py-3 text-sm font-semibold text-white hover:bg-green-800"
          >
            Try again
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-green-700">
              Account settings
            </p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">
              My Profile
            </h1>
            <p className="mt-2 text-sm text-gray-500">
              Manage your personal information and account details.
            </p>
          </div>

          <Link
            href="/dashboard"
            className="rounded-xl border border-gray-200 bg-white px-5 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
          >
            Back to Dashboard
          </Link>
        </div>

        <section className="mb-6 overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="h-24 bg-gradient-to-r from-green-800 to-green-600" />

          <div className="flex flex-col gap-4 px-6 pb-6 sm:flex-row sm:items-end">
            <div className="-mt-12 flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-green-100 text-3xl font-bold text-green-800 shadow-sm">
              {form.image ? (
                <img
                  src={form.image}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = "none";
                  }}
                />
              ) : (
                profile.name.charAt(0).toUpperCase()
              )}
            </div>

            <div className="min-w-0 flex-1 pb-1">
              <h2 className="truncate text-xl font-bold text-gray-900">
                {profile.name}
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {profile.email}
              </p>
            </div>

            <span className="w-fit rounded-full bg-green-100 px-4 py-2 text-xs font-semibold text-green-800">
              {roleLabel(profile.role)}
            </span>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {success && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800"
          >
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm sm:p-8">
            <div className="mb-7 border-b border-gray-100 pb-5">
              <h2 className="text-lg font-bold text-gray-900">
                Personal Information
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Update the information associated with your account.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="name">
                  Full Name *
                </label>
                <input
                  id="name"
                  className={inputClass}
                  value={form.name}
                  onChange={(event) =>
                    updateField("name", event.target.value)
                  }
                  required
                  minLength={2}
                  maxLength={100}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="email">
                  Email Address
                </label>
                <input
                  id="email"
                  className={`${inputClass} cursor-not-allowed bg-gray-100`}
                  value={profile.email}
                  readOnly
                  disabled
                />
                <p className="mt-1 text-xs text-gray-400">
                  Email cannot be changed here.
                </p>
              </div>

              <div>
                <label className={labelClass} htmlFor="role">
                  Account Role
                </label>
                <input
                  id="role"
                  className={`${inputClass} cursor-not-allowed bg-gray-100`}
                  value={roleLabel(profile.role)}
                  readOnly
                  disabled
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="phone">
                  Phone Number
                </label>
                <input
                  id="phone"
                  type="tel"
                  className={inputClass}
                  placeholder="01XXXXXXXXX"
                  value={form.phone}
                  onChange={(event) =>
                    updateField("phone", event.target.value)
                  }
                />
                <p className="mt-1 text-xs text-gray-400">
                  Use a valid Bangladesh mobile number.
                </p>
              </div>

              <div>
                <label className={labelClass} htmlFor="district">
                  District
                </label>
                <select
                  id="district"
                  className={inputClass}
                  value={form.district}
                  onChange={(event) =>
                    updateField("district", event.target.value)
                  }
                >
                  <option value="">Select your district</option>
                  {DISTRICTS.map((district) => (
                    <option key={district} value={district}>
                      {district}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass} htmlFor="image">
                  Profile Image URL
                </label>
                <input
                  id="image"
                  type="url"
                  className={inputClass}
                  placeholder="https://example.com/profile.jpg"
                  value={form.image}
                  onChange={(event) =>
                    updateField("image", event.target.value)
                  }
                />
              </div>

              <div className="md:col-span-2">
                <label className={labelClass} htmlFor="address">
                  Full Address
                </label>
                <textarea
                  id="address"
                  rows={3}
                  maxLength={500}
                  className={inputClass}
                  placeholder="House, road, area, village..."
                  value={form.address}
                  onChange={(event) =>
                    updateField("address", event.target.value)
                  }
                />
              </div>

              {profile.role === "operator" && (
                <div className="md:col-span-2">
                  <label className={labelClass} htmlFor="farmName">
                    Farm / Group Name
                  </label>
                  <input
                    id="farmName"
                    className={inputClass}
                    placeholder="Enter your farm or group name"
                    value={form.farmName}
                    onChange={(event) =>
                      updateField("farmName", event.target.value)
                    }
                    maxLength={150}
                  />
                </div>
              )}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 pt-6">
              <button
                type="button"
                onClick={() => {
                  setForm({
                    name: profile.name || "",
                    image: profile.image || "",
                    phone: profile.phone || "",
                    district: profile.district || "",
                    address: profile.address || "",
                    farmName: profile.farmName || "",
                  });
                  setError("");
                  setSuccess("");
                }}
                disabled={saving}
                className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                Reset Changes
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-green-700 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving Changes..." : "Save Changes"}
              </button>
            </div>
          </section>
        </form>

        <p className="mt-5 text-center text-xs text-gray-400">
          Your account email and role are protected and cannot be edited here.
        </p>
      </div>
    </main>
  );
}
