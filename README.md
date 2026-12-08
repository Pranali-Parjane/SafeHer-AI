# SafeHer AI

AI-Powered Women's Safety & Journey Monitoring platform featuring a responsive passenger web app, Machine Learning anomaly detection engine, Express REST & Socket.IO backend, and Authority Control Dashboard engineered for real-time journey security.

---

## 🌟 Key System Capabilities

1. **Real-Time Public Transport Journey Monitoring**: Monitors travel along city buses, metro lines, local trains, auto rickshaws, and shared vehicles.
2. **0.5 km Corridor Geofencing**: Computes perpendicular distance from live GPS positions to expected route polyline. Triggers staged response upon breaching 500 meters.
3. **Machine Learning Anomaly Engine (Isolation Forest)**: Trains on 6,000 synthetic journey records using 6 feature vectors:
   - `distance_from_route_m`
   - `speed_kmh`
   - `stop_duration_min`
   - `direction_change_deg`
   - `journey_delay_min`
   - `distance_to_destination_km`
4. **Staged Response System**:
   - **Stage 1 (Minor Deviation >500m)**: Prompts user with *"Are you still safe?"* modal.
   - **Stage 2 (Persistent Deviation / Stop)**: Escalates risk score (60–80).
   - **Stage 3 (High-Risk Anomaly / SOS)**: Triggers emergency broadcast to authority dashboard.
5. **Discreet & Hands-Free SOS**:
   - One-tap 5-second cancelable countdown emergency trigger.
   - Accelerometer phone shake gesture trigger simulation.
   - Hands-free voice recognition wake phrase (*"Help me"* / *"Emergency"*).
6. **Trusted Contacts & Live Sharing**: MongoDB-persisted contacts per passenger + Socket.IO live location tracking + server-side SMS alert simulation logging (external SMS/email delivery requires configuring a real provider).
7. **Safe Location Guidance**: Verified nearby Police Stations, Hospitals, and Emergency Services with walking ETA and Google Maps directions.
8. **Discreet Evidence Capture**: UI controls in Incident History currently indicate media capture/upload storage is not yet implemented.
9. **Authority Control Dashboard**: Role-protected responsive control center with live Leaflet monitoring map, active emergency alerts table, and 6-feature ML telemetry breakdown.

---

## 📁 Repository Structure

```text
SafeHer-AI/
│
├── mobile/            # Responsive Passenger Web Application (React + Vite + TypeScript)
│   ├── src/
│   │   ├── screens/   # HomeScreen, StartJourneyScreen, LiveJourneyScreen, LoginScreen, etc.
│   │   ├── components/# EmergencyOverlay, SOSCountdownModal
│   │   ├── services/  # apiConfig, emergencyService, geocodingService, routingService
│   │   └── App.tsx
│   ├── .env.example
│   └── package.json
│
├── backend/           # Node.js + Express + TypeScript + Socket.IO Backend
│   ├── src/
│   │   ├── config/    # Environment, JWT, and CORS policy validation
│   │   ├── controllers/
│   │   ├── middleware/# JWT authMiddleware & errorHandler
│   │   ├── models/    # MongoDB / Mongoose Schemas
│   │   ├── routes/
│   │   ├── services/  # emergencyService, geofenceService, mlService, provisionAuthority, routingService
│   │   ├── socket/    # Authenticated Socket.IO Real-Time Handler
│   │   └── app.ts
│   ├── scripts/       # Legacy manual dev test scripts (excluded from build)
│   ├── .env.example
│   └── package.json
│
├── ml-service/        # Python FastAPI Isolation Forest ML Service
│   ├── main.py        # FastAPI server (/health, /predict)
│   ├── train_model.py # Synthetic dataset generator & model trainer
│   ├── dataset.csv    # 6,000 generated journey records
│   ├── isolation_forest.pkl
│   ├── scaler.pkl
│   ├── Procfile
│   ├── start.sh
│   ├── .env.example
│   └── requirements.txt
│
├── dashboard/         # Authority Monitoring Web Dashboard (React + Vite + TypeScript)
│   ├── src/
│   │   ├── components/# MapComponent, AlertsTable, MetricsHeader, MLTelemetryPanel
│   │   ├── screens/   # AuthorityLoginScreen, LiveJourneysScreen, ActiveEmergenciesScreen, IncidentAuditsScreen
│   │   ├── services/  # apiConfig
│   │   └── App.tsx
│   ├── .env.example
│   └── package.json
│
├── README.md
├── .gitignore
└── .env.example
```

