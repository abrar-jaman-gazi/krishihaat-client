"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import styles from "./batches.module.css";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

type Crop = {
  _id: string;
  name: string;
  slug: string;
  category: string;
  image?: string;
};

type Operator = {
  _id: string;
  name?: string;
  farmName?: string;
  district?: string;
  image?: string;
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
  status: "open" | "sold_out" | "dispatched" | "delivered" | "cancelled";
  image?: string;
  district: string;
  location: string;
  cropId: Crop | string;
  operatorId: Operator | string;
};

type CropOption = {
  _id: string;
  name: string;
  slug: string;
  category: string;
};

type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type ApiResponse<T> = {
  success: boolean;
  message?: string;
  data: T;
  meta?: PaginationMeta;
};

const emptyMeta: PaginationMeta = {
  page: 1,
  limit: 9,
  total: 0,
  totalPages: 0,
  hasNextPage: false,
  hasPreviousPage: false,
};

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString("en-BD", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const getCrop = (batch: Batch): Crop | null =>
  typeof batch.cropId === "object" ? batch.cropId : null;

const getOperator = (batch: Batch): Operator | null =>
  typeof batch.operatorId === "object" ? batch.operatorId : null;

const formatStatus = (status: Batch["status"]) =>
  status.replace("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [crops, setCrops] = useState<CropOption[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(emptyMeta);

  const [search, setSearch] = useState("");
  const [district, setDistrict] = useState("");
  const [cropId, setCropId] = useState("");
  const [status, setStatus] = useState("open");
  const [sort, setSort] = useState("newest");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load active crop options.
  useEffect(() => {
    const loadCrops = async () => {
      try {
        const response = await fetch(`${API_BASE_URL}/api/crops`);
        const result: ApiResponse<CropOption[]> = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || "Could not load crops.");
        }

        setCrops(result.data || []);
      } catch (err) {
        console.error("Crop loading error:", err);
      }
    };

    loadCrops();
  }, []);

  // Load batches whenever a filter or page changes.
  const loadBatches = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const params = new URLSearchParams();

      params.set("page", String(page));
      params.set("limit", "9");
      params.set("sort", sort);

      if (search.trim()) params.set("search", search.trim());
      if (district.trim()) params.set("district", district.trim());
      if (cropId) params.set("cropId", cropId);
      if (status) params.set("status", status);
      if (minPrice !== "") params.set("minPrice", minPrice);
      if (maxPrice !== "") params.set("maxPrice", maxPrice);

      const response = await fetch(
        `${API_BASE_URL}/api/batches?${params.toString()}`
      );

      const result: ApiResponse<Batch[]> = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.message || "Could not load harvest batches.");
      }

      setBatches(result.data || []);
      setMeta(result.meta || emptyMeta);
    } catch (err) {
      setBatches([]);
      setMeta(emptyMeta);
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while loading harvests."
      );
    } finally {
      setLoading(false);
    }
  }, [page, sort, search, district, cropId, status, minPrice, maxPrice]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      loadBatches();
    }, search ? 350 : 0);

    return () => clearTimeout(timeout);
  }, [loadBatches, search]);

  const updateFilter = (
    setter: (value: string) => void,
    value: string
  ) => {
    setter(value);
    setPage(1);
  };

  const clearFilters = () => {
    setSearch("");
    setDistrict("");
    setCropId("");
    setStatus("open");
    setSort("newest");
    setMinPrice("");
    setMaxPrice("");
    setPage(1);
  };

  const hasActiveFilters =
    search ||
    district ||
    cropId ||
    status !== "open" ||
    sort !== "newest" ||
    minPrice ||
    maxPrice;

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroOverlay}>
          <div className={styles.container}>
            {/* Navigation */}
            {/* <nav className={styles.heroNav}>
              <Link href="/" className={styles.heroBrand}>
                🌿 Krishi<span>Haat</span>
              </Link>

              <div className={styles.heroNavLinks}>
                <Link href="/" className={styles.heroNavLink}>
                  Home
                </Link>

                <Link
                  href="/batches"
                  className={styles.heroNavLink}
                  aria-current="page"
                >
                  Explore Harvests
                </Link>

                <Link href="/dashboard" className={styles.heroNavLink}>
                  My Orders
                </Link>

                <Link href="/login" className={styles.heroNavLink}>
                  Log in
                </Link>

                <Link href="/register" className={styles.heroNavButton}>
                  Get Started
                </Link>
              </div>
            </nav> */}

            <span className={styles.eyebrow}>
              FRESH HARVESTS · DIRECT FROM FARMERS
            </span>

            <h1>
              Explore Fresh
              <br />
              <span>Harvests</span>
            </h1>

            <p>
              Discover fresh seasonal produce from local farmers.
              Choose your harvest and pre-order directly from the source.
            </p>

            <div className={styles.heroStats}>
              <div>
                <strong>{meta.total}</strong>
                <span>Available listings</span>
              </div>
              <div>
                <strong>{crops.length}</strong>
                <span>Crop varieties</span>
              </div>
              <div>
                <strong>Direct</strong>
                <span>From local farmers</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.content}>
        <div className={styles.container}>
          <div className={styles.headingRow}>
            <div>
              <span className={styles.sectionEyebrow}>FIND YOUR HARVEST</span>
              <h2>Available Harvests</h2>
              <p>Browse and choose the produce you need.</p>
            </div>

            <span className={styles.resultCount}>
              {meta.total} {meta.total === 1 ? "batch" : "batches"} found
            </span>
          </div>

          <div className={styles.filterPanel}>
            <div className={styles.searchBox}>
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                placeholder="Search harvests, locations..."
                value={search}
                onChange={(event) =>
                  updateFilter(setSearch, event.target.value)
                }
                aria-label="Search harvests"
              />
            </div>

            <div className={styles.filterGrid}>
              <label>
                <span>Crop</span>
                <select
                  value={cropId}
                  onChange={(event) =>
                    updateFilter(setCropId, event.target.value)
                  }
                >
                  <option value="">All crops</option>
                  {crops.map((crop) => (
                    <option key={crop._id} value={crop._id}>
                      {crop.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                <span>District</span>
                <input
                  type="text"
                  placeholder="e.g. Dhaka"
                  value={district}
                  onChange={(event) =>
                    updateFilter(setDistrict, event.target.value)
                  }
                />
              </label>

              <label>
                <span>Status</span>
                <select
                  value={status}
                  onChange={(event) =>
                    updateFilter(setStatus, event.target.value)
                  }
                >
                  <option value="open">Open</option>
                  <option value="sold_out">Sold out</option>
                  <option value="dispatched">Dispatched</option>
                  <option value="delivered">Delivered</option>
                </select>
              </label>

              <label>
                <span>Sort by</span>
                <select
                  value={sort}
                  onChange={(event) =>
                    updateFilter(setSort, event.target.value)
                  }
                >
                  <option value="newest">Newest first</option>
                  <option value="oldest">Oldest first</option>
                  <option value="price_asc">Price: Low to high</option>
                  <option value="price_desc">Price: High to low</option>
                  <option value="harvest_asc">Harvest: Earliest</option>
                  <option value="harvest_desc">Harvest: Latest</option>
                </select>
              </label>

              <label>
                <span>Minimum price (৳/kg)</span>
                <input
                  type="number"
                  min="0"
                  placeholder="0"
                  value={minPrice}
                  onChange={(event) =>
                    updateFilter(setMinPrice, event.target.value)
                  }
                />
              </label>

              <label>
                <span>Maximum price (৳/kg)</span>
                <input
                  type="number"
                  min="0"
                  placeholder="Any"
                  value={maxPrice}
                  onChange={(event) =>
                    updateFilter(setMaxPrice, event.target.value)
                  }
                />
              </label>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className={styles.clearButton}
                onClick={clearFilters}
              >
                Clear all filters
              </button>
            )}
          </div>

          {loading ? (
            <div className={styles.messageState}>
              <div className={styles.spinner} />
              <h3>Finding fresh harvests...</h3>
              <p>Please wait while we load available batches.</p>
            </div>
          ) : error ? (
            <div className={styles.messageState}>
              <span className={styles.stateIcon}>!</span>
              <h3>Could not load harvests</h3>
              <p>{error}</p>
              <button
                type="button"
                className={styles.retryButton}
                onClick={loadBatches}
              >
                Try again
              </button>
            </div>
          ) : batches.length === 0 ? (
            <div className={styles.messageState}>
              <span className={styles.stateIcon}>🌱</span>
              <h3>No harvests found</h3>
              <p>
                There are no batches matching your filters right now.
                Try changing your search or clearing the filters.
              </p>
              <button
                type="button"
                className={styles.retryButton}
                onClick={clearFilters}
              >
                Show open harvests
              </button>
            </div>
          ) : (
            <>
              <div className={styles.batchGrid}>
                {batches.map((batch) => {
                  const crop = getCrop(batch);
                  const operator = getOperator(batch);

                  return (
                    <article className={styles.batchCard} key={batch._id}>
                      <div className={styles.imageWrap}>
                        {batch.image || crop?.image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={batch.image || crop?.image}
                            alt={batch.title}
                            className={styles.batchImage}
                          />
                        ) : (
                          <div className={styles.imagePlaceholder}>
                            <span>🌾</span>
                            <small>{crop?.name || "Fresh harvest"}</small>
                          </div>
                        )}

                        <span
                          className={`${styles.status} ${
                            batch.status === "open"
                              ? styles.statusOpen
                              : styles.statusOther
                          }`}
                        >
                          {formatStatus(batch.status)}
                        </span>
                      </div>

                      <div className={styles.cardBody}>
                        <div className={styles.cropCategory}>
                          {crop?.category || "Fresh produce"}
                        </div>

                        <h3>{batch.title}</h3>

                        <p className={styles.description}>
                          {batch.description}
                        </p>

                        <div className={styles.location}>
                          <span>⌖</span>
                          {batch.location}, {batch.district}
                        </div>

                        <div className={styles.quantityTrack}>
                          <div>
                            <span>Available quantity</span>
                            <strong>{batch.availableKg} kg</strong>
                          </div>
                          <div className={styles.track}>
                            <span
                              style={{
                                width: `${
                                  batch.totalKg > 0
                                    ? Math.min(
                                        100,
                                        (batch.soldKg / batch.totalKg) * 100
                                      )
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </div>

                        <div className={styles.cardDetails}>
                          <div>
                            <span>Harvest date</span>
                            <strong>{formatDate(batch.harvestDate)}</strong>
                          </div>
                          <div>
                            <span>Minimum order</span>
                            <strong>{batch.minOrderKg} kg</strong>
                          </div>
                        </div>

                        <div className={styles.farmer}>
                          <div className={styles.farmerAvatar}>
                            {operator?.name?.charAt(0) || "F"}
                          </div>
                          <div>
                            <span>Grown by</span>
                            <strong>
                              {operator?.farmName ||
                                operator?.name ||
                                "Local farmer"}
                            </strong>
                          </div>
                        </div>

                        <div className={styles.cardFooter}>
                          <div className={styles.price}>
                            <strong>৳{batch.pricePerKg}</strong>
                            <span>/ kg</span>
                          </div>

                          <Link
                            href={`/batches/${batch._id}`}
                            className={styles.detailsButton}
                          >
                            View details <span>→</span>
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {meta.totalPages > 1 && (
                <nav
                  className={styles.pagination}
                  aria-label="Harvest pages"
                >
                  <button
                    type="button"
                    disabled={!meta.hasPreviousPage}
                    onClick={() => {
                      setPage((current) => Math.max(1, current - 1));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    ← Previous
                  </button>

                  <span>
                    Page {meta.page} of {meta.totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={!meta.hasNextPage}
                    onClick={() => {
                      setPage((current) =>
                        Math.min(meta.totalPages, current + 1)
                      );
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Next →
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}