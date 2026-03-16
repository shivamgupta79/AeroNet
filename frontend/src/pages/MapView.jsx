// AeroNet MapView
import { useEffect, useState, useCallback } from "react"
import { MapContainer, TileLayer, CircleMarker, Marker, Popup, Polygon } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import { getHeatmapData, getManualNodes, getGeofences } from "../services/api"
import { aqiColor, aqiCategory } from "../utils/aqiHelper"

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
})

const DEFAULT_CENTER = [20.5937, 78.9629]

function pointInPolygon(lat, lon, polygon) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [yi, xi] = polygon[i]
    const [yj, xj] = polygon[j]
    if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi)
      inside = !inside
  }
  return inside
}

function getZone(lat, lon, geofences) {
  for (const gf of geofences) {
    if (pointInPolygon(lat, lon, gf.coordinates)) return gf
  }
  return null
}

function formatDate(ts) {
  if (!ts) return "N/A"
  const d = new Date(ts)
  return isNaN(d.getTime()) ? "N/A" : d.toLocaleString()
}

const LEGEND = [
  ["Good", "#38a169", "0-50"],
  ["Moderate", "#d69e2e", "51-100"],
  ["Sensitive", "#dd6b20", "101-150"],
  ["Unhealthy", "#e53e3e", "151-200"],
  ["Hazardous", "#805ad5", "200+"],
]

const TH = { padding: "0.45rem 0.75rem", textAlign: "left", color: "#718096", fontWeight: 600, borderBottom: "2px solid #e2e8f0" }
const TD = { padding: "0.45rem 0.75rem" }

