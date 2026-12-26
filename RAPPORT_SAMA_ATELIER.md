# SAMA ATELIER — rapport (direction Trame Émeraude)

## Modifié
- Nouveau : `sama-theme.css`, dossier `branding/` (logo clair, sombre, monochrome, icône).
- `index.html`, `dashboard.html`, `tracking.html` : couleurs, police des titres, nom, favicon, lien vers le thème.
- `auth.css` : couleurs.
- `auth.js`, `app.js`, `voice-recognition.js` : nom affiché uniquement.
- `manifest.webmanifest`, `icons/` : nom, couleurs, icônes.
- `service-worker.js` : cache v3, ajout du thème.

## Non modifié
Supabase, logique des API, routes, `vercel.json`, identifiants techniques.
Avec votre accord, le nom cité dans les textes de `api/assistant.js` et `voice-server.js` est devenu « SAMA ATELIER ».

## Vérifié
46 tests automatisés réussis. Aperçu statique (sans JavaScript ni connexion) en mobile, tablette et ordinateur.
À tester par vous sur la préversion : connexion, commande, modales, assistant, mode hors ligne.

## GitHub et Vercel
1. Créez une branche `sama-atelier` dans votre dépôt.
2. Décompressez le ZIP et copiez le contenu de `smartcouture-main/` à la racine du dépôt (remplacez les fichiers, sans supprimer `.git`).
3. Validez (commit) puis envoyez la branche (push).
4. Testez l'aperçu (Preview) créé par Vercel, puis fusionnez dans la branche principale.
5. Sur un téléphone où l'application est installée, réinstallez-la si l'ancienne icône reste.
