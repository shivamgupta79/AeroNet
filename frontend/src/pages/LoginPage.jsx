import { useState } from "react"
import { loginUser, registerUser } from "../services/api"

const DEPARTMENTS = [
  "Computer Science", "Information Technology", "Electronics",
  "Mechanical", "Civil", "Chemical", "Biotechnology", "Other",
]

const EMPTY_FORM = {
  username: "", email: "", password: "", confirmPassword: "",
  studentId: "", department: "", adminCode: "",
}

export default function LoginPage({ onLogin }) {
  const [mode, setMode]     = useState("login")    // "login" | "register"
  const [role, setRole]     = useState("student")  // "student" | "admin"
  const [form, setForm]     = useState(EMPTY_FORM)
  const [error, setError]   = useState(null)
  const [success, setSuccess] = useState(null)
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)

  const set = (k) => (e) => { setForm((f) => ({ ...f, [k]: e.target.value })); setError(null) }

  const switchMode = (m) => { setMode(m); setError(null); setSuccess(null); setForm(EMPTY_FORM) }
  const switchRole = (r) => { setRole(r); setError(null); setForm((f) => ({ ...f, adminCode: "", studentId: "", department: "" })) }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    // Client-side validation
    if (!form.username.trim()) return setError("Username is required")
    if (!form.password)        return setError("Password is required")

    if (mode === "register") {
      if (!form.email.trim())  return setError("Email is required")
      if (form.password.length < 6) return setError("Password must be at least 6 characters")
      if (form.password !== form.confirmPassword) return setError("Passwords do not match")
      if (role === "student" && !form.studentId.trim()) return setError("Student ID is required")
      if (role === "admin"   && !form.adminCode.trim()) return setError("Admin registration code is required")
    }

    setLoading(true)
    try {
      let res
      if (mode === "login") {
        res = await loginUser({ username: form.username.trim(), password: form.password })
      } else {
        res = await registerUser({
          username:   form.username.trim(),
          email:      form.email.trim(),
          password:   form.password,
          role,
          studentId:  form.studentId.trim(),
          department: form.department,
          adminCode:  form.adminCode.trim(),
        })
      }
      const { token, username, role: userRole } = res.data
      localStorage.setItem("aeronet_token", token)
      localStorage.setItem("aeronet_user",  username)
      localStorage.setItem("aeronet_role",  userRole)
      onLogin(username, userRole)
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong. Check if the backend is running.")
    } finally {
      setLoading(false)
    }
  }

  const isAdmin = role === "admin"

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#1a202c 0%,#2d3748 100%)", padding: "1rem" }}>
      <div style={{ background: "white", borderRadius: 18, padding: "2rem 2rem 2.5rem", boxShadow: "0 8px 40px rgba(0,0,0,0.3)", width: "100%", maxWidth: 440 }}>

        {/* Logo */}
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <div style={{ fontSize: "2.5rem", lineHeight: 1 }}>🌫</div>
          <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "#2d3748", marginTop: 4 }}>AeroNet</div>
          <div style={{ fontSize: "0.8rem", color: "#a0aec0", letterSpacing: "0.05em" }}>CAMPUS AIR QUALITY MONITOR</div>
        </div>

        {/* Mode tabs */}
        <div style={{ display: "flex", borderRadius: 10, overflow: "hidden", border: "1px solid #e2e8f0", marginBottom: "1.5rem" }}>
          {[["login", "Sign In"], ["register", "Register"]].map(([m, label]) => (
            <button key={m} type="button" onClick={() => switchMode(m)} style={{ flex: 1, padding: "0.6rem", border: "none", cursor: "pointer", background: mode === m ? "#3182ce" : "#f7fafc", color: mode === m ? "white" : "#718096", fontWeight: mode === m ? 700 : 400, fontSize: "0.92rem", transition: "all 0.2s" }}>
              {label}
            </button>
          ))}
        </div>

        {/* Role selector — register only */}
        {mode === "register" && (
          <div style={{ display: "flex", gap: "0.75rem", marginBottom: "1.25rem" }}>
            {[["student", "🎓", "Student"], ["admin", "🛡", "Admin"]].map(([r, icon, label]) => (
              <button key={r} type="button" onClick={() => switchRole(r)} style={{ flex: 1, padding: "0.65rem 0.5rem", borderRadius: 10, cursor: "pointer", border: `2px solid ${role === r ? (r === "admin" ? "#e53e3e" : "#3182ce") : "#e2e8f0"}`, background: role === r ? (r === "admin" ? "#fff5f5" : "#ebf8ff") : "white", color: role === r ? (r === "admin" ? "#c53030" : "#2b6cb0") : "#718096", fontWeight: role === r ? 700 : 400, fontSize: "0.9rem", transition: "all 0.2s" }}>
                {icon} {label}
              </button>
            ))}
          </div>
        )}

        {/* Error / Success */}
        {error   && <div className="error-msg"   style={{ marginBottom: "1rem", fontSize: "0.85rem" }}>⚠ {error}</div>}
        {success && <div className="success-msg" style={{ marginBottom: "1rem", fontSize: "0.85rem" }}>✓ {success}</div>}

        <form onSubmit={handleSubmit} noValidate>
          {/* Username */}
          <div style={{ position: "relative", marginBottom: "0.75rem" }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: "1rem" }}>👤</span>
            <input className="admin-input" style={{ paddingLeft: "2rem", marginBottom: 0 }} placeholder="Username or Email" value={form.username} onChange={set("username")} autoComplete="username" />
          </div>

          {/* Email — register only */}
          {mode === "register" && (
            <div style={{ position: "relative", marginBottom: "0.75rem" }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: "1rem" }}>✉</span>
              <input className="admin-input" style={{ paddingLeft: "2rem", marginBottom: 0 }} type="email" placeholder="Email address" value={form.email} onChange={set("email")} autoComplete="email" />
            </div>
          )}

          {/* Student fields */}
          {mode === "register" && role === "student" && (
            <>
              <div style={{ position: "relative", marginBottom: "0.75rem" }}>
                <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: "1rem" }}>🪪</span>
                <input className="admin-input" style={{ paddingLeft: "2rem", marginBottom: 0 }} placeholder="Student ID (e.g. CS2021001)" value={form.studentId} onChange={set("studentId")} />
              </div>
              <select className="admin-input" value={form.department} onChange={set("department")} style={{ marginBottom: "0.75rem", color: form.department ? "#2d3748" : "#a0aec0" }}>
                <option value="">📚 Select Department (optional)</option>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </>
          )}

          {/* Admin code */}
          {mode === "register" && isAdmin && (
            <div style={{ marginBottom: "0.75rem" }}>
              <div style={{ background: "#fffbeb", border: "1px solid #f6e05e", borderRadius: 8, padding: "0.5rem 0.75rem", marginBottom: "0.4rem", fontSize: "0.8rem", color: "#744210" }}>
                🔑 Enter the admin registration code provided by your system administrator.
                <br />
                <span style={{ color: "#a0aec0" }}>Default (dev): </span>
                <strong style={{ cursor: "pointer", color: "#3182ce" }} onClick={() => setForm((f) => ({ ...f, adminCode: "AERONET_ADMIN_2024" }))}>
                  AERONET_ADMIN_2024
                </strong>
                <span style={{ color: "#a0aec0" }}> (click to fill)</span>
              </div>
              <input className="admin-input" style={{ marginBottom: 0 }} placeholder="Admin Registration Code *" value={form.adminCode} onChange={set("adminCode")} />
            </div>
          )}

          {/* Password */}
          <div style={{ position: "relative", marginBottom: "0.75rem" }}>
            <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: "1rem" }}>🔒</span>
            <input className="admin-input" style={{ paddingLeft: "2rem", paddingRight: "2.5rem", marginBottom: 0 }} type={showPwd ? "text" : "password"} placeholder="Password" value={form.password} onChange={set("password")} autoComplete={mode === "login" ? "current-password" : "new-password"} />
            <span onClick={() => setShowPwd((v) => !v)} style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", cursor: "pointer", fontSize: "0.85rem", color: "#718096" }}>
              {showPwd ? "Hide" : "Show"}
            </span>
          </div>

          {/* Confirm password */}
          {mode === "register" && (
            <div style={{ position: "relative", marginBottom: "0.75rem" }}>
              <span style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", fontSize: "1rem" }}>🔒</span>
              <input className="admin-input" style={{ paddingLeft: "2rem", marginBottom: 0 }} type={showPwd ? "text" : "password"} placeholder="Confirm Password" value={form.confirmPassword} onChange={set("confirmPassword")} autoComplete="new-password" />
            </div>
          )}

          <button type="submit" className="admin-btn primary" style={{ width: "100%", padding: "0.7rem", fontSize: "1rem", marginTop: "0.75rem", borderRadius: 10 }} disabled={loading}>
            {loading ? "Please wait…" : mode === "login" ? "Sign In" : `Create ${isAdmin ? "Admin" : "Student"} Account`}
          </button>
        </form>

        <p style={{ textAlign: "center", marginTop: "1.25rem", fontSize: "0.82rem", color: "#a0aec0" }}>
          {mode === "login" ? (
            <>No account? <span style={{ color: "#3182ce", cursor: "pointer", fontWeight: 600 }} onClick={() => switchMode("register")}>Register here</span></>
          ) : (
            <>Already registered? <span style={{ color: "#3182ce", cursor: "pointer", fontWeight: 600 }} onClick={() => switchMode("login")}>Sign in</span></>
          )}
        </p>
      </div>
    </div>
  )
}
