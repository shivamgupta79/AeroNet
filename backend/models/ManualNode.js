const mongoose = require("mongoose")

const ManualNodeSchema = new mongoose.Schema({
  node_id: { type: String, required: true, unique: true },
  location: { type: String, required: true },
  lat: { type: Number, required: true },
  lon: { type: Number, required: true },
  // Latest manually entered readings
  pm25: { type: Number, default: null },
  pm10: { type: Number, default: null },
  temperature: { type: Number, default: null },
  humidity: { type: Number, default: null },
  aqi: { type: Number, default: null },
  updatedAt: { type: Date, default: Date.now },
})

module.exports = mongoose.model("ManualNode", ManualNodeSchema)
