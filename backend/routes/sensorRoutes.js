const express = require("express")
const router = express.Router()
const SensorData = require("../models/SensorData")
const { calcAQI } = require("../utils/aqiCalculator")

// POST /api/sensor/data — receive data from ESP32 nodes
router.post("/data", async (req, res) => {
  try {
    const { node_id, pm25, pm10, temperature, humidity, gas_ppm, lat, lon, location } = req.body
    if (node_id == null || pm25 == null || pm10 == null || lat == null || lon == null) {
      return res.status(400).json({ error: "Missing required fields: node_id, pm25, pm10, lat, lon" })
    }
    const aqi = calcAQI(pm25)
    const entry = new SensorData({ node_id, pm25, pm10, temperature, humidity, gas_ppm, lat, lon, location, aqi })
    await entry.save()
    res.json({ message: "Data stored", aqi })
  } catch (err) {
    console.error("Error saving sensor data:", err)
    res.status(500).json({ error: "Failed to store data" })
  }
})

// GET /api/sensor/all — latest 200 readings
router.get("/all", async (_req, res) => {
  try {
    const data = await SensorData.find().sort({ timestamp: -1 }).limit(200)
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch data" })
  }
})

// GET /api/sensor/latest — one latest reading per node
router.get("/latest", async (_req, res) => {
  try {
    const nodes = await SensorData.aggregate([
      { $sort: { timestamp: -1 } },
      { $group: { _id: "$node_id", doc: { $first: "$$ROOT" } } },
      { $replaceRoot: { newRoot: "$doc" } },
    ])
    res.json(nodes)
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch latest node data" })
  }
})

// GET /api/sensor/node/:id — history for a specific node
router.get("/node/:id", async (req, res) => {
  try {
    const data = await SensorData.find({ node_id: Number(req.params.id) })
      .sort({ timestamp: -1 })
      .limit(100)
    res.json(data)
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch node history" })
  }
})

module.exports = router
