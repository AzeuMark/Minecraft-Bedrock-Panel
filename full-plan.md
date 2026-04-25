## Plan: Bedrock Control Panel (Aternos-Style, Self-Hosted)

This plan defines a full production-ready blueprint for a single-admin, self-hosted Minecraft Bedrock management platform on Ubuntu 24.04 VPS (2 vCPU, 4GB RAM, 80GB disk). The product target is a faster, cleaner, and more convenient alternative to generic hosting panels, focused on reliability, security, observability, and backup safety.

The implementation starts from a fully fresh workspace and rebuilds architecture from zero. The system uses Node.js backend, React frontend, WebSocket realtime channels, SQLite persistence for phase 1, and Google Drive cloud backups with an easy in-panel connect flow.

### Product Objectives

1. Provide complete Bedrock runtime control from browser:
- Show server IP, ports, Bedrock version, and current status.
- Execute START, RESTART, STOP operations safely.
- Provide command console for Minecraft command execution.

2. Provide reliable data protection and backup ergonomics:
- One-click Google Drive account connection from panel.
- Configurable destination folder input fields for backup target path.
- Manual backup now with optional note (max 50 chars).
- Automatic backup schedule options (daily, weekly, monthly; minimum daily support).
- Keep backups forever by default (no automatic deletion in v1).

3. Provide observability and diagnostics:
- Real-time host usage values every second: CPU, RAM, disk, network, process resources.
- Full server logs view (VPS-level/service logs), separate from Minecraft console view.
- Audit trail for high-risk admin actions.

4. Provide secure admin access and account management:
- Auth/login page required before all panel access.
- Password reset via 6-digit email code, expires in 15 minutes.
- Logout support.
- Profile section to manage username/password/profile picture.
- Profile image local storage with 3MB max limit.

5. Provide practical operations workflow:
- World file management: list, upload, download, replace, activate.
- Domain setup feature with Name.com DNS guidance plus auto Nginx + SSL provisioning.
- Delete server entirely action, preserving backups by default.

---

## Confirmed Decisions

1. Project reset:
- Current workspace files are disposable and will be replaced entirely.

2. Deployment profile:
- Single admin account only (phase 1).
- Ubuntu 24.04 LTS.
- Native Bedrock runtime (not Docker).
- Panel served on subdomain.

3. Technology:
- Frontend: React.
- Backend: Node.js + Express + WebSocket.
- DB: SQLite phase 1 with migration path later.

4. Security policy:
- Failed login policy: 5 attempts then 15-minute lockout.
- IP rate limiting enabled.
- Session duration: 7 days.
- Password reset via 6-digit code.

5. Backup policy:
- Keep forever by default.
- Manual note max: 50 chars.
- Upload target: Google Drive with simple connect UX and folder field.

6. Limits and storage:
- World upload limit: 5GB.
- Profile image limit: 3MB.
- Timezone: Asia/Manila.

---

## Feasibility Answers Included in Plan

1. Multiple Bedrock servers on one VPS:
- Yes, technically possible by separating ports and runtime directories/processes.
- Practical limit on 2 vCPU / 4GB RAM is usually one production server with optional light second/testing instance.
- For this version, implementation scope remains one managed server for stability and UX simplicity.

2. Is 80GB enough for database:
- Yes. Database footprint is small.
- 80GB is generally sufficient for DB + logs + worlds + backups in early stage, with monitoring.

---

## Scope Boundaries

### Included in v1

1. Single-admin secure panel.
2. Bedrock lifecycle controls.
3. Minecraft command console.
4. Full VPS/service logs page.
5. Realtime metrics (live only).
6. World manager CRUD-like operations.
7. Google Drive backups (manual + scheduled).
8. Domain + SSL setup workflow.
9. Profile management + logout + password reset.
10. Delete server action preserving cloud backups.

### Excluded in v1

1. Multi-user RBAC/permissions.
2. Billing, plans, tenant management.
3. Historical metrics charts/long-term analytics.
4. Automatic backup retention cleanup.
5. Multi-server orchestration UX.
6. Mobile-native app.

