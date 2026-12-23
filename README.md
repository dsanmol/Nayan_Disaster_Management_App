# Nayan Disaster Management System

Nayan is a browser-based disaster response coordination application for the Bhopal district demo scenario. A FastAPI service serves the UI and JSON API; SQLite is the default local database and PostgreSQL with PostGIS is supported for deployment.

## Run locally on Windows

From this `outputs` folder:

```powershell
python -m venv backend/.venv
backend/.venv/Scripts/python.exe -m pip install -r backend/requirements.txt
$env:NAYAN_JWT_SECRET = 'replace-this-with-a-long-random-local-secret'
backend/.venv/Scripts/python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000
```

Open http://127.0.0.1:8000. The first run creates and seeds the database at `backend/nayan.db`. API documentation is at http://127.0.0.1:8000/docs. On macOS/Linux use `backend/.venv/bin/python` for the venv executable.

## Local demo accounts

These shared accounts are seeded only when `NAYAN_DEMO_MODE=true` (the default for local development). They are disabled in the Render deployment.

- Admin: `admin@nayan.demo` / `AdminDemo123`
- Responder: `responder@nayan.demo` / `Responder123`
- Citizen: `citizen@nayan.demo` / `CitizenDemo123`

New public registrations receive the Citizen role. Change demo passwords and set a unique `NAYAN_JWT_SECRET` before exposing any instance publicly.

## Add responders and coordinate missions

1. Sign in as an administrator and open **Responders**. Enter the responder's full name, unique email and a password of 10–128 characters. Select **Add responder**. The roster lists names and emails. Share the password privately with the responder.
2. The responder selects **Responder** on the sign-in screen. Both profile badges show **RS** for responders, **AD** for administrators and the first and last initials for citizens. A single name uses its first two letters.
3. **Missions → All incidents** shows every report to staff. Search by ID, type, location or unit. To start a response, select **Respond** (or **Assign unit** for admins), choose an available unit and confirm. A responder who assigns a unit joins that mission.
4. To help an existing team, select **Join mission**. This keeps the current unit and progress. Use **My active missions** to find your responses. Staff can see who joined. Citizens see active units and progress without staff names or controls. Closed incidents remain visible to staff in Mission Control.

## Included workflows

- Citizen registration/login, incident intake with permission-based device coordinates (or manually entered coordinates), optional photo uploads, incident status view, public alerts, and shelters.
- Role-selected sign-in for citizens, responders, and administrators; the server checks the selected role against the authenticated account.
- Responders choose and assign available units to unassigned reports, progress missions through field stages, and view route previews. Each mission stage updates the linked incident status automatically.
- Admin command dashboard, incident priority queue, resource/shelter/alert management, assignments, and analytics.
- Staff Incident Intelligence panel: local TF-IDF + Logistic Regression category suggestions, TF-IDF similarity for nearby duplicate candidates, and unit rankings based on availability, capability, and straight-line distance.
- Transparent rule-based severity scoring, WebSocket updates, CSV export, and an OpenStreetMap view.
- SQLite for local setup. PostgreSQL deployments automatically enable PostGIS and maintain indexed point geometry for incidents, resources, and shelters.

Incident classification, severity, duplicate and resource results are decision-support suggestions and require human review. The classifier is trained on a small set of curated prototype examples included in `backend/app/ml.py`; it has not been validated for emergency operations and must not be used as a substitute for dispatcher judgment. Model confidence is not a calibrated probability. Without a configured `NAYAN_ROUTING_URL`, routes are straight-line estimates. To use a private OSRM service, set that URL on the API server. Browser map tiles are provided by OpenStreetMap; review their usage policy before high-volume or operational use.

## Docker with PostGIS

Set `NAYAN_JWT_SECRET` in your shell, then run:

```powershell
docker compose up --build
```

The compose stack starts the web app and a PostGIS database with a persistent Docker volume.

## Render demo deployment

`render.yaml` defines a free web service and free managed PostgreSQL database. Push this `outputs` directory to a Git provider repository and create a Render Blueprint from it. Render generates a private JWT secret and initial admin password; sign in as `admin@nayan.demo` and read the generated password from the service environment settings. The shared demo passwords listed above are disabled on Render. Free Render Postgres expires after 30 days, so this blueprint is for a temporary demo only; select a durable paid database for ongoing use. Render free web services can sleep and do not include persistent local disk storage, so uploaded photos are temporary. Configure object storage before relying on image retention.

## Production work still required

This is a student/demo project, not an emergency-service system. Before real operational use, perform security review and load testing; set up durable backup and image storage, account verification and password reset, incident access rules for citizen privacy, staff-to-resource identity mapping, audited human-approved workflows, validated emergency algorithms and GIS data, observability, and a documented recovery plan. Verify map-tile and routing service agreements for the expected traffic and data sensitivity. Do not use its recommendations as autonomous dispatch decisions.
