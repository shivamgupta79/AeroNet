function AlertPanel({ alerts = [] }) {
  if (alerts.length === 0) {
    return (
      <div className="card" style={{ borderLeft: "4px solid #38a169" }}>
        <h2>Alerts</h2>
        <p style={{ color: "#38a169", fontWeight: 600 }}>✓ All campus zones are within safe limits</p>
      </div>
    )
  }

  return (
    <div className="card" style={{ borderLeft: "4px solid #e53e3e" }}>
      <h2>⚠ Active Alerts ({alerts.length})</h2>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {alerts.map((a, i) => (
          <div
            key={i}
            style={{
              background: "#fff5f5",
              border: "1px solid #fc8181",
              borderRadius: "8px",
              padding: "0.75rem 1rem",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.5rem",
            }}
          >
            <div>
              <strong>Node {a.node_id}</strong> — {a.location}
              <div style={{ fontSize: "0.85rem", color: "#718096" }}>
                PM2.5: {a.pm25} µg/m³ &nbsp;|&nbsp; PM10: {a.pm10} µg/m³
              </div>
            </div>
            <div style={{ textAlign: "right" }}>
              <span
                className="aqi-badge"
                style={{ background: a.category?.color || "#e53e3e" }}
              >
                AQI {a.aqi} — {a.category?.label}
              </span>
              <div style={{ fontSize: "0.75rem", color: "#a0aec0", marginTop: "0.25rem" }}>
                {a.timestamp ? new Date(a.timestamp).toLocaleString() : "N/A"}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default AlertPanel
