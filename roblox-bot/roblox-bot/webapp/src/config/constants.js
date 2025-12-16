/**
 * Constants for Roblox Front-Page Data Scraper
 */

// Roblox Discover Page Categories (All 15 categories)
const DISCOVER_CATEGORIES = [
  { id: 1, name: 'Popular', sortToken: 'Popular' },
  { id: 2, name: 'Top Earning', sortToken: 'TopEarning' },
  { id: 3, name: 'Top Rated', sortToken: 'TopRated' },
  { id: 4, name: 'Featured', sortToken: 'Featured' },
  { id: 5, name: 'Popular Worldwide', sortToken: 'PopularWorldwide' },
  { id: 6, name: 'Recommended', sortToken: 'Recommended' },
  { id: 7, name: 'Up and Coming', sortToken: 'UpAndComing' },
  { id: 8, name: 'People Love', sortToken: 'PeopleLove' },
  { id: 9, name: 'Roleplay', sortToken: 'Roleplay' },
  { id: 10, name: 'Adventure', sortToken: 'Adventure' },
  { id: 11, name: 'Fighting', sortToken: 'Fighting' },
  { id: 12, name: 'Building', sortToken: 'Building' },
  { id: 13, name: 'Horror', sortToken: 'Horror' },
  { id: 14, name: 'Sci-Fi', sortToken: 'SciFi' },
  { id: 15, name: 'Sports', sortToken: 'Sports' }
];

// Roblox API Endpoints
const ROBLOX_ENDPOINTS = {
  GAMES_API: 'https://games.roblox.com/v1/games',
  UNIVERSE_DETAILS: 'https://games.roblox.com/v1/games',
  DISCOVER_PAGE: 'https://www.roblox.com/discover',
  GAMES_DETAIL: 'https://games.roblox.com/v1/games/multiget-place-details',
  VOTES: 'https://games.roblox.com/v1/games/votes',
  FAVORITES: 'https://games.roblox.com/v1/games/{universeId}/favorites/count'
};

// Google Sheets Configuration
const SHEETS_CONFIG = {
  CURRENT_DATA_SHEET: 'Current Data',
  HISTORICAL_DATA_SHEET: 'Historical Data',
  METADATA_SHEET: 'Metadata',
  HEADERS: {
    CURRENT: [
      'Timestamp',
      'Category',
      'Rank',
      'Game Name',
      'Universe ID',
      'Place ID',
      'Creator Name',
      'Creator ID',
      'Live Players',
      'Total Visits',
      'Likes',
      'Dislikes',
      'Favorites',
      'Created Date',
      'Updated Date',
      'Rating %'
    ],
    HISTORICAL: [
      'Timestamp',
      'Category',
      'Rank',
      'Game Name',
      'Universe ID',
      'Place ID',
      'Live Players',
      'Total Visits',
      'Likes',
      'Dislikes',
      'Favorites',
      'Rating %'
    ]
  }
};

// Scraping Configuration
const SCRAPING_CONFIG = {
  USER_AGENT: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  VIEWPORT: {
    width: 1920,
    height: 1080
  },
  WAIT_TIME: 3000,
  MAX_GAMES_PER_CATEGORY: 50,
  HEADLESS: true
};

module.exports = {
  DISCOVER_CATEGORIES,
  ROBLOX_ENDPOINTS,
  SHEETS_CONFIG,
  SCRAPING_CONFIG
};
