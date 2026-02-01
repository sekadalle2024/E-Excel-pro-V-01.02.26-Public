/**
 * SQLiteCacheService - Cache basé sur SQLite (alternative à Redis)
 * 
 * Avantages:
 * - Pas besoin de Docker ou service externe
 * - Fichier local simple (cache.db)
 * - Même interface que CacheService
 * - Gestion automatique des TTL
 * - Nettoyage automatique des entrées expirées
 */

import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

// Type declarations
declare const console: any;
declare const process: any;

interface CacheOptions {
  ttl?: number; // Time to live en secondes
}

interface SessionData {
  userId: string;
  conversationId: string;
  context: any[];
  lastActivity: number;
}

export class SQLiteCacheService {
  private db: any; // Database instance
  private readonly LLM_CACHE_TTL = 3600; // 1 heure
  private readonly VALIDATION_CACHE_TTL = 86400; // 24 heures
  private readonly SESSION_CACHE_TTL = 1800; // 30 minutes
  private readonly LLM_PREFIX = 'llm:';
  private readonly VALIDATION_PREFIX = 'validation:';
  private readonly SESSION_PREFIX = 'session:';
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(dbPath?: string) {
    // Utiliser better-sqlite3 de manière dynamique pour éviter les erreurs si non installé
    try {
      const BetterSqlite3 = require('better-sqlite3');
      
      // Créer le dossier data s'il n'existe pas
      const dataDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }

      const finalDbPath = dbPath || path.join(dataDir, 'cache.db');
      this.db = new BetterSqlite3(finalDbPath);

      this.initializeDatabase();
      this.startCleanupInterval();

      if (process.env.NODE_ENV !== 'test') {
        console.info('SQLite cache initialized:', finalDbPath);
      }
    } catch (error: any) {
      console.error('Failed to initialize SQLite cache:', error.message);
      console.info('Install better-sqlite3: npm install better-sqlite3');
      throw error;
    }
  }

  /**
   * Initialiser la structure de la base de données
   */
  private initializeDatabase(): void {
    // Créer la table cache
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS cache (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        expiresAt INTEGER NOT NULL
      )
    `);

    // Créer un index sur expiresAt pour les requêtes de nettoyage
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_expiresAt ON cache(expiresAt)
    `);

    if (process.env.NODE_ENV !== 'test') {
      console.debug('SQLite cache tables initialized');
    }
  }

  /**
   * Démarrer le nettoyage automatique des entrées expirées
   */
  private startCleanupInterval(): void {
    // Nettoyer toutes les 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanupExpired();
    }, 5 * 60 * 1000);
  }

  /**
   * Nettoyer les entrées expirées
   */
  private cleanupExpired(): void {
    try {
      const now = Date.now();
      const stmt = this.db.prepare('DELETE FROM cache WHERE expiresAt < ?');
      const result = stmt.run(now);

      if (result.changes > 0 && process.env.NODE_ENV !== 'test') {
        console.debug(`Cleaned up ${result.changes} expired cache entries`);
      }
    } catch (error) {
      console.error('Error cleaning up expired cache:', error);
    }
  }

  /**
   * Obtenir une valeur du cache
   */
  private get(key: string): string | null {
    try {
      const now = Date.now();
      const stmt = this.db.prepare(
        'SELECT value FROM cache WHERE key = ? AND expiresAt > ?'
      );
      const row = stmt.get(key, now);

      return row ? row.value : null;
    } catch (error) {
      console.error('Error getting cache value:', error);
      return null;
    }
  }

  /**
   * Définir une valeur dans le cache
   */
  private set(key: string, value: string, ttl: number): void {
    try {
      const expiresAt = Date.now() + ttl * 1000;
      const stmt = this.db.prepare(
        'INSERT OR REPLACE INTO cache (key, value, expiresAt) VALUES (?, ?, ?)'
      );
      stmt.run(key, value, expiresAt);
    } catch (error) {
      console.error('Error setting cache value:', error);
    }
  }

  /**
   * Supprimer une valeur du cache
   */
  private del(key: string): void {
    try {
      const stmt = this.db.prepare('DELETE FROM cache WHERE key = ?');
      stmt.run(key);
    } catch (error) {
      console.error('Error deleting cache value:', error);
    }
  }

  /**
   * Obtenir une réponse LLM en cache
   */
  public async getCachedResponse(prompt: string): Promise<string | null> {
    const key = this.generateLLMKey(prompt);
    const cached = this.get(key);

    if (cached && process.env.NODE_ENV !== 'test') {
      console.debug('Cache hit for LLM response', { keyHash: key.slice(0, 16) });
    }

    return cached;
  }

  /**
   * Mettre en cache une réponse LLM
   */
  public async cacheResponse(
    prompt: string,
    response: string,
    ttlOrOptions?: number | CacheOptions
  ): Promise<void> {
    const key = this.generateLLMKey(prompt);
    let ttl: number;

    if (typeof ttlOrOptions === 'number') {
      ttl = ttlOrOptions;
    } else {
      ttl = ttlOrOptions?.ttl || this.LLM_CACHE_TTL;
    }

    this.set(key, response, ttl);

    if (process.env.NODE_ENV !== 'test') {
      console.debug('Cached LLM response', {
        keyHash: key.slice(0, 16),
        ttl,
        responseLength: response.length,
      });
    }
  }

  /**
   * Obtenir un résultat de validation en cache
   */
  public async getCachedValidation(code: string): Promise<any | null> {
    const key = this.generateValidationKey(code);
    const cached = this.get(key);

    if (cached) {
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cache hit for validation result', {
          keyHash: key.slice(0, 16),
        });
      }
      return JSON.parse(cached);
    }

    return null;
  }

  /**
   * Mettre en cache un résultat de validation
   */
  public async cacheValidation(
    code: string,
    validationResult: any,
    options?: CacheOptions
  ): Promise<void> {
    const key = this.generateValidationKey(code);
    const ttl = options?.ttl || this.VALIDATION_CACHE_TTL;

    this.set(key, JSON.stringify(validationResult), ttl);

    if (process.env.NODE_ENV !== 'test') {
      console.debug('Cached validation result', {
        keyHash: key.slice(0, 16),
        ttl,
        isValid: validationResult.isValid,
      });
    }
  }

  /**
   * Obtenir un résultat de validation par hash
   */
  public async getCachedValidationResult(codeHash: string): Promise<any | null> {
    const key = `${this.VALIDATION_PREFIX}${codeHash}`;
    const cached = this.get(key);

    if (cached) {
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cache hit for validation result by hash', {
          codeHash: codeHash.slice(0, 16),
        });
      }
      return JSON.parse(cached);
    }

    return null;
  }

  /**
   * Mettre en cache un résultat de validation par hash
   */
  public async cacheValidationResult(
    codeHash: string,
    validationResult: any,
    options?: CacheOptions
  ): Promise<void> {
    const key = `${this.VALIDATION_PREFIX}${codeHash}`;
    const ttl = options?.ttl || this.VALIDATION_CACHE_TTL;

    this.set(key, JSON.stringify(validationResult), ttl);

    if (process.env.NODE_ENV !== 'test') {
      console.debug('Cached validation result by hash', {
        codeHash: codeHash.slice(0, 16),
        ttl,
        isValid: validationResult.isValid,
      });
    }
  }

  /**
   * Obtenir une session
   */
  public async getSession(sessionId: string): Promise<SessionData | null> {
    const key = this.generateSessionKey(sessionId);
    const cached = this.get(key);

    if (cached) {
      if (process.env.NODE_ENV !== 'test') {
        console.debug('Cache hit for session', { sessionId });
      }
      return JSON.parse(cached);
    }

    return null;
  }

  /**
   * Mettre en cache une session
   */
  public async cacheSession(
    sessionId: string,
    sessionData: SessionData,
    options?: CacheOptions
  ): Promise<void> {
    const key = this.generateSessionKey(sessionId);
    const ttl = options?.ttl || this.SESSION_CACHE_TTL;

    // Mettre à jour le timestamp d'activité
    sessionData.lastActivity = Date.now();

    this.set(key, JSON.stringify(sessionData), ttl);

    if (process.env.NODE_ENV !== 'test') {
      console.debug('Cached session', {
        sessionId,
        ttl,
        userId: sessionData.userId,
      });
    }
  }

  /**
   * Supprimer une session
   */
  public async deleteSession(sessionId: string): Promise<void> {
    const key = this.generateSessionKey(sessionId);
    this.del(key);

    if (process.env.NODE_ENV !== 'test') {
      console.debug('Deleted session', { sessionId });
    }
  }

  /**
   * Effacer tout le cache
   */
  public async clearAll(): Promise<void> {
    try {
      this.db.exec('DELETE FROM cache');

      if (process.env.NODE_ENV !== 'test') {
        console.info('Cleared all cache data');
      }
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /**
   * Obtenir les statistiques du cache
   */
  public async getStats(): Promise<any> {
    try {
      const totalStmt = this.db.prepare('SELECT COUNT(*) as count FROM cache');
      const total = totalStmt.get();

      const expiredStmt = this.db.prepare(
        'SELECT COUNT(*) as count FROM cache WHERE expiresAt < ?'
      );
      const expired = expiredStmt.get(Date.now());

      const sizeStmt = this.db.prepare(
        'SELECT SUM(LENGTH(value)) as size FROM cache'
      );
      const size = sizeStmt.get();

      return {
        totalEntries: total.count,
        expiredEntries: expired.count,
        activeEntries: total.count - expired.count,
        totalSize: size.size || 0,
        connected: true,
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return null;
    }
  }

  /**
   * Générer une clé de cache pour les réponses LLM
   */
  private generateLLMKey(prompt: string): string {
    const hash = this.hashString(prompt);
    return `${this.LLM_PREFIX}${hash}`;
  }

  /**
   * Générer une clé de cache pour les résultats de validation
   */
  private generateValidationKey(code: string): string {
    const hash = this.hashString(code);
    return `${this.VALIDATION_PREFIX}${hash}`;
  }

  /**
   * Générer une clé de cache pour les sessions
   */
  private generateSessionKey(sessionId: string): string {
    return `${this.SESSION_PREFIX}${sessionId}`;
  }

  /**
   * Hasher une chaîne avec SHA-256
   */
  private hashString(input: string): string {
    return crypto.createHash('sha256').update(input).digest('hex');
  }

  /**
   * Fermer la connexion à la base de données
   */
  public async disconnect(): Promise<void> {
    try {
      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
        this.cleanupInterval = null;
      }

      if (this.db) {
        this.db.close();
      }

      if (process.env.NODE_ENV !== 'test') {
        console.info('SQLite cache disconnected');
      }
    } catch (error) {
      console.error('Error disconnecting from SQLite:', error);
    }
  }

  /**
   * Vérifier si la connexion est active
   */
  public isConnected(): boolean {
    try {
      return this.db && this.db.open;
    } catch {
      return false;
    }
  }

  /**
   * Ping pour vérifier la connexion
   */
  public async ping(): Promise<string> {
    try {
      const stmt = this.db.prepare('SELECT 1');
      stmt.get();
      return 'PONG';
    } catch (error) {
      console.error('Error pinging SQLite:', error);
      throw error;
    }
  }

  /**
   * Effacer les clés correspondant à un pattern
   */
  public async clearPattern(pattern: string): Promise<number> {
    try {
      // Convertir le pattern Redis en pattern SQL LIKE
      const sqlPattern = pattern.replace('*', '%');

      const stmt = this.db.prepare('DELETE FROM cache WHERE key LIKE ?');
      const result = stmt.run(sqlPattern);

      if (result.changes > 0 && process.env.NODE_ENV !== 'test') {
        console.info(
          `Cleared ${result.changes} keys matching pattern: ${pattern}`
        );
      }

      return result.changes;
    } catch (error) {
      console.error('Error clearing pattern:', error);
      throw error;
    }
  }

  /**
   * Obtenir toutes les clés correspondant à un pattern
   */
  public async keys(pattern: string): Promise<string[]> {
    try {
      const sqlPattern = pattern.replace('*', '%');
      const stmt = this.db.prepare('SELECT key FROM cache WHERE key LIKE ?');
      const rows = stmt.all(sqlPattern);

      return rows.map((row: any) => row.key);
    } catch (error) {
      console.error('Error getting keys:', error);
      return [];
    }
  }
}
