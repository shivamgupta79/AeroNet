import axios from "axios"

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:5000/api",
  timeout: 10000,
})

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("aeronet_token")
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ── Sensor ────────────────────────────────────────────────────────────────────
export const getSensorData  = () => api.get("/sensor/all")
export const getLatestNodes = () => api.get("/sensor/latest")
export const getNodeHistory = (id) => api.get(`/sensor/node/${id}`)
export const getAlerts      = () => api.get("/alerts")
export const getHeatmapData = () => api.get("/heatmap")

// ── Prediction ────────────────────────────────────────────────────────────────
export const getPrediction = (data) => api.post("/predict", {
  pm25_lag1:       data.pm25_lag1       ?? data.pm25,
  pm25_lag2:       data.pm25_lag2       ?? data.pm25,
  pm25_lag3:       data.pm25_lag3       ?? data.pm25,
  pm10_lag1:       data.pm10_lag1       ?? data.pm10,
  temperature:     data.temperature,
  humidity:        data.humidity,
  hour_of_day:     data.hour_of_day     ?? new Date().getHours(),
  day_of_week:     data.day_of_week     ?? new Date().getDay(),
  rolling_mean_3h: data.rolling_mean_3h ?? data.pm25,
})
export const getForecast = (nodeId) => api.get(`/predict/${nodeId}`)

// ── Auth ──────────────────────────────────────────────────────────────────────
export const loginUser    = (data) => api.post("/auth/login",    data)
export const registerUser = (data) => api.post("/auth/register", data)
export const getMe        = ()     => api.get("/auth/me")

// ── Geofences ─────────────────────────────────────────────────────────────────
export const getGeofences   = ()     => api.get("/geofences")
export const createGeofence = (data) => api.post("/geofences", data)
export const deleteGeofence = (id)   => api.delete(`/geofences/${id}`)

// ── Manual nodes ──────────────────────────────────────────────────────────────
export const getManualNodes   = ()        => api.get("/manual-nodes")
export const createManualNode = (data)    => api.post("/manual-nodes", data)
export const updateManualNode = (id, data)=> api.put(`/manual-nodes/${id}`, data)
export const deleteManualNode = (id)      => api.delete(`/manual-nodes/${id}`)

export default api
