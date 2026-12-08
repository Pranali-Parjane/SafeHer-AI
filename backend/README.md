# SafeHer AI — Backend API

Node.js + Express + TypeScript + Socket.IO server powering SafeHer AI's authentication, real-time location monitoring, 0.5 km corridor geofencing, ML anomaly risk engine integration, trusted contacts, emergency routing, and authority dashboard sync.

## Endpoints

### Health
- `GET /health` — Service health check

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register passenger account (`role` is always forced to `'passenger'`)
- `POST /api/auth/login` — Login passenger or authority account & receive JWT
- `GET /api/auth/me` — Get authenticated user profile (JWT required)
- `PUT /api/auth/me` — Update authenticated user profile (JWT required)

### Trusted Contacts (`/api/contacts`, JWT required)
- `GET /api/contacts` — List current user's trusted contacts
- `POST /api/contacts` — Add trusted contact
- `PUT /api/contacts/:id` — Update owned contact
- `DELETE /api/contacts/:id` — Delete owned contact

### Journey & GPS Tracking (`/api/trips`, JWT required)
- `POST /api/trips` — Create new monitored journey
- `GET /api/trips` — Get current user's journeys
- `GET /api/trips/:id` — Get journey details (owner or authority)
- `POST /api/trips/:id/location` — Push GPS update (computes 6 ML features, geofence, and ML prediction)
- `POST /api/trips/:id/end` — Mark journey as completed (owner or authority)

### SOS & Emergency (`/api/sos`, `/api/emergency`)
- `POST /api/sos` — Trigger discreet/shake/voice SOS (JWT required)
- `GET /api/sos/:id` — Get SOS event details (owner or authority)
- `PUT /api/sos/:id/resolve` — Resolve SOS event (owner or authority)
- `GET /api/emergency/nearby-safe-locations` — Search nearby police stations, hospitals, and emergency services
- `POST /api/emergency/start` — Start emergency session (JWT required)
- `POST /api/emergency/location` — Update live emergency GPS coordinates (owner or authority)
- `GET /api/emergency/active/all` — List all active emergency sessions (`authority` role required)
- `GET /api/emergency/:id` — Get emergency session details (owner or authority)
- `POST /api/emergency/resolve` — Resolve active emergency session (owner or authority)

### Incidents, Routing, ML & Safe Guidance
- `GET /api/incidents` — Current user's incident history (JWT required)
- `GET /api/incidents/:id` — Incident details (owner or authority)
- `PUT /api/incidents/:id` — Update incident status/metadata (owner or authority)
- `GET /api/safe-locations` — Nearby verified safe locations with walking ETA
- `POST /api/routes` — Calculate driving road route (Google Maps Directions if configured, otherwise OSRM)
- `POST /api/anomaly/check` — Evaluate telemetry anomaly risk score (JWT required)

### Authority Dashboard (`/api/dashboard`, `authority` role required)
- `GET /api/dashboard` — Overview metrics & active journeys
- `GET /api/dashboard/journeys` — Active monitored journeys
- `GET /api/dashboard/alerts` — Active emergency alerts
- `GET /api/dashboard/incidents` — Incident audit records

## Setup & Commands

1. **Install Dependencies**:
```bash
npm install
```

2. **Configure Environment**:
Copy `.env.example` to `.env` and set `MONGODB_URI`, a strong `JWT_SECRET` (at least 32 characters), `CORS_ALLOWED_ORIGINS`, and `ML_SERVICE_URL`.

3. **Provision an Authority Account** (CLI only; never public HTTP):
```bash
npm run provision:authority
```

4. **Development Server**:
```bash
npm run dev
```

5. **Production Build & Start**:
```bash
npm run build
npm start
```
