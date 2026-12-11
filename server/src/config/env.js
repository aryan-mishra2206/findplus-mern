import 'dotenv/config';

/**
 * All configuration comes from environment variables (see .env.example).
 * Secrets are never hard-coded in the source code.
 */
const required = ['MONGODB_URI', 'JWT_SECRET'];
const missing = required.filter((k) => !process.env[k]);

if (missing.length) {
  console.error(
    `\n[config] Missing required environment variable(s): ${missing.join(', ')}\n` +
      `         Copy server/.env.example to server/.env and fill in the values.\n`
  );
  process.exit(1);
}

if (process.env.JWT_SECRET.length < 16) {
  console.error('[config] JWT_SECRET is too short. Use at least 16 random characters.');
  process.exit(1);
}

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT) || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  authRateLimit: Number(process.env.AUTH_RATE_LIMIT) || 30,
};