---

## Architecture Blueprint

### 1) Runtime Topology

1. Nginx reverse proxy receives HTTPS traffic.
2. Nginx forwards app requests to Node API process.
3. Node API serves REST endpoints and WebSocket channels.
4. Bedrock server runs as separate runtime process/service.
5. Node control module talks to Bedrock process manager and streams logs/events to UI.
6. SQLite stores auth, settings, job metadata, audit, and operational state.
7. Google Drive integration handles cloud backup upload/download metadata linkage.

### 2) Trust Boundaries

1. Browser is untrusted; all actions authenticated and validated server-side.
2. API layer is trust gate; never expose shell execution.
3. Bedrock process is isolated under dedicated non-root user.
4. Secrets only from env; never from frontend.
5. External integrations (email, Google APIs) isolated in service adapters.

### 3) Data Flow Domains

1. Auth domain:
- Login attempt -> policy checks -> session issue -> audit log.

2. Server control domain:
- Dashboard action -> command scheduler/state machine -> process action -> event stream to clients.

3. Console domain:
- User command -> command validator -> stdin dispatch -> output stream + persistence.

4. Logs domain:
- Journal/system log readers -> stream hub -> logs page filters.

5. Metrics domain:
- Host collectors sample every 1s -> websocket publish -> dashboard cards.

6. Backup domain:
- Trigger job -> world package -> checksum -> upload to Google Drive -> persist result.

7. World domain:
- File operation -> validation + preflight checks -> execute safely -> reflect in metadata.

8. Domain/SSL domain:
- Subdomain input -> DNS readiness check -> Nginx write -> cert issue -> health status.

9. Profile domain:
- Profile change request -> validate -> persist -> audit.

---

## Detailed Implementation Plan

### Phase 0: Fresh Workspace Reset

1. Remove existing project artifacts from current folder.
2. Recreate project skeleton with clear backend/frontend/infra/docs boundaries.
3. Add root README and onboarding files.

Dependencies: none.
Output: clean repository baseline.

### Phase 1: Environment and Provisioning Baseline

1. VPS prerequisites setup scripts:
- Node runtime install.
- Nginx install.
- Certbot install.
- system user creation for bedrock runtime.
- firewall rules for panel and bedrock ports.

2. Process management policy:
- Bedrock via systemd unit.
- Panel via PM2 or systemd service wrapper.

3. Directory conventions for runtime assets:
- world data directories.
- backups temp/staging directories.
- profile image directory.
- log directory.

Dependencies: phase 0.
Output: stable host baseline.

### Phase 2: Backend Core and Contracts

1. API skeleton and middleware chain.
2. Unified error handling and response format.
3. Env config parser with schema validation.
4. DB migration setup and repositories.
5. WebSocket auth and event channels.

Dependencies: phase 1.
Output: backend foundation.

### Phase 3: Authentication and Identity

1. Login API + lockout + rate limit.
2. Token/session lifecycle for 7-day duration.
3. Logout invalidation endpoint.
4. Forgot-password code generation and verify/reset endpoints.
5. Email adapter (free provider choice support) with templated code message.

Dependencies: phase 2.
Output: secure access baseline.

### Phase 4: Bedrock Process Control

1. Status probe endpoints.
2. START/STOP/RESTART actions with guarded transitions.
3. Runtime status cache and websocket push events.
4. Server metadata endpoint (ip/port/version).

Dependencies: phase 2, phase 3.
Output: core server operations.

### Phase 5: Minecraft Console and Command Channel

1. Command input endpoint.
2. Input validator/allowlist and anti-injection rules.
3. Stdin bridge to Bedrock process.
4. Realtime output streaming to UI.

Dependencies: phase 4.
Output: operational console.

### Phase 6: Full Logs Viewer (VPS + Service)

1. System/service log adapters.
2. Aggregated stream endpoint and socket channel.
3. Filtering by source/level/time in backend and frontend.

