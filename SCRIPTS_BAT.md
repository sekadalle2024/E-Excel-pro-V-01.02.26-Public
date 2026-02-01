# 🚀 Scripts de Lancement Windows (.bat)

## 📋 Scripts Disponibles

J'ai créé plusieurs scripts `.bat` pour faciliter l'utilisation de l'application sur Windows.

### 1. `start.bat` - Lancement Complet ⭐

**Le script principal recommandé**

Lance l'application dans **deux terminaux** :
- **Terminal 1** : Application (Frontend + Backend)
- **Terminal 2** : Logs en temps réel

```bash
# Double-cliquez sur le fichier ou exécutez :
start.bat
```

**Ce qu'il fait :**
1. ✅ Vérifie que Node.js est installé
2. ✅ Installe les dépendances si nécessaire
3. ✅ Vérifie que le fichier `.env` existe
4. ✅ Génère les certificats HTTPS si nécessaire
5. ✅ Lance l'application dans un terminal
6. ✅ Lance les logs dans un autre terminal

**Résultat :**
- Frontend : https://localhost:3000
- Backend : https://localhost:3001
- Logs en temps réel dans un terminal séparé

---

### 2. `start-simple.bat` - Lancement Simple

Lance uniquement l'application (sans terminal de logs séparé).

```bash
start-simple.bat
```

**Utiliser si :**
- Vous voulez un seul terminal
- Vous n'avez pas besoin de voir les logs en temps réel
- Vous préférez une interface plus simple

---

### 3. `load-excel.bat` - Charger dans Excel

Charge l'add-in dans Excel Desktop.

```bash
load-excel.bat
```

**Ce qu'il fait :**
1. ✅ Vérifie que l'application est démarrée
2. ✅ Charge l'add-in dans Excel
3. ✅ Affiche les instructions

**Important :** Lancez d'abord `start.bat` avant d'exécuter ce script.

---

### 4. `stop.bat` - Arrêter l'Application

Arrête tous les processus Node.js de l'application.

```bash
stop.bat
```

**Ce qu'il fait :**
- Trouve les processus sur les ports 3000 et 3001
- Les arrête proprement
- Libère les ports

**Utiliser si :**
- L'application ne répond plus
- Vous voulez redémarrer proprement
- Les ports sont bloqués

---

### 5. `cache-stats.bat` - Statistiques du Cache

Affiche les statistiques du cache SQLite.

```bash
cache-stats.bat
```

**Affiche :**
- Nombre d'entrées dans le cache
- Taille du cache
- Taux de cache hit
- Performance

---

## 🎯 Utilisation Typique

### Première Utilisation

```bash
# 1. Lancer l'application
start.bat

# 2. Attendre que l'application démarre (30 secondes)

# 3. Charger dans Excel
load-excel.bat

# 4. Ouvrir Excel et utiliser l'add-in
```

### Utilisation Quotidienne

```bash
# Lancer l'application
start.bat

# Utiliser Excel avec l'add-in
# (déjà chargé depuis la première fois)
```

### Arrêter l'Application

```bash
# Option 1 : Fermer les terminaux
# Fermez simplement les fenêtres de terminal

# Option 2 : Utiliser le script
stop.bat
```

---

## 📊 Détails des Scripts

### start.bat - Détails

**Vérifications :**
- ✅ Node.js installé
- ✅ npm installé
- ✅ node_modules présent
- ✅ Fichier .env présent
- ✅ Certificats HTTPS générés

**Terminaux lancés :**

**Terminal 1 - Application :**
```
========================================
  AI Financial Modeler - Application
  Frontend: https://localhost:3000
  Backend:  https://localhost:3001
========================================

> npm run dev
```

**Terminal 2 - Logs :**
```
========================================
  AI Financial Modeler - Logs
  Logs en temps réel
========================================

> npm run logs:follow
```

---

### load-excel.bat - Détails

