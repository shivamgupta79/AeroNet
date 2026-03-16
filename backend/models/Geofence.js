const mongoose = require("mongoose")

const GeofenceSchema = new mongoose.Schema({
  name: { type: String, required: true },
  // GeoJSON polygon coordinates [[lng,lat], ...]
  coordinates: { type: [[Number]], required: true },
  color: { type: String, default: "#3182ce" },
  description: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now },
})

module.exports = mongoose.model("Geofence", GeofenceSchema)
