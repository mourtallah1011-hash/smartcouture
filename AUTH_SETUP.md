# SmartCouture — configuration Auth, données et RLS

## État connu

La migration `supabase/migrations/20261223222000_secure_workspace.sql` a été exécutée par le propriétaire dans le projet Supabase : le terminal montré indique `Finished supabase db push` sur le projet `kanojofqjquyzlfqfxuz`. Le déploiement Vercel a aussi été lancé. Je ne peux pas lire la configuration Vercel/Supabase en direct depuis cette session, ni confirmer que les variables sont effectivement présentes dans le déploiement actuellement servi.

Le bundle navigateur `vendor/supabase.js` est `@supabase/supabase-js 2.121.0`. Il utilise le projet `https://kanojofqjquyzlfqfxuz.supabase.co`, la clé publishable existante, la persistance Auth et le flux PKCE. L’application reste en HTML/JavaScript natif. Le dashboard est servi après validation serveur via `api/dashboard.js`.

## Diagnostic des erreurs d’authentification

- **« Supabase authentication gateway is not configured »** provient de l’application, dans les routes Vercel `/api/session` et `/api/dashboard`. Ce n’est pas le message de Supabase Auth. Il signifie que la fonction serveur ne reçoit pas `SUPABASE_URL` ou `SUPABASE_PUBLISHABLE_KEY`, ou qu’elles pointent vers le mauvais projet. Le routeur `/api/auth-status` vérifie maintenant la présence des variables et teste `/auth/v1/settings`, sans retourner leur valeur. La page de connexion nomme les variables absentes ou l’erreur endpoint.
- **« Le service d’authentification est indisponible… »** était le message de repli du JavaScript quand le client/adaptateur Supabase ne s’initialisait pas. Il a été remplacé par le diagnostic de l’état du gateway ou par une erreur réseau/init plus précise. Une session déjà créée côté navigateur doit encore être synchronisée avec la route Vercel avant le dashboard.
- **Aucun nouvel e-mail à l’inscription avec une adresse existante** peut être le comportement anti-énumération de Supabase : il peut renvoyer un utilisateur factice sans erreur et sans envoi. Le code détecte le tableau `identities` vide et invite à se connecter ou à récupérer le mot de passe, au lieu de prétendre qu’un message est parti.
- **Adresse non confirmée** et **identifiants incorrects** ont des messages séparés. Une erreur `email_not_confirmed` propose l’écran de vérification et le renvoi ; un compte confirmé passe par `signInWithPassword` et ne reçoit pas un nouvel e-mail inutilement.
- Les redirections hors développement local sont forcées vers `https://smartcouture.vercel.app`; seul `localhost`, `127.0.0.1` ou `::1` garde l’origine locale. Le client consomme le retour PKCE via `detectSessionInUrl`, puis le callback attend la création du cookie serveur avant d’ouvrir le dashboard.
- Le stockage du client Supabase utilise `localStorage` quand il est disponible et un repli mémoire lorsque le navigateur mobile le refuse. Le repli mémoire permet d’éviter une erreur d’initialisation, mais ne peut pas conserver la session après fermeture/actualisation si le navigateur interdit tout stockage persistant.

## Déploiement Supabase et Vercel

1. Dans Vercel → **Project Settings → Environment Variables**, vérifier pour le déploiement **Production** que les deux clés sont présentes exactement sous ces noms :
   - `SUPABASE_URL` : URL du projet, par exemple `https://kanojofqjquyzlfqfxuz.supabase.co`
   - `SUPABASE_PUBLISHABLE_KEY` : la clé publishable du projet, jamais la clé secrète/service-role.
   Les ajouter aussi à **Preview** uniquement si les déploiements preview doivent fonctionner. Le diagnostic non secret est disponible sur `https://smartcouture.vercel.app/api/auth-status`.
