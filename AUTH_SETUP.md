# Configuration et vérification de l’authentification SmartCouture

## Réglages Supabase à effectuer

1. Dans **Authentication → URL Configuration**, définir **Site URL** sur l’origine de production, par exemple `https://<votre-domaine-vercel>`.
2. Ajouter ces URL dans **Redirect URLs** :
   - `https://<votre-domaine-vercel>/dashboard` pour la confirmation d’adresse e-mail.
   - `https://<votre-domaine-vercel>/?auth=reset` pour la récupération de mot de passe.
3. Ajouter leurs équivalents locaux si nécessaire, par exemple `http://localhost:3000/dashboard` et `http://localhost:3000/?auth=reset`.
4. Dans **Authentication → Providers → Email**, activer l’inscription email/mot de passe et la confirmation de l’adresse. Conserver `{{ .ConfirmationURL }}` dans les modèles de confirmation et de récupération.
5. Ne jamais placer la clé secrète/service-role dans le navigateur ou le dépôt. Le navigateur utilise uniquement la clé publishable existante.

## Procédure de vérification manuelle

1. Ouvrir le domaine de production dans une fenêtre privée : la page de connexion doit apparaître. Une session déjà valide doit aller sur `/dashboard`.
2. Sans session, ouvrir directement `/dashboard` puis `/dashboard.html` : l’accès doit retourner à la connexion.
3. Créer un compte avec une adresse contrôlée, accepter les conditions et choisir un mot de passe d’au moins huit caractères. Confirmer l’adresse depuis l’e-mail ; le lien doit ouvrir le dashboard.
4. Se connecter puis actualiser `/dashboard` : la session doit être restaurée.
5. Cliquer sur **Déconnexion** : Supabase doit invalider la session et le navigateur doit revenir à `/`.
6. Demander une réinitialisation, ouvrir le lien reçu, définir un nouveau mot de passe et vérifier le retour au dashboard.
7. Pour vérifier l’isolation des données, créer deux comptes et un enregistrement privé avec le compte A. Tenter de lire, modifier et supprimer cet enregistrement avec le compte B ; toutes les opérations doivent être refusées par RLS.

## Limite actuelle concernant les données

Le dashboard stocke actuellement ses données métier dans `localStorage` et IndexedDB ; il ne lit ni n’écrit dans des tables ou buckets Supabase. Le dépôt ne contient pas de schéma/migrations SQL, et le schéma distant n’a pas pu être interrogé depuis cet environnement. Aucune politique RLS ni isolation entre comptes ne peut donc être revendiquée ou vérifiée. Ne pas utiliser les données locales du dashboard comme des données SaaS protégées ; inspecter le schéma réel et migrer les données vers des tables détenues par utilisateur avec des politiques utilisant `auth.uid()` avant d’y placer des données clients.
