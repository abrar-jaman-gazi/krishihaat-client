
import Link from "next/link";

export default function NotFound() {
  return (
    <main
      style={{
        minHeight: "calc(100vh - 80px)",
        display: "grid",
        placeItems: "center",
        padding: "60px 20px",
        background: "#f8f9f4",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: "620px",
          textAlign: "center",
        }}
      >
        <div
          style={{
            fontSize: "76px",
            marginBottom: "12px",
          }}
          aria-hidden="true"
        >
          🌾
        </div>

        <p
          style={{
            color: "#78916a",
            fontSize: "12px",
            fontWeight: 800,
            letterSpacing: "3px",
            marginBottom: "15px",
          }}
        >
          KRISHIHAAT · PAGE NOT FOUND
        </p>

        <h1
          style={{
            color: "#173d2b",
            fontSize: "clamp(76px, 15vw, 120px)",
            lineHeight: 1,
            letterSpacing: "-6px",
            margin: "0 0 20px",
          }}
        >
          404
        </h1>

        <h2
          style={{
            color: "#173d2b",
            fontSize: "clamp(25px, 5vw, 36px)",
            marginBottom: "14px",
          }}
        >
          Oops! This page has gone missing.
        </h2>

        <p
          style={{
            maxWidth: "440px",
            margin: "0 auto 30px",
            color: "#788277",
            fontSize: "14px",
            lineHeight: 1.8,
          }}
        >
          Looks like this harvest is not available here. The page you are
          looking for may have moved, or the address may be incorrect.
        </p>

        <div
          style={{
            display: "flex",
            justifyContent: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <Link
            href="/"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "46px",
              padding: "0 24px",
              borderRadius: "4px",
              background: "#173d2b",
              color: "#ffffff",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            Back to Home ↗
          </Link>

          <Link
            href="/batches"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: "46px",
              padding: "0 24px",
              border: "1px solid #dce5d8",
              borderRadius: "4px",
              color: "#173d2b",
              textDecoration: "none",
              fontSize: "13px",
              fontWeight: 700,
            }}
          >
            Explore Harvests
          </Link>
        </div>

        <p
          style={{
            marginTop: "45px",
            color: "#98a091",
            fontSize: "11px",
          }}
        >
          © 2026 KrishiHaat · Fresh from farm to home.
        </p>
      </section>
    </main>
  );
}
