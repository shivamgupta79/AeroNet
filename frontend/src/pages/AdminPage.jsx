import { useEffect, useState, useCallback } from "react"
import { MapContainer, TileLayer, Polygon, Marker, Popup, CircleMarker, useMapEvents } from "react-leaflet"
import L from "leaflet"
import "leaflet/dist/leaflet.css"
import {
  getGeofences, createGeofence, deleteGeofence,
  getManualNodes, createManualNode, updateManualNode, deleteManualNode,
  getHeatmapData,
} from "../services/api"
import { aqiCategory, aqiColor } from "../utils/aqiHelper"

// point-in-polygon ray casting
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

function getNodeZone(lat, lon, geofences) {
  for (const gf of geofences) {
    if (pointInPolygon(lat, lon, gf.coordinates)) return gf
  }
  return null
}

// Fix default leaflet icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
})

const DEFAULT_CENTER = [20.5937, 78.9629]

// Predefined campus zone shapes for "Auto" geofence mode
const AUTO_SHAPES = [
  {
    id: "rect",
    label: "Rectangle",
    icon: "⬜",
    description: "Draw by entering center + width/height",
  },
  {
    id: "circle_approx",
    label: "Circle (approx)",
    icon: "⭕",
    description: "Approximated as 16-point polygon",
  },
]

function buildRect(lat, lon, latDelta, lonDelta) {
  const half_lat = latDelta / 2
  const half_lon = lonDelta / 2
  return [
    [lat + half_lat, lon - half_lon],
    [lat + half_lat, lon + half_lon],
    [lat - half_lat, lon + half_lon],
    [lat - half_lat, lon - half_lon],
  ]
}

function buildCircle(lat, lon, radiusKm, points = 16) {
  const R = 6371
  return Array.from({ length: points }, (_, i) => {
    const angle = (2 * Math.PI * i) / points
    const dLat  = (radiusKm / R) * (180 / Math.PI) * Math.cos(angle)
    const dLon  = (radiusKm / R) * (180 / Math.PI) * Math.sin(angle) / Math.cos((lat * Math.PI) / 180)
    return [lat + dLat, lon + dLon]
  })
}

// ── Map event handlers ────────────────────────────────────────────────────────
function PolygonDrawer({ drawing, onPoint, onFinish }) {
  useMapEvents({
    click(e) {
      if (!drawing) return
      onPoint([e.latlng.lat, e.latlng.lng])
    },
    dblclick(e) {
      if (!drawing) return
      e.originalEvent.preventDefault()
      onFinish()
    },
  })
  return null
}

function NodePlacer({ placing, onPlace }) {
  useMapEvents({
    click(e) {
      if (!placing) return
      onPlace(e.latlng.lat, e.latlng.lng)
    },
  })
  return null
}

