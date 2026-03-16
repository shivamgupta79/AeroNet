@echo off
echo ============================================
echo   AeroNet ML Server Setup
echo ============================================

echo.
echo [1/3] Installing dependencies...
pip install -r requirements.txt

echo.
echo [2/3] Training model...
python train_model.py

echo.
echo [3/3] Starting ML server on port 8000...
python predict_model.py

pause
