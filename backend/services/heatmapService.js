const SensorData = require("../models/SensorData")
const { aqiCategory } = require("../utils/aqiCalculator")

/**
 * Returns heatmap-ready data: latest reading per node with AQI color
 */
async function getHeatmapData() {
  const nodes = await SensorData.aggregate([
    { $sort: { timestamp: -1 } },
    { $group: { _id: "$node_id", doc: { $first: "$$ROOT" } } },
    { $replaceRoot: { newRoot: "$doc" } },
  ])

  return nodes
    .filter((n) => 
      n.lat != null && 
      n.lon != null && 
      typeof n.lat === 'number' && 
      typeof n.lon === 'number' &&
      !isNaN(n.lat) && 
      !isNaN(n.lon)
    )
    .map((n) => ({
      node_id: n.node_id,
      location: n.location || "Unknown",
      lat: n.lat,
      lon: n.lon,
      pm25: n.pm25 ?? null,
      pm10: n.pm10 ?? null,
      aqi: n.aqi ?? null,
      category: aqiCategory(n.aqi || 0),
      timestamp: n.timestamp || null,
    }))
}

module.exports = { getHeatmapData }
