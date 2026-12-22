import Link from "next/link";

const harvests = [
  {
    name: "Fresh Red Tomatoes",
    category: "Vegetables",
    location: "Savar, Dhaka",
    price: "৳45",
    unit: "/ kg",
    quantity: "120 kg available",
    harvest: "Harvesting soon",
    image:
      "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=900&q=85",
    tag: "Popular",
  },
  {
    name: "Organic Green Cucumbers",
    category: "Vegetables",
    location: "Gazipur, Dhaka",
    price: "৳35",
    unit: "/ kg",
    quantity: "85 kg available",
    harvest: "Ready in 3 days",
    image:
      "https://images.unsplash.com/photo-1604977042946-1eecc30f269e?auto=format&fit=crop&w=900&q=85",
    tag: "Fresh pick",
  },
  {
    name: "Sweet Ripe Bananas",
    category: "Fruits",
    location: "Manikganj",
    price: "৳55",
    unit: "/ dozen",
    quantity: "60 dozen available",
    harvest: "Ready in 5 days",
    image:
      "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=900&q=85",
    tag: "Best value",
  },
];

const benefits = [
  {
    icon: "🌱",
    title: "Direct from farmers",
    description:
      "Buy directly from verified farming groups without unnecessary middlemen.",
  },
  {
    icon: "🥬",
    title: "Fresh harvest",
    description:
      "Discover seasonal crops and pre-order them before the harvest date.",
  },
  {
    icon: "🤝",
    title: "Fair for everyone",
    description:
      "Farmers get better opportunities while buyers get transparent prices.",
  },
];

const steps = [
  {
    number: "01",
    title: "Explore harvests",
    description:
      "Browse available crops, compare prices, and choose what you need.",
  },
  {
    number: "02",
    title: "Pre-order online",
    description:
      "Select your quantity and place your harvest order securely.",
  },
  {
    number: "03",
    title: "Get fresh produce",
    description:
      "Your selected harvest is prepared for delivery after harvesting.",
  },
];

