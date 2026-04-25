# Operations Guide

## Service Commands

- Backend dev: `npm run dev`
- Frontend: served statically by backend from `web/`
- Production backend service: systemd unit `panel.service`
- Bedrock runtime service: systemd unit `bedrock.service`

## First-Run Checklist

1. Set env secrets.
2. Launch backend and frontend.
3. Login with default admin credentials.
4. Update profile password and set admin email.
5. Connect Google Drive.
6. Set backup destination folder.
7. Trigger a manual backup.
8. Configure subdomain and SSL.

## Disaster Recovery

1. Reinstall stack on new VPS.
2. Restore `.env` and `data/` directory.
3. Verify Bedrock world files.
4. Reconnect Drive if OAuth token expired.
