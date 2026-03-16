const express = require("express")
const router = express.Router()
const jwt = require("jsonwebtoken")
const User = require("../models/User")
const { requireAuth } = require("../middleware/auth")

const JWT_SECRET = process.env.JWT_SECRET     || "aeronet_secret_change_in_prod"
const ADMIN_CODE = process.env.ADMIN_REG_CODE || "AERONET_ADMIN_2024"
const TOKEN_TTL  = "8h"

function makeToken(user) {
  return jwt.sign(
    { id: user._id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  )
}

function userPayload(user) {
  return {
    token:      makeToken(user),
    username:   user.username,
    email:      user.email,
    role:       user.role,
    studentId:  user.studentId  || "",
    department: user.department || "",
  }
}

// POST /api/auth/register
router.post("/register", async (req, res) => {
  try {
    const { username, email, password, role, studentId, department, adminCode } = req.body

    // Basic validation
    if (!username || !username.trim())
      return res.status(400).json({ error: "Username is required" })
    if (!email || !email.trim())
      return res.status(400).json({ error: "Email is required" })
    if (!password)
      return res.status(400).json({ error: "Password is required" })
    if (password.length < 6)
      return res.status(400).json({ error: "Password must be at least 6 characters" })

    const resolvedRole = role === "admin" ? "admin" : "student"

    // Admin code check
    if (resolvedRole === "admin") {
      if (!adminCode || adminCode.trim() !== ADMIN_CODE) {
        return res.status(403).json({ error: "Invalid admin registration code" })
      }
    }

    // Student ID required for students
    if (resolvedRole === "student" && !studentId?.trim()) {
      return res.status(400).json({ error: "Student ID is required" })
    }

    // Duplicate check with clear messages
    const byUsername = await User.findOne({ username: username.trim() })
    if (byUsername) return res.status(409).json({ error: "Username already taken" })

    const byEmail = await User.findOne({ email: email.trim().toLowerCase() })
    if (byEmail) return res.status(409).json({ error: "Email already registered" })

    const user = await User.create({
      username:   username.trim(),
      email:      email.trim().toLowerCase(),
      password,
      role:       resolvedRole,
      studentId:  resolvedRole === "student" ? studentId.trim() : "",
      department: department?.trim() || "",
    })

    res.status(201).json(userPayload(user))
  } catch (err) {
    console.error("Register error:", err)
    res.status(500).json({ error: "Registration failed. Please try again." })
  }
})

// POST /api/auth/login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body
    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required" })
    }

    // Allow login with username OR email
    const user = await User.findOne({
      $or: [
        { username: username.trim() },
        { email: username.trim().toLowerCase() },
      ],
    })

    if (!user) {
      return res.status(401).json({ error: "No account found with that username or email" })
    }

    const valid = await user.comparePassword(password)
    if (!valid) {
      return res.status(401).json({ error: "Incorrect password" })
    }

    res.json(userPayload(user))
  } catch (err) {
    console.error("Login error:", err)
    res.status(500).json({ error: "Login failed. Please try again." })
  }
})

// GET /api/auth/me — verify token & return user info
router.get("/me", requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password")
    if (!user) return res.status(404).json({ error: "User not found" })
    res.json({
      username:   user.username,
      email:      user.email,
      role:       user.role,
      studentId:  user.studentId  || "",
      department: user.department || "",
    })
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch user" })
  }
})

module.exports = router
