# Roblox Front-Page Data Scraper & Analytics Bot

A comprehensive Node.js application that automatically scrapes all 15 Roblox Discover page categories, collects detailed game metrics, and exports data to Google Sheets with both current snapshots and historical logs.

## 🚀 Features

- **Complete Coverage**: Scrapes all 15 Roblox Discover categories
- **Comprehensive Metrics**: Tracks live players, total visits, ratings (likes/dislikes), favorites, creation date, game name, universe ID, and creator information
- **Dual Export System**: 
  - Current Data: Latest snapshot of all games
  - Historical Data: Time-series logs for trend analysis
- **Automated Scheduling**: Configurable interval-based execution (default: 5 minutes)
- **Robust Error Handling**: Retry logic, rate limiting, comprehensive logging
- **Production Ready**: Modular architecture, graceful shutdown, health monitoring

## 📋 Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Configuration](#configuration)
- [Google Sheets Setup](#google-sheets-setup)
- [Usage](#usage)
- [Architecture](#architecture)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

## 🔧 Prerequisites

- Node.js v16 or higher
- npm v7 or higher
- Google Cloud project with Sheets API enabled
- Google Service Account credentials
- Roblox account (optional, for enhanced features)

## 📦 Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd roblox-frontpage-scraper
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` file with your credentials (see [Configuration](#configuration))

## ⚙️ Configuration

### Environment Variables

Create a `.env` file in the root directory:

```env
# Roblox Configuration (Optional)
ROBLOX_COOKIE=

# Google Sheets Configuration (Required)
GOOGLE_SHEETS_ID=your_spreadsheet_id_here
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour_Private_Key_Here\n-----END PRIVATE KEY-----\n"

# Scraping Configuration
SCRAPE_INTERVAL_MINUTES=5
MAX_RETRIES=3
RETRY_DELAY_MS=2000
REQUEST_TIMEOUT_MS=30000

# Rate Limiting
RATE_LIMIT_MAX_REQUESTS=10
RATE_LIMIT_WINDOW_MS=60000

# Logging
LOG_LEVEL=info
LOG_TO_FILE=true
LOG_TO_CONSOLE=true

# Environment
NODE_ENV=production
RUN_IMMEDIATELY=true
```

### Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `SCRAPE_INTERVAL_MINUTES` | Minutes between scraping cycles | 5 |
| `MAX_RETRIES` | Maximum retry attempts for failed requests | 3 |
| `RETRY_DELAY_MS` | Base delay between retries (ms) | 2000 |
| `REQUEST_TIMEOUT_MS` | Request timeout (ms) | 30000 |
| `RATE_LIMIT_MAX_REQUESTS` | Max requests per time window | 10 |
| `RATE_LIMIT_WINDOW_MS` | Rate limit window (ms) | 60000 |
| `RUN_IMMEDIATELY` | Run scraping on startup | true |

## 📊 Google Sheets Setup

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable the Google Sheets API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Google Sheets API"
   - Click "Enable"

### 2. Create a Service Account

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "Service Account"
3. Fill in the service account details
4. Click "Create and Continue"
5. Skip optional steps and click "Done"

### 3. Generate Service Account Key

1. Click on the created service account
2. Go to "Keys" tab
3. Click "Add Key" > "Create new key"
4. Select "JSON" format
5. Download the key file

### 4. Configure Service Account in .env

Extract the following from the downloaded JSON file:

```json
{
  "client_email": "your-service-account@project.iam.gserviceaccount.com",
  "private_key": "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
}
```

Add to `.env`:
```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nYour_Private_Key_Here\n-----END PRIVATE KEY-----\n"
```

### 5. Create and Share Google Sheet

1. Create a new Google Sheet
2. Copy the Spreadsheet ID from the URL:
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_HERE/edit
   ```
3. Share the sheet with your service account email (from step 2)
   - Give "Editor" permissions
4. Add the Spreadsheet ID to `.env`:
   ```env
   GOOGLE_SHEETS_ID=your_spreadsheet_id_here
   ```

### Sheet Structure

The application automatically creates three sheets:

**1. Current Data** - Latest snapshot
- Timestamp, Category, Rank, Game Name, Universe ID, Place ID
- Creator Name, Creator ID, Live Players, Total Visits
- Likes, Dislikes, Favorites, Created Date, Updated Date, Rating %

**2. Historical Data** - Time-series logs
- Timestamp, Category, Rank, Game Name, Universe ID, Place ID
- Live Players, Total Visits, Likes, Dislikes, Favorites, Rating %

**3. Metadata** - Run statistics
- Timestamp, Total Games Scraped, Categories Scraped
- Duration, Status, Errors

## 🎯 Usage

### Start the Bot

```bash
npm start
```

### Development Mode

```bash
npm run dev
```

### Manual Run (One-time)

```bash
NODE_ENV=production node src/index.js
```

### Expected Output

```
================================================================================
Roblox Front-Page Data Scraper & Analytics Bot
================================================================================
[INFO]: Google Sheets API initialized successfully
[INFO]: Sheets initialized successfully
[INFO]: Scraping service initialized successfully
[INFO]: Starting scheduler with interval: 5 minutes
[INFO]: Scheduler started successfully
[INFO]: Application started successfully
[INFO]: Scheduler: ENABLED
[INFO]: Interval: 5 minutes
[INFO]: Next run: 2024-01-15T10:35:00.000Z
================================================================================
Bot is now running. Press Ctrl+C to stop.
```

## 🏗️ Architecture

### Project Structure

```
roblox-frontpage-scraper/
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
│   │   └── schedulerService.js      # Scheduling logic
│   ├── utils/
│   │   ├── logger.js                # Winston logger
│   │   ├── rateLimiter.js           # Rate limiting
│   │   └── retry.js                 # Retry logic
│   └── index.js                     # Application entry point
├── logs/                            # Log files
├── data/                            # Temporary data storage
├── .env                             # Environment variables
├── .env.example                     # Example environment file
├── .gitignore                       # Git ignore rules
├── package.json                     # Dependencies
└── README.md                        # Documentation
```

### Components

#### 1. DiscoverPageScraper
- Uses Puppeteer to scrape Roblox discover pages
- Extracts game names, place IDs, player counts
- Handles all 15 discover categories

#### 2. RobloxApiClient
- Interacts with Roblox public APIs
- Fetches detailed game metrics
- Implements rate limiting and retries

#### 3. GoogleSheetsService
- Manages Google Sheets API authentication
- Creates and formats sheets automatically
- Handles data writing and updating

#### 4. ScrapingService
- Orchestrates the complete scraping workflow
- Combines scraper and API data
- Exports to Google Sheets

#### 5. SchedulerService
- Manages automated execution
- Configurable intervals
- Manual trigger support

### Data Flow

```
1. DiscoverPageScraper
   ↓ (Scrapes 15 categories)
2. Basic game data (name, placeId, playing)
   ↓
3. RobloxApiClient
   ↓ (Enriches with API data)
4. Complete game data (visits, votes, favorites, creator)
   ↓
5. GoogleSheetsService
   ↓ (Exports data)
6. Google Sheets (Current + Historical)
```

## 🚀 Deployment

### Option 1: VPS/Dedicated Server

1. **Install Node.js**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

2. **Clone and setup**
```bash
git clone <repository-url>
cd roblox-frontpage-scraper
npm install
cp .env.example .env
# Edit .env with your credentials
```

3. **Run with PM2 (recommended)**
```bash
npm install -g pm2
pm2 start src/index.js --name roblox-scraper
pm2 save
pm2 startup
```

4. **Monitor**
```bash
pm2 status
pm2 logs roblox-scraper
```

### Option 2: Docker

1. **Create Dockerfile**
```dockerfile
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .

CMD ["node", "src/index.js"]
```

2. **Build and run**
```bash
docker build -t roblox-scraper .
docker run -d --name roblox-scraper --env-file .env roblox-scraper
```

### Option 3: Cloud Platforms

#### Heroku
```bash
heroku create roblox-scraper
heroku config:set $(cat .env | xargs)
git push heroku main
```

#### AWS EC2, Google Cloud Compute, Azure VM
- Follow VPS deployment steps
- Configure security groups/firewall
- Set up monitoring and alerts

## 🔍 Monitoring & Logs

### View Logs

Logs are stored in the `logs/` directory:

- `combined.log` - All logs
- `error.log` - Error logs only

```bash
# Tail all logs
tail -f logs/combined.log

# Tail error logs
tail -f logs/error.log

# View with PM2
pm2 logs roblox-scraper
```

### Health Checks

Check scheduler status programmatically or via logs:

```javascript
const status = schedulerService.getStatus();
console.log(status);
```

## 🐛 Troubleshooting

### Common Issues

#### 1. Google Sheets Authentication Failed

**Error**: `Failed to initialize Google Sheets API`

**Solution**:
- Verify service account email and private key in `.env`
- Ensure the Google Sheet is shared with the service account email
- Check that Google Sheets API is enabled in your Google Cloud project

#### 2. No Games Scraped

**Error**: `No games scraped from discover pages`

**Solution**:
- Check Roblox website structure hasn't changed
- Verify network connectivity
- Increase `WAIT_TIME` in constants.js
- Check logs for specific selector errors

#### 3. Rate Limiting

**Error**: `429 Too Many Requests`

**Solution**:
- Increase `RATE_LIMIT_WINDOW_MS` in `.env`
- Decrease `RATE_LIMIT_MAX_REQUESTS`
- Add delays between category scraping

#### 4. Puppeteer Issues

**Error**: `Failed to launch browser`

**Solution**:
```bash
# Install dependencies (Ubuntu/Debian)
sudo apt-get install -y gconf-service libasound2 libatk1.0-0 libc6 libcairo2 \
  libcups2 libdbus-1-3 libexpat1 libfontconfig1 libgcc1 libgconf-2-4 \
  libgdk-pixbuf2.0-0 libglib2.0-0 libgtk-3-0 libnspr4 libpango-1.0-0 \
  libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 \
  libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxrandr2 libxrender1 \
  libxss1 libxtst6 ca-certificates fonts-liberation libappindicator1 \
  libnss3 lsb-release xdg-utils wget
```

### Debug Mode

Enable detailed logging:

```env
LOG_LEVEL=debug
LOG_TO_CONSOLE=true
```

## 📝 Roblox Discover Categories

The bot scrapes all 15 official Roblox discover categories:

1. Popular
2. Top Earning
3. Top Rated
4. Featured
5. Popular Worldwide
6. Recommended
7. Up and Coming
8. People Love
9. Roleplay
10. Adventure
11. Fighting
12. Building
13. Horror
14. Sci-Fi
15. Sports

## 🔐 Security Notes

- Never commit `.env` file or credentials to version control
- Use environment variables for sensitive data
- Rotate service account keys periodically
- Limit service account permissions to only required scopes
- Monitor API usage and set up billing alerts

## 📄 License

ISC

## 🤝 Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## 📧 Support

For issues or questions:
1. Check the [Troubleshooting](#troubleshooting) section
2. Review logs in `logs/` directory
3. Open an issue on GitHub

---

**Built with ❤️ for the Roblox developer community**
