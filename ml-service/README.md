# SafeHer AI — ML Anomaly Detection Service

Isolation Forest machine learning microservice for SafeHer AI real-time journey safety anomaly detection.

## Features
- Scikit-Learn `IsolationForest` model trained on 6,000 synthetic journey records (`dataset.csv`).
- Standardized scaling via `StandardScaler` (`scaler.pkl`).
- Fast inference API powered by FastAPI and Uvicorn (`/health` and `/predict`).
- Normalizes raw decision scores to a 0–100 risk score and classifies into `LOW`, `MODERATE`, `HIGH`, or `CRITICAL`.

## The 6 ML Features
1. `distance_from_route_m`: Shortest distance from expected corridor (meters)
2. `speed_kmh`: Current vehicle/user travel speed (km/h)
3. `stop_duration_min`: Prolonged stop duration (minutes)
4. `direction_change_deg`: Travel direction change angle (degrees)
5. `journey_delay_min`: Deviation from expected ETA schedule (minutes)
6. `distance_to_destination_km`: Remaining distance to final destination (km)

## Local Development

1. **Install Dependencies**:
```bash
pip install -r requirements.txt
```

2. **Train Model** (regenerates `dataset.csv`, `isolation_forest.pkl`, and `scaler.pkl`):
```bash
python train_model.py
```

3. **Start Local FastAPI Server**:
```bash
uvicorn main:app --reload --port 8000
```

## Production Startup

Bind Uvicorn to `0.0.0.0` on the platform-provided `PORT` (also defined in `Procfile` and `start.sh`):
```bash
uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}
```

### Environment Variables
- `APP_ENV`: Set to `production` in deployed environments (`development` locally).
- `PORT`: Listening port (defaults to `8000`).
- `CORS_ALLOWED_ORIGINS`: Optional comma-separated allowed browser origins (the Express backend calls `/predict` server-to-server).
