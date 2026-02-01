# 🚀 Démarrage Rapide - AI Financial Modeler

## ✅ Prérequis

- Node.js 18+ installé
- Excel Desktop (Windows ou Mac)
- Clés API Google AI (Gemini)

## 📦 Installation

```bash
# 1. Installer les dépendances
npm install

# 2. Créer le fichier .env
cp .env.example .env
```

## 🔑 Configuration

Éditez le fichier `.env` et ajoutez vos clés API Google AI :

```bash
# Clés API Google AI (Gemini)
GOOGLE_AI_KEY_1=votre-clé-api-1
GOOGLE_AI_KEY_2=votre-clé-api-2
GOOGLE_AI_KEY_3=votre-clé-api-3

# JWT Secret (changez en production)
JWT_SECRET=votre-secret-jwt-securise

# Port du serveur (optionnel)
PORT=3001
```

**Comment obtenir une clé API Google AI :**
1. Allez sur https://makersuite.google.com/app/apikey
2. Créez un nouveau projet
3. Générez une clé API
4. Copiez la clé dans votre fichier `.env`

## 🎯 Démarrage

```bash
# Démarrer l'application (frontend + backend)
npm run dev
```

Cette commande va :
1. Générer les certificats HTTPS automatiquement
2. Démarrer le serveur backend sur https://localhost:3001
3. Démarrer le frontend sur https://localhost:3000
4. Créer automatiquement le cache SQLite dans `data/cache.db`

## 📱 Charger l'Add-in dans Excel

### Option 1 : Sideload Automatique (Recommandé)

```bash
npm run sideload
```

Cette commande charge automatiquement l'add-in dans Excel.

### Option 2 : Sideload Manuel

1. Ouvrez Excel Desktop
2. Allez dans **Insertion** > **Mes compléments**
3. Cliquez sur **Charger un complément personnalisé**
4. Sélectionnez le fichier `manifest.xml` du projet

## 🎉 Utilisation

1. **Ouvrez Excel** - L'add-in devrait apparaître dans le ruban
2. **Cliquez sur l'icône** de l'add-in pour ouvrir le panneau
3. **Tapez votre demande** :
   - "Créer un modèle DCF sur 5 ans"
   - "Générer une analyse de scénarios"
   - "Créer un modèle LBO"
4. **Examinez le code** généré dans l'aperçu
5. **Cliquez sur Exécuter** pour créer le modèle dans Excel

## 🛠️ Commandes Utiles

```bash
# Développement
npm run dev                    # Démarrer l'application
npm run dev:frontend           # Frontend seulement
npm run dev:backend            # Backend seulement

# Build
npm run build                  # Build complet
npm run build:frontend         # Build frontend
npm run build:backend          # Build backend

# Tests
npm test                       # Tests unitaires
npm run test:watch             # Tests en mode watch
npm run test:e2e               # Tests end-to-end

# Cache SQLite
npm run cache:stats            # Voir les statistiques du cache
npm run cache:clear            # Nettoyer le cache

# Logs
npm run logs                   # Voir les logs
npm run logs:follow            # Suivre les logs en temps réel

# Add-in
npm run sideload               # Charger l'add-in dans Excel
npm run sideload:clear         # Retirer l'add-in d'Excel
```

## 📊 Vérifier que Tout Fonctionne

### 1. Vérifier le Backend

```bash
# Dans un navigateur ou avec curl
curl https://localhost:3001/api/health
```

Vous devriez voir :
```json
{
  "status": "healthy",
  "services": {
    "cache": "connected"
  }
}
```

### 2. Vérifier le Cache

```bash
npm run cache:stats
```

Vous devriez voir :
```
📊 Cache Statistics
==================================================
📈 General Statistics:
  Total Entries:    0
  Connected:        ✅
⚡ Performance:
  Ping Time:        2ms
  Status:           ✅ Excellent
```

### 3. Vérifier le Frontend

Ouvrez https://localhost:3000 dans votre navigateur. Vous devriez voir l'interface de l'add-in.

## 🐛 Dépannage

### Erreur "Cannot find module 'better-sqlite3'"

```bash
npm install
```

### Erreur de certificat HTTPS

```bash
npm run generate-certs
```

### Le cache ne fonctionne pas

```bash
# Vérifier le cache
npm run cache:stats

# Nettoyer et redémarrer
npm run cache:clear
npm run dev
```

### L'add-in ne se charge pas dans Excel

1. Vérifiez que le serveur est démarré (`npm run dev`)
2. Vérifiez que le port 3001 est accessible
3. Essayez de recharger l'add-in :
   ```bash
   npm run sideload:clear
   npm run sideload
   ```

### Erreur "Port already in use"

```bash
# Trouver le processus utilisant le port
netstat -ano | findstr :3001

# Tuer le processus (Windows)
taskkill /PID <PID> /F

# Ou changer le port dans .env
PORT=3002
```

## 📁 Structure du Projet

```
ai-financial-modeler/
├── src/
│   ├── server/              # Backend Node.js
│   │   ├── agents/          # LangGraph workflow
│   │   ├── routes/          # API routes
│   │   ├── services/        # Services (LLM, Cache, etc.)
│   │   └── middleware/      # Express middleware
│   ├── taskpane/            # Frontend React
│   │   ├── components/      # Composants React
│   │   ├── hooks/           # React hooks
│   │   └── services/        # Services frontend
│   └── shared/              # Code partagé
│       ├── types/           # Types TypeScript
│       ├── constants/       # Constantes
│       └── utils/           # Utilitaires
├── data/                    # Cache SQLite (créé automatiquement)
├── logs/                    # Logs de l'application
├── tests/                   # Tests
└── manifest.xml             # Manifeste Office Add-in
```

## 🎓 Prochaines Étapes

1. **Explorez les exemples** dans le dossier `examples/`
2. **Lisez la documentation** :
   - `README.md` - Documentation complète
   - `SQLITE_CACHE_GUIDE.md` - Guide du cache SQLite
   - `FINANCIAL_MODELS_EXAMPLES.md` - Exemples de modèles
3. **Testez différents modèles** :
   - Modèles DCF
   - Analyses LBO
   - Analyses de scénarios
   - Analyses de sensibilité

## 💡 Conseils

- **Utilisez des prompts clairs** : "Créer un DCF sur 5 ans avec WACC de 10%"
- **Examinez le code** avant de l'exécuter
- **Consultez les logs** si quelque chose ne fonctionne pas : `npm run logs`
- **Nettoyez le cache** si vous rencontrez des problèmes : `npm run cache:clear`

## 📞 Besoin d'Aide ?

- Consultez `README.md` pour la documentation complète
- Consultez `SQLITE_CACHE_GUIDE.md` pour le cache
- Vérifiez les logs : `npm run logs`
- Vérifiez le cache : `npm run cache:stats`

---

**Prêt à commencer !** 🎉

```bash
npm install
npm run dev
npm run sideload
```

Puis ouvrez Excel et commencez à créer des modèles financiers avec l'IA !
