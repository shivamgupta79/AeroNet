import { Line } from "react-chartjs-2"
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Legend,
} from "chart.js"

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend)

function PollutionChart({ nodes = [], showHistory = false }) {
  if (!nodes || nodes.length === 0) {
    return (
      <p style={{ textAlign: "center", color: "#a0aec0", padding: "2rem" }}>
        No data yet
      </p>
    )
  }

const labels = nodes.map((n) =>
    showHistory
      ? n.timestamp ? new Date(n.timestamp).toLocaleTimeString() : "N/A"
      : n.location || "Node " + n.node_id
  )

  const chartData = {
    labels,
    datasets: [
      {
        label: "PM2.5 (µg/m³)",
        data: nodes.map((n) => n.pm25),
        borderColor: "#e53e3e",
        backgroundColor: "rgba(229,62,62,0.1)",
        tension: 0.3,
        fill: true,
      },
      {
        label: "PM10 (µg/m³)",
        data: nodes.map((n) => n.pm10),
        borderColor: "#3182ce",
        backgroundColor: "rgba(49,130,206,0.1)",
        tension: 0.3,
        fill: true,
      },
    ],
  }

  return (
    <Line
      data={chartData}
      options={{
        responsive: true,
        plugins: { legend: { position: "top" } },
        scales: { y: { beginAtZero: true } },
      }}
    />
  )
}

export default PollutionChart
