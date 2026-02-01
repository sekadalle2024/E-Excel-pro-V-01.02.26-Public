# Migration de Redis vers SQLite

## Pourquoi SQLite ?

SQLite offre plusieurs avantages pour ce projet :

✅ **Pas de Docker requis** - Fonctionne directement avec Node.js  
✅ **Fichier local simple** - Tout le cache dans `data/cache.db`  
✅ **Zéro configuration** - Aucun service externe à gérer  
✅ **Même interface** - API identique à CacheService  
✅ **Performance suffisante** - Excellent pour un add-in Excel  
✅ **Portable** - Fonctionne sur Windows, Mac, Linux  

## Installation

```bash
# Installer better-sqlite3
npm install better-sqlite3 @types/better-sqlite3
```

## Changements de Code

### 1. Remplacer CacheService par SQLiteCacheService

**Avant (avec Redis):**
```typescript
import { CacheService } from './services/CacheService';

const cacheService = new CacheService('redis://localhost:6379');
```

**Après (avec SQLite):**
```typescript
import { SQLiteCacheService } from './services/SQLiteCacheService';

const cacheService = new SQLiteCacheService(); // Utilise data/cache.db par défaut
// Ou spécifier un chemin personnalisé:
// const cacheService = new SQLiteCacheService('./my-cache.db');
```

### 2. Mettre à jour LLMService

**Fichier:** `src/server/services/LLMService.ts`

```typescript
// Remplacer l'import
import { SQLiteCacheService } from './SQLiteCacheService';

// Dans le constructeur
constructor(
  keyRotator: GoogleAIKeyRotator,
  cacheService?: SQLiteCacheService
) {
  this.keyRotator = keyRotator;
  this.cacheService = cacheService || new SQLiteCacheService();
}
```

### 3. Mettre à jour le serveur principal

**Fichier:** `src/server/index.ts`

```typescript
import { SQLiteCacheService } from './services/SQLiteCacheService';

// Initialiser le cache SQLite
const cacheService = new SQLiteCacheService();

// Utiliser avec LLMService
const llmService = new LLMService(keyRotator, cacheService);
```

### 4. Mettre à jour les tests

**Fichier:** `tests/integration/FinalIntegration.test.ts`

```typescript
import { SQLiteCacheService } from '../../src/server/services/SQLiteCacheService';

describe('Final Integration Tests', () => {
  let cacheService: SQLiteCacheService;

  beforeAll(async () => {
    // Utiliser une base de données en mémoire pour les tests
    cacheService = new SQLiteCacheService(':memory:');
  });

  afterAll(async () => {
    await cacheService.disconnect();
  });

  beforeEach(async () => {
    await cacheService.clearAll();
  });

  // ... reste des tests
});
```

## API Identique

L'API de `SQLiteCacheService` est identique à `CacheService` :

```typescript
// Mettre en cache une réponse LLM
await cacheService.cacheResponse(prompt, response);
await cacheService.cacheResponse(prompt, response, 3600); // TTL personnalisé

// Récupérer une réponse en cache
const cached = await cacheService.getCachedResponse(prompt);

// Mettre en cache un résultat de validation
await cacheService.cacheValidation(code, validationResult);
const validation = await cacheService.getCachedValidation(code);

// Gérer les sessions
await cacheService.cacheSession(sessionId, sessionData);
const session = await cacheService.getSession(sessionId);
await cacheService.deleteSession(sessionId);

// Statistiques
const stats = await cacheService.getStats();

// Nettoyage
await cacheService.clearAll();
await cacheService.clearPattern('llm:*');

// Connexion
const isConnected = cacheService.isConnected();
await cacheService.ping(); // Retourne 'PONG'
await cacheService.disconnect();
```

## Fonctionnalités

### Gestion Automatique des TTL

SQLite gère automatiquement l'expiration des entrées :

- **Nettoyage automatique** toutes les 5 minutes
- **Vérification à la lecture** - Les entrées expirées ne sont jamais retournées
- **Index optimisé** sur `expiresAt` pour des performances maximales

### Structure de la Base de Données

```sql
CREATE TABLE cache (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  expiresAt INTEGER NOT NULL
);

CREATE INDEX idx_expiresAt ON cache(expiresAt);
```

### Statistiques du Cache

```typescript
const stats = await cacheService.getStats();
console.log(stats);
```

Retourne :
```json
{
  "totalEntries": 150,
  "expiredEntries": 12,
  "activeEntries": 138,
  "totalSize": 524288,
  "connected": true
}
```

## Comparaison Redis vs SQLite

| Fonctionnalité | Redis | SQLite |
|----------------|-------|--------|
| Installation | Docker requis | npm install |
| Configuration | Service externe | Fichier local |
| Performance | Très rapide | Rapide |
| Persistance | Optionnelle | Automatique |
| Mémoire | RAM | Disque + cache |
| Complexité | Moyenne | Faible |
| Portabilité | Nécessite service | Fichier unique |

