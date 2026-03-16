/**
 * Calculates AQI from PM2.5 value using US EPA breakpoints
 */
function calcAQI(pm25) {
  const breakpoints = [
    { cLow: 0.0,   cHigh: 12.0,  iLow: 0,   iHigh: 50  },
    { cLow: 12.1,  cHigh: 35.4,  iLow: 51,  iHigh: 100 },
    { cLow: 35.5,  cHigh: 55.4,  iLow: 101, iHigh: 150 },
    { cLow: 55.5,  cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 500.4, iLow: 301, iHigh: 500 },
  ]
  const bp = breakpoints.find((b) => pm25 >= b.cLow && pm25 <= b.cHigh)
  if (!bp) return 500
  return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (pm25 - bp.cLow) + bp.iLow)
}

function aqiCategory(aqi) {
  if (aqi <= 50)  return { label: "Good",            color: "#2ecc71" }
  if (aqi <= 100) return { label: "Moderate",        color: "#f1c40f" }
  if (aqi <= 150) return { label: "Unhealthy for Sensitive Groups", color: "#e67e22" }
  if (aqi <= 200) return { label: "Unhealthy",       color: "#e74c3c" }
  if (aqi <= 300) return { label: "Very Unhealthy",  color: "#8e44ad" }
  return           { label: "Hazardous",             color: "#7f0000" }
}

module.exports = { calcAQI, aqiCategory }
