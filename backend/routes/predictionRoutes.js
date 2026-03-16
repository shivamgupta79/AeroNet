const express = require("express")
const router = express.Router()
const predictPollution = require("../services/aiPrediction")
const Prediction = require("../models/Prediction")

// POST /api/predict — manual prediction with new feature fields
router.post("/", async (req, res) => {
  try {
    const required = ["pm25_lag1", "pm25_lag2", "pm25_lag3", "pm10_lag1",
                      "temperature", "humidity", "hour_of_day", "day_of_week", "rolling_mean_3h"]
    const missing = required.filter((f) => req.body[f] == null)
    if (missing.length) {
      return res.status(400).json({ error: `Missing fields: ${missing.join(", ")}` })
    }

    const forecast = await predictPollution(req.body)
    res.json({ forecast })
  } catch (err) {
    console.error("Prediction error:", err.message)
    res.status(503).json({ error: "Prediction service unavailable", detail: err.message })
  }
})

// GET /api/predict/:node_id — latest stored forecast for a node
router.get("/:node_id", async (req, res) => {
  try {
    const node_id = parseInt(req.params.node_id, 10)
    if (isNaN(node_id)) {
      return res.status(400).json({ error: "Invalid node_id" })
    }

    const prediction = await Prediction.findOne({ node_id }).sort({ generated_at: -1 }).lean()
    if (!prediction) {
      return res.status(404).json({ error: `No forecast found for node ${node_id}` })
    }

    res.json(prediction)
  } catch (err) {
    console.error("Forecast fetch error:", err.message)
    res.status(500).json({ error: "Failed to fetch forecast" })
  }
})

module.exports = router
