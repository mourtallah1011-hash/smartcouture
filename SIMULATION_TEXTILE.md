# SmartCouture — Architecture de la simulation textile

## État actuel (fonctionnel)
Vêtements paramétriques générés dans le navigateur (Three.js) à partir des sections du corps : longueur, aisance, évasement, cintrage, manches. Ce n'est PAS une simulation physique : la forme est calculée, sans plis ni gravité.

## Cible : patronage 2D + simulation 3D
Three.js n'effectue pas de simulation textile. Pipeline recommandé :

1. **Patronage** : pièces de patron en JSON (contours en cm, coutures, pinces, sens du droit-fil) par modèle et par taille. Outil de création : CLO 3D ou Marvelous Designer.
2. **Avatar** : le bouton « Exporter mannequin (GLB) » produit le corps aux mensurations du client. À importer comme avatar dans CLO 3D / Marvelous Designer.
3. **Simulation** : exécutée hors navigateur.
   - Option A (rapide à lancer) : atelier manuel dans CLO 3D, export GLB du vêtement drapé.
   - Option B : service serveur (worker) qui reçoit mensurations + patron et renvoie un GLB.
   - Option C (limitée) : simulation XPBD dans le navigateur pour un aperçu, avec qualité réduite.
4. **Affichage** : GLTFLoader charge le GLB dans le studio. Le tissu (couleur, motif, photo) est ré-appliqué par le matériau partagé, avec des UV définis dans le GLB.

## Modèle de données à prévoir (étape 7)
`garment { id, type, patronVersion, pieces[], coutures[], tissuProps{poids, élasticité, raideur} }` · `fit { len, width, flare, cint, sleeve }` · `fabric { color, pattern, photo, scale, rot, rough, gloss, relief }` · `body { morph, measures }`.

## Ressources externes nécessaires
Licence CLO 3D ou Marvelous Designer · modèles GLB préparés dans Blender (UV, rig) · stockage fichiers (GLB, textures) · éventuellement un serveur de calcul.
