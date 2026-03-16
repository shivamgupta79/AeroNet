import { useEffect, useState } from "react"
import { getSensorData, getPrediction } from "../services/api"
import PollutionChart from "../components/PollutionChart"

function Analytics() {
  const [data, setData]           = useState([])
  const [prediction, setPrediction] = useState(null)
  const [form, setForm]           = useState({ pm25: "", pm10: "", temperature: "", humidity: "" })
  const [predLoading, setPredLoading] = useState(false)
  const [predError, setPredError] = useState(null)

  useEffect(() => {
    getSensorData()
      .then((res) => setData(Array.isArray(res.data) ? res.data : []))
      .catch(() => {})
  }, [])

  async function handlePredict(e) {
    e.preventDefault()
    setPredLoading(true)
    setPredError(null)
    try {
      const res = await getPrediction({
        pm25: parseFloat(form.pm25),
        pm10: parseFloat(form.pm10),
        temperature: parseFloat(form.temperature),
        humidity: parseFloat(form.humidity),
      })
      setPrediction(res.data)
    } catch {
      setPredError("Prediction service unavailable. Make sure the ML server is running.")
    } finally {
      setPredLoading(false)
    }
  }

  // Aggregate: average PM2.5 per hour for chart
  const chartNodes = (data || []).slice(0, 50)

  return (
    <div>
      <div className="card">
        <h2>Historical Pollution Trend</h2>
        <PollutionChart nodes={chartNodes} showHistory />
      </div>

      <div className="card">
        <h2>AI Pollution Predictor</h2>
        <p style={{ color: "#718096", marginBottom: "1rem", fontSize: "0.9rem" }}>
          Enter current sensor values to predict future PM2.5 levels using the trained AI model.
        </p>
        <form onSubmit={handlePredict} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "0.75rem" }}>
          {["pm25", "pm10", "temperature", "humidity"].map((field) => (
            <div key={field}>
              <label style={{ fontSize: "0.8rem", color: "#4a5568", display: "block", marginBottom: "0.25rem" }}>
                {field.toUpperCase()}
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={form[field]}
                onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                style={{ width: "100%", padding: "0.5rem", border: "1px solid #e2e8f0", borderRadius: "6px" }}
                placeholder={field === "pm25" ? "µg/m³" : field === "temperature" ? "°C" : field === "humidity" ? "%" : "µg/m³"}
              />
            </div>
          ))}
          <div style={{ display: "flex", alignItems: "flex-end" }}>
            <button
              type="submit"
              disabled={predLoading}
              style={{ width: "100%", padding: "0.5rem", background: "#3182ce", color: "white", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: 600 }}
            >
              {predLoading ? "Predicting..." : "Predict"}
            </button>
          </div>
        </form>

        {predError && <div className="error-msg" style={{ marginTop: "1rem" }}>⚠ {predError}</div>}

        {prediction && (
          <div style={{ marginTop: "1.25rem", background: "#ebf8ff", borderRadius: "8px", padding: "1rem" }}>
            <div style={{ fontSize: "0.85rem", color: "#2b6cb0", marginBottom: "0.5rem" }}>Prediction Result</div>
            <div style={{ display: "flex", gap: "2rem", flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#718096" }}>Predicted PM2.5</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>{prediction.predicted_pm25} <span style={{ fontSize: "0.8rem" }}>µg/m³</span></div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#718096" }}>AQI Estimate</div>
                <div style={{ fontSize: "1.6rem", fontWeight: 700 }}>{prediction.aqi_estimate}</div>
              </div>
              <div>
                <div style={{ fontSize: "0.75rem", color: "#718096" }}>Risk Level</div>
                <div style={{
                  fontSize: "1.1rem", fontWeight: 700,
                  color: prediction.risk_level === "High" ? "#e53e3e" : prediction.risk_level === "Moderate" ? "#dd6b20" : "#38a169"
                }}>
                  {prediction.risk_level}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default Analytics
