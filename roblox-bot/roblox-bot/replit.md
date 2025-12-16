# Roblox Front-Page Data Scraper & Analytics Bot

## Overview
A Node.js application that automatically scrapes all 15 Roblox Discover page categories, collects detailed game metrics, and exports data to Google Sheets with both current snapshots and historical logs.

## Project Structure
```
webapp/
├── src/
│   ├── api/
│   │   └── robloxApiClient.js       # Roblox API integration
│   ├── config/
│   │   ├── config.js                # Configuration loader
│   │   └── constants.js             # Constants and categories
│   ├── scrapers/
│   │   └── discoverPageScraper.js   # Puppeteer scraper
│   ├── services/
│   │   ├── googleSheetsService.js   # Google Sheets integration
│   │   ├── scrapingService.js       # Main orchestration
│   │   ├── schedulerService.js      # Scheduling logic
│   │   └── monitoringService.js     # Health monitoring
│   ├── utils/
│   │   ├── logger.js                # Winston logger
│   │   ├── rateLimiter.js           # Rate limiting
│   │   └── retry.js                 # Retry logic
│   └── index.js                     # Application entry point
└── package.json
```

## Required Secrets/Environment Variables
The following secrets need to be configured in Replit Secrets for the bot to work:

### Required
- `GOOGLE_SHEETS_ID` - Your Google Spreadsheet ID from the URL
- `GOOGLE_SERVICE_ACCOUNT_EMAIL` - Google service account email
- `GOOGLE_PRIVATE_KEY` - Google service account private key (from JSON key file)

### Optional
- `ROBLOX_COOKIE` - Roblox authentication cookie for enhanced features
- `SCRAPE_INTERVAL_MINUTES` - Minutes between scraping cycles (default: 5)
- `RUN_IMMEDIATELY` - Run scraping on startup (default: false)

## Google Sheets Setup
1. Create a Google Cloud Project with Sheets API enabled
2. Create a Service Account and download JSON credentials
3. Create a Google Sheet and share it with the service account email
4. Add the credentials as Replit Secrets

## Technical Notes
- Uses Puppeteer with system Chromium for web scraping
- Implements rate limiting and retry logic for API reliability
- Logs are output to console in Replit environment
- Scheduler runs automatically at configured intervals

## Current State
- Application is set up and ready to run
- Requires Google Sheets credentials to be configured as secrets
