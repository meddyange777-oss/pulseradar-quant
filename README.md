# PulseRadar Quant — Passerelle Express + MetaTrader 5

## 1. Déploiement gratuit sur Render (ou Railway)

1. Créez un dépôt GitHub et poussez l'ensemble des fichiers de ce dossier (`package.json`, `server.js`, `public/index.html`).
2. Sur **Render** (`render.com`), créez un nouveau **Web Service** relié à votre dépôt :
   - **Build Command** : `npm install`
   - **Start Command** : `npm start`
   - **Variable d'environnement** : ajoutez `MT5_BRIDGE_TOKEN` avec un jeton secret de votre choix.
3. Une fois déployé, Render vous fournit une URL publique `https://votre-app.onrender.com`.

## 2. Lancement du pont Python sur votre PC avec MetaTrader 5

1. Installez les dépendances Python :
   ```bash
   pip install MetaTrader5 requests
   ```
2. Ouvrez votre terminal MetaTrader 5 et connectez-vous à votre compte.
3. Définissez vos variables d'environnement et lancez le script :
   ```bash
   set MT5_API_URL=https://votre-app.onrender.com/api/ticks
   set MT5_BRIDGE_TOKEN=votre_jeton_secret
   python mt5_bridge.py
   ```

Dès que les premiers ticks arrivent sur `/api/ticks`, l'interface bascule automatiquement sur le flux MT5 en direct via `/api/stream`.
