const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
const axios = require("axios")
require("dotenv").config()

const sensorRoutes = require("./routes/sensorRoutes")
const alertRoutes = require("./routes/alertRoutes")
const predictionRoutes = require("./routes/predictionRoutes")
const heatmapRoutes = require("./routes/heatmapRoutes")
const geofenceRoutes = require("./routes/geofenceRoutes")
const manualNodeRoutes = require("./routes/manualNodeRoutes")
const authRoutes = require("./routes/authRoutes")
const { startForecastScheduler } = require("./services/forecastScheduler")

const app = express()

app.use(cors())
app.use(express.json())

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/aeronet"

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log("MongoDB connected")
    startForecastScheduler()
  })
  .catch((err) => console.error("MongoDB connection error:", err))

app.use("/api/sensor", sensorRoutes)
app.use("/api/alerts", alertRoutes)
app.use("/api/predict", predictionRoutes)
app.use("/api/heatmap", heatmapRoutes)
app.use("/api/geofences", geofenceRoutes)
app.use("/api/manual-nodes", manualNodeRoutes)
app.use("/api/auth", authRoutes)

// Health check
app.get("/health", (_req, res) => res.json({ status: "ok", project: "AeroNet" }))

// ML Service health check proxy
app.get("/api/predict/health", async (_req, res) => {
  try {
    const mlResponse = await axios.get(`${process.env.ML_SERVICE_URL || "http://localhost:8000"}/health`)
    res.json({ backend: "ok", ml_service: mlResponse.data })
  } catch {
    res.status(503).json({ backend: "ok", ml_service: "unavailable" })
  }
})

const PORT = process.env.PORT || 5000
app.listen(PORT, () => {
  console.log("=" .repeat(40))
  console.log("AeroNet Backend Server")
  console.log(`Port: ${PORT}`)
  console.log(`ML Service: ${process.env.ML_SERVICE_URL || "http://localhost:8000"}`)
  console.log(`MongoDB: ${MONGO_URI}`)
  console.log("=" .repeat(40))
})
