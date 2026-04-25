const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '..', '.env') });

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  appPort: Number(process.env.APP_PORT || 4000),
  appBaseUrl: process.env.APP_BASE_URL || 'http://localhost:4000',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret',
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret',
  cookieSecret: process.env.COOKIE_SECRET || 'dev_cookie_secret',
  sessionDays: Number(process.env.SESSION_DAYS || 7),
  bcryptCost: Number(process.env.BCRYPT_COST || 12),
  loginLockMaxAttempts: Number(process.env.LOGIN_LOCK_MAX_ATTEMPTS || 5),
  loginLockMinutes: Number(process.env.LOGIN_LOCK_MINUTES || 15),
  dbPath: process.env.SQLITE_PATH || path.resolve(process.cwd(), '..', 'data', 'sqlite', 'app.db'),
  profilePicDir: process.env.PROFILE_PIC_DIR || path.resolve(process.cwd(), '..', 'data', 'profile'),
  profilePicMaxMb: Number(process.env.PROFILE_PIC_MAX_MB || 3),
  worldUploadMaxGb: Number(process.env.WORLD_UPLOAD_MAX_GB || 5),
  worldRootDir: process.env.WORLD_ROOT_DIR || path.resolve(process.cwd(), '..', 'data', 'worlds'),
  tempWorkDir: process.env.TEMP_WORK_DIR || path.resolve(process.cwd(), '..', 'data', 'backups', 'tmp'),
  logDir: process.env.LOG_DIR || path.resolve(process.cwd(), '..', 'data', 'logs'),
  backupManualNoteMax: Number(process.env.BACKUP_MANUAL_NOTE_MAX || 50),
  backupMinSchedule: process.env.BACKUP_MIN_SCHEDULE || 'daily',
  backupRetentionMode: process.env.BACKUP_RETENTION_MODE || 'keep_forever',
  backupTimezone: process.env.BACKUP_TZ || 'Asia/Manila',
  metricsPushIntervalMs: Number(process.env.METRICS_PUSH_INTERVAL_MS || 1000),
  bedrockRoot: process.env.BEDROCK_ROOT || path.resolve(process.cwd(), '..', 'data', 'worlds'),
  bedrockExecutable: process.env.BEDROCK_EXECUTABLE || 'bedrock_server',
  bedrockIp: process.env.BEDROCK_IP || '127.0.0.1',
  bedrockPort: Number(process.env.BEDROCK_PORT || 19132),
  bedrockPortV6: Number(process.env.BEDROCK_PORT_V6 || 19133),
  bedrockVersionSource: process.env.BEDROCK_VERSION_SOURCE || 'unknown',
  domainProvider: process.env.DOMAIN_PROVIDER || 'namecom',
  panelSubdomain: process.env.PANEL_SUBDOMAIN || '',
  nginxSitesPath: process.env.NGINX_SITES_PATH || '/etc/nginx/sites-available',
  letsencryptEmail: process.env.LETSENCRYPT_EMAIL || '',
  enableSystemMutations: process.env.ENABLE_SYSTEM_MUTATIONS === 'true',
  emailProvider: process.env.EMAIL_PROVIDER || 'smtp',
  emailApiKey: process.env.EMAIL_API_KEY || '',
  emailFrom: process.env.EMAIL_FROM || '',
  smtpHost: process.env.SMTP_HOST || '',
  smtpPort: Number(process.env.SMTP_PORT || 587),
  smtpUser: process.env.SMTP_USER || '',
  smtpPass: process.env.SMTP_PASS || '',
  resetCodeLength: Number(process.env.RESET_CODE_LENGTH || 6),
  resetCodeExpireMinutes: Number(process.env.RESET_CODE_EXPIRE_MINUTES || 15),
  gdriveClientId: process.env.GDRIVE_CLIENT_ID || '',
  gdriveClientSecret: process.env.GDRIVE_CLIENT_SECRET || '',
  gdriveRedirectUri: process.env.GDRIVE_REDIRECT_URI || '',
  gdriveDefaultFolderId: process.env.GDRIVE_DEFAULT_FOLDER_ID || ''
};

[env.profilePicDir, env.worldRootDir, env.tempWorkDir, env.logDir, path.dirname(env.dbPath)].forEach((dir) => {
  fs.mkdirSync(dir, { recursive: true });
});

module.exports = env;
