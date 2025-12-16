/**
 * Monitoring Service
 * Provides health checks, metrics, and status reporting
 */
const logger = require('../utils/logger');
const fs = require('fs').promises;
const path = require('path');

class MonitoringService {
  constructor() {
    this.metrics = {
      totalRuns: 0,
      successfulRuns: 0,
      failedRuns: 0,
      totalGamesScraped: 0,
      averageDuration: 0,
      lastRunTime: null,
      lastRunStatus: null,
      uptime: Date.now()
    };
    this.metricsFile = path.join(__dirname, '../../data/metrics.json');
  }

  /**
   * Initialize monitoring service
   */
  async initialize() {
    try {
      // Load existing metrics if available
      await this.loadMetrics();
      logger.info('Monitoring service initialized');
    } catch (error) {
      logger.warn(`Could not load metrics: ${error.message}`);
    }
  }

  /**
   * Record a scraping run
   */
  async recordRun(result) {
    try {
      this.metrics.totalRuns++;
      
      if (result.success) {
        this.metrics.successfulRuns++;
        this.metrics.totalGamesScraped += result.totalGamesScraped || 0;
      } else {
        this.metrics.failedRuns++;
      }

      // Update average duration
      if (result.duration) {
        const prevAvg = this.metrics.averageDuration || 0;
        const count = this.metrics.totalRuns;
        this.metrics.averageDuration = (prevAvg * (count - 1) + result.duration) / count;
      }

      this.metrics.lastRunTime = new Date().toISOString();
      this.metrics.lastRunStatus = result.success ? 'success' : 'failed';

      // Save metrics
      await this.saveMetrics();

      logger.info('Run metrics recorded');
    } catch (error) {
      logger.error(`Failed to record metrics: ${error.message}`);
    }
  }

  /**
   * Get current metrics
   */
  getMetrics() {
    return {
      ...this.metrics,
      uptimeSeconds: Math.floor((Date.now() - this.metrics.uptime) / 1000),
      successRate: this.metrics.totalRuns > 0
        ? ((this.metrics.successfulRuns / this.metrics.totalRuns) * 100).toFixed(2)
        : 0,
      averageDuration: Math.round(this.metrics.averageDuration)
    };
  }

  /**
   * Get health status
   */
  getHealthStatus() {
    const now = Date.now();
    const lastRunTime = this.metrics.lastRunTime ? new Date(this.metrics.lastRunTime).getTime() : 0;
    const timeSinceLastRun = lastRunTime ? now - lastRunTime : null;

    // Consider unhealthy if last run was more than 30 minutes ago
    const isHealthy = !timeSinceLastRun || timeSinceLastRun < 30 * 60 * 1000;

    return {
      status: isHealthy ? 'healthy' : 'warning',
      timestamp: new Date().toISOString(),
      lastRunTime: this.metrics.lastRunTime,
      timeSinceLastRunMs: timeSinceLastRun,
      lastRunStatus: this.metrics.lastRunStatus
    };
  }

  /**
   * Save metrics to file
   */
  async saveMetrics() {
    try {
      await fs.writeFile(
        this.metricsFile,
        JSON.stringify(this.metrics, null, 2),
        'utf8'
      );
    } catch (error) {
      logger.error(`Failed to save metrics: ${error.message}`);
    }
  }

  /**
   * Load metrics from file
   */
  async loadMetrics() {
    try {
      const data = await fs.readFile(this.metricsFile, 'utf8');
      const savedMetrics = JSON.parse(data);
      
      // Merge saved metrics but keep current uptime
      this.metrics = {
        ...savedMetrics,
        uptime: Date.now()
      };
      
      logger.info('Metrics loaded from file');
    } catch (error) {
      if (error.code !== 'ENOENT') {
        throw error;
      }
    }
  }

  /**
   * Get detailed report
   */
  getDetailedReport() {
    const metrics = this.getMetrics();
    const health = this.getHealthStatus();

    return {
      health,
      metrics,
      performance: {
        averageDurationSeconds: metrics.averageDuration,
        gamesPerRun: metrics.totalRuns > 0
          ? Math.round(metrics.totalGamesScraped / metrics.totalRuns)
          : 0
      }
    };
  }

  /**
   * Reset metrics
   */
  async resetMetrics() {
    this.metrics = {
      totalRuns: 0,
      successfulRuns: 0,
      failedRuns: 0,
      totalGamesScraped: 0,
      averageDuration: 0,
      lastRunTime: null,
      lastRunStatus: null,
      uptime: Date.now()
    };

    await this.saveMetrics();
    logger.info('Metrics reset');
  }
}

module.exports = MonitoringService;