// ── Main component ────────────────────────────────────────────────────────────
export default function AdminPage() {
  const [geofences, setGeofences]     = useState([])
  const [manualNodes, setManualNodes] = useState([])
  const [espNodes, setEspNodes]       = useState([])
  const [activeTab, setActiveTab]     = useState("geofence") // "geofence" | "nodes"

  // ── Geofence state ──────────────────────────────────────────────────────────
  const [gfMode, setGfMode]           = useState("manual")  // "manual" | "auto"
  // Manual draw
  const [drawing, setDrawing]         = useState(false)
  const [draftPoints, setDraftPoints] = useState([])
  // Auto shape
  const [autoShape, setAutoShape]     = useState("rect")
  const [autoForm, setAutoForm]       = useState({ lat: "", lon: "", latDelta: "0.002", lonDelta: "0.003", radiusKm: "0.1" })
  const [autoPreview, setAutoPreview] = useState([])
  // Shared geofence fields
  const [gfName, setGfName]           = useState("")
  const [gfColor, setGfColor]         = useState("#3182ce")
  const [gfDesc, setGfDesc]           = useState("")

  // ── Manual node state ───────────────────────────────────────────────────────
  const [placing, setPlacing]         = useState(false)
  const [nodeForm, setNodeForm]       = useState({ node_id: "", location: "", lat: "", lon: "", pm25: "", pm10: "", temperature: "", humidity: "" })
  const [editingNode, setEditingNode] = useState(null)
  const [editForm, setEditForm]       = useState({})

  const [msg, setMsg] = useState(null)

  const flash = (text, ok = true) => {
    setMsg({ text, ok })
    setTimeout(() => setMsg(null), 3500)
  }

  const load = useCallback(async () => {
    try {
      const [gfRes, mnRes, espRes] = await Promise.all([getGeofences(), getManualNodes(), getHeatmapData()])
      setGeofences(Array.isArray(gfRes.data) ? gfRes.data : [])
      setManualNodes(Array.isArray(mnRes.data) ? mnRes.data : [])
      setEspNodes(Array.isArray(espRes.data) ? espRes.data : [])
    } catch {
      flash("Failed to load data from server", false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  // ── Auto-preview whenever auto form changes ─────────────────────────────────
  useEffect(() => {
    if (gfMode !== "auto") return
    const { lat, lon, latDelta, lonDelta, radiusKm } = autoForm
    const la = parseFloat(lat), lo = parseFloat(lon)
    if (isNaN(la) || isNaN(lo)) { setAutoPreview([]); return }
    if (autoShape === "rect") {
      const ld = parseFloat(latDelta), lod = parseFloat(lonDelta)
      if (!isNaN(ld) && !isNaN(lod) && ld > 0 && lod > 0)
        setAutoPreview(buildRect(la, lo, ld, lod))
    } else {
      const r = parseFloat(radiusKm)
      if (!isNaN(r) && r > 0)
        setAutoPreview(buildCircle(la, lo, r))
    }
  }, [gfMode, autoShape, autoForm])

  // ── Geofence handlers ───────────────────────────────────────────────────────
  const handleAddPoint  = (pt) => setDraftPoints((p) => [...p, pt])
  const handleFinishDraw = () => {
    if (draftPoints.length < 3) return flash("Draw at least 3 points", false)
    setDrawing(false)
  }

  const getCoordinates = () => {
    if (gfMode === "manual") return draftPoints
    return autoPreview
  }

  const handleSaveGeofence = async () => {
    if (!gfName.trim()) return flash("Enter a geofence name", false)
    const coords = getCoordinates()
    if (coords.length < 3) {
      return flash(
        gfMode === "manual"
          ? "Draw the geofence on the map first (need 3+ points)"
          : "Fill in valid coordinates and dimensions to preview the shape",
        false
      )
    }
    try {
      await createGeofence({ name: gfName, coordinates: coords, color: gfColor, description: gfDesc })
      setDraftPoints([])
      setAutoPreview([])
      setAutoForm({ lat: "", lon: "", latDelta: "0.002", lonDelta: "0.003", radiusKm: "0.1" })
      setGfName("")
      setGfDesc("")
      flash("Geofence saved")
      load()
    } catch {
      flash("Failed to save geofence", false)
    }
  }

  const handleDeleteGeofence = async (id) => {
    if (!window.confirm("Delete this geofence?")) return
    try {
      await deleteGeofence(id)
      flash("Geofence deleted")
      load()
    } catch {
      flash("Failed to delete", false)
    }
  }

  // ── Manual node handlers ────────────────────────────────────────────────────
  const handleMapPlace = (lat, lon) => {
    setNodeForm((f) => ({ ...f, lat: lat.toFixed(6), lon: lon.toFixed(6) }))
    setPlacing(false)
  }

  const handleCreateNode = async (e) => {
    e.preventDefault()
    const { node_id, location, lat, lon, pm25, pm10, temperature, humidity } = nodeForm
    if (!node_id || !location || !lat || !lon) return flash("node_id, location, lat, lon are required", false)
    try {
      await createManualNode({
        node_id, location,
        lat: parseFloat(lat), lon: parseFloat(lon),
        pm25:        pm25        ? parseFloat(pm25)        : null,
        pm10:        pm10        ? parseFloat(pm10)        : null,
        temperature: temperature ? parseFloat(temperature) : null,
        humidity:    humidity    ? parseFloat(humidity)    : null,
      })
      setNodeForm({ node_id: "", location: "", lat: "", lon: "", pm25: "", pm10: "", temperature: "", humidity: "" })
      flash("Node added")
      load()
    } catch (err) {
      flash(err.response?.data?.error || "Failed to add node", false)
    }
  }

  const handleUpdateNode = async (e) => {
    e.preventDefault()
    try {
      const payload = {}
      Object.entries(editForm).forEach(([k, v]) => {
        if (v !== "") payload[k] = isNaN(v) ? v : parseFloat(v)
      })
      await updateManualNode(editingNode, payload)
      setEditingNode(null)
      flash("Node updated")
      load()
    } catch {
      flash("Failed to update node", false)
    }
  }

  const handleDeleteNode = async (id) => {
    if (!window.confirm("Delete this node?")) return
    try {
      await deleteManualNode(id)
      flash("Node deleted")
      load()
    } catch {
      flash("Failed to delete", false)
    }
  }

  const mapCenter = manualNodes.length > 0
    ? [manualNodes[0].lat, manualNodes[0].lon]
    : geofences.length > 0
    ? geofences[0].coordinates[0]
    : DEFAULT_CENTER

  const draftToShow = gfMode === "manual" ? draftPoints : autoPreview

  return (
    <div>
      {/* Header tabs */}
      <div className="card" style={{ marginBottom: "1rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h2 style={{ margin: 0 }}>Admin Panel</h2>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            <button className={`nav-btn ${activeTab === "geofence" ? "active" : ""}`} onClick={() => setActiveTab("geofence")}>Geofencing</button>
            <button className={`nav-btn ${activeTab === "nodes"    ? "active" : ""}`} onClick={() => setActiveTab("nodes")}>Manual Nodes</button>
          </div>
        </div>
      </div>

      {msg && (
        <div className={msg.ok ? "success-msg" : "error-msg"} style={{ marginBottom: "1rem" }}>
          {msg.ok ? "✓" : "⚠"} {msg.text}
        </div>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: "1rem", alignItems: "start" }}>

        {/* ── Sidebar ── */}
        <div>

          {/* ── GEOFENCE TAB ── */}
          {activeTab === "geofence" && (
            <div className="card">
              <h2>Add Geofence</h2>

              {/* Mode toggle */}
              <div style={{ display: "flex", borderRadius: 8, overflow: "hidden", border: "1px solid #e2e8f0", marginBottom: "1rem" }}>
                {[["manual", "✏️ Manual Draw"], ["auto", "⚙️ Auto Shape"]].map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => { setGfMode(m); setDraftPoints([]); setAutoPreview([]) }}
                    style={{
                      flex: 1, padding: "0.5rem", border: "none", cursor: "pointer", fontSize: "0.88rem",
                      background: gfMode === m ? "#3182ce" : "#f7fafc",
                      color:      gfMode === m ? "white"   : "#718096",
                      fontWeight: gfMode === m ? 700       : 400,
                      transition: "all 0.2s",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Shared name / color / desc */}
              <input className="admin-input" placeholder="Zone name *" value={gfName} onChange={(e) => setGfName(e.target.value)} />
              <input className="admin-input" placeholder="Description (optional)" value={gfDesc} onChange={(e) => setGfDesc(e.target.value)} />
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
                <label style={{ fontSize: "0.85rem", color: "#4a5568" }}>Color:</label>
                <input type="color" value={gfColor} onChange={(e) => setGfColor(e.target.value)} style={{ width: 40, height: 32, border: "none", cursor: "pointer" }} />
                <span style={{ fontSize: "0.8rem", color: "#a0aec0" }}>{gfColor}</span>
              </div>

              {/* ── Manual mode ── */}
              {gfMode === "manual" && (
                <div style={{ background: "#f7fafc", borderRadius: 8, padding: "0.75rem", marginBottom: "0.75rem" }}>
                  <p style={{ fontSize: "0.82rem", color: "#718096", marginBottom: "0.5rem" }}>
                    Click <strong>Start Drawing</strong>, then click on the map to place points. Double-click to finish.
                  </p>
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button className="admin-btn primary" onClick={() => { setDrawing(true); setDraftPoints([]) }}>
                      {drawing ? `Drawing… (${draftPoints.length} pts)` : "Start Drawing"}
                    </button>
                    {drawing && (
                      <button className="admin-btn" onClick={handleFinishDraw}>Finish</button>
                    )}
                    {draftPoints.length > 0 && !drawing && (
                      <button className="admin-btn danger" onClick={() => setDraftPoints([])}>Clear</button>
                    )}
                  </div>
                  {draftPoints.length > 0 && (
                    <p style={{ fontSize: "0.78rem", color: "#3182ce", marginTop: "0.4rem" }}>
                      {draftPoints.length} point{draftPoints.length !== 1 ? "s" : ""} placed
                      {draftPoints.length >= 3 && !drawing ? " — ready to save" : ""}
                    </p>
                  )}
                </div>
              )}

              {/* ── Auto mode ── */}
              {gfMode === "auto" && (
                <div style={{ background: "#f7fafc", borderRadius: 8, padding: "0.75rem", marginBottom: "0.75rem" }}>
                  {/* Shape selector */}
                  <div style={{ display: "flex", gap: "0.5rem", marginBottom: "0.75rem" }}>
                    {AUTO_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setAutoShape(s.id)}
                        style={{
                          flex: 1, padding: "0.5rem 0.25rem", borderRadius: 8, cursor: "pointer", fontSize: "0.82rem",
                          border: `2px solid ${autoShape === s.id ? "#3182ce" : "#e2e8f0"}`,
                          background: autoShape === s.id ? "#ebf8ff" : "white",
                          color:      autoShape === s.id ? "#2b6cb0" : "#718096",
                          fontWeight: autoShape === s.id ? 700 : 400,
                        }}
                      >
                        {s.icon} {s.label}
                      </button>
                    ))}
                  </div>

                  {/* Center coords */}
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem", marginBottom: "0.4rem" }}>
                    <div>
                      <label style={{ fontSize: "0.75rem", color: "#718096" }}>Center Lat *</label>
                      <input className="admin-input" style={{ marginBottom: 0 }} placeholder="e.g. 20.5937"
                        value={autoForm.lat} onChange={(e) => setAutoForm({ ...autoForm, lat: e.target.value })} />
                    </div>
                    <div>
                      <label style={{ fontSize: "0.75rem", color: "#718096" }}>Center Lon *</label>
                      <input className="admin-input" style={{ marginBottom: 0 }} placeholder="e.g. 78.9629"
                        value={autoForm.lon} onChange={(e) => setAutoForm({ ...autoForm, lon: e.target.value })} />
                    </div>
                  </div>

                  {autoShape === "rect" && (
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
                      <div>
                        <label style={{ fontSize: "0.75rem", color: "#718096" }}>Height (° lat)</label>
                        <input className="admin-input" style={{ marginBottom: 0 }} placeholder="0.002"
                          value={autoForm.latDelta} onChange={(e) => setAutoForm({ ...autoForm, latDelta: e.target.value })} />
                      </div>
                      <div>
                        <label style={{ fontSize: "0.75rem", color: "#718096" }}>Width (° lon)</label>
                        <input className="admin-input" style={{ marginBottom: 0 }} placeholder="0.003"
                          value={autoForm.lonDelta} onChange={(e) => setAutoForm({ ...autoForm, lonDelta: e.target.value })} />
                      </div>
                    </div>
                  )}

                  {autoShape === "circle_approx" && (
                    <div>
                      <label style={{ fontSize: "0.75rem", color: "#718096" }}>Radius (km)</label>
                      <input className="admin-input" style={{ marginBottom: 0 }} placeholder="0.1"
                        value={autoForm.radiusKm} onChange={(e) => setAutoForm({ ...autoForm, radiusKm: e.target.value })} />
                    </div>
                  )}

                  {autoPreview.length > 0 && (
                    <p style={{ fontSize: "0.78rem", color: "#38a169", marginTop: "0.5rem" }}>
                      ✓ Shape preview ready ({autoPreview.length} points) — visible on map
                    </p>
                  )}
                </div>
              )}

              <button className="admin-btn primary" style={{ width: "100%" }} onClick={handleSaveGeofence}>
                Save Geofence
              </button>

              <hr style={{ margin: "1rem 0", borderColor: "#e2e8f0" }} />
              <h2>Saved Zones ({geofences.length})</h2>
              {geofences.length === 0 && <p style={{ color: "#a0aec0", fontSize: "0.85rem" }}>No geofences yet</p>}
              {geofences.map((gf) => (
                <div key={gf._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.4rem 0", borderBottom: "1px solid #f0f4f8" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.9rem" }}>
                    <span style={{ width: 12, height: 12, borderRadius: 3, background: gf.color, display: "inline-block" }} />
                    {gf.name}
                  </span>
                  <button className="admin-btn danger small" onClick={() => handleDeleteGeofence(gf._id)}>✕</button>
                </div>
              ))}
            </div>
          )}

          {/* ── NODES TAB ── */}
          {activeTab === "nodes" && (
            <div className="card">
              <h2>Add Manual Node</h2>
              <p style={{ fontSize: "0.82rem", color: "#718096", marginBottom: "0.75rem" }}>
                Click "Pick on Map" to place a pin, or enter coordinates manually.
              </p>
              <form onSubmit={handleCreateNode}>
                <input className="admin-input" placeholder="Node ID (e.g. M-01) *" value={nodeForm.node_id} onChange={(e) => setNodeForm({ ...nodeForm, node_id: e.target.value })} />
                <input className="admin-input" placeholder="Location name *" value={nodeForm.location} onChange={(e) => setNodeForm({ ...nodeForm, location: e.target.value })} />
                <div style={{ display: "flex", gap: "0.5rem" }}>
                  <input className="admin-input" placeholder="Lat *" value={nodeForm.lat} onChange={(e) => setNodeForm({ ...nodeForm, lat: e.target.value })} style={{ flex: 1 }} />
                  <input className="admin-input" placeholder="Lon *" value={nodeForm.lon} onChange={(e) => setNodeForm({ ...nodeForm, lon: e.target.value })} style={{ flex: 1 }} />
                </div>
                <button type="button" className="admin-btn" style={{ width: "100%", marginBottom: "0.5rem" }} onClick={() => setPlacing(true)}>
                  {placing ? "Click on map to place…" : "Pick on Map"}
                </button>
                {/* Zone detection preview */}
                {nodeForm.lat && nodeForm.lon && (() => {
                  const zone = getNodeZone(parseFloat(nodeForm.lat), parseFloat(nodeForm.lon), geofences)
                  return zone
                    ? <div style={{ background: "#f0fff4", border: "1px solid #68d391", borderRadius: 6, padding: "0.4rem 0.6rem", marginBottom: "0.5rem", fontSize: "0.8rem", color: "#276749" }}>
                        ✓ This node will be in zone: <strong style={{ color: zone.color }}>{zone.name}</strong>
                      </div>
                    : <div style={{ background: "#fffbeb", border: "1px solid #f6e05e", borderRadius: 6, padding: "0.4rem 0.6rem", marginBottom: "0.5rem", fontSize: "0.8rem", color: "#744210" }}>
                        ⚠ Coordinates are outside all geofence zones
                      </div>
                })()}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                  <input className="admin-input" placeholder="PM2.5" value={nodeForm.pm25} onChange={(e) => setNodeForm({ ...nodeForm, pm25: e.target.value })} />
                  <input className="admin-input" placeholder="PM10" value={nodeForm.pm10} onChange={(e) => setNodeForm({ ...nodeForm, pm10: e.target.value })} />
                  <input className="admin-input" placeholder="Temp (°C)" value={nodeForm.temperature} onChange={(e) => setNodeForm({ ...nodeForm, temperature: e.target.value })} />
                  <input className="admin-input" placeholder="Humidity (%)" value={nodeForm.humidity} onChange={(e) => setNodeForm({ ...nodeForm, humidity: e.target.value })} />
                </div>
                <button type="submit" className="admin-btn primary" style={{ width: "100%", marginTop: "0.5rem" }}>Add Node</button>
              </form>

              <hr style={{ margin: "1rem 0", borderColor: "#e2e8f0" }} />
              <h2>Manual Nodes ({manualNodes.length})</h2>
              {manualNodes.length === 0 && <p style={{ color: "#a0aec0", fontSize: "0.85rem" }}>No manual nodes yet</p>}
              {manualNodes.map((n) => (
                <div key={n._id} style={{ padding: "0.5rem 0", borderBottom: "1px solid #f0f4f8" }}>
                  {editingNode === n._id ? (
                    <form onSubmit={handleUpdateNode}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.4rem" }}>
                        {["pm25", "pm10", "temperature", "humidity"].map((f) => (
                          <input key={f} className="admin-input" placeholder={f} value={editForm[f] ?? ""} onChange={(e) => setEditForm({ ...editForm, [f]: e.target.value })} style={{ marginBottom: 0 }} />
                        ))}
                      </div>
                      <div style={{ display: "flex", gap: "0.4rem", marginTop: "0.4rem" }}>
                        <button type="submit" className="admin-btn primary small">Save</button>
                        <button type="button" className="admin-btn small" onClick={() => setEditingNode(null)}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>{n.location} <span style={{ color: "#a0aec0", fontWeight: 400 }}>({n.node_id})</span></div>
                        <div style={{ fontSize: "0.78rem", color: "#718096" }}>PM2.5: {n.pm25 ?? "—"} | AQI: {n.aqi ?? "—"}</div>
                      </div>
                      <div style={{ display: "flex", gap: "0.3rem" }}>
                        <button className="admin-btn small" onClick={() => { setEditingNode(n._id); setEditForm({ pm25: n.pm25 ?? "", pm10: n.pm10 ?? "", temperature: n.temperature ?? "", humidity: n.humidity ?? "" }) }}>Edit</button>
                        <button className="admin-btn danger small" onClick={() => handleDeleteNode(n._id)}>✕</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Map ── */}
        <div className="card" style={{ padding: 0, overflow: "hidden" }}>
          <MapContainer center={mapCenter} zoom={15} style={{ height: "640px", width: "100%" }} scrollWheelZoom>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            <PolygonDrawer drawing={drawing} onPoint={handleAddPoint} onFinish={handleFinishDraw} />
            <NodePlacer placing={placing} onPlace={handleMapPlace} />

            {/* Draft / auto-preview polygon */}
            {draftToShow.length >= 2 && (
              <Polygon positions={draftToShow} pathOptions={{ color: gfColor, fillOpacity: 0.2, dashArray: "6 4" }} />
            )}

            {/* Saved geofences */}
            {geofences.map((gf) => (
              <Polygon key={gf._id} positions={gf.coordinates} pathOptions={{ color: gf.color, fillOpacity: 0.15, weight: 2 }}>
                <Popup><strong>{gf.name}</strong>{gf.description && <><br />{gf.description}</>}</Popup>
              </Polygon>
            ))}

            {/* Manual nodes */}
            {manualNodes.map((n) => (
              <Marker key={n._id} position={[n.lat, n.lon]}>
                <Popup>
                  <strong>{n.location}</strong> <span style={{ color: "#718096" }}>({n.node_id})</span><br />
                  PM2.5: {n.pm25 ?? "—"} µg/m³ | PM10: {n.pm10 ?? "—"} µg/m³<br />
                  AQI: {n.aqi ?? "—"}{n.aqi ? ` — ${aqiCategory(n.aqi)}` : ""}<br />
                  Temp: {n.temperature ?? "—"}°C | Humidity: {n.humidity ?? "—"}%
                </Popup>
              </Marker>
            ))}

            {/* Live ESP32 nodes */}
            {espNodes.filter(n => n.lat && n.lon).map((n) => {
              const color  = aqiColor(n.aqi || 0)
              const radius = (n.aqi || 0) > 200 ? 20 : (n.aqi || 0) > 150 ? 16 : (n.aqi || 0) > 100 ? 12 : 9
              const zone   = getNodeZone(n.lat, n.lon, geofences)
              return (
                <CircleMarker key={`esp-${n.node_id}`} center={[n.lat, n.lon]} radius={radius}
                  pathOptions={{ color, fillColor: color, fillOpacity: 0.75, weight: 2 }}>
                  <Popup>
                    <strong>ESP32 Node {n.node_id}</strong> — {n.location || "Unknown"}<br />
                    PM2.5: {n.pm25} µg/m³ | AQI: <strong style={{ color }}>{n.aqi}</strong><br />
                    {zone && <span style={{ fontSize: "0.78rem", background: zone.color, color: "white", padding: "0.1rem 0.4rem", borderRadius: 4 }}>Zone: {zone.name}</span>}
                  </Popup>
                </CircleMarker>
              )
            })}
          </MapContainer>
        </div>
      </div>
    </div>
  )
}
