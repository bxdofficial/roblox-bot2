/**
 * Winston logger configuration
 */
const winston = require('winston');
const path = require('path');
const config = require('../config/config');

// Define log format
const logFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    if (stack) {
      return `${timestamp} [${level.toUpperCase()}]: ${message}\n${stack}`;
    }
    return `${timestamp} [${level.toUpperCase()}]: ${message}`;
  })
);

// Create transports array
const transports = [];

// Add console transport (always enabled in Replit or if configured)
if (config.logging.toConsole || process.env.LOG_TO_CONSOLE === 'true' || !config.logging.toFile) {
  transports.push(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        logFormat
      )
    })
  );
}

// Add file transports
if (config.logging.toFile) {
  transports.push(
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/error.log'),
      level: 'error',
      format: logFormat
    }),
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/combined.log'),
      format: logFormat
    })
  );
}

// Create logger
const logger = winston.createLogger({
  level: config.logging.level,
  transports,
  exitOnError: false
});

module.exports = logger;
