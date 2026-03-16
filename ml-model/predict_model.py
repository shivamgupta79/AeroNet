from flask import Flask, request, jsonify
from flask_cors import CORS
import pickle
import numpy as np
import os
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
log = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)

MODEL_PATH = os.path.join(os.path.dirname(__file__), "pollution_model.pkl")

# ── Load model ──────────────────────────────────────────────────────────────
model = None
try:
    with open(MODEL_PATH, "rb") as f:
        model = pickle.load(f)
    log.info("Model loaded successfully from %s", MODEL_PATH)
except FileNotFoundError:
    log.warning("pollution_model.pkl not found — run train_model.py first")
except Exception as e:
    log.error("Failed to load model: %s", e)


# ── Helpers ──────────────────────────────────────────────────────────────────
REQUIRED_FIELDS = [
    "pm25_lag1", "pm25_lag2", "pm25_lag3", "pm10_lag1",
    "temperature", "humidity", "hour_of_day", "day_of_week", "rolling_mean_3h"
]

def calc_aqi(pm25):
    """US EPA PM2.5 AQI breakpoints"""
    breakpoints = [
        (0.0,   12.0,   0,   50),
        (12.1,  35.4,  51,  100),
        (35.5,  55.4, 101,  150),
        (55.5, 150.4, 151,  200),
        (150.5, 250.4, 201, 300),
        (250.5, 500.4, 301, 500),
    ]
    for c_lo, c_hi, i_lo, i_hi in breakpoints:
        if c_lo <= pm25 <= c_hi:
            return round((i_hi - i_lo) / (c_hi - c_lo) * (pm25 - c_lo) + i_lo)
    return 500

def risk_level(pm25):
    if pm25 > 55:  return "High"
    if pm25 > 12:  return "Moderate"
    return "Low"


# ── Routes ───────────────────────────────────────────────────────────────────
@app.route("/", methods=["GET"])
def index():
    return jsonify({
        "service": "AeroNet ML Server - OK",
        "status": "running",
        "model_loaded": model is not None,
        "endpoints": ["/health", "/predict", "/model-info"],
        "message": "ML Server is running correctly on port 8000"
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model is not None,
        "service": "AeroNet ML Server",
        "version": "2.0.0"
    })


@app.route("/predict", methods=["POST"])
def predict():
    if model is None:
        return jsonify({"error": "Model not loaded. Run train_model.py first."}), 503

    data = request.get_json(silent=True)
    if not data:
        return jsonify({"error": "Request body must be JSON"}), 400

    missing = [f for f in REQUIRED_FIELDS if f not in data]
    if missing:
        return jsonify({"error": f"Missing fields: {missing}"}), 400

    try:
        X = np.array([[
            float(data["pm25_lag1"]),
            float(data["pm25_lag2"]),
            float(data["pm25_lag3"]),
            float(data["pm10_lag1"]),
            float(data["temperature"]),
            float(data["humidity"]),
            float(data["hour_of_day"]),
            float(data["day_of_week"]),
            float(data["rolling_mean_3h"]),
        ]])

        raw = model.predict(X)[0]  # shape (24,)

        forecast = []
        for i, val in enumerate(raw):
            pm25 = round(max(0.0, float(val)), 2)
            forecast.append({
                "hour":          i + 1,
                "predicted_pm25": pm25,
                "aqi_estimate":  calc_aqi(pm25),
                "risk_level":    risk_level(pm25),
            })

        log.info("Forecast generated for input pm25_lag1=%.1f", data["pm25_lag1"])
        return jsonify({"forecast": forecast, "hours": len(forecast)})

    except Exception as e:
        log.error("Prediction error: %s", e)
        return jsonify({"error": str(e)}), 500


@app.route("/model-info", methods=["GET"])
def model_info():
    if model is None:
        return jsonify({"error": "Model not loaded"}), 503
    return jsonify({
        "type":        type(model).__name__,
        "estimator":   type(model.estimators_[0]).__name__ if hasattr(model, "estimators_") else "unknown",
        "n_outputs":   len(model.estimators_) if hasattr(model, "estimators_") else "unknown",
        "features":    REQUIRED_FIELDS,
    })


# ── Entry point ───────────────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.environ.get("ML_PORT", 8000))
    log.info("="*50)
    log.info("AeroNet ML Server")
    log.info("Port: %d", port)
    log.info("Health: http://localhost:%d/health", port)
    log.info("Predict: http://localhost:%d/predict", port)
    log.info("="*50)
    app.run(host="0.0.0.0", port=port, debug=False)
