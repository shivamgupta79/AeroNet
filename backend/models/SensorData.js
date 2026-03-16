const mongoose = require("mongoose")

const SensorSchema = new mongoose.Schema({
  node_id: { type: Number, required: true },
  location: { type: String, default: "Unknown" }, // e.g. "Main Gate", "Canteen", "Library"
  pm25: { type: Number, required: true },
  pm10: { type: Number, required: true },
  temperature: { type: Number, default: null },
  humidity: { type: Number, default: null },
  gas_ppm: { type: Number, default: null }, // MQ135 CO2-equivalent ppm
  aqi: { type: Number, default: null }, // computed AQI
  lat: { type: Number, required: true },
  lon: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now },
})

// Index for fast queries
SensorSchema.index({ node_id: 1, timestamp: -1 })

module.exports = mongoose.model("SensorData", SensorSchema)
