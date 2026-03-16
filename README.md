# AeroNet - Campus Air Quality Monitoring System

AeroNet is a full-stack IoT web application for real-time campus air quality monitoring. It tracks pollution levels (PM2.5, PM10) from ESP32 sensor nodes and displays data on interactive maps with WHO-based health alerts.

![AeroNet](https://img.shields.io/badge/AeroNet-Campus%20Air%20Quality-brightgreen)
![React](https://img.shields.io/badge/React-18-blue)
![Node.js](https://img.shields.io/badge/Node.js-Express-green)
![MongoDB](https://img.shields.io/badge/MongoDB-Database-brightgreen)

## Features

### Real-Time Monitoring
- **Live Sensor Data**: PM2.5 and PM10 pollution tracking from ESP32 nodes
- **Interactive Map**: Visualize sensor nodes, geofences, and air quality zones
- **Auto-Refresh**: Data updates every 30 seconds automatically

### WHO Health Alerts
- **Pollution Level Indicators**: Low, Moderate, High, Very High, Hazardous
- **Mask Recommendations**: WHO guidelines for mask usage when AQI > 100
- **Health Recommendations**: Dynamic tips based on current pollution levels

### Admin Management
- **Geofencing**: Create and manage campus zones
- **Manual Nodes**: Add custom sensor locations
- **Node Management**: View and edit sensor data

### Analytics & Predictions
- **Historical Data**: Track pollution trends over time
- **AI Predictions**: Machine learning-based pollution forecasting
- **Alert System**: Automated notifications when pollution exceeds thresholds

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 18, React-Leaflet, Chart.js |
| Backend | Node.js, Express.js |
| Database | MongoDB (Mongoose ODM) |
| Maps | Leaflet, OpenStreetMap |
| ML | Python (scikit-learn) |
| Hardware | ESP32 (Arduino) |
| Notifications | WhatsApp (Twilio/n8n) |

## Project Structure

```
AeroNet/
├── frontend/               # React web application
│   ├── src/
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx      # Main dashboard with stats & alerts
│   │   │   ├── MapView.jsx        # Interactive map with nodes & geofences
│   │   │   ├── Analytics.jsx      # Historical data & AI predictions
│   │   │   ├── AdminPage.jsx      # Geofence & node management
│   │   │   └── LoginPage.jsx      # Authentication
│   │   ├── components/
│   │   │   ├── PollutionAlert.jsx # WHO health alerts & mask notifications
│   │   │   ├── PollutionChart.jsx # Historical pollution charts
│   │   │   ├── NodeStatus.jsx     # Node status cards
│   │   │   └── AlertPanel.jsx    # Active alerts display
│   │   └── services/api.js        # API client
│   └── package.json
├── backend/                # Express.js API server
│   ├── routes/             # API endpoints
│   ├── services/          # Business logic
│   ├── models/            # MongoDB schemas
│   ├── controllers/       # Request handlers
│   └── server.js          # Entry point
├── hardware/              # ESP32 sensor firmware
│   └── esp32-node-code/
│       └── ode_firmware.ino
└── ml-model/             # Python ML prediction model
```

## Prerequisites

- Node.js 18+
- MongoDB 6+
- Python 3.8+ (for ML predictions)
- ESP32 board (for sensors)

## Installation

### 1. Clone the Repository
```bash
git clone https://github.com/shivamgupta79/AeroNet.git
cd AeroNet
```

### 2. Backend Setup
```bash
cd backend
npm install
```

Create `.env` file in `backend/`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/aeronet
JWT_SECRET=your_secret_key_here
```

Start the backend:
```bash
npm start
# or with nodemon
npm run dev
```

### 3. Frontend Setup
```bash
cd frontend
npm install
```

Start the frontend:
```bash
npm start
```

### 4. ML Server (Optional)
```bash
cd ml-model
pip install -r requirements.txt
python predict_model.py
```

## API Endpoints

### Sensors
- `GET /api/sensor/all` - All sensor readings
- `GET /api/sensor/latest` - Latest reading per node
- `GET /api/sensor/node/:id` - Node history

### Map Data
- `GET /api/heatmap` - Map-ready node data with AQI
- `GET /api/geofences` - All geofences
- `GET /api/manual-nodes` - Manual sensor nodes

### Predictions
- `POST /api/predict` - AI pollution prediction
- `GET /api/predict/:nodeId` - Node forecast

### Authentication
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Current user info

## WHO Air Quality Guidelines

| AQI Range | Level | Health Message | Mask Required |
|-----------|-------|---------------|---------------|
| 0-50 | Good | Safe for outdoor activities | ❌ No |
| 51-100 | Moderate | Sensitive individuals limit exertion | ❌ No |
| 101-150 | Unhealthy for Sensitive | Everyone consider wearing mask | ⚠️ Recommended |
| 151-200 | Unhealthy | Limit outdoor activities | ✅ Yes |
| 201-300 | Very Unhealthy | Avoid outdoor activities | ✅ Yes |
| 300+ | Hazardous | Stay indoors | ✅ Yes (N95) |

## Hardware Setup

### ESP32 Connections
```
ESP32 Pin -> Sensor
------------------
3.3V    -> PMS5003 VCC
GND     -> PMS5003 GND
GPIO16  -> PMS5003 RX
GPIO17  -> PMS5003 TX
```

### Upload Firmware
1. Open `hardware/esp32-node-code/ode_firmware.ino` in Arduino IDE
2. Configure WiFi credentials
3. Set backend API URL
4. Upload to ESP32

## Usage

1. **Start MongoDB** - Ensure MongoDB is running
2. **Start Backend** - `cd backend && npm start`
3. **Start Frontend** - `cd frontend && npm start`
4. **Access** - Open http://localhost:3000

### Default Admin
- Code: `AERONET_ADMIN_2024` (use during registration)

## Screenshots

### Dashboard
- Campus average AQI
- Peak PM2.5 readings
- Active alerts count
- WHO pollution alerts with mask recommendations
- Node status cards
- Pollution charts

### Map View
- Interactive Leaflet map
- ESP32 nodes (circles)
- Manual nodes (pins)
- Geofence zones (polygons)
- AQI color legend
- Zone assignment panel

### Admin Panel
- Create/manage geofences
- Add manual sensor nodes
- View all nodes on map

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Author

**Shivam Gupta** - [shivamgupta79](https://github.com/shivamgupta79) - AeroPulse Campus AI

## Acknowledgments

- WHO Air Quality Guidelines
- OpenStreetMap for map tiles
- React-Leaflet for mapping
