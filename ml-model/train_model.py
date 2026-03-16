"""
AeroNet ML Model Trainer
Generates synthetic time-series data and trains a 24-hour multi-output
PM2.5 forecasting model using GradientBoostingRegressor.
"""
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.multioutput import MultiOutputRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error
import pickle
import os

MODEL_PATH = os.path.join(os.path.dirname(__file__), "pollution_model.pkl")

print("=" * 50)
print("  AeroNet ML Model Trainer")
print("=" * 50)

# ── Generate synthetic training data ─────────────────────────────────────────
np.random.seed(42)
N = 4000

hours    = np.random.randint(0, 24, N)
days     = np.random.randint(0, 7,  N)

# Realistic diurnal PM2.5 pattern (higher in morning/evening rush)
base = 25 + 18 * np.sin(np.pi * hours / 12) + 8 * np.sin(np.pi * hours / 6)
base = np.clip(base + np.random.normal(0, 6, N), 5, 250)

pm25_lag1     = np.clip(base + np.random.normal(0, 3, N), 0, 300)
pm25_lag2     = np.clip(pm25_lag1 + np.random.normal(0, 3, N), 0, 300)
pm25_lag3     = np.clip(pm25_lag2 + np.random.normal(0, 3, N), 0, 300)
pm10_lag1     = pm25_lag1 * np.random.uniform(1.2, 2.0, N)
temperature   = np.random.uniform(15, 42, N)
humidity      = np.random.uniform(20, 95, N)
rolling_mean  = (pm25_lag1 + pm25_lag2 + pm25_lag3) / 3

X = pd.DataFrame({
    "pm25_lag1":      pm25_lag1,
    "pm25_lag2":      pm25_lag2,
    "pm25_lag3":      pm25_lag3,
    "pm10_lag1":      pm10_lag1,
    "temperature":    temperature,   # fixed: was "temp", must match predict_model.py
    "humidity":       humidity,
    "hour_of_day":    hours,
    "day_of_week":    days,
    "rolling_mean_3h": rolling_mean,
})

# Build 24-hour multi-output targets
Y = np.zeros((N, 24))
for h in range(1, 25):
    trend  = np.random.uniform(0.88, 1.12, N)
    noise  = np.random.normal(0, 4 + h * 0.25, N)
    Y[:, h - 1] = np.clip(rolling_mean * trend + noise, 0, 500)

# ── Train / test split ────────────────────────────────────────────────────────
X_train, X_test, Y_train, Y_test = train_test_split(X, Y, test_size=0.2, random_state=42)

print(f"\nTraining samples : {len(X_train)}")
print(f"Test samples     : {len(X_test)}")
print(f"Output hours     : {Y.shape[1]}")
print("\nTraining model (this may take ~30 seconds)...")

model = MultiOutputRegressor(
    GradientBoostingRegressor(n_estimators=100, max_depth=4, learning_rate=0.1, random_state=42),
    n_jobs=-1
)
model.fit(X_train, Y_train)

# ── Evaluate ──────────────────────────────────────────────────────────────────
preds = model.predict(X_test)
mae   = mean_absolute_error(Y_test, preds)
print(f"\nModel trained successfully")
print(f"Mean Absolute Error (24h avg): {mae:.2f} µg/m³")

# ── Save ──────────────────────────────────────────────────────────────────────
with open(MODEL_PATH, "wb") as f:
    pickle.dump(model, f)

print(f"\nModel saved → {MODEL_PATH}")
print("=" * 50)
print("Next step: python predict_model.py")
print("=" * 50)
