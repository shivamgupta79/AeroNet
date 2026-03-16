const express = require("express")
const mongoose = require("mongoose")
const cors = require("cors")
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

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`AeroNet server running on port ${PORT}`))
