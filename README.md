# Bedrock Control Panel

Self-hosted Minecraft Bedrock control panel with auth, server lifecycle control, console, full logs, world manager, Google Drive backups, domain tools, realtime metrics, and profile management.

## Quick Start

1. Copy `.env.example` to `.env` and fill secrets.
2. Install dependencies:
   - `npm.cmd install`
3. Start app:
   - `npm run dev`
4. Open `http://localhost:4000`

## Default Login (first run)

- Username: `admin`
- Password: `ChangeMe123!`
- Change this immediately in Profile.

## Feature Coverage

- Auth/login, forgot password code, logout.
- Dashboard with IP, ports, version, START/RESTART/STOP.
- Minecraft console command execution.
- Full logs page.
- World upload/list/activate.
- Google Drive backup connect/manual/schedule/history.
- Domain and SSL workflow (auto mode gated by env).
- Realtime CPU/RAM metrics stream every second.
- Profile update and avatar upload (3MB cap).
- Delete server runtime while preserving backups.

## Notes

- Bedrock binary path is configured by `BEDROCK_ROOT` and `BEDROCK_EXECUTABLE`.
- For production TLS provisioning, set `ENABLE_SYSTEM_MUTATIONS=true` on Ubuntu host.
- Multiple Bedrock servers are possible in future by adding server-instance abstraction and per-instance port mapping.
- Frontend is served as static files from `web/` by backend. No Vite/esbuild build step is required.

## Windows Install Troubleshooting

If you see an `EFTYPE` failure for `esbuild.exe` while running install on Windows:

This project now avoids Vite/esbuild, so this issue should no longer block setup.

If you still have stale old artifacts:

1. Remove old install artifacts:
- `Remove-Item -Recurse -Force node_modules,frontend\node_modules -ErrorAction SilentlyContinue`
- `Remove-Item -Force package-lock.json,frontend\package-lock.json -ErrorAction SilentlyContinue`
2. Clear npm cache:
- `npm.cmd cache clean --force`
3. Reinstall:
- `npm.cmd install`
2. Remove old install artifacts:
   - `Remove-Item -Recurse -Force node_modules,frontend\node_modules -ErrorAction SilentlyContinue`
   - `Remove-Item -Force package-lock.json,frontend\package-lock.json -ErrorAction SilentlyContinue`
3. Clear npm cache:
   - `npm.cmd cache clean --force`
4. Reinstall:
   - `npm.cmd install`
5. If it still fails, temporarily disable antivirus real-time scanning for the project folder and retry install.
