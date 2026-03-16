const express = require("express")
const router = express.Router()
const Geofence = require("../models/Geofence")
const { requireAdmin } = require("../middleware/auth")

// GET all geofences — public
router.get("/", async (_req, res) => {
  try {
    res.json(await Geofence.find().sort({ createdAt: -1 }))
  } catch {
    res.status(500).json({ error: "Failed to fetch geofences" })
  }
})

// POST create geofence — admin only
router.post("/", requireAdmin, async (req, res) => {
  try {
    const { name, coordinates, color, description } = req.body
    if (!name || !coordinates?.length) {
      return res.status(400).json({ error: "name and coordinates are required" })
    }
    const gf = await Geofence.create({ name, coordinates, color, description })
    res.status(201).json(gf)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE geofence — admin only
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    await Geofence.findByIdAndDelete(req.params.id)
    res.json({ message: "Deleted" })
  } catch {
    res.status(500).json({ error: "Failed to delete" })
  }
})

module.exports = router
