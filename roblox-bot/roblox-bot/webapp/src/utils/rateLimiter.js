/**
 * Rate limiter using Bottleneck
 */
const Bottleneck = require('bottleneck');
const config = require('../config/config');
const logger = require('./logger');

// Create rate limiter for Roblox API
const robloxLimiter = new Bottleneck({
  maxConcurrent: 5, // Max concurrent requests
  minTime: 200, // Min time between requests (ms)
  reservoir: config.rateLimit.maxRequests, // Initial number of jobs
  reservoirRefreshAmount: config.rateLimit.maxRequests,
  reservoirRefreshInterval: config.rateLimit.windowMs
});

// Create rate limiter for web scraping
const scrapingLimiter = new Bottleneck({
  maxConcurrent: 2,
  minTime: 1000
});

// Log rate limiter events
robloxLimiter.on('failed', async (error, jobInfo) => {
  logger.warn(`Rate limiter job ${jobInfo.options.id} failed: ${error.message}`);
  if (jobInfo.retryCount < config.scraping.maxRetries) {
    logger.info(`Retrying job ${jobInfo.options.id} in ${config.scraping.retryDelayMs}ms`);
    return config.scraping.retryDelayMs;
  }
});

robloxLimiter.on('retry', (error, jobInfo) => {
  logger.info(`Retrying job ${jobInfo.options.id} (attempt ${jobInfo.retryCount + 1})`);
});

module.exports = {
  robloxLimiter,
  scrapingLimiter
};
