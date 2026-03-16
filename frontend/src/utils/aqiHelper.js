export function aqiCategory(aqi) {
  if (aqi <= 50)  return "Good"
  if (aqi <= 100) return "Moderate"
  if (aqi <= 150) return "Unhealthy for Sensitive Groups"
  if (aqi <= 200) return "Unhealthy"
  if (aqi <= 300) return "Very Unhealthy"
  return "Hazardous"
}

export const AQI_COLOR = {
  Good:           "#38a169",
  Moderate:       "#d69e2e",
  "Unhealthy for Sensitive Groups": "#dd6b20",
  Unhealthy:      "#e53e3e",
  "Very Unhealthy": "#805ad5",
  Hazardous:      "#742a2a",
}

export function aqiColor(aqi) {
  return AQI_COLOR[aqiCategory(aqi)] || "#718096"
}
