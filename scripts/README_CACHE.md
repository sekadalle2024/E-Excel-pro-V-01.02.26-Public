# Scripts de Gestion du Cache SQLite

Ce dossier contient des scripts utilitaires pour gérer le cache SQLite.

## 📋 Scripts Disponibles

### 1. cache-stats.js

Affiche les statistiques détaillées du cache.

**Usage :**
```bash
npm run cache:stats
```

**Affiche :**
- Nombre total d'entrées
- Entrées actives vs expirées
- Taille du cache
- Répartition par type (LLM, validation, session)
- Taux de cache hit
- Performance (temps de ping)

**Exemple de sortie :**
```
📊 Cache Statistics
==================================================

📈 General Statistics:
  Total Entries:    42
  Active Entries:   38
  Expired Entries:  4
  Total Size:       156 KB
  Connected:        ✅

🔑 Keys by Type:
  LLM Responses:    25
  Validations:      10
  Sessions:         3

📊 Cache Performance:
  Cache Hit Rate:   90.5%
  Efficiency:       ✅ Excellent

⚡ Performance:
  Ping Time:        2ms
  Status:           ✅ Excellent
```

---

### 2. clear-cache.js

Nettoie le cache (tout ou par type).

**Usage :**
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

**Exemple de sortie :**
```
🧹 Cache Cleanup
==================================================

📊 Before: 42 entries

🗑️  Clearing LLM responses...

✅ Cleared 25 entries
📊 After: 17 entries remaining
```

---

## 🔧 Utilisation Avancée

### Exécuter directement avec Node

```bash
# Statistiques
node scripts/cache-stats.js

# Nettoyage
node scripts/clear-cache.js
node scripts/clear-cache.js llm
node scripts/clear-cache.js validation
node scripts/clear-cache.js session
```

### Intégration dans d'autres scripts

```javascript
import { SQLiteCacheService } from '../src/server/services/SQLiteCacheService.js';

const cache = new SQLiteCacheService();

// Obtenir les stats
const stats = await cache.getStats();
console.log('Cache entries:', stats.totalEntries);

// Nettoyer
await cache.clearAll();

// Fermer la connexion
await cache.disconnect();
```

---

## 📊 Comprendre les Statistiques

### Total Entries
Nombre total d'entrées dans le cache (actives + expirées).

### Active Entries
Entrées valides qui n'ont pas encore expiré.

### Expired Entries
Entrées qui ont dépassé leur TTL mais pas encore nettoyées.

### Total Size
Taille totale des données en cache (en bytes, KB, MB).

### Cache Hit Rate
Pourcentage d'entrées actives par rapport au total.
- **>80%** : Excellent
- **60-80%** : Bon
- **<60%** : Nécessite optimisation

### Ping Time
Temps de réponse de la base de données.
- **<10ms** : Excellent
- **10-50ms** : Bon
- **>50ms** : Lent (vérifier le disque)

---

## 🎯 Cas d'Usage

### Développement

```bash
# Voir l'état du cache pendant le développement
npm run cache:stats

# Nettoyer entre les tests
npm run cache:clear
```

### Débogage

```bash
# Vérifier si le cache fonctionne
npm run cache:stats

# Nettoyer un type spécifique si problème
npm run cache:clear llm
```

### Maintenance

```bash
# Nettoyer périodiquement
npm run cache:clear

# Vérifier la taille
npm run cache:stats
```

---

## 🐛 Dépannage

### "Cannot find module SQLiteCacheService"

```bash
# Vérifier que better-sqlite3 est installé
npm install better-sqlite3 @types/better-sqlite3
```

### "ENOENT: no such file or directory"

```bash
# Créer le dossier data
mkdir data

# Redémarrer l'application
npm run dev
```

### "Database is locked"

```bash
# Arrêter l'application
# Puis nettoyer
npm run cache:clear
```

---

## 📝 Notes

- Les scripts utilisent le même fichier de cache que l'application (`data/cache.db`)
- Le nettoyage automatique se fait toutes les 5 minutes en arrière-plan
- Les entrées expirées ne sont jamais retournées, même si pas encore nettoyées
- Les scripts ferment proprement la connexion après utilisation

---

## 🔗 Voir Aussi

- [Guide d'utilisation SQLite](../SQLITE_CACHE_GUIDE.md)
- [Guide de migration](../MIGRATION_REDIS_TO_SQLITE.md)
- [Implémentation](../CACHE_SQLITE_IMPLEMENTATION.md)
