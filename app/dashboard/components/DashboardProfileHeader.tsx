
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api, ApiError } from "@/lib/api";

type UserRole = "user" | "operator" | "admin";

interface Profile {
  name: string;
  email: string;
  image?: string;
  role: UserRole;
}

interface ProfileResponse {
  success: boolean;
  message: string;
  data: Profile;
}

const roleLabels: Record<UserRole, string> = {
  user: "Buyer",
  operator: "Farmer / Operator",
  admin: "Administrator",
};

export default function DashboardProfileHeader() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const response = await api.get<ProfileResponse>("/api/users/me");

        if (active && response.data) {
          setProfile(response.data);
          setImageFailed(false);
        }
      } catch (error) {
        if (
          active &&
          error instanceof ApiError &&
          error.status === 401
        ) {
          window.location.assign("/login?redirect=/dashboard");
        }
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, []);

  const initial =
    profile?.name?.trim()?.charAt(0).toUpperCase() || "U";

  return (
    <section
      aria-label="Account profile"
      className="mb-8 flex flex-col justify-between gap-4 rounded-2xl border border-green-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
    >
      <div className="flex min-w-0 items-center gap-4">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-green-100 bg-green-100 text-xl font-bold text-green-800">
          {profile?.image && !imageFailed ? (
            <img
              src={profile.image}
              alt={`${profile.name}'s profile`}
              className="h-full w-full object-cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            initial
          )}
        </div>

        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-gray-400">
            Welcome back
          </p>

          <h2 className="mt-1 truncate text-lg font-bold text-gray-900">
            {profile?.name || "Loading profile..."}
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            {profile ? roleLabels[profile.role] : "Your KrishiHaat account"}
          </p>
        </div>
      </div>

      <Link
        href="/dashboard/profile"
        className="inline-flex w-fit items-center justify-center rounded-xl border border-green-200 bg-green-50 px-5 py-3 text-sm font-semibold text-green-800 transition hover:bg-green-100"
      >
        Edit My Profile
      </Link>
    </section>
  );
}