Dependencies: phase 2.
Output: full-stack diagnostics page.

### Phase 7: Realtime Metrics System

1. Collectors for CPU, RAM, disk, network, process resources.
2. 1-second sampling pipeline.
3. Websocket updates and dashboard widgets.

Dependencies: phase 2.
Output: live observability.

### Phase 8: World Manager

1. Worlds list + active world marker.
2. Download world package.
3. Upload world package up to 5GB.
4. Replace world with safety prechecks and rollback snapshot.
5. Activate selected world and restart-safe workflow.

Dependencies: phase 4.
Output: file-level world control.

### Phase 9: Google Drive Backup Integration

1. Simple in-panel account connect workflow.
2. Persist connected account tokens securely.
3. Destination folder input fields.
4. Manual backup now action with note (50-char cap).
5. Scheduled jobs daily/weekly/monthly.
6. Upload status tracking and error retry behavior.
7. Backup naming scheme with date + optional note.

Dependencies: phase 2, phase 4, phase 8.
Output: cloud backup system.

### Phase 10: Domain + SSL Management

1. Subdomain settings UI and API.
2. DNS instruction + readiness validation for Name.com-hosted domain.
3. Automatic Nginx config generation.
4. Automatic SSL issue and renewal status checks.

Dependencies: phase 1, phase 2.
Output: secure domain onboarding.

### Phase 11: Profile Management

1. Update username/password flows.
2. Profile picture upload validation (<=3MB, image types only).
3. Local storage policy and path resolver.

Dependencies: phase 3.
Output: account self-management.

### Phase 12: Destructive Server Delete Workflow

1. Delete server action with irreversible warning.
2. Remove runtime instance and world files.
3. Preserve backups by default.
4. Audit log record and final status response.

Dependencies: phase 4, phase 8, phase 9.
Output: cleanup control action.

### Phase 13: Frontend Experience and Page Structure

1. Build route-protected app shell.
2. Page-per-feature folder architecture.
3. Shared components/hooks for API and sockets.
4. UX polish for fast navigation and clear error states.

Dependencies: phase 3 plus each feature domain.
Output: maintainable and clear UI.

### Phase 14: Quality, Hardening, and Runbooks

1. Unit and integration tests for critical modules.
2. End-to-end smoke tests.
3. Security hardening checklist and verification.
4. Operator documentation and disaster recovery runbook.

Dependencies: all prior phases.
Output: deployment-ready platform.

---

## Parallel Work Strategy

1. Sequential blockers:
- Phases 0,1,2,3 are foundational and mostly sequential.

2. Parallelizable streams after foundation:
- Stream A: phases 4 and 5.
- Stream B: phases 6 and 7.
- Stream C: phases 8 and 9.
- Stream D: phases 10 and 11.

3. Final merge:
- Phase 12 depends on streams A/C.
- Phase 13 integrates all stream outputs.
- Phase 14 is final gate.

---

## File Tree (Target) and Purpose

Root
- package.json: root scripts and dependency orchestration.
- .env.example: required environment template.
- README.md: quickstart and deployment overview.
- docs/: architecture, flow diagrams, operator instructions.
- scripts/: setup, maintenance, migration, backup scripts.
- infra/: systemd/nginx/security infrastructure templates.
- backend/: API and realtime backend app.
- frontend/: React UI.
- data/: sqlite db, uploads, runtime data.

Backend detailed
- backend/src/server.ts: app startup and middleware wiring.
- backend/src/config/env.ts: env loading and schema validation.
- backend/src/config/constants.ts: app constants and policy defaults.
- backend/src/db/schema/: schema definitions.
- backend/src/db/migrations/: migration files.
- backend/src/db/repositories/: DB access layer.
- backend/src/modules/auth/: login/logout/reset modules.
- backend/src/modules/profile/: profile update + image uploads.
- backend/src/modules/bedrock/: process controls and status.
- backend/src/modules/console/: command bridge and stream handling.
- backend/src/modules/logs/: full logs aggregation and streaming.
- backend/src/modules/metrics/: collectors and publisher.
- backend/src/modules/worlds/: world file operations.
- backend/src/modules/backups/: scheduling, jobs, drive adapter.
- backend/src/modules/domain/: dns/nginx/ssl orchestration.
- backend/src/modules/settings/: delete server and critical settings.
- backend/src/security/: auth guards, validators, rate-limits, CSRF.
- backend/src/ws/: websocket auth and channel subscriptions.
- backend/src/utils/: helpers.

