/**
 * Configuration loader
 */
require('dotenv').config();
const path = require('path');
const fs = require('fs');

let googleCredentials = {};
const credentialsPath = path.join(__dirname, '../../credentials.json');
const attachedCredentialsPath = path.join(__dirname, '../../../attached_assets/roblox-bot-481421-13454f2a4f9e_1765922071797.json');

if (fs.existsSync(credentialsPath)) {
  googleCredentials = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
} else if (fs.existsSync(attachedCredentialsPath)) {
  googleCredentials = JSON.parse(fs.readFileSync(attachedCredentialsPath, 'utf8'));
}

const config = {
  // Roblox Configuration
  roblox: {
    cookie: process.env.ROBLOX_COOKIE || ''
  },

  // Google Sheets Configuration
  googleSheets: {
    spreadsheetId: process.env.GOOGLE_SHEETS_ID || '1DR9RGtpvzjJQ1obHWTd9SnSAAlnpKE5JwIR8kBkmFho',
    serviceAccountEmail: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || googleCredentials.client_email || '',
    privateKey: process.env.GOOGLE_PRIVATE_KEY ? process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n') : (googleCredentials.private_key || '')
  },

  // Scraping Configuration
  scraping: {
    intervalMinutes: parseInt(process.env.SCRAPE_INTERVAL_MINUTES) || 5,
    maxRetries: parseInt(process.env.MAX_RETRIES) || 3,
    retryDelayMs: parseInt(process.env.RETRY_DELAY_MS) || 2000,
    requestTimeoutMs: parseInt(process.env.REQUEST_TIMEOUT_MS) || 30000
  },

  // Rate Limiting Configuration
  rateLimit: {
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 10,
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 60000
  },

  // Logging Configuration
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    toFile: process.env.LOG_TO_FILE === 'true',
    toConsole: process.env.LOG_TO_CONSOLE !== 'false'
  },

  // Environment
  env: process.env.NODE_ENV || 'development'
};

module.exports = config;
