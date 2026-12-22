
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";

const publicLinks = [
  { label: "Home", href: "/" },
  { label: "Harvest Batches", href: "/batches" },
  { label: "About", href: "/about" },
];

type UserWithRole = {
  name?: string | null;
  email?: string | null;
  role?: "user" | "operator" | "admin" | string;
};

function getDashboardPath(role?: string) {
  switch (role) {
    case "admin":
      return "/dashboard/admin";
    case "operator":
      return "/dashboard/operator";
    default:
      return "/dashboard/user";
  }
}

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const { data: session, isPending } = useSession();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const user = session?.user as UserWithRole | undefined;
  const isLoggedIn = Boolean(user);

  // The dashboard has its own sidebar and top navigation.
  if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/payment/")
  ) {
    return null;
  }

  const dashboardPath = getDashboardPath(user?.role);
  const displayName = user?.name || "My Account";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await signOut();
      setProfileMenuOpen(false);
      setMobileMenuOpen(false);
      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Logout failed:", error);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full border-b border-green-100 bg-white/95 shadow-sm backdrop-blur-md">
      <nav
        className="mx-auto flex min-h-18 max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8"
        aria-label="Main navigation"
      >
        {/* Brand */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2"
          aria-label="KrishiHaat home"
          onClick={() => setMobileMenuOpen(false)}
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-green-600 text-2xl">
            🌾
          </span>

          <span className="text-xl font-extrabold tracking-tight text-green-800 sm:text-2xl">
            KrishiHaat
          </span>
        </Link>

        {/* Desktop navigation */}
        <div className="hidden items-center gap-7 md:flex">
          {publicLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? "page" : undefined}
              className={`text-sm font-semibold transition-colors ${
                isActive(link.href)
                  ? "text-green-700"
                  : "text-gray-600 hover:text-green-700"
              }`}
            >
              {link.label}
              {isActive(link.href) && (
                <span className="mt-1 block h-0.5 rounded-full bg-green-600" />
              )}
            </Link>
          ))}
        </div>

        {/* Desktop account section */}
        <div className="hidden items-center gap-3 md:flex">
          {isPending ? (
            <div className="h-10 w-28 animate-pulse rounded-lg bg-gray-100" />
          ) : isLoggedIn ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-xl border border-green-100 px-3 py-2 transition hover:bg-green-50"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-green-100 text-sm font-bold text-green-800">
                  {initials || "U"}
                </span>

                <span className="max-w-28 truncate text-sm font-semibold text-gray-800">
                  {displayName}
                </span>

                <span className="text-xs text-gray-500">▼</span>
              </button>

              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-3 w-60 overflow-hidden rounded-xl border border-gray-100 bg-white py-2 shadow-xl"
                >
                  <div className="border-b border-gray-100 px-4 py-3">
                    <p className="truncate text-sm font-bold text-gray-800">
                      {displayName}
                    </p>
                    <p className="truncate text-xs text-gray-500">
                      {user?.email}
                    </p>

                    <span className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-semibold capitalize text-green-800">
                      {user?.role || "user"}
                    </span>
                  </div>

                  <Link
                    href={dashboardPath}
                    role="menuitem"
                    onClick={() => setProfileMenuOpen(false)}
                    className="block px-4 py-3 text-sm font-medium text-gray-700 transition hover:bg-green-50 hover:text-green-700"
                  >
                    My Dashboard
                  </Link>

                  <button
                    type="button"
                    role="menuitem"
                    disabled={loggingOut}
                    onClick={handleLogout}
                    className="w-full px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-4 py-2 text-sm font-semibold text-green-700 transition hover:bg-green-50"
              >
                Login
              </Link>

              <Link
                href="/register"
                className="rounded-lg bg-green-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileMenuOpen((open) => !open)}
          aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileMenuOpen}
          className="flex h-10 w-10 items-center justify-center rounded-lg text-2xl text-green-800 transition hover:bg-green-50 md:hidden"
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>
      </nav>

      {/* Mobile navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-green-100 bg-white px-4 py-4 shadow-lg md:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-2">
            {publicLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={isActive(link.href) ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-4 py-3 text-sm font-semibold transition ${
                  isActive(link.href)
                    ? "bg-green-50 text-green-700"
                    : "text-gray-700 hover:bg-green-50 hover:text-green-700"
                }`}
              >
                {link.label}
              </Link>
            ))}

            <div className="my-2 border-t border-gray-100" />

            {isPending ? (
              <p className="px-4 py-3 text-sm text-gray-500">
                Loading account...
              </p>
            ) : isLoggedIn ? (
              <>
                <div className="px-4 py-2">
                  <p className="font-semibold text-gray-800">
                    {displayName}
                  </p>
                  <p className="text-xs text-gray-500">{user?.email}</p>
                  <span className="mt-2 inline-block rounded-full bg-green-100 px-3 py-1 text-xs font-semibold capitalize text-green-800">
                    {user?.role || "user"}
                  </span>
                </div>

                <Link
                  href={dashboardPath}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-4 py-3 text-sm font-semibold text-green-700 transition hover:bg-green-50"
                >
                  My Dashboard
                </Link>

                <button
                  type="button"
                  disabled={loggingOut}
                  onClick={handleLogout}
                  className="rounded-lg px-4 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  {loggingOut ? "Logging out..." : "Logout"}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg px-4 py-3 text-sm font-semibold text-green-700 transition hover:bg-green-50"
                >
                  Login
                </Link>

                <Link
                  href="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-lg bg-green-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-green-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
