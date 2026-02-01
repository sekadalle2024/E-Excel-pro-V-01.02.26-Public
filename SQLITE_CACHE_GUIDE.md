# Guide d'Utilisation du Cache SQLite

## 🎯 Pourquoi SQLite au lieu de Redis ?

Vous avez raison de vouloir éviter Docker ! SQLite est une excellente alternative :

- ✅ **Aucun service externe** - Pas de Docker, pas de Redis à installer
- ✅ **Fichier local simple** - Tout dans `data/cache.db`
- ✅ **Installation facile** - Juste `npm install`
- ✅ **Performance excellente** - Parfait pour un add-in Excel
- ✅ **Portable** - Fonctionne partout

## 📦 Installation

```bash
# Installer la dépendance SQLite
npm install better-sqlite3 @types/better-sqlite3
```

C'est tout ! Pas besoin de Docker ou de service externe.

## 🚀 Démarrage Rapide

### 1. L'application utilise automatiquement SQLite

Le cache SQLite est déjà configuré dans le code. Au premier démarrage :

```bash
npm run dev
```

Le fichier `data/cache.db` sera créé automatiquement.

### 2. Vérifier que ça fonctionne

```bash
# Voir les statistiques du cache
npm run cache:stats
```

Vous verrez :
```
📊 Cache Statistics
==================================================

📈 General Statistics:
  Total Entries:    0
  Active Entries:   0
  Expired Entries:  0
  Total Size:       0 Bytes
  Connected:        ✅

⚡ Performance:
  Ping Time:        2ms
  Status:           ✅ Excellent
```

## 📁 Structure des Fichiers

```
votre-projet/
├── data/
│   └── cache.db          # Base de données SQLite (créée automatiquement)
├── src/
│   └── server/
│       └── services/
│           ├── CacheService.ts        # Ancienne version Redis
│           └── SQLiteCacheService.ts  # Nouvelle version SQLite ✨
└── scripts/
    ├── cache-stats.js    # Voir les stats
    └── clear-cache.js    # Nettoyer le cache
```

## 🛠️ Commandes Utiles

### Voir les statistiques

```bash
npm run cache:stats
```

Affiche :
- Nombre d'entrées dans le cache
- Taille du cache
- Taux de cache hit
- Performance (temps de ping)

### Nettoyer le cache

```bash
# Nettoyer tout le cache
npm run cache:clear

# Nettoyer seulement les réponses LLM
npm run cache:clear llm

# Nettoyer seulement les validations
npm run cache:clear validation

# Nettoyer seulement les sessions
npm run cache:clear session
```

### Inspecter le cache manuellement

Si vous avez `sqlite3` installé :

```bash
# Ouvrir la base de données
sqlite3 data/cache.db

# Commandes utiles
.tables                          # Voir les tables
SELECT COUNT(*) FROM cache;      # Nombre d'entrées
SELECT * FROM cache LIMIT 5;     # Voir quelques entrées
.schema cache                    # Voir la structure
.quit                            # Quitter
```

## 🔧 Configuration (Optionnel)

Par défaut, le cache utilise `data/cache.db`. Pour changer :

**Fichier `.env` :**
```bash
# Chemin personnalisé pour la base de données
CACHE_DB_PATH=./mon-cache.db
```

**Dans le code :**
```typescript
import { SQLiteCacheService } from './services/SQLiteCacheService';

// Chemin par défaut (data/cache.db)
const cache = new SQLiteCacheService();

// Chemin personnalisé
const cache = new SQLiteCacheService('./mon-cache.db');

// Base en mémoire (pour les tests)
const cache = new SQLiteCacheService(':memory:');
```

## 📊 Fonctionnement du Cache

### Gestion Automatique des Expirations

Le cache nettoie automatiquement les entrées expirées :

- **Vérification à la lecture** - Les entrées expirées ne sont jamais retournées
- **Nettoyage automatique** - Toutes les 5 minutes en arrière-plan
- **Index optimisé** - Requêtes rapides sur les dates d'expiration

### Durées de Vie (TTL)

| Type de Cache | TTL | Description |
|---------------|-----|-------------|
| Réponses LLM | 1 heure | Réponses de l'IA |
| Validations | 24 heures | Résultats de validation de code |
| Sessions | 30 minutes | Sessions utilisateur |

### Exemple d'Utilisation

```typescript
import { SQLiteCacheService } from './services/SQLiteCacheService';

const cache = new SQLiteCacheService();

// Mettre en cache une réponse LLM
await cache.cacheResponse('Create DCF model', 'generated code...');

// Récupérer du cache
const cached = await cache.getCachedResponse('Create DCF model');
if (cached) {
  console.log('Cache hit! 🎉');
} else {
  console.log('Cache miss, generating...');
}

// Statistiques
const stats = await cache.getStats();
console.log(`Cache has ${stats.activeEntries} entries`);
```

## 🎯 Avantages pour Votre Projet

### 1. Simplicité

