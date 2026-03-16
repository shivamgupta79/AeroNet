const cron = require("node-cron")
const SensorData = require("../models/SensorData")
const Prediction = require("../models/Prediction")
const predictPollution = require("./aiPrediction")

async function runForecast() {
  try {
    // Get all unique node_ids
    const nodeIds = await SensorData.distinct("node_id")

    for (const node_id of nodeIds) {
      try {
        // Fetch last 6 readings sorted newest first
        const readings = await SensorData.find({ node_id })
          .sort({ timestamp: -1 })
          .limit(6)
          .lean()

        if (readings.length < 3) {
          console.log(`[Forecast] Node ${node_id}: not enough data (need 3+), skipping`)
          continue
        }

        const latest = readings[0]
        const latestDate = new Date(latest.timestamp)

        const pm25_lag1 = readings[0].pm25
        const pm25_lag2 = readings[1]?.pm25 ?? pm25_lag1
        const pm25_lag3 = readings[2]?.pm25 ?? pm25_lag2
        const pm10_lag1 = readings[0].pm10
        const temperature = latest.temperature ?? 25
        const humidity = latest.humidity ?? 60
        const hour_of_day = latestDate.getHours()
        const day_of_week = latestDate.getDay()
        const rolling_mean_3h = (pm25_lag1 + pm25_lag2 + pm25_lag3) / 3

        const features = {
          pm25_lag1, pm25_lag2, pm25_lag3, pm10_lag1,
          temperature, humidity, hour_of_day, day_of_week, rolling_mean_3h,
        }

        const forecast = await predictPollution(features)

        await Prediction.create({
          node_id,
          location: latest.location || "Unknown",
          generated_at: new Date(),
          forecast,
        })

        console.log(`[Forecast] Node ${node_id} forecast saved (${forecast.length} hours)`)
      } catch (err) {
        console.error(`[Forecast] Node ${node_id} error:`, err.message)
      }
    }
  } catch (err) {
    console.error("[Forecast] Scheduler error:", err.message)
  }
}

function startForecastScheduler() {
  // Run every hour at minute 0
  cron.schedule("0 * * * *", async () => {
    console.log("[Forecast] Running hourly forecast job...")
    await runForecast()
  })
  console.log("[Forecast] Scheduler started (runs every hour)")
}

module.exports = { startForecastScheduler }
