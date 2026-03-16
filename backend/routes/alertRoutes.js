const express = require("express")
const router = express.Router()
const SensorData = require("../models/SensorData")
const { aqiCategory } = require("../utils/aqiCalculator")

// GET /api/alerts — return all nodes currently exceeding thresholds
router.get("/", async (_req, res) => {
  try {
    const nodes = await SensorData.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: "$node_id", doc: { $first: "$$ROOT" } } },
      { $replaceRoot: { newRoot: "$doc" } },
    ])

    const alerts = nodes
      .filter((n) => n.aqi > 100 || n.pm25 > 55 || n.pm10 > 154)
      .map((n) => ({
        node_id: n.node_id,
        location: n.location || "Unknown",
        pm25: n.pm25,
        pm10: n.pm10,
        aqi: n.aqi,
        category: aqiCategory(n.aqi),
        timestamp: n.timestamp,
        message: `Node ${n.node_id} (${n.location || "Unknown"}): AQI ${n.aqi} — ${aqiCategory(n.aqi).label}`,
      }))

    res.json(alerts)
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch alerts" })
  }
})

module.exports = router
