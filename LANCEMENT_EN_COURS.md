# 🚀 Lancement de l'Application en Cours

## ✅ Script Exécuté

Le script `start-simple.bat` a été lancé avec succès !

## 📋 Ce qui se passe

Le script est en train de :

1. ✅ Vérifier Node.js
2. ⏳ Installer les dépendances (si nécessaire)
3. ⏳ Générer les certificats HTTPS (si nécessaire)
4. ⏳ Compiler le code TypeScript
5. ⏳ Démarrer le serveur backend (port 3001)
6. ⏳ Démarrer le frontend (port 3000)

**Cela peut prendre 1-2 minutes la première fois.**

## 👀 Où Voir les Logs ?

Le script `start-simple.bat` a ouvert **une nouvelle fenêtre de terminal** où vous pouvez voir :
- Les logs de compilation
- Les logs du serveur
- Les logs du frontend
- Les erreurs éventuelles

**Cherchez une nouvelle fenêtre noire (terminal) qui s'est ouverte !**

## ✅ Comment Savoir si C'est Prêt ?

Dans la fenêtre du terminal, vous verrez :

```
[INFO] Demarrage de l'application...

Frontend : https://localhost:3000
Backend  : https://localhost:3001

Appuyez sur Ctrl+C pour arreter

> ai-financial-modeler@1.0.0 dev
> npm run generate-certs && concurrently "npm run dev:frontend" "npm run dev:backend"

...
[vite] ready in XXXms
[backend] Server listening on https://localhost:3001
```

Quand vous voyez ces messages, l'application est prête !

## 🌐 Accéder à l'Application

Une fois démarrée, ouvrez votre navigateur :

- **Frontend** : https://localhost:3000
- **Backend API** : https://localhost:3001/api/health

**Note** : Acceptez l'avertissement de certificat auto-signé dans votre navigateur.

## 📱 Charger dans Excel

Une fois l'application démarrée, dans un **nouveau terminal** :

```bash
npm run sideload
```

Ou double-cliquez sur `load-excel.bat`

## ⏸️ Arrêter l'Application

Pour arrêter l'application :

1. **Dans la fenêtre du terminal** qui s'est ouverte, appuyez sur `Ctrl+C`
2. Ou double-cliquez sur `stop.bat`

## 🐛 Problèmes ?

### Je ne vois pas de nouvelle fenêtre

Le terminal peut être caché derrière d'autres fenêtres. Cherchez dans la barre des tâches.

### L'application ne démarre pas

1. Vérifiez le fichier `.env` :
   ```bash
   # Doit contenir vos clés API
   GOOGLE_AI_KEY_1=votre-clé-ici
   ```

2. Vérifiez les logs dans la fenêtre du terminal

3. Essayez de redémarrer :
   ```bash
   stop.bat
   start-simple.bat
   ```

### Erreur "Port already in use"

Un autre processus utilise le port 3001 ou 3000 :

```bash
# Arrêter tous les processus Node
taskkill /F /IM node.exe

# Redémarrer
start-simple.bat
```

### Erreur de certificat

```bash
# Régénérer les certificats
npm run generate-certs

# Redémarrer
start-simple.bat
```

## 📊 Vérifier le Cache SQLite

Une fois l'application démarrée, dans un nouveau terminal :

```bash
npm run cache:stats
```

Vous devriez voir :
```
📊 Cache Statistics
==================================================
  Connected:        ✅
```

## 📝 Logs Détaillés

Pour voir les logs de l'application :

```bash
npm run logs
```

Ou consultez les fichiers dans le dossier `logs/` :
- `logs/combined.log` - Tous les logs
- `logs/error.log` - Erreurs seulement

## 🎯 Prochaines Étapes

1. **Attendez** que l'application démarre (1-2 minutes)
2. **Vérifiez** les logs dans la fenêtre du terminal
3. **Ouvrez** https://localhost:3000 dans votre navigateur
4. **Chargez** l'add-in dans Excel avec `load-excel.bat`
5. **Utilisez** l'application !

## 💡 Conseils

- **Première fois** : Le démarrage prend plus de temps (compilation, installation)
- **Prochaines fois** : Le démarrage sera plus rapide (~30 secondes)
- **Gardez la fenêtre ouverte** : Ne fermez pas le terminal pendant l'utilisation
- **Logs en temps réel** : Surveillez la fenêtre du terminal pour voir ce qui se passe

## 📚 Documentation

- **`TOUT_EST_PRET.md`** - Guide complet
- **`LISEZMOI.md`** - Documentation en français
- **`SCRIPTS_BAT.md`** - Guide des scripts
- **`DEMARRAGE_RAPIDE.md`** - Guide de démarrage

---

**L'application est en cours de démarrage...**

Surveillez la nouvelle fenêtre de terminal qui s'est ouverte ! 👀