Frontend detailed
- frontend/src/main.tsx: bootstrapping.
- frontend/src/app/AppShell.tsx: global layout and nav.
- frontend/src/app/routes.tsx: route config and protection.
- frontend/src/shared/api/: API clients.
- frontend/src/shared/socket/: websocket client.
- frontend/src/shared/components/: reusable UI elements.
- frontend/src/pages/dashboard/: server status + controls.
- frontend/src/pages/console/: command input + live output.
- frontend/src/pages/logs/: full VPS/service logs page.
- frontend/src/pages/worlds/: world manager UI.
- frontend/src/pages/backups/: connect drive, schedule, jobs list.
- frontend/src/pages/domain/: domain + ssl setup/status.
- frontend/src/pages/metrics/: live system usage page.
- frontend/src/pages/profile/: account management page.
- frontend/src/pages/settings/: delete server controls.

Infra detailed
- infra/systemd/bedrock.service: bedrock lifecycle service.
- infra/systemd/panel.service: panel runtime service.
- infra/nginx/panel.conf.template: proxy/tls routing template.
- infra/security/ufw.sh: firewall bootstrap script.
- infra/security/hardening.md: ops hardening checks.

Data runtime
- data/sqlite/app.db: SQLite database file.
- data/profile/: profile image storage directory.
- data/worlds/: server world data path or mount target.
- data/backups/tmp/: temporary archive build path.
- data/logs/: app-managed log output.

---

## Functional Specs by Feature

### A) Dashboard

Displays:
1. Server IP.
2. Port values.
3. Bedrock version.
4. Current status badge (offline, starting, online, restarting, stopping).
5. Action buttons: START, RESTART, STOP.

Rules:
1. Disable invalid actions while transition in progress.
2. Show last action result toast.
3. Push status updates in real time.

### B) Backup System

Capabilities:
1. Connect Google account from panel.
2. Set backup destination folder input.
3. Manual backup now with note.
4. Scheduled backups daily/weekly/monthly.
5. Show backup history and status.

Rules:
1. Manual note max 50 chars.
2. Names formatted with date plus note.
3. Keep forever policy.

### C) Minecraft Console

Capabilities:
1. Live output stream.
2. Command input box.
3. Command send action and response rendering.

Rules:
1. Validate command payload.
2. Prevent shell injection vectors.
3. Keep activity in audit trail.

### D) Full Logs

Capabilities:
1. View full VPS/service logs.
2. Source-level filters.
3. Search and time window selection.

Rules:
1. Keep separate from minecraft command console stream.
2. Preserve source metadata tags.

### E) World Files

Capabilities:
1. List worlds.
2. Download world.
3. Upload new world archive.
4. Replace existing world.
5. Activate chosen world.

Rules:
1. Upload max 5GB.
2. Validate file type and integrity.
3. Create rollback point before replace.

### F) Domain Management

Capabilities:
1. Enter subdomain config.
2. Validate DNS readiness.
3. Provision Nginx and SSL.
4. Show certificate and renew status.

### G) Resource Usage

Capabilities:
1. Live CPU/RAM/disk/network values every second.
2. Process-level values for panel and bedrock.

Rules:
1. v1 is live-only; no historical charts required.

### H) Auth and Access

Capabilities:
1. Login gate before app access.
2. Forgot password code flow.
3. Logout.

Rules:
1. 5 attempts lock 15 minutes.
2. IP rate limiting.
3. Session 7 days.

### I) Profile Management

