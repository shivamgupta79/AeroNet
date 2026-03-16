import { useEffect, useState, useCallback } from "react"
import { Bar } from "react-chartjs-2"
import {
  Chart as ChartJS, BarElement, CategoryScale,
  LinearScale, Tooltip, Legend
} from "chart.js"
import { getLatestNodes, getAlerts } from "../services/api"
import NodeStatus from "../components/NodeStatus"
import AlertPanel from "../components/AlertPanel"
import PollutionAlert from "../components/PollutionAlert"

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip, Legend)

function PollutionChart({ nodes }) {
  if (!nodes || nodes.length === 0) {
    return (
      <div className="card">
        <h2>Pollution Levels by Node</h2>
        <p style={{ textAlign: "center", color: "#a0aec0", padding: "2rem" }}>No data yet</p>
      </div>
    )
  }
  return (
    <div className="card">
      <h2>Pollution Levels by Node</h2>
      <Bar
        options={{ responsive: true, plugins: { legend: { position: "top" } }, scales: { y: { beginAtZero: true } } }}
        data={{
          labels: nodes.map((n) => n.location || "Node " + n.node_id),
          datasets: [
            {
              label: "PM2.5",
              data: nodes.map((n) => n.pm25),
              backgroundColor: nodes.map((n) =>
                n.pm25 > 55 ? "#e53e3e" : n.pm25 > 12 ? "#dd6b20" : "#38a169"
              ),
              borderRadius: 6,
            },
            {
              label: "PM10",
              data: nodes.map((n) => n.pm10),
              backgroundColor: "rgba(49,130,206,0.6)",
              borderRadius: 6,
            },
          ],
        }}
      />
    </div>
  )
}

function Dashboard() {
  const [nodes, setNodes] = useState([])
  const [alerts, setAlerts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchData = useCallback(async () => {
    try {
      const [nodesRes, alertsRes] = await Promise.all([getLatestNodes(), getAlerts()])
      setNodes(Array.isArray(nodesRes.data) ? nodesRes.data : [])
      setAlerts(Array.isArray(alertsRes.data) ? alertsRes.data : [])
      setError(null)
    } catch (err) {
      setError("Could not reach the AeroNet server. Is the backend running?")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const avgAQI = nodes.length ? Math.round(nodes.reduce((s, n) => s + (n.aqi || 0), 0) / nodes.length) : 0
  const maxAQI = nodes.length ? Math.max(...nodes.map((n) => n.aqi || 0)) : 0
  const maxPM25 = nodes.length ? Math.max(...nodes.map((n) => n.pm25 || 0)) : 0
  const alertCount = alerts.length

  if (loading) return <div className="loading">Loading AeroNet data...</div>

  return (
    <div>
      {error && <div className="error-msg">⚠ {error}</div>}

      <div className="stats-row">
        <div className={`stat-card ${avgAQI > 150 ? "danger" : avgAQI > 100 ? "warning" : "good"}`}>
          <div className="stat-label">Campus Avg AQI</div>
          <div className="stat-value">{avgAQI}</div>
          <div className="stat-unit">Air Quality Index</div>
        </div>
        <div className={`stat-card ${maxPM25 > 55 ? "danger" : maxPM25 > 12 ? "warning" : "good"}`}>
          <div className="stat-label">Peak PM2.5</div>
          <div className="stat-value">{maxPM25}</div>
          <div className="stat-unit">µg/m³</div>
        </div>
        <div className={`stat-card ${maxAQI > 150 ? "danger" : maxAQI > 100 ? "warning" : "good"}`}>
          <div className="stat-label">Max AQI</div>
          <div className="stat-value">{maxAQI}</div>
          <div className="stat-unit">Worst zone</div>
        </div>
        <div className={`stat-card ${alertCount > 0 ? "danger" : "good"}`}>
          <div className="stat-label">Active Alerts</div>
          <div className="stat-value">{alertCount}</div>
          <div className="stat-unit">nodes above threshold</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Nodes</div>
          <div className="stat-value">{nodes.length}</div>
          <div className="stat-unit">reporting</div>
        </div>
      </div>

      <PollutionAlert aqi={avgAQI} />

      {maxAQI > avgAQI && <PollutionAlert aqi={maxAQI} showRecommendations={false} />}

      <AlertPanel alerts={alerts} />
      <NodeStatus nodes={nodes} />
      <PollutionChart nodes={nodes} />
    </div>
  )
}

export default Dashboard
