/**
 * Google Sheets Service
 * Handles all Google Sheets operations including authentication, reading, and writing
 */
const { google } = require('googleapis');
const config = require('../config/config');
const { SHEETS_CONFIG } = require('../config/constants');
const logger = require('../utils/logger');

class GoogleSheetsService {
  constructor() {
    this.sheets = null;
    this.spreadsheetId = config.googleSheets.spreadsheetId;
    this.auth = null;
  }

  /**
   * Initialize Google Sheets API with service account authentication
   */
  async initialize() {
    try {
      // Create JWT auth client
      this.auth = new google.auth.JWT({
        email: config.googleSheets.serviceAccountEmail,
        key: config.googleSheets.privateKey,
        scopes: ['https://www.googleapis.com/auth/spreadsheets']
      });

      // Authorize the client
      await this.auth.authorize();

      // Create Sheets API instance
      this.sheets = google.sheets({ version: 'v4', auth: this.auth });

      logger.info('Google Sheets API initialized successfully');
      
      // Initialize sheets if they don't exist
      await this.initializeSheets();
      
      return true;
    } catch (error) {
      logger.error(`Failed to initialize Google Sheets API: ${error.message}`);
      throw error;
    }
  }

  /**
   * Initialize spreadsheet with required sheets and headers
   */
  async initializeSheets() {
    try {
      // Get existing sheets
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId
      });

      const existingSheets = spreadsheet.data.sheets.map(sheet => sheet.properties.title);

      // Create missing sheets
      const sheetsToCreate = [
        SHEETS_CONFIG.CURRENT_DATA_SHEET,
        SHEETS_CONFIG.HISTORICAL_DATA_SHEET,
        SHEETS_CONFIG.METADATA_SHEET
      ];

      for (const sheetName of sheetsToCreate) {
        if (!existingSheets.includes(sheetName)) {
          await this.createSheet(sheetName);
          logger.info(`Created sheet: ${sheetName}`);
        }
      }

      // Set headers for Current Data sheet
      await this.setHeaders(SHEETS_CONFIG.CURRENT_DATA_SHEET, SHEETS_CONFIG.HEADERS.CURRENT);
      
      // Set headers for Historical Data sheet
      await this.setHeaders(SHEETS_CONFIG.HISTORICAL_DATA_SHEET, SHEETS_CONFIG.HEADERS.HISTORICAL);

