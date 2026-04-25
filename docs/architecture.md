# Architecture Summary

## Components

- React SPA frontend with page-per-feature structure.
- Express API backend with modules: auth, bedrock, console, logs, metrics, worlds, backups, domain, profile, settings.
- SQLite persistence for users, backup jobs, settings, audit logs.
- WebSocket server for status/console/metrics realtime streams.
- Google Drive OAuth integration for cloud backups.

## Security

- httpOnly cookie auth tokens.
- login lockouts and rate limiting.
- command validation before writing to Bedrock stdin.
- restricted avatar MIME and size.
- audit logging for privileged actions.
