const mongoose = require("mongoose")

const ForecastItemSchema = new mongoose.Schema({
  hour: { type: Number, required: true },
  predicted_pm25: { type: Number, required: true },
  aqi_estimate: { type: Number, required: true },
  risk_level: { type: String, enum: ["Low", "Moderate", "High"], required: true },
}, { _id: false })

const PredictionSchema = new mongoose.Schema({
  node_id: { type: Number, required: true },
  location: { type: String, default: "Unknown" },
  generated_at: { type: Date, default: Date.now },
  forecast: { type: [ForecastItemSchema], required: true },
})

PredictionSchema.index({ node_id: 1, generated_at: -1 })

module.exports = mongoose.model("Prediction", PredictionSchema)