## Performance

Pour un add-in Excel, SQLite offre d'excellentes performances :

- **Lecture** : ~0.1ms par requête
- **Écriture** : ~0.5ms par requête
- **Nettoyage** : Automatique en arrière-plan
- **Taille** : Fichier compact (~1MB pour 1000 entrées)

## Fichiers Générés

```
data/
  └── cache.db          # Base de données SQLite
```

Le dossier `data/` est créé automatiquement au premier démarrage.

## Scripts de Gestion

### Voir les statistiques du cache

```javascript
// scripts/cache-stats.js
import { SQLiteCacheService } from './src/server/services/SQLiteCacheService.js';

const cache = new SQLiteCacheService();
const stats = await cache.getStats();
console.log('Cache Statistics:', stats);
await cache.disconnect();
```

### Nettoyer le cache

```javascript
// scripts/clear-cache.js
import { SQLiteCacheService } from './src/server/services/SQLiteCacheService.js';

const cache = new SQLiteCacheService();
await cache.clearAll();
console.log('Cache cleared');
await cache.disconnect();
```

### Inspecter le cache

```bash
# Utiliser sqlite3 CLI
sqlite3 data/cache.db

# Commandes utiles
.tables                          # Lister les tables
SELECT COUNT(*) FROM cache;      # Nombre d'entrées
SELECT * FROM cache LIMIT 10;    # Voir les entrées
.schema cache                    # Voir la structure
```

## Migration des Données Existantes

Si vous avez des données dans Redis que vous souhaitez migrer :

```javascript
// scripts/migrate-redis-to-sqlite.js
import Redis from 'ioredis';
import { SQLiteCacheService } from './src/server/services/SQLiteCacheService.js';

const redis = new Redis();
const sqlite = new SQLiteCacheService();

// Récupérer toutes les clés Redis
const keys = await redis.keys('*');

for (const key of keys) {
  const value = await redis.get(key);
  const ttl = await redis.ttl(key);
  
  if (value && ttl > 0) {
    // Extraire le type de clé
    if (key.startsWith('llm:')) {
      // Reconstruire le prompt (impossible sans le prompt original)
      // Vous devrez adapter selon vos besoins
    }
  }
}

await redis.quit();
await sqlite.disconnect();
console.log('Migration complete');
```

**Note:** La migration complète des données n'est généralement pas nécessaire car le cache se reconstruit naturellement avec l'utilisation.

## Mise à Jour du .env

Vous pouvez supprimer les variables Redis de votre `.env` :

```bash
# Avant
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379

# Après (optionnel)
CACHE_DB_PATH=./data/cache.db  # Chemin personnalisé si nécessaire
```

## Mise à Jour du docker-compose.yml

Vous pouvez supprimer le service Redis :

```yaml
# Avant
services:
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

# Après - Plus besoin de Redis !
services:
  # Autres services si nécessaire
```

## Tests

Les tests fonctionnent de la même manière, mais utilisent une base en mémoire :

```typescript
// Base en mémoire pour les tests (plus rapide)
const cacheService = new SQLiteCacheService(':memory:');

// Ou fichier temporaire
const cacheService = new SQLiteCacheService('./test-cache.db');
```

## Avantages pour le Développement

1. **Démarrage instantané** - Pas besoin de `docker-compose up`
2. **Débogage facile** - Inspecter le cache avec sqlite3
3. **Portable** - Fonctionne partout où Node.js fonctionne
4. **Simple** - Un seul fichier à gérer

## Commandes Mises à Jour

```bash
# Avant (avec Redis)
docker-compose up redis          # Démarrer Redis
npm run redis:clear              # Nettoyer Redis
npm run dev                      # Démarrer l'app

# Après (avec SQLite)
npm run dev                      # C'est tout ! 🎉
```

## Rollback vers Redis

Si vous souhaitez revenir à Redis, il suffit de :

1. Réimporter `CacheService` au lieu de `SQLiteCacheService`
2. Redémarrer Redis avec `docker-compose up redis`
3. Les deux services ont la même interface

## Conclusion

SQLite est une excellente alternative à Redis pour ce projet :

✅ Plus simple à configurer  
✅ Pas de dépendances externes  
✅ Performance suffisante  
✅ Fichier local facile à gérer  
✅ Parfait pour un add-in Excel  

Pour installer et migrer :

```bash
# 1. Installer la dépendance
npm install better-sqlite3 @types/better-sqlite3

# 2. Remplacer les imports dans le code
# CacheService → SQLiteCacheService

# 3. Démarrer l'application
npm run dev

# C'est tout ! Le fichier cache.db sera créé automatiquement
```