Capabilities:
1. Change username.
2. Change password.
3. Upload profile picture.

Rules:
1. Store image locally in managed profile path.
2. Limit size to 3MB.
3. Restrict MIME types.

### J) Delete Server

Capabilities:
1. Delete server instance with warning.
2. Preserve backups by default.

Rules:
1. Must require explicit confirmation.
2. Must write audit trail.

---

## Security Model (Required)

1. Authentication security:
- bcrypt password hashing with strong cost factor.
- token rotation and secure cookie flags.

2. Transport security:
- HTTPS required in production.
- strict security headers.

3. Abuse protection:
- login lockouts.
- global and route-specific rate limits.

4. Input safety:
- schema validation for all request bodies.
- strict command sanitization.

5. File safety:
- extension and MIME validation.
- size limits.
- safe path handling to prevent traversal.

6. Process safety:
- bedrock under non-root user.
- no generic shell execution endpoints.

7. Secret safety:
- all secrets from env.
- no secret logging.

8. Auditability:
- high-risk actions recorded with actor, time, action type, result.

---

## Data Model (Phase 1)

Tables/entities (logical):
1. admin_users
2. auth_sessions
3. password_reset_codes
4. auth_attempts
5. server_instances
6. server_runtime_state
7. world_entries
8. backup_jobs
9. backup_artifacts
10. drive_connections
11. domain_settings
12. ssl_cert_status
13. profile_assets
14. audit_logs
15. app_settings

---

## API Surface (Conceptual)

1. Auth:
- POST /auth/login
- POST /auth/logout
- POST /auth/forgot
- POST /auth/reset

2. Server:
- GET /server/status
- GET /server/meta
- POST /server/start
- POST /server/restart
- POST /server/stop
- DELETE /server

3. Console:
- POST /console/command
- WS channel: console output stream

4. Logs:
- GET /logs/sources
- WS channel: full logs stream

5. Metrics:
- WS channel: metrics stream

6. Worlds:
- GET /worlds
- POST /worlds/upload
- POST /worlds/replace
- POST /worlds/activate
- GET /worlds/download/:id

7. Backups:
- POST /backups/connect-drive
- PATCH /backups/destination
- POST /backups/manual
- PATCH /backups/schedule
- GET /backups/history

8. Domain:
- PATCH /domain/config
- POST /domain/validate-dns
- POST /domain/provision-ssl
- GET /domain/status

9. Profile:
- GET /profile
- PATCH /profile
- POST /profile/avatar

---

## Realtime Channels (Conceptual)

1. status channel: server lifecycle state updates.
2. console channel: Minecraft output stream.
3. logs channel: VPS/service log stream.
4. metrics channel: 1-second system usage payloads.
5. jobs channel: backup and long task progress events.

---

## Operations and Deployment Plan

1. Prepare VPS runtime and firewall.
2. Deploy backend and frontend builds.
3. Configure env secrets.
4. Apply DB migrations.
5. Configure Nginx reverse proxy.
6. Issue SSL certificate.
7. Start services and verify health checks.
8. Complete first login bootstrap flow.
9. Connect Google Drive account.
10. Configure backup destination and schedule.
11. Test manual backup and restore path.

---

## .env Specification (Required Variables)

Core:
1. NODE_ENV
2. APP_PORT
3. APP_BASE_URL
4. TZ=Asia/Manila

Auth/Security:
1. JWT_ACCESS_SECRET
2. JWT_REFRESH_SECRET
3. COOKIE_SECRET
4. BCRYPT_COST
5. LOGIN_LOCK_MAX_ATTEMPTS=5
6. LOGIN_LOCK_MINUTES=15
7. RATE_LIMIT_WINDOW_MS
8. RATE_LIMIT_MAX
9. SESSION_DAYS=7
10. CSRF_SECRET

Database:
1. DB_PROVIDER=sqlite
2. SQLITE_PATH

