/**
 * Roblox Discover Page Scraper
 * Scrapes game data from Roblox discover/front page using Puppeteer
 */
const puppeteer = require('puppeteer');
const { DISCOVER_CATEGORIES, SCRAPING_CONFIG } = require('../config/constants');
const { retryWithBackoff, sleep } = require('../utils/retry');
const { scrapingLimiter } = require('../utils/rateLimiter');
const logger = require('../utils/logger');

class DiscoverPageScraper {
  constructor() {
    this.browser = null;
  }

  /**
   * Initialize browser
   */
  async initialize() {
    try {
      this.browser = await puppeteer.launch({
        headless: SCRAPING_CONFIG.HEADLESS,
        executablePath: process.env.PUPPETEER_EXECUTABLE_PATH || '/nix/store/qa9cnw4v5xkxyip6mb9kxqfq1z4x2dx1-chromium-138.0.7204.100/bin/chromium',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--disable-gpu',
          '--single-process',
          '--no-zygote'
        ]
      });
      logger.info('Puppeteer browser initialized');
    } catch (error) {
      logger.error(`Failed to initialize browser: ${error.message}`);
      throw error;
    }
  }

  /**
   * Close browser
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      logger.info('Puppeteer browser closed');
    }
  }

  /**
   * Scrape all discover categories
   */
  async scrapeAllCategories() {
    const allGames = [];

    try {
      await this.initialize();

      for (const category of DISCOVER_CATEGORIES) {
        logger.info(`Scraping category: ${category.name}`);
        
        try {
          const games = await scrapingLimiter.schedule(() =>
            retryWithBackoff(
              () => this.scrapeCategory(category),
              3,
              2000,
              `Scraping category ${category.name}`
            )
          );

          // Add category and rank to each game
          games.forEach((game, index) => {
            game.category = category.name;
            game.rank = index + 1;
          });

          allGames.push(...games);
          logger.info(`Scraped ${games.length} games from ${category.name}`);

          // Wait between categories to avoid rate limiting
          await sleep(2000);
        } catch (error) {
          logger.error(`Failed to scrape category ${category.name}: ${error.message}`);
          // Continue with next category even if one fails
        }
      }

      return allGames;
    } finally {
      await this.close();
    }
  }

  /**
   * Scrape a single category
   */
  async scrapeCategory(category) {
    const page = await this.browser.newPage();

    try {
      // Set user agent
      await page.setUserAgent(SCRAPING_CONFIG.USER_AGENT);
      await page.setViewport(SCRAPING_CONFIG.VIEWPORT);

      // Navigate to discover page with sort
      const url = `https://www.roblox.com/discover#/sortName_${category.sortToken}`;
      logger.info(`Navigating to: ${url}`);

      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 60000
      });

      // Wait for games to load
      await sleep(SCRAPING_CONFIG.WAIT_TIME);

      // Try multiple selectors as Roblox may change their DOM structure
      const games = await this.extractGamesFromPage(page, category);

      return games;
    } catch (error) {
      logger.error(`Error scraping category ${category.name}: ${error.message}`);
      throw error;
    } finally {
      await page.close();
    }
  }

  /**
   * Extract game data from page
   */
  async extractGamesFromPage(page, category) {
    try {
      // Wait for game elements to be present
      await page.waitForSelector('[class*="game-card"], [data-testid*="game"], .game-card-container', {
        timeout: 10000
      }).catch(() => {
        logger.warn(`Game cards selector not found for ${category.name}, trying alternative method`);
      });

      // Extract games using JavaScript evaluation
      const games = await page.evaluate(() => {
        const gameElements = document.querySelectorAll(
          '[class*="game-card"], [data-testid*="game-card"], .game-card-container, [class*="GameTile"]'
        );

        const extractedGames = [];

        gameElements.forEach((element) => {
          try {
            // Extract game name
            const nameElement = element.querySelector(
              '[class*="game-name"], [class*="GameName"], [class*="game-card-name"], .game-card-name, h3, .text-overflow'
            );
            const name = nameElement ? nameElement.textContent.trim() : '';

            // Extract link to get place ID
            const linkElement = element.querySelector('a[href*="/games/"]');
            const href = linkElement ? linkElement.getAttribute('href') : '';
            const placeIdMatch = href.match(/\/games\/(\d+)/);
            const placeId = placeIdMatch ? placeIdMatch[1] : '';

            // Extract player count
            const playersElement = element.querySelector(
              '[class*="playing"], [class*="player-count"], [class*="PlayerCount"]'
            );
            let playing = 0;
            if (playersElement) {
              const playersText = playersElement.textContent.trim();
              const playersMatch = playersText.match(/[\d,]+/);
              if (playersMatch) {
                playing = parseInt(playersMatch[0].replace(/,/g, ''));
              }
            }

            // Extract thumbnail for additional data
            const thumbnailElement = element.querySelector('img');
            const thumbnail = thumbnailElement ? thumbnailElement.src : '';

            // Only add if we have at least name and placeId
            if (name && placeId) {
              extractedGames.push({
                name,
                placeId,
                playing,
                thumbnail
              });
            }
          } catch (error) {
            // Skip this game if extraction fails
            console.error('Error extracting game:', error);
          }
        });

        return extractedGames;
      });

      logger.info(`Extracted ${games.length} games from ${category.name}`);

      // Limit to max games per category
      return games.slice(0, SCRAPING_CONFIG.MAX_GAMES_PER_CATEGORY);
    } catch (error) {
      logger.error(`Error extracting games from page: ${error.message}`);
      
      // Take screenshot for debugging
      try {
        await page.screenshot({ path: `logs/error-${category.name}-${Date.now()}.png` });
      } catch (screenshotError) {
        // Ignore screenshot errors
      }
      
      throw error;
    }
  }

  /**
   * Scrape single game page for additional details (fallback method)
   */
  async scrapeGamePage(placeId) {
    const page = await this.browser.newPage();

    try {
      await page.setUserAgent(SCRAPING_CONFIG.USER_AGENT);
      const url = `https://www.roblox.com/games/${placeId}`;

      await page.goto(url, {
        waitUntil: 'networkidle2',
        timeout: 30000
      });

      const gameData = await page.evaluate(() => {
        const data = {};

        // Extract various data points
        try {
          const nameElement = document.querySelector('[class*="game-name"], h1');
          data.name = nameElement ? nameElement.textContent.trim() : '';

          const playersElement = document.querySelector('[class*="playing-count"]');
          if (playersElement) {
            const playersText = playersElement.textContent;
            const match = playersText.match(/[\d,]+/);
            data.playing = match ? parseInt(match[0].replace(/,/g, '')) : 0;
          }
        } catch (error) {
          console.error('Error extracting game data:', error);
        }

        return data;
      });

      return gameData;
    } catch (error) {
      logger.error(`Error scraping game page ${placeId}: ${error.message}`);
      return null;
    } finally {
      await page.close();
    }
  }
}

module.exports = DiscoverPageScraper;