export default function Home() {
  return (
    <main>
      {/* Hero */}
      <section className="hero-section">
        <div className="hero-background" />
        <div className="container hero-content">
          <div className="hero-copy">
            <div className="eyebrow hero-eyebrow">
              <span className="eyebrow-dot" />
              FROM LOCAL FARMS TO YOUR HOME
            </div>

            <h1>
              Fresh from the
              <br />
              <span>farm,</span> straight
              <br />
              to your table.
            </h1>

            <p className="hero-description">
              Discover fresh harvests, support local farmers, and pre-order
              quality produce at fair prices. A better way to bring the farm
              closer to your home.
            </p>

            <div className="hero-actions">
              <Link href="/batches" className="button">
                Explore Harvests <span>↗</span>
              </Link>
              <Link href="/register" className="button button-outline">
                Join as a Farmer
              </Link>
            </div>

            <div className="hero-trust">
              <div className="trust-avatars">
                <span>👨🏽‍🌾</span>
                <span>👩🏽‍🌾</span>
                <span>🧑🏽‍🌾</span>
              </div>
              <div>
                <strong>Growing together</strong>
                <p>Connecting farmers and families</p>
              </div>
            </div>
          </div>

          <div className="hero-side-note">
            <span className="note-icon">✳</span>
            <div>
              <strong>Eat fresh. Live well.</strong>
              <p>Good food starts with good farming.</p>
            </div>
          </div>
        </div>

        <div className="hero-bottom-label">
          <span>01</span>
          <span className="label-line" />
          <span>FRESHNESS STARTS HERE</span>
        </div>
      </section>

      {/* Quick statistics */}
      <section className="stats-section">
        <div className="container stats-grid">
          <div className="stat-item">
            <strong>Farm to Home</strong>
            <span>A closer connection</span>
          </div>
          <div className="stat-item">
            <strong>Fair Pricing</strong>
            <span>Clear and transparent</span>
          </div>
          <div className="stat-item">
            <strong>Fresh Harvests</strong>
            <span>Seasonal produce</span>
          </div>
          <div className="stat-item">
            <strong>Local Farmers</strong>
            <span>Community first</span>
          </div>
        </div>
      </section>

      {/* Featured harvests */}
      <section className="harvest-section section-padding">
        <div className="container">
          <div className="section-heading">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" />
                FRESH FROM THE FIELD
              </div>
              <h2>
                Discover this season&apos;s
                <br />
                <span>fresh harvests.</span>
              </h2>
              <p>
                Find quality produce from local farming groups and reserve
                your share before it reaches the market.
              </p>
            </div>

            <Link href="/batches" className="text-link">
              View all harvests <span>↗</span>
            </Link>
          </div>

          <div className="harvest-grid">
            {harvests.map((item) => (
              <article className="harvest-card" key={item.name}>
                <div
                  className="harvest-image"
                  style={{ backgroundImage: `url("${item.image}")` }}
                >
                  <span className="harvest-tag">{item.tag}</span>
                  <span className="image-category">{item.category}</span>
                </div>

                <div className="harvest-card-body">
                  <div className="harvest-location">
                    <span>⌖</span> {item.location}
                  </div>
                  <h3>{item.name}</h3>

                  <div className="harvest-details">
                    <span>📦 {item.quantity}</span>
                    <span>🌱 {item.harvest}</span>
                  </div>

                  <div className="harvest-card-bottom">
                    <div className="price">
                      {item.price}
                      <span>{item.unit}</span>
                    </div>
                    <Link href="/batches" className="card-arrow" aria-label={`Explore ${item.name}`}>
                      ↗
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>

          <div className="harvest-bottom">
            <p>More fresh harvests are waiting for you.</p>
            <Link href="/batches" className="button button-outline">
              Explore all harvests <span>↗</span>
            </Link>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="how-section section-padding">
        <div className="container">
          <div className="center-heading">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              SIMPLE BY NATURE
            </div>
            <h2>
              From the field to you,
              <br />
              <span>in three easy steps.</span>
            </h2>
            <p>
              We make it easier to discover, reserve, and receive fresh
              agricultural produce.
            </p>
          </div>

          <div className="steps-grid">
            {steps.map((step) => (
              <div className="step-card" key={step.number}>
                <div className="step-number">{step.number}</div>
                <div className="step-decoration">✳</div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits */}
      <section className="benefits-section section-padding">
        <div className="container benefits-layout">
          <div className="benefits-intro">
            <div className="eyebrow">
              <span className="eyebrow-dot" />
              WHY KRISHIHAAT
            </div>
            <h2>
              Better food.
              <br />
              <span>Better farming.</span>
              <br />
              Better future.
            </h2>
            <p>
              We believe that a strong connection between farmers and
              consumers can create a fairer and more sustainable food system.
            </p>
            <Link href="/about" className="button">
              Learn about us <span>↗</span>
            </Link>
          </div>

          <div className="benefit-list">
            {benefits.map((benefit, index) => (
              <div className="benefit-item" key={benefit.title}>
                <div className="benefit-icon">{benefit.icon}</div>
                <div>
                  <span className="benefit-number">
                    0{index + 1} / BENEFIT
                  </span>
                  <h3>{benefit.title}</h3>
                  <p>{benefit.description}</p>
                </div>
                <span className="benefit-arrow">↗</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Call to action */}
      <section className="cta-section">
        <div className="container cta-content">
          <div>
            <div className="eyebrow cta-eyebrow">
              <span className="eyebrow-dot" />
              GROW WITH US
            </div>
            <h2>
              Good things grow
              <br />
              when we <span>grow together.</span>
            </h2>
            <p>
              Whether you are a farmer or a food lover, there is a place for
              you at KrishiHaat.
            </p>
          </div>

          <div className="cta-actions">
            <Link href="/register" className="button button-light">
              Create an account <span>↗</span>
            </Link>
            <Link href="/about" className="cta-text-link">
              Discover our mission →
            </Link>
          </div>
        </div>
        <div className="cta-decoration">🌾</div>
      </section>

      {/* Footer */}
      <footer className="site-footer">
        <div className="container">
          <div className="footer-main">
            <div className="footer-brand">
              <Link href="/" className="brand footer-logo">
                <span className="brand-icon">🌿</span>
                <span>
                  Krishi<span className="brand-highlight">Haat</span>
                </span>
              </Link>
              <p>
                Bringing farmers and families closer through fresh harvests,
                fair prices, and a better food future.
              </p>
            </div>

            <div className="footer-column">
              <h4>Explore</h4>
              <Link href="/batches">Harvests</Link>
              <Link href="/about">About us</Link>
            </div>

            <div className="footer-column">
              <h4>Get started</h4>
              <Link href="/login">Log in</Link>
              <Link href="/register">Create account</Link>
            </div>

            <div className="footer-column">
              <h4>For farmers</h4>
              <Link href="/register">Join KrishiHaat</Link>
              <Link href="/register">Start selling</Link>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2026 KrishiHaat. All rights reserved.</span>
            <span>Made with care for farmers and families. 🌱</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
