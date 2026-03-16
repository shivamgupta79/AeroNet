const express = require("express")
const router = express.Router()
const { getHeatmapData } = require("../services/heatmapService")

// GET /api/heatmap — latest reading per node with AQI color for map
router.get("/", async (_req, res) => {
  try {
    const data = await getHeatmapData()
    res.json(data)
  } catch (err) {
    console.error("Heatmap error:", err.message)
    res.status(500).json({ error: "Failed to fetch heatmap data" })
  }
})

module.exports = router