export default function MapView() {
  const [nodes, setNodes] = useState([])
  const [manual, setManual] = useState([])
  const [geofences, setGeofences] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(async () => {
    try {
      const [h, m, g] = await Promise.all([getHeatmapData(), getManualNodes(), getGeofences()])
      setNodes(Array.isArray(h.data) ? h.data : [])
      setManual(Array.isArray(m.data) ? m.data : [])
      setGeofences(Array.isArray(g.data) ? g.data : [])
      setError(null)
    } catch {
      setError("Cannot reach backend. Make sure the server is running on port 5000.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 30000)
    return () => clearInterval(t)
  }, [load])

  const allPts = [...nodes, ...manual].filter((n) => n.lat && n.lon)
  const center = allPts.length > 0 ? [allPts[0].lat, allPts[0].lon] : DEFAULT_CENTER

  if (loading) return <div className="loading">Loading map...</div>

  return (
    <div>
      {error && <div className="error-msg">Warning {error}</div>}
      <div className="card" style={{ padding: "0.65rem 1.25rem", marginBottom: "0.75rem" }}>
        <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: "0.78rem", color: "#718096", fontWeight: 600, textTransform: "uppercase" }}>AQI:</span>
          {LEGEND.map(([l, c, r]) => (
            <span key={l} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: "0.78rem" }}>
              <span style={{ width: 11, height: 11, borderRadius: "50%", background: c, display: "inline-block" }} />
              {l} <span style={{ color: "#a0aec0" }}>({r})</span>
            </span>
          ))}
          <span style={{ marginLeft: "auto", fontSize: "0.75rem", color: "#a0aec0" }}>Circle = ESP32  |  Pin = Manual</span>
        </div>
      </div>
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <MapContainer center={center} zoom={15} style={{ height: 520, width: "100%" }} scrollWheelZoom>
          <TileLayer attribution='OpenStreetMap' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          {geofences.map((gf) => (
            <Polygon key={gf._id} positions={gf.coordinates} pathOptions={{ color: gf.color, fillOpacity: 0.12, weight: 2 }}>
              <Popup><strong>{gf.name}</strong>{gf.description && <><br />{gf.description}</>}</Popup>
            </Polygon>
          ))}
          {nodes.map((n) => {
            const c = aqiColor(n.aqi || 0)
            const r = n.aqi > 200 ? 20 : n.aqi > 150 ? 16 : n.aqi > 100 ? 13 : 10
            const z = getZone(n.lat, n.lon, geofences)
            return (
              <CircleMarker key={"e" + n.node_id} center={[n.lat, n.lon]} radius={r} pathOptions={{ color: c, fillColor: c, fillOpacity: 0.78, weight: 2 }}>
                <Popup>
                  <strong>Node {n.node_id}</strong> - {n.location || "Unknown"}<br />
                  PM2.5: <b>{n.pm25}</b> | PM10: <b>{n.pm10}</b><br />
                  AQI: <b style={{ color: c }}>{n.aqi}</b> - {aqiCategory(n.aqi || 0)}<br />
                  {z && <span style={{ fontSize: "0.75rem", background: z.color, color: "#fff", padding: "0.1rem 0.4rem", borderRadius: 4 }}>Zone: {z.name}</span>}
                  <br /><span style={{ fontSize: "0.7rem", color: "#a0aec0" }}>{formatDate(n.timestamp)}</span>
                </Popup>
              </CircleMarker>
            )
          })}
          {manual.map((n) => {
            const c = aqiColor(n.aqi || 0)
            const z = getZone(n.lat, n.lon, geofences)
            return (
              <Marker key={"m" + n._id} position={[n.lat, n.lon]}>
                <Popup>
                  <strong>{n.location}</strong> ({n.node_id})<br />
                  PM2.5: {n.pm25 ?? "N/A"} | PM10: {n.pm10 ?? "N/A"}<br />
                  {n.aqi != null && <span>AQI: <b style={{ color: c }}>{n.aqi}</b> - {aqiCategory(n.aqi)}<br /></span>}
                  {n.temperature != null && <span>Temp: {n.temperature}C | Hum: {n.humidity}%<br /></span>}
                  {z && <span style={{ fontSize: "0.75rem", background: z.color, color: "#fff", padding: "0.1rem 0.4rem", borderRadius: 4 }}>Zone: {z.name}</span>}
                </Popup>
              </Marker>
            )
          })}
        </MapContainer>
      </div>
      {geofences.length > 0 && (
        <div className="card">
          <h2>Zone Assignment</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(200px,1fr))", gap: "0.75rem" }}>
            {geofences.map((gf) => {
              const zNodes = [...nodes, ...manual].filter((n) => n.lat && n.lon && pointInPolygon(n.lat, n.lon, gf.coordinates))
              return (
                <div key={gf._id} style={{ border: "2px solid " + gf.color, borderRadius: 10, padding: "0.75rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: "0.4rem" }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: gf.color, display: "inline-block" }} />
                    <strong style={{ fontSize: "0.9rem" }}>{gf.name}</strong>
                  </div>
                  {zNodes.length === 0
                    ? <p style={{ fontSize: "0.78rem", color: "#a0aec0" }}>No nodes in this zone</p>
                    : zNodes.map((n) => (
                      <div key={n.node_id || n._id} style={{ fontSize: "0.8rem", padding: "0.2rem 0", borderBottom: "1px solid #f0f4f8" }}>
                        <span style={{ fontWeight: 600 }}>{n.location || "Node " + n.node_id}</span>
                        {" - AQI: "}
                        <span style={{ color: aqiColor(n.aqi || 0), fontWeight: 600 }}>{n.aqi ?? "N/A"}</span>
                      </div>
                    ))
                  }
                </div>
              )
            })}
          </div>
        </div>
      )}
      {nodes.length > 0 && (
        <div className="card">
          <h2>Live Node Summary</h2>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem" }}>
              <thead>
                <tr style={{ background: "#f7fafc" }}>
                  {["Node", "Location", "Zone", "PM2.5", "PM10", "AQI", "Status", "Updated"].map((h) => (
                    <th key={h} style={TH}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {nodes.map((n) => {
                  const c = aqiColor(n.aqi || 0)
                  const z = getZone(n.lat, n.lon, geofences)
                  return (
                    <tr key={n.node_id} style={{ borderBottom: "1px solid #f0f4f8" }}>
                      <td style={{ ...TD, fontWeight: 600 }}>{n.node_id}</td>
                      <td style={TD}>{n.location || "N/A"}</td>
                      <td style={TD}>{z ? <span style={{ background: z.color, color: "#fff", padding: "0.1rem 0.45rem", borderRadius: 4, fontSize: "0.75rem" }}>{z.name}</span> : <span style={{ color: "#a0aec0" }}>N/A</span>}</td>
                      <td style={TD}>{n.pm25}</td>
                      <td style={TD}>{n.pm10}</td>
                      <td style={{ ...TD, fontWeight: 700, color: c }}>{n.aqi}</td>
                      <td style={TD}><span style={{ background: c, color: "#fff", padding: "0.15rem 0.5rem", borderRadius: 999, fontSize: "0.74rem", fontWeight: 600 }}>{aqiCategory(n.aqi || 0)}</span></td>
                      <td style={{ ...TD, color: "#a0aec0", fontSize: "0.76rem" }}>{formatDate(n.timestamp)}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
