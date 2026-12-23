import { useEffect, useState } from "react";
import "./App.css";
import Pantry from "./components/Pantry";
import Recipes from "./components/Recipes";
import Shopping from "./components/Shopping";
import { API_URL } from "./config";

const pages = [
  { id: "home", label: "Overview", icon: "overview" },
  { id: "pantry", label: "My pantry", icon: "pantry" },
  { id: "recipes", label: "Recipes", icon: "recipes" },
  { id: "shopping", label: "Shopping list", icon: "shopping" },
];
const descriptions = {
  home: "Your kitchen at a glance.",
  pantry: "Manage ingredients, quantities and expiration dates.",
  recipes: "Discover meals using ingredients you already have.",
  shopping: "Keep track of the ingredients you need.",
};
const metrics = [
  { key: "total_items", label: "Pantry items", detail: "Ingredients on hand", icon: "pantry" },
  { key: "total_categories", label: "Categories", detail: "Ingredient groups", icon: "overview" },
  { key: "expiring_soon", label: "Expiring soon", detail: "Within the next 7 days", icon: "clock" },
  { key: "recipes_available", label: "Recipes ready", detail: "Ready to cook", icon: "recipes" },
];
function dateLabel(value) {
  return value ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(value + "T00:00:00")) : "No date";
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("access_token") || "");
  const [loginMessage, setLoginMessage] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [dashboard, setDashboard] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [dashboardError, setDashboardError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [pantryItems, setPantryItems] = useState([]);
  const [activePage, setActivePage] = useState("home");

  async function handleGuestLogin() {
    setLoggingIn(true);
    setLoginMessage("");
    try {
      const response = await fetch(`${API_URL}/guest-login`, { method: "POST" });
      if (!response.ok) throw new Error("Guest login failed");
      const data = await response.json();
      localStorage.setItem("access_token", data.access_token);
      setToken(data.access_token);
    } catch {
      setLoginMessage("Could not sign in. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  useEffect(() => {
    if (!token || activePage !== "home") return;
    let cancelled = false;
    async function loadDashboard() {
      setDashboardError("");
      try {
        const headers = { Authorization: `Bearer ${token}` };
        const responses = await Promise.all([
          fetch(`${API_URL}/dashboard`, { headers }),
          fetch(`${API_URL}/pantry-items/expiring-soon?days=7`, { headers }),
        ]);
        if (responses.some(response => response.status === 401)) {
          if (!cancelled) {
            localStorage.removeItem("access_token");
            setDashboard(null);
            setExpiring([]);
            setToken("");
            setLoginMessage("Session expired. Continue as guest to sign in again.");
          }
          return;
        }
        if (responses.some(response => !response.ok)) throw new Error("Dashboard request failed");
        const [stats, items] = await Promise.all(responses.map(response => response.json()));
        if (!cancelled) {
          setDashboard(stats);
          setExpiring(Array.isArray(items) ? items : []);
        }
      } catch {
        if (!cancelled) setDashboardError("Could not load dashboard data. Try returning to Overview.");
      }
    }
    loadDashboard();
    return () => { cancelled = true; };
  }, [token, activePage]);

  function navigate(page) {
    if (page === "pantry") {
      setSearchTerm("");
      setSelectedCategory("");
    }
    setActivePage(page);
  }
  const categories = [...new Set(["Dairy", "Produce", "Bakery", ...pantryItems.map(item => item.category).filter(Boolean)])];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate("home")} aria-label="PantryPal AI overview">
          <span className="brand-mark" aria-hidden="true"><span>P</span></span>
          <span>PantryPal <small>AI</small></span>
        </button>
        <nav className="bottom-nav" aria-label="Main navigation">
          {pages.map(page => (
            <button key={page.id} className={`nav-item ${activePage === page.id ? "active" : ""}`}
              aria-current={activePage === page.id ? "page" : undefined} onClick={() => navigate(page.id)}>
              <span className={`ui-icon icon-${page.icon}`} aria-hidden="true" />
              <span>{page.label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="session-dot" />
          {token ? "Guest workspace" : "Not signed in"}
        </div>
      </aside>

      <div className="main-shell">
        <header className="top-header">
          <div className="mobile-brand">PantryPal <small>AI</small></div>
          <span className="breadcrumb">Kitchen workspace <span>/</span> {pages.find(page => page.id === activePage)?.label}</span>
          <span className="profile-label"><span className="profile-button" aria-hidden="true">G</span>{token ? "Guest" : "Demo"}</span>
        </header>

        <main className="app-content">
          <div className="page-heading">
            <h1>{activePage === "home" ? "Kitchen overview" : pages.find(page => page.id === activePage)?.label}</h1>
            <p>{descriptions[activePage]}</p>
          </div>

          {!token ? (
            <section className="welcome-card guest-card">
              <div>
                <h2>Make the most of what you have.</h2>
                <p>Track your ingredients, plan meals and put your pantry to work.</p>
                <button className="guest-button" onClick={handleGuestLogin} disabled={loggingIn}>{loggingIn ? "Signing in…" : "Continue as guest"}</button>
                {loginMessage && <p className="login-message" role="status">{loginMessage}</p>}
              </div>
              <div className="hero-art" aria-hidden="true"><span className="hero-art-ring" /><span className="hero-art-ring second" /><span className="hero-art-ring third" /></div>
            </section>
          ) : activePage === "home" ? (
            <>
              <section className="welcome-card">
                <div>
                  <h2>Good food starts in your pantry.</h2>
                  <p>See what you have, use ingredients before they expire, and find your next meal.</p>
                  <button className="guest-button" onClick={() => navigate("pantry")}>Manage pantry <span aria-hidden="true">→</span></button>
                </div>
                <div className="hero-art" aria-hidden="true"><span className="hero-art-ring" /><span className="hero-art-ring second" /><span className="hero-art-ring third" /></div>
              </section>
              <section className="stats-grid" aria-label="Pantry statistics">
                {metrics.map(metric => (
                  <article key={metric.key} className={`stat-card ${metric.key === "expiring_soon" ? "stat-warning" : ""}`}>
                    <span className="stat-label">{metric.label}</span>
                    <span className={`metric-icon ui-icon icon-${metric.icon}`} aria-hidden="true" />
                    <strong>{dashboard?.[metric.key] ?? "—"}</strong>
                    <span className="stat-detail">{metric.detail}</span>
                  </article>
                ))}
              </section>
              {dashboardError && <p className="error-message" role="alert">{dashboardError}</p>}
              <div className="dashboard-grid">
                <section className="expiring-card">
                  <div className="section-header"><div><h3>Expiring soon</h3><p>Use these ingredients first.</p></div><button onClick={() => navigate("pantry")}>View pantry →</button></div>
                  <div className="expiring-items">
                    {!dashboard ? <p className="empty-state">{dashboardError ? "Expiration data unavailable." : "Loading ingredients…"}</p> : expiring.length === 0 ? <p className="empty-state">No ingredients expire within the next 7 days.</p> : expiring.map(item => (
                      <div className="item-pill" key={item.id}><span className="ingredient-initial" aria-hidden="true">{item.name.slice(0, 1).toUpperCase()}</span><div><strong>{item.name}</strong><small>{item.category || "Ingredient"}</small></div><span className="expiry-date">{dateLabel(item.expiration_date)}</span></div>
                    ))}
                  </div>
                </section>
                <section className="quick-actions">
                  <div className="section-header"><div><h3>Plan your next meal</h3><p>Make your ingredients go further.</p></div></div>
                  <button className="action-link" onClick={() => navigate("recipes")}><span className="ui-icon icon-recipes" aria-hidden="true" /><span><strong>Explore recipes</strong><small>Get suggestions or generate with AI</small></span><span aria-hidden="true">→</span></button>
                  <button className="action-link" onClick={() => navigate("shopping")}><span className="ui-icon icon-shopping" aria-hidden="true" /><span><strong>Shopping list</strong><small>Organize what you need next</small></span><span aria-hidden="true">→</span></button>
                </section>
              </div>
            </>
          ) : activePage === "pantry" ? (
            <>
              <section className="filter-bar">
                <input aria-label="Search pantry" type="search" placeholder="Search ingredients…" className="search-input" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                <select aria-label="Filter by category" value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}>
                  <option value="">All categories</option>
                  {categories.map(category => <option key={category}>{category}</option>)}
                </select>
              </section>
              <Pantry searchTerm={searchTerm} selectedCategory={selectedCategory} onItemsChange={setPantryItems} />
            </>
          ) : activePage === "recipes" ? <Recipes /> : <Shopping />}
        </main>
      </div>
    </div>
  );
}
