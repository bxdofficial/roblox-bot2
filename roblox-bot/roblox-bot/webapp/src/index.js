/**
 * Roblox Front-Page Data Scraper & Analytics Bot
 * Main entry point
 */
require('dotenv').config();
const ScrapingService = require('./services/scrapingService');
const SchedulerService = require('./services/schedulerService');
const logger = require('./utils/logger');

// Global error handlers
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  process.exit(1);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM signal received: closing application');
  shutdown();
});

process.on('SIGINT', () => {
  logger.info('SIGINT signal received: closing application');
  shutdown();
});

let scrapingService = null;
let schedulerService = null;

async function shutdown() {
  logger.info('Shutting down gracefully...');
  
  if (schedulerService) {
    schedulerService.stop();
  }
  
  logger.info('Shutdown complete');
  process.exit(0);
}

/**
 * Main application function
 */
async function main() {
  try {
    logger.info('='.repeat(80));
    logger.info('Roblox Front-Page Data Scraper & Analytics Bot');
    logger.info('='.repeat(80));

    // Initialize scraping service
    scrapingService = new ScrapingService();
    await scrapingService.initialize();

    // Initialize scheduler
    schedulerService = new SchedulerService(scrapingService);

    // Check if we should run immediately or just start the scheduler
    const runImmediately = process.env.RUN_IMMEDIATELY === 'true';

    if (runImmediately) {
      logger.info('Running initial scraping cycle...');
      await scrapingService.runScrapingCycle();
    }

    // Start the scheduler
    schedulerService.start();

    // Log status
    const status = schedulerService.getStatus();
    logger.info('Application started successfully');
    logger.info(`Scheduler: ${status.isEnabled ? 'ENABLED' : 'DISABLED'}`);
    logger.info(`Interval: ${status.intervalMinutes} minutes`);
    logger.info(`Next run: ${status.nextRun}`);
    logger.info('='.repeat(80));

    // Keep the process running
    logger.info('Bot is now running. Press Ctrl+C to stop.');

  } catch (error) {
    logger.error(`Failed to start application: ${error.message}`);
    logger.error(error.stack);
    process.exit(1);
  }
}

// Start the application
main();

module.exports = { scrapingService, schedulerService };
