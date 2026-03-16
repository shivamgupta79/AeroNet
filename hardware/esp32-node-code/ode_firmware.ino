#include <WiFi.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <DHT.h>

// ============================================================
//  CONFIG — update these before flashing
// ============================================================
const char* ssid      = "YOUR_WIFI_SSID";
const char* password  = "YOUR_WIFI_PASSWORD";

// Replace with your PC's local IP (run ipconfig on Windows)
// Both ESP32 and PC must be on the same WiFi network
const char* serverURL = "http://192.168.1.10:5000/api/sensor/data";

const int   NODE_ID       = 1;
const float NODE_LAT      = 25.3176;
const float NODE_LON      = 82.9739;
const char* NODE_LOCATION = "Main Gate";
// ============================================================

// ---- PIN CONFIG ----
#define DHT_PIN    4    // GPIO4  — DHT22 data pin
#define DHT_TYPE   DHT22
#define MQ135_PIN  34   // GPIO34 — MQ135 analog out (ADC1 only)
// --------------------

// MQ135 calibration
// R0 = sensor resistance in clean air. Default 76.63 — tune after warm-up.
#define MQ135_R0  76.63
#define MQ135_RL  10.0   // load resistor on board (kΩ)

DHT dht(DHT_PIN, DHT_TYPE);

// ── MQ135: returns CO2-equivalent ppm ───────────────────────
float readMQ135_ppm() {
  int   raw   = analogRead(MQ135_PIN);          // 0–4095
  float vOut  = raw * (3.3f / 4095.0f);
  if (vOut <= 0.01f) return 400.0f;             // avoid divide-by-zero
  float rs    = MQ135_RL * (3.3f - vOut) / vOut;
  float ratio = rs / MQ135_R0;
  // CO2 curve fit from MQ135 datasheet (log-log)
  float ppm   = 116.6020682f * pow(ratio, -2.769034857f);
  return max(ppm, 0.0f);
}

// ── Estimate PM2.5 & PM10 from gas ppm ──────────────────────
// MQ135 doesn't measure particulates directly.
// These are linear approximations so the dashboard AQI/charts
// show meaningful values. Replace with PMS5003 readings if available.
float estimatePM25(float gas_ppm, float humidity) {
  // Higher gas ppm and humidity both correlate with higher particulates
  float base = gas_ppm * 0.08f;
  float humCorrection = (humidity - 50.0f) * 0.05f; // humidity effect
  return max(base + humCorrection, 1.0f);
}

float estimatePM10(float pm25) {
  // PM10 is typically 1.5–2x PM2.5 in urban/campus environments
  return pm25 * 1.7f;
}

void setup() {
  Serial.begin(115200);
  dht.begin();

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(1000);
    Serial.print(".");
  }
  Serial.println("\nConnected! IP: " + WiFi.localIP().toString());

  // MQ135 needs warm-up to give stable readings
  Serial.println("Warming up MQ135 (30s)...");
  delay(30000);
  Serial.println("Sensor ready.");
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi lost, reconnecting...");
    WiFi.reconnect();
    delay(5000);
    return;
  }

  // --- Read DHT22 ---
  float temperature = dht.readTemperature();
  float humidity    = dht.readHumidity();

  if (isnan(temperature) || isnan(humidity)) {
    Serial.println("[DHT22] Read failed — retrying in 5s");
    delay(5000);
    return;
  }

  // --- Read MQ135 ---
  float gas_ppm = readMQ135_ppm();

  // --- Derive PM values for dashboard AQI & charts ---
  float pm25 = estimatePM25(gas_ppm, humidity);
  float pm10 = estimatePM10(pm25);

  // --- Build JSON payload ---
  StaticJsonDocument<300> doc;
  doc["node_id"]     = NODE_ID;
  doc["pm25"]        = round(pm25 * 10) / 10.0;   // 1 decimal place
  doc["pm10"]        = round(pm10 * 10) / 10.0;
  doc["temperature"] = round(temperature * 10) / 10.0;
  doc["humidity"]    = round(humidity * 10) / 10.0;
  doc["gas_ppm"]     = round(gas_ppm * 10) / 10.0;
  doc["lat"]         = NODE_LAT;
  doc["lon"]         = NODE_LON;
  doc["location"]    = NODE_LOCATION;

  String payload;
  serializeJson(doc, payload);

  // --- Serial monitor output ---
  Serial.println("─────────────────────────────");
  Serial.printf("Temp     : %.1f °C\n",  temperature);
  Serial.printf("Humidity : %.1f %%\n",  humidity);
  Serial.printf("Gas ppm  : %.1f ppm\n", gas_ppm);
  Serial.printf("Est PM2.5: %.1f µg/m³\n", pm25);
  Serial.printf("Est PM10 : %.1f µg/m³\n", pm10);
  Serial.println("Sending to server...");

  // --- POST to backend ---
  HTTPClient http;
  http.begin(serverURL);
  http.addHeader("Content-Type", "application/json");
  http.setTimeout(8000);

  int httpCode = http.POST(payload);
  if (httpCode > 0) {
    String response = http.getString();
    Serial.printf("Server response [%d]: %s\n", httpCode, response.c_str());
  } else {
    Serial.printf("POST failed: %s\n", http.errorToString(httpCode).c_str());
    Serial.println("Check: Is backend running? Is IP correct?");
  }
  http.end();

  delay(60000); // send every 60 seconds
}