**Vérifications :**
- ✅ Node.js installé
- ✅ Application démarrée (vérifie https://localhost:3001/api/health)

**Actions :**
1. Exécute `npm run sideload`
2. Charge le manifeste dans Excel
3. Affiche les instructions

**Après exécution :**
- L'add-in est disponible dans Excel
- Allez dans **Insertion > Mes compléments**
- Cliquez sur l'add-in pour l'ouvrir

---

### stop.bat - Détails

**Actions :**
1. Recherche les processus sur le port 3000 (Frontend)
2. Recherche les processus sur le port 3001 (Backend)
3. Arrête tous les processus trouvés
4. Libère les ports

**Utiliser si :**
- Erreur "Port already in use"
- L'application ne répond plus
- Vous voulez redémarrer proprement

---

### cache-stats.bat - Détails

**Affiche :**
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

## 🔧 Personnalisation

### Modifier les Ports

Si vous voulez utiliser d'autres ports, éditez le fichier `.env` :

```bash
PORT=3002  # Au lieu de 3001
```

Puis modifiez aussi `vite.config.ts` pour le frontend.

### Désactiver les Logs Automatiques

Si vous ne voulez pas le terminal de logs, utilisez `start-simple.bat` au lieu de `start.bat`.

---

## 🐛 Dépannage

### Erreur "Node.js n'est pas installé"

**Solution :**
1. Installez Node.js depuis https://nodejs.org/
2. Redémarrez votre terminal
3. Réessayez

### Erreur "Port already in use"

**Solution :**
```bash
# Arrêter l'application
stop.bat

# Relancer
start.bat
```

### L'add-in ne se charge pas

**Solution :**
```bash
# 1. Vérifier que l'application est démarrée
curl -k https://localhost:3001/api/health

# 2. Retirer l'add-in
npm run sideload:clear

# 3. Recharger
load-excel.bat
```

### Les certificats HTTPS ne sont pas générés

**Solution :**
```bash
# Générer manuellement
npm run generate-certs

# Puis relancer
start.bat
```

---

## 📝 Commandes Équivalentes

Si vous préférez utiliser npm directement :

| Script BAT | Commande npm |
|------------|--------------|
| `start.bat` | `npm run dev` (+ logs séparés) |
| `start-simple.bat` | `npm run dev` |
| `load-excel.bat` | `npm run sideload` |
| `cache-stats.bat` | `npm run cache:stats` |

---

## 🎓 Exemples d'Utilisation

### Scénario 1 : Première Installation

```bash
# 1. Cloner le projet
git clone <url>
cd ai-financial-modeler

# 2. Le fichier .env est déjà créé avec vos clés

# 3. Lancer l'application
start.bat

# 4. Charger dans Excel
load-excel.bat

# 5. Utiliser !
```

### Scénario 2 : Développement Quotidien

```bash
# Matin : Lancer l'application
start.bat

# Travailler avec Excel...

# Soir : Arrêter
stop.bat
```

### Scénario 3 : Vérifier le Cache

```bash
# Voir les stats
cache-stats.bat

# Si besoin, nettoyer
npm run cache:clear
```

### Scénario 4 : Problème de Port

```bash
# Arrêter tout
stop.bat

# Attendre 5 secondes

# Relancer
start.bat
```

---

## ✅ Avantages des Scripts BAT

✅ **Simple** - Double-clic pour lancer  
✅ **Automatique** - Vérifie tout avant de lancer  
✅ **Deux terminaux** - Application + Logs séparés  
✅ **Robuste** - Gère les erreurs courantes  
✅ **Informatif** - Messages clairs à chaque étape  

---

## 🎉 Résumé

**Pour démarrer rapidement :**

1. **Double-cliquez sur `start.bat`**
2. **Attendez 30 secondes**
3. **Double-cliquez sur `load-excel.bat`**
4. **Ouvrez Excel et utilisez l'add-in !**

**C'est tout !** 🚀

---

## 📚 Voir Aussi

- `CONFIGURATION_COMPLETE.md` - Configuration des clés API
- `DEMARRAGE_RAPIDE.md` - Guide de démarrage complet
- `PRET_A_UTILISER.md` - Guide ultra-rapide
- `README.md` - Documentation complète
