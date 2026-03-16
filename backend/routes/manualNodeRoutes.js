const express = require("express")
const router = express.Router()
const ManualNode = require("../models/ManualNode")
const { calcAQI } = require("../utils/aqiCalculator")
const { requireAdmin } = require("../middleware/auth")

// GET all manual nodes — public (map view needs this)
router.get("/", async (_req, res) => {
  try {
    res.json(await ManualNode.find())
  } catch {
    res.status(500).json({ error: "Failed to fetch manual nodes" })
  }
})

// POST create manual node — admin only
router.post("/", requireAdmin, async (req, res) => {
  try {
    const { node_id, location, lat, lon, pm25, pm10, temperature, humidity } = req.body
    if (!node_id || !location || lat == null || lon == null) {
      return res.status(400).json({ error: "node_id, location, lat, lon are required" })
    }
    // Check duplicate node_id and give a clear error
    const existing = await ManualNode.findOne({ node_id })
    if (existing) {
      return res.status(409).json({ error: `Node ID "${node_id}" already exists. Use a different ID.` })
    }
    const aqi = pm25 != null ? calcAQI(pm25) : null
    const node = await ManualNode.create({ node_id, location, lat, lon, pm25, pm10, temperature, humidity, aqi })
    res.status(201).json(node)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// PUT update readings — admin only
router.put("/:id", requireAdmin, async (req, res) => {
  try {
    const { pm25, pm10, temperature, humidity, location, lat, lon } = req.body
    const aqi = pm25 != null ? calcAQI(pm25) : undefined
    const update = { updatedAt: new Date() }
    if (pm25 != null)        update.pm25 = pm25
    if (pm10 != null)        update.pm10 = pm10
    if (temperature != null) update.temperature = temperature
    if (humidity != null)    update.humidity = humidity
    if (location)            update.location = location
    if (lat != null)         update.lat = lat
    if (lon != null)         update.lon = lon
    if (aqi != null)         update.aqi = aqi

    const node = await ManualNode.findByIdAndUpdate(req.params.id, update, { new: true })
    if (!node) return res.status(404).json({ error: "Node not found" })
    res.json(node)
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// DELETE manual node — admin only
router.delete("/:id", requireAdmin, async (req, res) => {
  try {
    await ManualNode.findByIdAndDelete(req.params.id)
    res.json({ message: "Deleted" })
  } catch {
    res.status(500).json({ error: "Failed to delete" })
  }
})

module.exports = router
