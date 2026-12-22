CREATE TABLE IF NOT EXISTS portfolio_settings (
  id TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  service TEXT NOT NULL,
  message TEXT NOT NULL,
  created TEXT NOT NULL
);

-- Fichiers déposés depuis la gestion (le CV en PDF), encodés en base64
CREATE TABLE IF NOT EXISTS site_files (
  id TEXT PRIMARY KEY NOT NULL,
  mime TEXT NOT NULL,
  data TEXT NOT NULL,
  updated TEXT NOT NULL
);

-- Limitation des tentatives (connexion, formulaire) par adresse IP
CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

-- Mot de passe de gestion choisi par « Mot de passe oublié » (empreinte) et liens de réinitialisation en attente
CREATE TABLE IF NOT EXISTS admin_auth (
  id TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);
