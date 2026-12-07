# Portfolio — Koné Mohamed

Site portfolio (maquette A « Studio lumineux ») avec espace de gestion pour
ajouter des projets, changer les couleurs et lire les demandes du formulaire,
sans toucher au code.

Hébergement : **Cloudflare Pages** (gratuit) + base **D1** pour les données.

## Contenu

```
public/            le site (HTML, CSS, JS, photo)
  index.html       page publique
  gestion/         espace de gestion (/gestion), protégé par mot de passe
functions/api/     le serveur (portfolio, contact, cv, login, logout)
functions/cv.js    l'adresse /cv qui affiche le CV
schema.sql         tables de la base D1
wrangler.toml      configuration Cloudflare
dev-server.mjs     serveur de test local (sans Cloudflare)
```

## Tester sur ton PC

```powershell
node dev-server.mjs
```

Ouvre http://localhost:8788 (et http://localhost:8788/gestion).
Le mot de passe local est dans le fichier `.dev.vars` (à changer si tu veux).

## Mettre en ligne (une seule fois)

1. Se connecter à Cloudflare (ouvre le navigateur) :
   ```powershell
   npx wrangler login
   ```
2. Créer la base de données :
   ```powershell
   npx wrangler d1 create kone-mohamed-db
   ```
   Copie le `database_id` affiché dans `wrangler.toml` (à la place des zéros).
3. Créer les tables en ligne :
   ```powershell
   npx wrangler d1 execute kone-mohamed-db --remote --file=schema.sql
   ```
4. Publier le site :
   ```powershell
   npx wrangler pages deploy
   ```
   (accepte la création du projet `kone-mohamed`, branche de production `main`)
5. Choisir ton mot de passe de gestion (il te sera demandé, il n'apparaît nulle part) :
   ```powershell
   npx wrangler pages secret put ADMIN_PASSWORD
   ```
6. Republier pour activer le mot de passe :
   ```powershell
   npx wrangler pages deploy
   ```

Le site est alors sur `https://kone-mohamed.pages.dev` et la gestion sur
`https://kone-mohamed.pages.dev/gestion`.

## Mot de passe de gestion

Pour le changer : `powershell -ExecutionPolicy Bypass -File .\definir-mot-de-passe.ps1`
puis republier (`npx wrangler pages deploy`).

## Mettre à jour plus tard

- **Projets, couleurs, outils/langages et CV** : depuis `/gestion`, rien à republier.
  Le CV (PDF de 1,4 Mo max, ou un lien) s'ouvre à l'adresse `/cv` ; le bouton « Voir mon CV »
  n'apparaît sur le site qu'une fois un CV ajouté.
- **Textes ou design** : modifie les fichiers de `public/`, puis `npx wrangler pages deploy`.

## Images des projets

Dans la gestion, le champ « Lien d'une image » attend une adresse `https://`.
Astuce : place la capture dans `public/projets/` puis republie, et utilise
`https://kone-mohamed.pages.dev/projets/nom-image.jpg`.