**Avant (avec Redis) :**
```bash
# Démarrer Redis
docker-compose up redis

# Attendre que Redis démarre...
# Vérifier que Redis fonctionne...
# Gérer les erreurs de connexion...

npm run dev
```

**Maintenant (avec SQLite) :**
```bash
npm run dev  # C'est tout ! 🎉
```

### 2. Développement

- Pas besoin de Docker Desktop
- Pas de service à gérer
- Fonctionne hors ligne
- Démarrage instantané

### 3. Déploiement

- Un seul fichier à sauvegarder (`cache.db`)
- Pas de service externe à configurer
- Fonctionne sur n'importe quel serveur

### 4. Débogage

```bash
# Voir exactement ce qui est dans le cache
sqlite3 data/cache.db "SELECT key, LENGTH(value) as size FROM cache"

# Trouver les entrées expirées
sqlite3 data/cache.db "SELECT COUNT(*) FROM cache WHERE expiresAt < $(date +%s)000"
```

## 🔄 Migration depuis Redis

Si vous utilisiez Redis avant, pas de panique ! Les deux systèmes ont la même interface.

### Changements Nécessaires

1. **Installer SQLite :**
   ```bash
   npm install better-sqlite3 @types/better-sqlite3
   ```

2. **Remplacer les imports :**
   ```typescript
   // Avant
   import { CacheService } from './services/CacheService';
   
   // Après
   import { SQLiteCacheService } from './services/SQLiteCacheService';
   ```

3. **Mettre à jour l'initialisation :**
   ```typescript
   // Avant
   const cache = new CacheService('redis://localhost:6379');
   
   // Après
   const cache = new SQLiteCacheService(); // C'est tout !
   ```

### Pas de Migration de Données Nécessaire

Le cache se reconstruit naturellement avec l'utilisation. Pas besoin de migrer les données existantes.

## 📈 Performance

SQLite offre d'excellentes performances pour ce cas d'usage :

| Opération | Temps Moyen |
|-----------|-------------|
| Lecture | ~0.1ms |
| Écriture | ~0.5ms |
| Nettoyage | Automatique |

Pour un add-in Excel, c'est largement suffisant !

## 🐛 Dépannage

### Le fichier cache.db n'est pas créé

```bash
# Vérifier que le dossier data existe
ls -la data/

# Si non, le créer
mkdir data
```

### Erreur "better-sqlite3 not found"

```bash
# Installer la dépendance
npm install better-sqlite3 @types/better-sqlite3

# Rebuild si nécessaire (Windows)
npm rebuild better-sqlite3
```

### Le cache semble ne pas fonctionner

```bash
# Vérifier les stats
npm run cache:stats

# Nettoyer et redémarrer
npm run cache:clear
npm run dev
```

### Erreur de permissions

```bash
# Sur Linux/Mac, donner les permissions
chmod 755 data
chmod 644 data/cache.db
```

## 📝 Comparaison Redis vs SQLite

| Aspect | Redis | SQLite |
|--------|-------|--------|
| **Installation** | Docker requis | npm install |
| **Configuration** | Service externe | Fichier local |
| **Démarrage** | `docker-compose up` | Automatique |
| **Performance** | Très rapide (RAM) | Rapide (Disque + cache) |
| **Complexité** | Moyenne | Faible |
| **Dépendances** | Docker, Redis | Aucune |
| **Portabilité** | Nécessite service | Fichier unique |
| **Idéal pour** | Applications distribuées | Applications locales |

**Pour un add-in Excel : SQLite est le choix parfait ! ✅**

## 🎓 En Résumé

1. **Installer :**
   ```bash
   npm install better-sqlite3 @types/better-sqlite3
   ```

2. **Démarrer :**
   ```bash
   npm run dev
   ```

3. **Vérifier :**
   ```bash
   npm run cache:stats
   ```

C'est tout ! Pas de Docker, pas de Redis, pas de complications. 🎉

## 📚 Ressources

- [Documentation SQLite](https://www.sqlite.org/docs.html)
- [better-sqlite3 sur npm](https://www.npmjs.com/package/better-sqlite3)
- [Guide de migration complet](./MIGRATION_REDIS_TO_SQLITE.md)

## ❓ Questions Fréquentes

**Q: SQLite est-il assez rapide ?**  
R: Oui ! Pour un add-in Excel, SQLite est largement suffisant. Les lectures prennent ~0.1ms.

**Q: Puis-je utiliser les deux (Redis et SQLite) ?**  
R: Oui, mais ce n'est pas recommandé. Choisissez-en un.

**Q: Que se passe-t-il si je supprime cache.db ?**  
R: Aucun problème ! Le fichier sera recréé et le cache se reconstituera avec l'utilisation.

**Q: Le cache est-il partagé entre plusieurs instances ?**  
R: Non, chaque instance a son propre fichier. Pour un cache partagé, utilisez Redis.

**Q: Puis-je revenir à Redis ?**  
R: Oui, les deux services ont la même interface. Il suffit de changer l'import.

---

**Besoin d'aide ?** Consultez le [guide de migration complet](./MIGRATION_REDIS_TO_SQLITE.md) ou ouvrez une issue.
