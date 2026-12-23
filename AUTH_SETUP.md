# SmartCouture — configuration Auth, données et RLS

## Capacités et limites de cette exécution

Le dépôt ne contient pas de schéma SQL existant ni d’appels aux tables ou buckets. Le CLI Supabase n’est pas installé et aucun identifiant de base n’est configuré dans l’environnement ; la migration n’a donc pas été exécutée dans le projet distant. Aucun enregistrement distant n’a été lu, modifié ou supprimé. Les migrations ci-dessous sont prêtes à appliquer et doivent être validées sur le projet Supabase réel avant mise en production.

La version du bundle navigateur `vendor/supabase.js` est `@supabase/supabase-js 2.121.0`. Le projet est un site HTML/JS statique servi par Vercel ; les fonctions `api/dashboard.js` et `api/session.js` ajoutent une vérification serveur de la session avant de servir le HTML privé.

## Déploiement Supabase et Vercel

1. Installer le CLI Supabase dans un environnement de confiance, puis établir le lien et exporter le schéma distant en lecture seule :
   ```sh
   supabase login
   supabase link --project-ref kanojofqjquyzlfqfxuz
   supabase db dump --linked --schema public,storage --file /tmp/smartcouture-schema.sql
   ```
   Lire ce dump et comparer les tables, triggers, buckets et politiques existants. Si un nom de table cible est déjà présent, arrêter et adapter la migration.
2. Vérifier le plan sans appliquer la migration :
   ```sh
   supabase db push --dry-run
   ```
   Contrôler que seules les opérations attendues s’affichent. Appliquer ensuite explicitement :
   ```sh
   supabase db push
   ```
   La migration est additive et ne supprime aucune table ni ligne. Elle s’arrête aussi si un des noms de tables cibles ou des politiques Storage existe déjà afin de laisser place à l’inspection.
3. Dans Vercel → **Project Settings → Environment Variables**, ajouter pour Production et Preview :
   - `SUPABASE_URL` : URL du projet, par exemple `https://kanojofqjquyzlfqfxuz.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` : la clé publishable du projet, jamais la clé secrète/service-role.
4. Redéployer pour que les fonctions serverless reçoivent ces variables. Sans elles, l’accès privé échoue en mode fermé (HTTP 503).
5. Dans Supabase → **Authentication → URL Configuration**, définir la Site URL à l’origine du site et autoriser :
   - `https://<domaine>/dashboard`
   - `https://<domaine>/?auth=confirm`
   - `https://<domaine>/?auth=reset`
   Ajouter les URL `localhost` équivalentes uniquement pour le développement local.
6. Dans **Authentication → Providers → Email**, activer l’authentification email/mot de passe et la confirmation email. Garder `{{ .ConfirmationURL }}` dans les modèles de confirmation et récupération.
7. Créer un compte administrateur normal, trouver son UUID dans **Authentication → Users**, remplacer uniquement la valeur UUID zéro déclarée dans `supabase/bootstrap-admin.sql`, puis exécuter le script une fois dans SQL Editor. Ne jamais donner ce rôle depuis le navigateur.

Pour le développement local du site privé, utiliser `vercel dev` avec les deux variables ci-dessus : le dashboard ne doit pas être servi par un serveur statique de développement qui contourne `api/dashboard.js`.

## Contenu de la migration

`supabase/migrations/20261223222000_secure_workspace.sql` crée :

- `profiles`, `user_roles`, `user_preferences`, `garment_projects`, `library_categories`, `library_items` et `user_files`, avec clés, références, contraintes, index et `updated_at` où pertinent ;
- `user_workspaces`, table supplémentaire à clé utilisateur unique pour conserver les clients, commandes, catalogue et notifications du dashboard actuel. Les données y sont isolées par `owner_id` et protégées par RLS ; ce choix préserve les modules existants sans inventer des tables métier incompatibles avec leur modèle JavaScript actuel ;
- le déclencheur de profil créé après inscription, la fonction `is_admin()` en `SECURITY DEFINER` avec `search_path` vide, les politiques des tables et les deux buckets Storage privés ;
- les politiques `storage.objects` pour les chemins personnels `<auth.uid()>/<fichier>` et pour les fichiers de bibliothèque publiés/admin ;
- une RPC de suivi public à capacité token (`get_public_order_tracking`) qui ne retourne que l’atelier, la référence, le statut, le modèle et les montants, sans exposer noms de clients, mesures ou détails de paiement. Les nouveaux liens utilisent des UUID cryptographiques et l’ancienne forme de lien à la racine est redirigée vers ce suivi.

Le dashboard charge et sauvegarde son workspace par Supabase. Ses images importées restent actuellement encodées dans le JSON du workspace ; les buckets et la table `user_files` sont configurés mais l’upload Storage des fichiers n’est pas encore raccordé. L’ancienne base locale IndexedDB n’est ni supprimée ni importée automatiquement. L’importer sans consentement pourrait attribuer les données du précédent utilisateur du navigateur au nouveau compte. Les anciens enregistrements `localStorage` sont conservés, sauf suppression ciblée du champ de démonstration `passwordHash`.

## Tests

Vérifications locales :

```sh
node --test tests/auth-gateway.test.js
node --check auth.js
node --check supabase-client.js
node --check api/dashboard.js
node --check api/session.js
node --check api/tracking.js
```

Après migration et déploiement, vérifier :

1. `/` affiche la connexion, tandis que `/dashboard` et `/dashboard.html` sans session redirigent vers `/`.
2. L’inscription crée un utilisateur et un profil ; le lien email revient via `/?auth=confirm`.
3. Une connexion valide ouvre `/dashboard`; une actualisation restaure la session.
4. Déconnexion révoque la session Supabase, efface le cookie serveur et ramène à `/`.
5. La récupération utilise `/?auth=reset` et permet de choisir un nouveau mot de passe.
6. Créer une commande, copier son lien de suivi et l’ouvrir dans une fenêtre déconnectée : seuls les champs de suivi prévus doivent apparaître.
7. Avec les comptes A et B, créer un workspace/projet/fichier avec A. B ne doit ni le lire, ni le modifier, ni le supprimer. Vérifier également qu’un chemin Storage préfixé par l’UUID de A est refusé à B et que les utilisateurs non-admin ne peuvent pas écrire dans `library-assets` ou `user_roles`.

Les tests Node automatisés vérifient les fonctions de garde serverless avec des réponses Auth simulées ; ils ne prouvent pas le comportement du projet Supabase en ligne. L’isolation RLS et le flux email nécessitent le test après application de migration.
