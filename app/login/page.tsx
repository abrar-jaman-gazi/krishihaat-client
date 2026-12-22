
"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import styles from "../register/register.module.css";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type UserRole = "user" | "operator" | "admin";

interface SessionResponse {
  user?: {
    role?: UserRole;
  };
}

function getDashboardPath(role: UserRole | undefined): string {
  switch (role) {
    case "admin":
      return "/dashboard/admin";

    case "operator":
      return "/dashboard/operator";

    case "user":
    default:
      return "/batches";
  }
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      // Step 1: Sign in using Better Auth.
      const response = await fetch(
        `${API_BASE_URL}/api/auth/sign-in/email`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            email: email.trim().toLowerCase(),
            password,
          }),
        }
      );

      const result = await response.json().catch(() => null);

      if (!response.ok || result?.error) {
        throw new Error(
          result?.message ||
            result?.error?.message ||
            "Invalid email or password. Please try again."
        );
      }

      // Step 2: Retrieve the authenticated user's session and role.
      const sessionResponse = await fetch(
        `${API_BASE_URL}/api/auth/get-session`,
        {
          method: "GET",
          credentials: "include",
          cache: "no-store",
        }
      );

      if (!sessionResponse.ok) {
        throw new Error(
          "Login succeeded, but your session could not be verified. Please try again."
        );
      }

      const session: SessionResponse | null =
        await sessionResponse.json().catch(() => null);

      if (!session?.user?.role) {
        throw new Error(
          "Your account role could not be identified. Please contact support."
        );
      }

      const role = session.user.role;

      // Step 3: Read and validate the requested redirect.
      const requestedPath = new URLSearchParams(
        window.location.search
      ).get("redirect");

      const isSafeRedirect =
        typeof requestedPath === "string" &&
        requestedPath.startsWith("/") &&
        !requestedPath.startsWith("//");

      // Step 4: Admin and operator destinations always take priority.
      // Buyers can use a safe requested redirect.
      const destination =
        role === "admin"
          ? "/dashboard/admin"
          : role === "operator"
            ? "/dashboard/operator"
            : isSafeRedirect && requestedPath
              ? requestedPath
              : getDashboardPath(role);

      setMessage("Login successful! Redirecting...");

      window.location.assign(destination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.container}>
        <Link href="/" className={styles.brand}>
          <span className={styles.brandIcon}>🌱</span>
          KrishiHaat
        </Link>

        <div className={styles.card}>
          <div className={styles.heading}>
            <span className={styles.eyebrow}>WELCOME BACK</span>
            <h1>Sign in to your account</h1>
            <p>
              Log in to explore fresh harvests and manage your pre-orders.
            </p>
          </div>

          {message && (
            <div className={styles.success} role="status">
              {message}
            </div>
          )}

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.field}>
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
            </div>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <p className={styles.loginText}>
            Don't have an account?{" "}
            <Link href="/register">Create an account</Link>
          </p>
        </div>

        <p className={styles.footer}>
          © 2026 KrishiHaat. Fresh from farm to home.
        </p>
      </div>
    </main>
  );
}
