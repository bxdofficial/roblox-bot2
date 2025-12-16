/**
 * Roblox API Client
 * Handles all Roblox API requests for game details, votes, favorites, etc.
 */
const axios = require('axios');
const noblox = require('noblox.js');
const { ROBLOX_ENDPOINTS } = require('../config/constants');
const config = require('../config/config');
const { robloxLimiter } = require('../utils/rateLimiter');
const { retryWithBackoff } = require('../utils/retry');
const logger = require('../utils/logger');

class RobloxApiClient {
  constructor() {
    this.authenticated = false;
    this.axiosInstance = axios.create({
      timeout: config.scraping.requestTimeoutMs,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept': 'application/json'
      }
    });
  }

  /**
   * Initialize and authenticate if cookie is provided
   */
  async initialize() {
    try {
      if (config.roblox.cookie) {
        await noblox.setCookie(config.roblox.cookie);
        this.authenticated = true;
        logger.info('Roblox API client authenticated');
      } else {
        logger.warn('No Roblox cookie provided, some features may be limited');
      }
      return true;
    } catch (error) {
      logger.error(`Failed to authenticate Roblox API: ${error.message}`);
      this.authenticated = false;
      return false;
    }
  }

  /**
   * Get universe ID from place ID
   */
  async getUniverseIdFromPlaceId(placeId) {
    return robloxLimiter.schedule(() =>
      retryWithBackoff(async () => {
        try {
          const response = await this.axiosInstance.get(
            `${ROBLOX_ENDPOINTS.GAMES_API}/multiget-place-details`,
            {
              params: {
                placeIds: placeId
              }
            }
          );

          if (response.data && response.data.length > 0) {
            return response.data[0].universeId;
          }

          return null;
        } catch (error) {
          logger.error(`Error getting universe ID for place ${placeId}: ${error.message}`);
          throw error;
        }
      }, 3, 1000, `Get universe ID for place ${placeId}`)
    );
  }

  /**
   * Get detailed game information
   */
  async getGameDetails(universeIds) {
    if (!Array.isArray(universeIds)) {
      universeIds = [universeIds];
    }

    return robloxLimiter.schedule(() =>
      retryWithBackoff(async () => {
        try {
          const response = await this.axiosInstance.get(
            `${ROBLOX_ENDPOINTS.GAMES_API}`,
            {
              params: {
                universeIds: universeIds.join(',')
              }
            }
          );

          return response.data.data || [];
        } catch (error) {
          logger.error(`Error getting game details: ${error.message}`);
          throw error;
        }
      }, 3, 1000, 'Get game details')
    );
  }

  /**
   * Get game votes (likes/dislikes)
   */
  async getGameVotes(universeIds) {
    if (!Array.isArray(universeIds)) {
      universeIds = [universeIds];
    }

    return robloxLimiter.schedule(() =>
      retryWithBackoff(async () => {
        try {
          const response = await this.axiosInstance.get(
            `${ROBLOX_ENDPOINTS.VOTES}`,
            {
              params: {
                universeIds: universeIds.join(',')
              }
            }
          );

          return response.data.data || [];
        } catch (error) {
          logger.error(`Error getting game votes: ${error.message}`);
          throw error;
        }
      }, 3, 1000, 'Get game votes')
    );
  }

  /**
   * Get game favorites count
   */
  async getGameFavorites(universeId) {
    return robloxLimiter.schedule(() =>
      retryWithBackoff(async () => {
        try {
          const url = ROBLOX_ENDPOINTS.FAVORITES.replace('{universeId}', universeId);
          const response = await this.axiosInstance.get(url);

          return response.data.favoritesCount || 0;
        } catch (error) {
          logger.error(`Error getting favorites for universe ${universeId}: ${error.message}`);
          return 0;
        }
      }, 3, 1000, `Get favorites for universe ${universeId}`)
    );
  }

  /**
   * Get place details (for place-specific information)
   */
  async getPlaceDetails(placeIds) {
    if (!Array.isArray(placeIds)) {
      placeIds = [placeIds];
    }

    return robloxLimiter.schedule(() =>
      retryWithBackoff(async () => {
        try {
          const response = await this.axiosInstance.get(
            `${ROBLOX_ENDPOINTS.GAMES_DETAIL}`,
            {
              params: {
                placeIds: placeIds.join(',')
              }
            }
          );

          return response.data || [];
        } catch (error) {
          logger.error(`Error getting place details: ${error.message}`);
          throw error;
        }
      }, 3, 1000, 'Get place details')
    );
  }

  /**
   * Enrich game data with API information
   * Takes basic game data from scraper and adds detailed info from API
   */
  async enrichGameData(games) {
    // Skip enrichment if no authentication - just return basic data with empty fields
    if (!this.authenticated) {
      logger.warn('Skipping API enrichment - no Roblox cookie provided. Using basic scraped data.');
      return games.map(game => ({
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

    const enrichedGames = [];

    // Process games in batches to avoid overwhelming the API
    const batchSize = 10;
    for (let i = 0; i < games.length; i += batchSize) {
      const batch = games.slice(i, i + batchSize);
      
      logger.info(`Enriching games batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(games.length / batchSize)}`);

      const enrichedBatch = await Promise.all(
        batch.map(game => this.enrichSingleGame(game))
      );

      enrichedGames.push(...enrichedBatch.filter(g => g !== null));
    }

    return enrichedGames;
  }

  /**
   * Enrich single game data
   */
  async enrichSingleGame(game) {
    try {
      // Get universe ID first
      const universeId = await this.getUniverseIdFromPlaceId(game.placeId);
      
      if (!universeId) {
        logger.warn(`Could not get universe ID for place ${game.placeId}`);
        return null;
      }

      game.universeId = universeId;

      // Get detailed game information
      const gameDetails = await this.getGameDetails([universeId]);
      if (gameDetails && gameDetails.length > 0) {
        const details = gameDetails[0];
        game.name = details.name || game.name;
        game.visits = details.visits || 0;
        game.playing = details.playing || game.playing || 0;
        game.created = details.created || '';
        game.updated = details.updated || '';
        game.creatorName = details.creator?.name || '';
        game.creatorId = details.creator?.id || '';
        game.creatorType = details.creator?.type || '';
      }

      // Get votes
      const votesData = await this.getGameVotes([universeId]);
      if (votesData && votesData.length > 0) {
        const votes = votesData[0];
        game.likes = votes.upVotes || 0;
        game.dislikes = votes.downVotes || 0;
      } else {
        game.likes = 0;
        game.dislikes = 0;
      }

      // Get favorites
      game.favorites = await this.getGameFavorites(universeId);

      logger.info(`Enriched game: ${game.name} (${game.placeId})`);
      return game;
    } catch (error) {
      logger.error(`Error enriching game ${game.placeId}: ${error.message}`);
      return null;
    }
  }

  /**
   * Get batch game data efficiently
   */
  async getBatchGameData(placeIds) {
    try {
      // First, get universe IDs for all places
      const placeDetails = await this.getPlaceDetails(placeIds);
      const universeIds = placeDetails.map(p => p.universeId).filter(Boolean);

      if (universeIds.length === 0) {
        return [];
      }

      // Get game details in batches
      const batchSize = 100;
      const allGameDetails = [];
      
      for (let i = 0; i < universeIds.length; i += batchSize) {
        const batch = universeIds.slice(i, i + batchSize);
        const details = await this.getGameDetails(batch);
        allGameDetails.push(...details);
      }

      // Get votes for all games
      const allVotes = [];
      for (let i = 0; i < universeIds.length; i += batchSize) {
        const batch = universeIds.slice(i, i + batchSize);
        const votes = await this.getGameVotes(batch);
        allVotes.push(...votes);
      }

      // Combine all data
      const gameDataMap = new Map();
      
      allGameDetails.forEach(game => {
        gameDataMap.set(game.id, {
          universeId: game.id,
          name: game.name,
          visits: game.visits || 0,
          playing: game.playing || 0,
          created: game.created,
          updated: game.updated,
          creatorName: game.creator?.name || '',
          creatorId: game.creator?.id || '',
          creatorType: game.creator?.type || ''
        });
      });

      allVotes.forEach(vote => {
        if (gameDataMap.has(vote.id)) {
          gameDataMap.get(vote.id).likes = vote.upVotes || 0;
          gameDataMap.get(vote.id).dislikes = vote.downVotes || 0;
        }
      });

      return Array.from(gameDataMap.values());
    } catch (error) {
      logger.error(`Error getting batch game data: ${error.message}`);
      throw error;
    }
  }
}

module.exports = RobloxApiClient;