---

## ⚙️ Local Development Setup

### 1. Configure Environment Files
Copy the service examples and fill in local values (never commit `.env` files):
- `backend/.env.example` -> `backend/.env` (set `MONGODB_URI`, strong `JWT_SECRET` >= 32 chars, `CORS_ALLOWED_ORIGINS`)
- `mobile/.env.example` -> `mobile/.env.development` (`VITE_API_BASE_URL=http://localhost:5000`)
- `dashboard/.env.example` -> `dashboard/.env.development` (`VITE_API_BASE_URL=http://localhost:5000`)
- `ml-service/.env.example` -> `ml-service/.env` *(optional)*

### 2. Python ML Microservice (Port 8000)
```bash
cd ml-service
pip install -r requirements.txt
python train_model.py
uvicorn main:app --reload --port 8000
```

### 3. Node.js Express Backend (Port 5000)
```bash
cd backend
npm install
npm run provision:authority
npm run dev
```

### 4. Passenger Web App (Port 3001)
```bash
cd mobile
npm install
npm run dev
```

### 5. Authority Control Dashboard (Port 3000)
```bash
cd dashboard
npm install
npm run dev
```

---

## 🔐 Production Environment Variables & Deployment Checklist

### Required Backend Environment Variables (`backend/`)
- `NODE_ENV=production`
- `PORT`: Express HTTP & Socket.IO server port (default `5000`)
- `MONGODB_URI`: MongoDB Atlas SRV connection string (backend fails fast if unavailable)
  - Example: `mongodb+srv://<db_username>:<db_password>@<cluster-host>/safeher_ai_db?retryWrites=true&w=majority`
- `JWT_SECRET`: Explicit random signing secret (minimum 32 characters; backend fails fast if missing or weak)
- `CORS_ALLOWED_ORIGINS`: Comma-separated list of exact allowed frontend HTTPS origins for Express and Socket.IO (e.g., `https://app.yourdomain.com,https://dashboard.yourdomain.com`)
- `ML_SERVICE_URL`: Deployed internal URL for the FastAPI ML service (e.g., `https://<ml-service-host>`)
- `GOOGLE_MAPS_API_KEY` *(optional)*: Leave unset to use OpenStreetMap / OSRM routing

### Required ML Service Configuration (`ml-service/`)
- Start command: `uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}` (also provided via `ml-service/Procfile` and `ml-service/start.sh`)
- `APP_ENV=production`
- `CORS_ALLOWED_ORIGINS` *(optional; backend calls `/predict` server-to-server)*

### Required Frontend Build Variables (`mobile/` and `dashboard/`)
- `VITE_API_BASE_URL`: Deployed HTTPS backend URL (required at build time for `npm run build`; production builds contain no `localhost` fallback)
- `VITE_SOCKET_URL`: Deployed Socket.IO URL (defaults to `VITE_API_BASE_URL` if omitted)

### Recommended Deployment Order
1. Provision MongoDB Atlas (database user scoped to `safeher_ai_db` and restricted Network Access IP allowlist).
2. Deploy `ml-service` (`pip install -r requirements.txt`, `uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}`) and verify `/health`.
3. Deploy `backend` (`npm run build`, `npm start`), verify `/health`, and provision the initial authority account via CLI (`npm run provision:authority`).
4. Build and deploy `mobile/` and `dashboard/` (`npm run build`) with `VITE_API_BASE_URL` and `VITE_SOCKET_URL` pointing to the deployed backend.
5. Update `CORS_ALLOWED_ORIGINS` on `backend` with the deployed `mobile` and `dashboard` HTTPS origins and restart `backend`.

---

## 🚀 End-to-End Flow

1. Open the Passenger Web App (`mobile/`) and complete safety onboarding.
2. Register a passenger account (`Create Account`) or sign in with your credentials.
3. Add trusted contacts on the **Contacts** tab (persisted per user in MongoDB).
4. Tap **Start Journey**, enter your destination, and tap **Start Monitoring Journey** to launch the live route map.
5. Live browser GPS updates pass through backend geofencing and the Python Isolation Forest microservice.
6. Triggering **SOS** creates an emergency session (`EMG-2026-...`), starts live location sharing, and logs simulated contact alerts on the server.
7. Open the Authority Dashboard (`dashboard/`), sign in with a CLI-provisioned authority account, and monitor or resolve live Socket.IO alerts and journeys.