Bedrock:
1. BEDROCK_ROOT
2. BEDROCK_EXECUTABLE
3. BEDROCK_IP
4. BEDROCK_PORT
5. BEDROCK_PORT_V6
6. BEDROCK_VERSION_SOURCE

Uploads/Files:
1. PROFILE_PIC_DIR
2. PROFILE_PIC_MAX_MB=3
3. WORLD_UPLOAD_MAX_GB=5
4. WORLD_ROOT_DIR
5. TEMP_WORK_DIR
6. LOG_DIR

Google Drive:
1. GDRIVE_CLIENT_ID
2. GDRIVE_CLIENT_SECRET
3. GDRIVE_REDIRECT_URI
4. GDRIVE_DEFAULT_FOLDER_ID
5. BACKUP_MIN_SCHEDULE=daily
6. BACKUP_RETENTION_MODE=keep_forever
7. BACKUP_MANUAL_NOTE_MAX=50

Email:
1. EMAIL_PROVIDER
2. EMAIL_API_KEY
3. EMAIL_FROM
4. RESET_CODE_LENGTH=6
5. RESET_CODE_EXPIRE_MINUTES=15

Domain/SSL:
1. DOMAIN_PROVIDER=namecom
2. PANEL_SUBDOMAIN
3. NGINX_SITES_PATH
4. LETSENCRYPT_EMAIL

Observability:
1. METRICS_PUSH_INTERVAL_MS=1000
2. LOG_LEVEL

---

## Non-Functional Requirements

1. Reliability:
- crash recovery for panel and bedrock processes.

2. Performance:
- UI updates remain responsive at 1-second telemetry cadence.

3. Security:
- no unauthenticated sensitive endpoints.

4. Maintainability:
- feature-isolated foldering and clear module ownership.

5. Operability:
- actionable logs and runbooks.

---

## Verification Strategy

### Functional verification

1. Auth:
- valid login success.
- invalid login lockout behavior.
- forgot/reset code lifecycle.
- logout session invalidation.

2. Dashboard controls:
- start, restart, stop transitions and outcomes.

3. Console:
- accepted command executes.
- rejected malicious input blocked.

4. Logs:
- minecraft console stream and full logs stream both active and distinct.

5. Metrics:
- values refresh every second and match host observables.

6. Worlds:
- upload/download/replace/activate with size and integrity checks.

7. Backups:
- manual backup with note uploaded to configured folder.
- scheduled backup triggers correctly by timezone.

8. Domain:
- DNS readiness detection and SSL successful issuance.

9. Profile:
- image upload with 3MB enforcement.

10. Delete server:
- runtime removed, backups retained.

### Security verification

1. Rate-limiting and lockouts tested.
2. CSRF checks enforced on state-changing routes.
3. Command injection attempts blocked.
4. Path traversal attempts blocked.
5. Secrets absent from logs.

### Operational verification

1. Service restart resilience.
2. Backup restore drill.
3. Disk pressure warning behavior.

---

## Risks and Mitigations

1. Risk: Bedrock runtime instability on host updates.
- Mitigation: pinned runtime path, tested restart policies.

2. Risk: backup job contention during heavy gameplay.
- Mitigation: scheduled off-peak jobs and async processing.

3. Risk: log growth consuming disk.
- Mitigation: log rotation and disk usage alerts.

4. Risk: OAuth token expiry disrupting backups.
- Mitigation: refresh handling and reconnect prompt.

5. Risk: accidental destructive world operations.
- Mitigation: confirmation gates + rollback snapshots.

---

## Rollout Plan

1. Milestone 1: secure auth + dashboard controls.
2. Milestone 2: console/logs/metrics realtime.
3. Milestone 3: worlds + backups + drive connect.
4. Milestone 4: domain + ssl + profile + delete server.
5. Milestone 5: hardening, tests, documentation.

Each milestone must pass defined verification before promotion.

---

## Final Notes for Handoff

1. This document is the authoritative implementation blueprint.
2. Any requirement changes should update this plan before code changes.
3. Start implementation only after explicit approval to execute this plan.
