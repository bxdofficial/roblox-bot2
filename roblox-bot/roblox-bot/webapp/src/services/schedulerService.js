/**
 * Scheduler Service
 * Manages automated scraping runs on a configurable schedule
 */
const cron = require('node-cron');
const config = require('../config/config');
const logger = require('../utils/logger');

class SchedulerService {
  constructor(scrapingService) {
    this.scrapingService = scrapingService;
    this.task = null;
    this.isEnabled = false;
    this.lastRun = null;
    this.nextRun = null;
  }

  /**
   * Start the scheduler
   */
  start() {
    if (this.isEnabled) {
      logger.warn('Scheduler is already running');
      return;
    }

    const intervalMinutes = config.scraping.intervalMinutes;
    
    // Create cron expression for the interval
    // Format: every X minutes
    const cronExpression = `*/${intervalMinutes} * * * *`;

    logger.info(`Starting scheduler with interval: ${intervalMinutes} minutes`);
    logger.info(`Cron expression: ${cronExpression}`);

    this.task = cron.schedule(cronExpression, async () => {
      await this.executeScheduledTask();
    });

    this.isEnabled = true;
    this.updateNextRunTime();
    
    logger.info('Scheduler started successfully');
    logger.info(`Next run scheduled at: ${this.nextRun}`);
  }

  /**
   * Stop the scheduler
   */
  stop() {
    if (!this.isEnabled) {
      logger.warn('Scheduler is not running');
      return;
    }

    if (this.task) {
      this.task.stop();
      this.task = null;
    }

    this.isEnabled = false;
    this.nextRun = null;
    
    logger.info('Scheduler stopped');
  }

  /**
   * Execute scheduled task
   */
  async executeScheduledTask() {
    this.lastRun = new Date().toISOString();
    
    try {
      logger.info('Executing scheduled scraping task...');
      await this.scrapingService.runScrapingCycle();
      logger.info('Scheduled task completed successfully');
    } catch (error) {
      logger.error(`Scheduled task failed: ${error.message}`);
    } finally {
      this.updateNextRunTime();
    }
  }

  /**
   * Run task immediately (manual trigger)
   */
  async runNow() {
    logger.info('Manual task execution triggered');
    await this.executeScheduledTask();
  }

  /**
   * Update next run time
   */
  updateNextRunTime() {
    const now = new Date();
    const intervalMs = config.scraping.intervalMinutes * 60 * 1000;
    this.nextRun = new Date(now.getTime() + intervalMs).toISOString();
  }

  /**
   * Get scheduler status
   */
  getStatus() {
    return {
      isEnabled: this.isEnabled,
      intervalMinutes: config.scraping.intervalMinutes,
      lastRun: this.lastRun,
      nextRun: this.nextRun,
      scrapingServiceStatus: this.scrapingService.getStatus()
    };
  }

  /**
   * Update interval (requires restart)
   */
  updateInterval(minutes) {
    logger.info(`Updating scheduler interval to ${minutes} minutes`);
    
    const wasRunning = this.isEnabled;
    
    if (wasRunning) {
      this.stop();
    }

    // Update config
    config.scraping.intervalMinutes = minutes;

    if (wasRunning) {
      this.start();
    }

    logger.info(`Interval updated to ${minutes} minutes`);
  }
}

module.exports = SchedulerService;
