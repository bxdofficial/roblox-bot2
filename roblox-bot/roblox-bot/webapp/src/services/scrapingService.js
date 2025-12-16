/**
 * Scraping Service
 * Orchestrates the scraping process: discovers games, enriches data, exports to sheets
 */
const DiscoverPageScraper = require('../scrapers/discoverPageScraper');
const RobloxApiClient = require('../api/robloxApiClient');
const GoogleSheetsService = require('./googleSheetsService');
const MonitoringService = require('./monitoringService');
const logger = require('../utils/logger');

class ScrapingService {
  constructor() {
    this.scraper = new DiscoverPageScraper();
    this.apiClient = new RobloxApiClient();
    this.sheetsService = new GoogleSheetsService();
    this.monitoringService = new MonitoringService();
    this.isRunning = false;
  }

  /**
   * Initialize all services
   */
  async initialize() {
    try {
      logger.info('Initializing scraping service...');
      
      // Initialize monitoring service
      await this.monitoringService.initialize();
      
      // Initialize API client
      await this.apiClient.initialize();
      
      // Initialize Google Sheets
      await this.sheetsService.initialize();
      
      logger.info('Scraping service initialized successfully');
      return true;
    } catch (error) {
      logger.error(`Failed to initialize scraping service: ${error.message}`);
      throw error;
    }
  }

  /**
   * Run a complete scraping cycle
   */
  async runScrapingCycle() {
    if (this.isRunning) {
      logger.warn('Scraping cycle already running, skipping...');
      return;
    }

    this.isRunning = true;
    const startTime = Date.now();
    let totalGamesScraped = 0;
    let categoriesScraped = 0;
    let errors = 0;

    try {
      logger.info('='.repeat(80));
      logger.info('Starting new scraping cycle');
      logger.info('='.repeat(80));

      // Step 1: Scrape discover pages
      logger.info('Step 1: Scraping Roblox discover pages...');
      const scrapedGames = await this.scraper.scrapeAllCategories();
      
      if (!scrapedGames || scrapedGames.length === 0) {
        logger.error('No games scraped from discover pages');
        throw new Error('No games scraped');
      }

      logger.info(`Scraped ${scrapedGames.length} games from discover pages`);

      // Get unique categories
      const categories = [...new Set(scrapedGames.map(g => g.category))];
      categoriesScraped = categories.length;

      // Step 2: Try to enrich with API data (optional - will use basic data if fails)
      logger.info('Step 2: Enriching game data with Roblox API...');
      let enrichedGames = [];
      
      try {
        enrichedGames = await this.apiClient.enrichGameData(scrapedGames);
        if (enrichedGames && enrichedGames.length > 0) {
          logger.info(`Enriched ${enrichedGames.length} games with API data`);
        } else {
          logger.warn('API enrichment returned no results, using basic scraped data');
          enrichedGames = scrapedGames.map(game => ({
            ...game,
            universeId: '',
            visits: 0,
            likes: 0,
            dislikes: 0,
            favorites: 0,
            creatorName: '',
            creatorId: '',
            created: '',
            updated: ''
          }));
        }
      } catch (enrichError) {
        logger.warn(`API enrichment failed: ${enrichError.message}, using basic scraped data`);
        enrichedGames = scrapedGames.map(game => ({
          ...game,
          universeId: '',
          visits: 0,
          likes: 0,
          dislikes: 0,
          favorites: 0,
          creatorName: '',
          creatorId: '',
          created: '',
          updated: ''
        }));
      }

      totalGamesScraped = enrichedGames.length;

      // Step 3: Export to Google Sheets
      logger.info('Step 3: Exporting to Google Sheets...');
      
      // Update current data (snapshot)
      await this.sheetsService.updateCurrentData(enrichedGames);
      logger.info('✓ Current data sheet updated');

      // Append to historical data
      await this.sheetsService.appendHistoricalData(enrichedGames);
      logger.info('✓ Historical data appended');

      // Update metadata
      const duration = Math.round((Date.now() - startTime) / 1000);
      await this.sheetsService.updateMetadata({
        totalGamesScraped,
        categoriesScraped,
        duration,
        status: 'success',
        errors
      });
      logger.info('✓ Metadata updated');

      logger.info('='.repeat(80));
      logger.info(`Scraping cycle completed successfully in ${duration}s`);
      logger.info(`Total games: ${totalGamesScraped}, Categories: ${categoriesScraped}`);
      logger.info('='.repeat(80));

      const result = {
        success: true,
        totalGamesScraped,
        categoriesScraped,
        duration,
        errors
      };

      // Record metrics
      await this.monitoringService.recordRun(result);

      return result;
    } catch (error) {
      errors++;
      const duration = Math.round((Date.now() - startTime) / 1000);
      
      logger.error('='.repeat(80));
      logger.error(`Scraping cycle failed: ${error.message}`);
      logger.error(`Duration: ${duration}s`);
      logger.error('='.repeat(80));

      // Try to update metadata even on failure
      try {
        await this.sheetsService.updateMetadata({
          totalGamesScraped,
          categoriesScraped,
          duration,
          status: 'failed',
          errors
        });
      } catch (metaError) {
        logger.error(`Failed to update metadata: ${metaError.message}`);
      }

      // Record failed run metrics
      await this.monitoringService.recordRun({
        success: false,
        totalGamesScraped,
        categoriesScraped,
        duration,
        errors
      });

      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Get current status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      timestamp: new Date().toISOString(),
      metrics: this.monitoringService.getMetrics(),
      health: this.monitoringService.getHealthStatus()
    };
  }

  /**
   * Get monitoring service
   */
  getMonitoringService() {
    return this.monitoringService;
  }
}

module.exports = ScrapingService;
