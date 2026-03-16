import { useState, useEffect } from "react"
import Dashboard from "./pages/Dashboard"
import Analytics from "./pages/Analytics"
import MapView from "./pages/MapView"
import AdminPage from "./pages/AdminPage"
import LoginPage from "./pages/LoginPage"
import { ErrorBoundary } from "./components/ErrorBoundary"
import { getMe } from "./services/api"
import "./App.css"

const PUBLIC_TABS = ["Dashboard", "Map", "Analytics"]

function App() {
  const [tab, setTab]         = useState("Dashboard")
  const [user, setUser]       = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [showLogin, setShowLogin] = useState(false)

  // On mount: verify stored token with backend
  useEffect(() => {
    const token = localStorage.getItem("aeronet_token")
    if (!token) { setAuthReady(true); return }

    getMe()
      .then((res) => {
        setUser({ username: res.data.username, role: res.data.role })
      })
      .catch(() => {
        // Token invalid/expired — clear it
        localStorage.removeItem("aeronet_token")
        localStorage.removeItem("aeronet_user")
        localStorage.removeItem("aeronet_role")
      })
      .finally(() => setAuthReady(true))
  }, [])

  const handleLogin = (username, role) => {
    setUser({ username, role })
    setShowLogin(false)
    setTab(role === "admin" ? "Admin" : "Dashboard")
  }

  const handleLogout = () => {
    localStorage.removeItem("aeronet_token")
    localStorage.removeItem("aeronet_user")
    localStorage.removeItem("aeronet_role")
    setUser(null)
    setTab("Dashboard")
  }

  if (!authReady) return <div className="loading" style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>Loading AeroNet…</div>
  if (showLogin)  return <LoginPage onLogin={handleLogin} onBack={() => setShowLogin(false)} />

  const isAdmin = user?.role === "admin"
  const tabs    = isAdmin ? [...PUBLIC_TABS, "Admin"] : PUBLIC_TABS

  const ROLE_STYLE = {
    admin:   { bg: "#e53e3e", label: "🛡 Admin" },
    student: { bg: "#38a169", label: "🎓 Student" },
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="logo">
          <span className="logo-icon">🌫</span>
          <span className="logo-text">AeroNet</span>
          <span className="logo-sub">Campus Air Quality Monitor</span>
        </div>
        <nav className="nav">
          {tabs.map((t) => (
            <button key={t} className={`nav-btn ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}

          {!user ? (
            <button className="nav-btn" onClick={() => setShowLogin(true)} style={{ borderColor: "#3182ce", color: "#63b3ed" }}>
              Login / Register
            </button>
          ) : (
            <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span style={{ fontSize: "0.78rem", color: "white", background: ROLE_STYLE[user.role]?.bg || "#718096", padding: "0.2rem 0.65rem", borderRadius: 999, fontWeight: 600 }}>
                {ROLE_STYLE[user.role]?.label || user.role}
              </span>
              <span style={{ fontSize: "0.82rem", color: "#cbd5e0" }}>{user.username}</span>
              <button className="nav-btn" onClick={handleLogout} style={{ fontSize: "0.8rem" }}>Logout</button>
            </span>
          )}
        </nav>
      </header>

      <main className="app-main">
        <ErrorBoundary>
          {tab === "Dashboard"        && <Dashboard />}
          {tab === "Map"              && <MapView />}
          {tab === "Analytics"        && <Analytics />}
          {tab === "Admin" && isAdmin && <AdminPage />}
        </ErrorBoundary>
      </main>

      <footer className="app-footer">
        AeroNet — AeroPulse Campus AI &copy; {new Date().getFullYear()}
      </footer>
    </div>
  )
}

export default App
