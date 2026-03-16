function aqiColor(aqi) {
  if (!aqi) return "#95a5a6"
  if (aqi <= 50)  return "#38a169"
  if (aqi <= 100) return "#d69e2e"
  if (aqi <= 150) return "#dd6b20"
  if (aqi <= 200) return "#e53e3e"
  return "#805ad5"
}

function aqiLabel(aqi) {
  if (!aqi) return "No Data"
  if (aqi <= 50)  return "Good"
  if (aqi <= 100) return "Moderate"
  if (aqi <= 150) return "Sensitive"
  if (aqi <= 200) return "Unhealthy"
  return "Hazardous"
}

function NodeStatus({ nodes = [] }) {
  return (
    <div className="card">
      <h2>Node Status ({nodes.length} active)</h2>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.75rem" }}>
        {nodes.map((n, i) => (
          <div
            key={i}
            style={{
              background: "#f7fafc",
              border: `2px solid ${aqiColor(n.aqi)}`,
              borderRadius: "10px",
              padding: "0.85rem 1rem",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
              <strong style={{ fontSize: "0.95rem" }}>Node {n.node_id}</strong>
              <span className="aqi-badge" style={{ background: aqiColor(n.aqi) }}>
                {aqiLabel(n.aqi)}
              </span>
            </div>
            <div style={{ fontSize: "0.8rem", color: "#718096", marginBottom: "0.4rem" }}>{n.location || "Unknown location"}</div>
            <div style={{ fontSize: "0.85rem" }}>
              <span>PM2.5: <strong>{n.pm25}</strong></span> &nbsp;
              <span>PM10: <strong>{n.pm10}</strong></span>
            </div>
            {n.temperature != null && (
              <div style={{ fontSize: "0.85rem" }}>
                <span>Temp: <strong>{n.temperature}°C</strong></span> &nbsp;
                <span>Hum: <strong>{n.humidity}%</strong></span>
              </div>
            )}
            <div style={{ fontSize: "0.7rem", color: "#a0aec0", marginTop: "0.4rem" }}>
              {n.timestamp ? new Date(n.timestamp).toLocaleString() : "N/A"}
            </div>
          </div>
        ))}
        {nodes.length === 0 && (
          <p style={{ color: "#a0aec0", gridColumn: "1/-1" }}>No nodes reporting yet.</p>
        )}
      </div>
    </div>
  )
}

export default NodeStatus
