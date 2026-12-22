# Portfolio — Koné Mohamed

**Développeur web indépendant à Abidjan** — sites vitrines, boutiques en ligne et maintenance.

🔗 **Site en ligne : [kone-mohamed.pages.dev](https://kone-mohamed.pages.dev)** · 📄 **[Voir mon CV](https://kone-mohamed.pages.dev/cv)**

![Aperçu de la page d’accueil du portfolio](docs/apercu.png)

---

## À propos

Ce dépôt contient le code de mon portfolio : un site d’une page pour présenter mes réalisations
et mes services, et un **espace de gestion** qui me permet de le mettre à jour **sans toucher au code**.

### Fonctionnalités

**Côté visiteurs**
- Page d’accueil animée (titres qui apparaissent, bandeau défilant, survols), adaptée au mobile
- Projets, services, présentation, compétences et lien vers mon CV
- Contact par WhatsApp, e-mail ou formulaire (les demandes sont enregistrées et signalées par e-mail)

**Côté gestion (`/gestion`, protégé par mot de passe)**
- Ajouter, modifier, réordonner ou retirer des projets
- Changer les deux couleurs du site (principale et accent)
- Ajouter ou retirer des outils et langages
- Déposer mon CV en PDF ou indiquer un lien
- Lire et supprimer les demandes reçues par le formulaire

## Technologies

| Partie | Outils |
|---|---|
| Interface | HTML, CSS, JavaScript (sans framework) |
| Serveur | Cloudflare Pages Functions (JavaScript) |
| Base de données | Cloudflare D1 (SQLite) |
| Hébergement | Cloudflare Pages |

## Sécurité

- Espace de gestion protégé par mot de passe (secret Cloudflare, jamais dans le code)
- Session par cookie signé (HMAC-SHA256), `HttpOnly`, `Secure`, `SameSite=Strict`
- Requêtes de modification refusées si elles viennent d’un autre site
- Mot de passe oublié : lien à usage unique envoyé par e-mail au propriétaire, valable 30 minutes
- Limitation des essais : 10 tentatives de connexion par 15 minutes, 5 messages par heure
- En-têtes de sécurité : Content-Security-Policy stricte, protection anti-iframe, HTTPS imposé
- Toutes les données sont vérifiées côté serveur (liens `https://` uniquement, tailles limitées)

## Structure

```
public/              le site
  index.html         page publique
  app.js, style.css  script et styles
  gestion/           espace de gestion
  _headers           en-têtes de sécurité (Cloudflare)
functions/
  api/               API : portfolio, contact, cv, login, logout, reset
  cv.js              adresse /cv qui affiche le CV
  _lib.js            outils partagés (session, limites…)
schema.sql           tables de la base D1
wrangler.toml        configuration Cloudflare
dev-server.mjs       serveur de test local (sans Cloudflare)
cv/                  source du CV (HTML) et script de génération du PDF
```

## Lancer le projet en local

Prérequis : [Node.js](https://nodejs.org) 22 ou plus récent.

1. Crée un fichier `.dev.vars` à la racine avec un mot de passe de test :
   ```
   ADMIN_PASSWORD=mot-de-passe-de-test
   ```
2. Lance le serveur :
   ```bash
   node dev-server.mjs
   ```
3. Ouvre [http://localhost:8788](http://localhost:8788) et [http://localhost:8788/gestion](http://localhost:8788/gestion).

La base locale (`.local-db.sqlite`) est créée automatiquement.

## Mise en ligne

```bash
npx wrangler login                                                   # connexion à Cloudflare
npx wrangler d1 create kone-mohamed-db                               # puis copier le database_id dans wrangler.toml
npx wrangler d1 execute kone-mohamed-db --remote --file=schema.sql   # créer les tables
npx wrangler pages deploy                                            # publier le site
npx wrangler pages secret put ADMIN_PASSWORD                         # choisir le mot de passe de gestion
npx wrangler pages secret put RESEND_API_KEY                         # facultatif : notifications par e-mail (resend.com)
npx wrangler pages deploy                                            # republier pour l'activer
```

Ensuite, les projets, couleurs, compétences et CV se modifient depuis `/gestion`, sans republier.
Les changements de textes ou de design nécessitent un nouveau `npx wrangler pages deploy`.

## Me contacter

- 🌐 [kone-mohamed.pages.dev](https://kone-mohamed.pages.dev)
- ✉️ [konemhd2003@gmail.com](mailto:konemhd2003@gmail.com)
- 💬 [WhatsApp : +225 05 84 64 34 99](https://wa.me/2250584643499)

---

© Koné Mohamed — tous droits réservés.
