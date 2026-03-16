const axios = require("axios")

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || "http://localhost:8000"

/**
 * @param {Object} features - { pm25_lag1, pm25_lag2, pm25_lag3, pm10_lag1,
 *                              temperature, humidity, hour_of_day, day_of_week, rolling_mean_3h }
 * @returns {Promise<Array>} 24-item forecast array
 */
async function predictPollution(features) {
  const response = await axios.post(`${ML_SERVICE_URL}/predict`, features, { timeout: 10000 })
  return response.data.forecast
}

module.exports = predictPollution