2. Après toute modification de variable, redéployer la branche `main` et vérifier que le deployment est **Ready**.
3. Dans Supabase → **Authentication → URL Configuration**, définir la Site URL à l’origine du site et autoriser :
   - `https://<domaine>/dashboard`
   - `https://<domaine>/?auth=confirm`
   - `https://<domaine>/?auth=reset`
   Pour les tests avec `vercel dev`, ajouter également `http://localhost:3000/dashboard`, `http://localhost:3000/?auth=confirm` et `http://localhost:3000/?auth=reset`. N’ajouter aucune URL localhost pour un déploiement de production.
4. Dans Supabase → **Authentication → Sign In / Providers → Email**, vérifier que Email provider et la confirmation sont activés. Ne pas désactiver la confirmation. Garder `{{ .ConfirmationURL }}` dans le modèle de confirmation et le modèle de récupération ; ne pas remplacer le lien par un ancien `/auth-confirm` ou `/auth-reset`.
5. Dans **Authentication → Emails**, vérifier le template et les limites d’envoi SMTP. Un « Success » à l’inscription signifie que Supabase a accepté la requête ; les limites du fournisseur, le spam ou un e-mail déjà existant peuvent empêcher la réception.

Pour le développement local du site privé, utiliser `vercel dev` avec les deux variables ci-dessus : le dashboard ne doit pas être servi par un serveur statique de développement qui contourne `api/dashboard.js`.

## Contenu de la migration

`supabase/migrations/20261223222000_secure_workspace.sql` crée :

- `profiles`, `user_roles`, `user_preferences`, `garment_projects`, `library_categories`, `library_items` et `user_files`, avec clés, références, contraintes, index et `updated_at` où pertinent ;
- `user_workspaces`, table supplémentaire à clé utilisateur unique pour conserver les clients, commandes, catalogue et notifications du dashboard actuel. Les données y sont isolées par `owner_id` et protégées par RLS ; ce choix préserve les modules existants sans inventer des tables métier incompatibles avec leur modèle JavaScript actuel ;
- le déclencheur de profil créé après inscription, la fonction `is_admin()` en `SECURITY DEFINER` avec `search_path` vide, les politiques des tables et les deux buckets Storage privés ;
- les politiques `storage.objects` pour les chemins personnels `<auth.uid()>/<fichier>` et pour les fichiers de bibliothèque publiés/admin ;
- une RPC de suivi public à capacité token (`get_public_order_tracking`) qui ne retourne que l’atelier, la référence, le statut, le modèle et les montants, sans exposer noms de clients, mesures ou détails de paiement. Les nouveaux liens utilisent des UUID cryptographiques et l’ancienne forme de lien à la racine est redirigée vers ce suivi.

Le dashboard charge et sauvegarde son workspace par Supabase. Ses images importées restent actuellement encodées dans le JSON du workspace ; les buckets et la table `user_files` sont configurés mais l’upload Storage des fichiers n’est pas encore raccordé. L’ancienne base locale IndexedDB n’est ni supprimée ni importée automatiquement. L’importer sans consentement pourrait attribuer les données du précédent utilisateur du navigateur au nouveau compte. Les anciens enregistrements `localStorage` sont conservés, sauf suppression ciblée du champ de démonstration `passwordHash`.

## Vérification après réparation

Vérifications locales :

```sh
node --test tests/*.test.js
node --check auth.js
node --check auth-errors.js
node --check supabase-client.js
node --check api/auth-status.js
node --check api/_supabase-config.js
node --check api/dashboard.js
node --check api/session.js
node --check api/tracking.js
```

Après migration et déploiement, vérifier :

1. Ouvrir `/api/auth-status`. Un `200` avec `configured: true` et le domaine Supabase attendu signifie que les deux variables Vercel sont présentes et que la clé répond sur Auth. Si `missing` apparaît, corriger la variable nommée puis redéployer.
2. Sur ordinateur et téléphone, ouvrir `/`, inscrire un e-mail neuf, confirmer via le lien et vérifier le retour sur le domaine de production puis le dashboard.
3. Se connecter avec ce compte confirmé, actualiser la page, puis se déconnecter. Le compte confirmé ne doit pas recevoir un autre e-mail de confirmation.
4. Tester un compte non confirmé : la connexion doit proposer le renvoi ; vérifier qu’un message de renvoi s’affiche seulement si l’appel Supabase n’a pas renvoyé d’erreur.
5. Tester une mauvaise adresse/mot de passe et la récupération de mot de passe.
6. Vérifier `/dashboard` en session absente puis en session valide.
7. Créer une commande, copier son lien de suivi et l’ouvrir dans une fenêtre déconnectée : seuls les champs prévus doivent s’afficher.
8. Avec les comptes A et B, vérifier que les policies RLS refusent la lecture/modification/suppression du workspace et des fichiers de l’autre compte.

