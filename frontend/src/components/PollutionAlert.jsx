export function getPollutionLevel(aqi) {
  if (!aqi || aqi <= 0) return { level: "unknown", label: "No Data", color: "#718096", bg: "#f7fafc" }
  if (aqi <= 50) return { level: "low", label: "Low", color: "#38a169", bg: "#f0fff4" }
  if (aqi <= 100) return { level: "medium", label: "Moderate", color: "#d69e2e", bg: "#fffbeb" }
  if (aqi <= 150) return { level: "high", label: "Unhealthy for Sensitive", color: "#dd6b20", bg: "#fff5f5" }
  if (aqi <= 200) return { level: "veryHigh", label: "Unhealthy", color: "#e53e3e", bg: "#fff5f5" }
  return { level: "hazardous", label: "Hazardous", color: "#805ad5", bg: "#faf5ff" }
}

export function getWHOGuideline(aqi) {
  if (!aqi || aqi <= 50) return null
  
  const guidelines = {
    medium: {
      title: "WHO Guideline - Moderate Air Quality",
      message: "Air quality is moderate. Sensitive individuals should consider limiting prolonged outdoor exertion.",
      maskRequired: false,
      icon: "⚠️"
    },
    high: {
      title: "WHO Guideline - Unhealthy Air Quality",
      message: "Air quality is unhealthy. Everyone should consider wearing a mask outdoors.",
      maskRequired: true,
      icon: "😷"
    },
    veryHigh: {
      title: "WHO Guideline - Very Unhealthy",
      message: "Air quality is very unhealthy. Wearing a mask outdoors is strongly recommended.",
      maskRequired: true,
      icon: "🚨"
    },
    hazardous: {
      title: "WHO Guideline - Hazardous",
      message: "Air quality is hazardous. Avoid outdoor activities. Wear a mask if you must go outside.",
      maskRequired: true,
      icon: "⛔"
    }
  }

  if (aqi <= 100) return guidelines.medium
  if (aqi <= 150) return guidelines.high
  if (aqi <= 200) return guidelines.veryHigh
  return guidelines.hazardous
}

export function getRecommendations(aqi) {
  if (!aqi || aqi <= 50) {
    return {
      title: "Good Air Quality",
      items: [
        "Outdoor activities are safe for everyone",
        "Enjoy your time outside",
        "Air quality is satisfactory"
      ]
    }
  }
  
  if (aqi <= 100) {
    return {
      title: "Moderate Air Quality",
      items: [
        "Sensitive individuals should limit prolonged outdoor exertion",
        "Take breaks during outdoor activities if you experience symptoms",
        "Normal activities can continue for most people"
      ]
    }
  }
  
  if (aqi <= 150) {
    return {
      title: "Unhealthy for Sensitive Groups",
      items: [
        "Children and elderly should limit outdoor activities",
        "People with respiratory conditions should wear masks",
        "Sensitive individuals should avoid prolonged outdoor exertion"
      ]
    }
  }
  
  if (aqi <= 200) {
    return {
      title: "Unhealthy Air Quality",
      items: [
        "Everyone should limit outdoor activities",
        "Wearing a mask outdoors is recommended",
        "Keep windows closed and use air purifiers indoors"
      ]
    }
  }
  
  return {
    title: "Hazardous Air Quality",
    items: [
      "Avoid all outdoor activities",
      "Wear N95/FFP2 mask if going outside is necessary",
      "Keep windows and doors tightly closed",
      "Use air purifiers indoors",
      "Seek medical attention if symptoms occur"
    ]
  }
}

export default function PollutionAlert({ aqi, showRecommendations = true }) {
  const pollution = getPollutionLevel(aqi)
  const guideline = getWHOGuideline(aqi)
  const recommendations = getRecommendations(aqi)

  if (pollution.level === "unknown" || pollution.level === "low") {
    return (
      <div className="card" style={{ borderLeft: `4px solid ${pollution.color}`, background: pollution.bg }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ fontSize: "1.5rem" }}>✅</span>
          <div>
            <h3 style={{ margin: 0, color: pollution.color }}>{recommendations.title}</h3>
            <p style={{ margin: "0.25rem 0 0", color: "#718096", fontSize: "0.9rem" }}>
              Air quality is satisfactory. It's safe to engage in outdoor activities.
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div>
      <div className="card" style={{ borderLeft: `4px solid ${pollution.color}`, background: pollution.bg, marginBottom: showRecommendations ? "1rem" : 0 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "0.75rem" }}>
          <span style={{ fontSize: "1.75rem" }}>{guideline?.icon || "⚠️"}</span>
          <div style={{ flex: 1 }}>
            <h3 style={{ margin: 0, color: pollution.color }}>{pollution.label} Pollution Level</h3>
            <p style={{ margin: "0.5rem 0 0", color: "#4a5568", fontSize: "0.95rem" }}>
              Current AQI: <strong style={{ color: pollution.color, fontSize: "1.1rem" }}>{aqi}</strong>
            </p>
            {guideline && (
              <p style={{ margin: "0.5rem 0 0", color: "#2d3748", fontSize: "0.9rem", fontWeight: 500 }}>
                {guideline.message}
              </p>
            )}
            {guideline?.maskRequired && (
              <div style={{ 
                marginTop: "0.75rem", 
                padding: "0.75rem", 
                background: "rgba(229,62,62,0.1)", 
                borderRadius: 8,
                border: "1px solid #fc8181"
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", color: "#c53030", fontWeight: 600 }}>
                  <span>😷</span> Mask Recommended
                </div>
                <p style={{ margin: "0.25rem 0 0", fontSize: "0.8rem", color: "#9b2c2c" }}>
                  WHO recommends N95/FFP2 masks when AQI exceeds 100
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {showRecommendations && (
        <div className="card" style={{ borderLeft: "4px solid #3182ce" }}>
          <h3 style={{ margin: "0 0 0.75rem", color: "#2c5282" }}>📋 Health Recommendations</h3>
          <ul style={{ margin: 0, paddingLeft: "1.25rem", color: "#4a5568" }}>
            {recommendations.items.map((item, idx) => (
              <li key={idx} style={{ marginBottom: "0.35rem", fontSize: "0.9rem" }}>{item}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