      logger.info('Sheets initialized successfully');
    } catch (error) {
      logger.error(`Failed to initialize sheets: ${error.message}`);
      throw error;
    }
  }

  /**
   * Create a new sheet in the spreadsheet
   */
  async createSheet(sheetName) {
    try {
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        resource: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: sheetName
                }
              }
            }
          ]
        }
      });
    } catch (error) {
      if (!error.message.includes('already exists')) {
        throw error;
      }
    }
  }

  /**
   * Set headers for a sheet
   */
  async setHeaders(sheetName, headers) {
    try {
      // Check if headers already exist
      const existingData = await this.readRange(`${sheetName}!A1:Z1`);
      
      if (existingData && existingData.length > 0 && existingData[0].length > 0) {
        logger.info(`Headers already exist for ${sheetName}`);
        return;
      }

      // Write headers
      await this.writeRange(`${sheetName}!A1`, [headers]);
      
      // Format headers (bold, freeze row)
      await this.formatHeaders(sheetName);
      
      logger.info(`Headers set for ${sheetName}`);
    } catch (error) {
      logger.error(`Failed to set headers for ${sheetName}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Format headers (bold text, freeze row)
   */
  async formatHeaders(sheetName) {
    try {
      const spreadsheet = await this.sheets.spreadsheets.get({
        spreadsheetId: this.spreadsheetId
      });

      const sheet = spreadsheet.data.sheets.find(s => s.properties.title === sheetName);
      if (!sheet) return;

      const sheetId = sheet.properties.sheetId;

      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId: this.spreadsheetId,
        resource: {
          requests: [
            {
              repeatCell: {
                range: {
                  sheetId: sheetId,
                  startRowIndex: 0,
                  endRowIndex: 1
                },
                cell: {
                  userEnteredFormat: {
                    textFormat: {
                      bold: true
                    }
                  }
                },
                fields: 'userEnteredFormat.textFormat.bold'
              }
            },
            {
              updateSheetProperties: {
                properties: {
                  sheetId: sheetId,
                  gridProperties: {
                    frozenRowCount: 1
                  }
                },
                fields: 'gridProperties.frozenRowCount'
              }
            }
          ]
        }
      });
    } catch (error) {
      logger.warn(`Failed to format headers for ${sheetName}: ${error.message}`);
    }
  }

  /**
   * Write data to a specific range
   */
  async writeRange(range, values) {
    try {
      await this.sheets.spreadsheets.values.update({
        spreadsheetId: this.spreadsheetId,
        range: range,
        valueInputOption: 'USER_ENTERED',
        resource: {
          values: values
        }
      });
    } catch (error) {
      logger.error(`Failed to write to range ${range}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Append data to a sheet
   */
  async appendData(sheetName, values) {
    try {
      await this.sheets.spreadsheets.values.append({
        spreadsheetId: this.spreadsheetId,
        range: `${sheetName}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        resource: {
          values: values
        }
      });
      
      logger.info(`Appended ${values.length} rows to ${sheetName}`);
    } catch (error) {
      logger.error(`Failed to append data to ${sheetName}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Read data from a specific range
   */
  async readRange(range) {
    try {
      const response = await this.sheets.spreadsheets.values.get({
        spreadsheetId: this.spreadsheetId,
        range: range
      });
      
      return response.data.values || [];
    } catch (error) {
      logger.error(`Failed to read range ${range}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Clear a specific range
   */
  async clearRange(range) {
    try {
      await this.sheets.spreadsheets.values.clear({
        spreadsheetId: this.spreadsheetId,
        range: range
      });
      
      logger.info(`Cleared range: ${range}`);
    } catch (error) {
      logger.error(`Failed to clear range ${range}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Clear all data from a sheet (except headers)
   */
  async clearSheet(sheetName) {
    try {
      await this.clearRange(`${sheetName}!A2:Z`);
      logger.info(`Cleared sheet: ${sheetName}`);
    } catch (error) {
      logger.error(`Failed to clear sheet ${sheetName}: ${error.message}`);
      throw error;
    }
  }

  /**
   * Update current data sheet
   * Clears existing data and writes new snapshot
   */
  async updateCurrentData(data) {
    try {
      // Clear existing data (keep headers)
      await this.clearSheet(SHEETS_CONFIG.CURRENT_DATA_SHEET);
      
      // Prepare rows
      const rows = this.prepareCurrentDataRows(data);
      
      // Write new data
      if (rows.length > 0) {
        await this.appendData(SHEETS_CONFIG.CURRENT_DATA_SHEET, rows);
      }
      
      logger.info(`Updated current data sheet with ${rows.length} rows`);
    } catch (error) {
      logger.error(`Failed to update current data: ${error.message}`);
      throw error;
    }
  }

  /**
   * Append to historical data sheet
   */
  async appendHistoricalData(data) {
    try {
      // Prepare rows
      const rows = this.prepareHistoricalDataRows(data);
      
      // Append data
      if (rows.length > 0) {
        await this.appendData(SHEETS_CONFIG.HISTORICAL_DATA_SHEET, rows);
      }
      
      logger.info(`Appended ${rows.length} rows to historical data sheet`);
    } catch (error) {
      logger.error(`Failed to append historical data: ${error.message}`);
      throw error;
    }
  }

  /**
   * Prepare rows for current data sheet
   */
  prepareCurrentDataRows(data) {
    const rows = [];
    const timestamp = new Date().toISOString();

    for (const game of data) {
      const ratingPercent = game.likes + game.dislikes > 0
        ? ((game.likes / (game.likes + game.dislikes)) * 100).toFixed(2)
        : 0;

      rows.push([
        timestamp,
        game.category || '',
        game.rank || '',
        game.name || '',
        game.universeId || '',
        game.placeId || '',
        game.creatorName || '',
        game.creatorId || '',
        game.playing || 0,
        game.visits || 0,
        game.likes || 0,
        game.dislikes || 0,
        game.favorites || 0,
        game.created || '',
        game.updated || '',
        ratingPercent
      ]);
    }

    return rows;
  }

  /**
   * Prepare rows for historical data sheet
   */
  prepareHistoricalDataRows(data) {
    const rows = [];
    const timestamp = new Date().toISOString();

    for (const game of data) {
      const ratingPercent = game.likes + game.dislikes > 0
        ? ((game.likes / (game.likes + game.dislikes)) * 100).toFixed(2)
        : 0;

      rows.push([
        timestamp,
        game.category || '',
        game.rank || '',
        game.name || '',
        game.universeId || '',
        game.placeId || '',
        game.playing || 0,
        game.visits || 0,
        game.likes || 0,
        game.dislikes || 0,
        game.favorites || 0,
        ratingPercent
      ]);
    }

    return rows;
  }

  /**
   * Update metadata sheet with run information
   */
  async updateMetadata(info) {
    try {
      const timestamp = new Date().toISOString();
      const row = [
        timestamp,
        info.totalGamesScraped || 0,
        info.categoriesScraped || 0,
        info.duration || 0,
        info.status || 'success',
        info.errors || 0
      ];

      await this.appendData(SHEETS_CONFIG.METADATA_SHEET, [row]);
      logger.info('Updated metadata sheet');
    } catch (error) {
      logger.error(`Failed to update metadata: ${error.message}`);
    }
  }
}

module.exports = GoogleSheetsService;