Les tests Node automatisés simulent les réponses Supabase et vérifient les routes serveur, les erreurs, le diagnostic de configuration et les URL ; ils ne prouvent pas le comportement du projet Supabase en ligne. Le DNS de Supabase/Vercel est inaccessible dans mon environnement de travail, je n’ai donc pas pu réaliser un essai réel du mail ou du compte sur Android/iPhone. Les tests de bout en bout doivent être faits sur les appareils concernés après le nouveau déploiement.

## Bibliothèque commune de modèles

La bibliothèque existante est réutilisée : `library_categories` contient les catégories et leur public (`audience`: `Homme`, `Femme` ou `Enfant`), et `library_items` contient les modèles. La migration additive `supabase/migrations/20261225203500_extend_shared_library.sql` complète les modèles avec style, description, référence, occasion, provenance/licence de la photo, ordre et date de mise à jour. Elle ajoute aussi `library_favorites`, dont les lignes sont isolées par utilisateur via RLS. Elle ne crée pas une deuxième bibliothèque et ne rend pas public le bucket existant.

**La migration doit encore être examinée puis appliquée manuellement dans le projet Supabase existant.** Elle vérifie que les tables et le bucket privé `library-assets` sont présents et s’arrête si l’état ne correspond pas. Elle n’a pas été exécutée depuis cette session.

Administration depuis Supabase :

1. Dans **Storage → library-assets**, téléverser une image originale ou autorisée commercialement. Conserver l’attribution et la licence; le bucket est privé. Le chemin saisi dans la table est relatif au bucket, par exemple `catalogue/robe-modele-01.webp`.
2. Dans **Table Editor → library_categories**, ajouter ou corriger une catégorie, son `slug`, son `name`, son `audience` et son `sort_order`. Choisir uniquement `Homme`, `Femme` ou `Enfant`; chaque modèle référence une seule catégorie par `category_id`.
3. Dans **Table Editor → library_items**, ajouter une ligne avec `title` (nom affiché), `category_id`, `storage_path` (chemin exact dans `library-assets`) et les champs utiles `style`, `description`, `reference`, `occasion`, `image_source`, `image_license` et `sort_order`. Le statut `is_published` est désactivé par défaut.
4. Pour corriger un nom, modifier `title`; pour reclasser un modèle, modifier sa catégorie ou le `category_id`. `updated_at` est actualisé automatiquement.
5. Pour publier, activer `is_published`; pour retirer temporairement un modèle, le désactiver. Ne supprimez pas la ligne ni l’objet photo si vous souhaitez conserver les données.
6. Dans SmartCouture, utiliser **Actualiser** dans Catalogue. Le catalogue est également rechargé à l’ouverture de cette section après 30 minutes. Aucun redéploiement Vercel n’est nécessaire après la migration initiale. Les URLs signées des photos expirent après une heure et ne sont pas mises en cache par le Service Worker.

Les nouveaux noms de catégories ou styles ne sont pas préremplis par le code : cela évite de publier des appellations ou images sans validation. Les fichiers d’atelier déjà présents dans le workspace restent privés et distincts de cette bibliothèque commune.

Les photos facultatives de tissu attachées aux commandes restent elles aussi privées : elles sont téléversées dans **Storage → user-files**, sous un chemin commençant par l’UUID du propriétaire, puis référencées dans `user_files` et dans la commande de son workspace. Formats admis : JPEG, PNG et WebP, 8 Mo maximum. Elles ne sont jamais placées dans `library-assets`.
