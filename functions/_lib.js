// Outils partagés (le préfixe _ empêche Cloudflare d'en faire une route)

export const DEFAULT_DATA = {
  blue: '#1645ed',
  red: '#e93137',
  projects: [
    { title: 'Calebasse Commerce', category: 'Application de gestion', description: 'Gérer sa boutique depuis son téléphone : ventes, stock, caisse, crédits des clients et bénéfice du mois. L’application s’installe sur l’écran d’accueil et fonctionne même sans Internet.', url: 'https://calebasse-commerce.pages.dev/', image: 'https://kone-mohamed.pages.dev/projets/calebasse-commerce.jpg' },
    { title: 'Gestion de dépenses', category: 'Application de budget', description: 'Suivre ses revenus et ses dépenses mois par mois : budget, catégories, statistiques, objectifs d’épargne et dettes. L’application s’installe sur le téléphone et fonctionne même sans Internet.', url: 'https://momo8464.github.io/gestion_depense/', image: 'https://kone-mohamed.pages.dev/projets/gestion-depenses.jpg' }
  ],
  skills: ['HTML', 'CSS', 'JavaScript', 'PHP'],
  cvUrl: ''
};

// Complète d'anciennes données enregistrées avant l'ajout d'un champ
export const withDefaults = d => ({ ...DEFAULT_DATA, ...d, skills: Array.isArray(d?.skills) ? d.skills : DEFAULT_DATA.skills, cvUrl: typeof d?.cvUrl === 'string' ? d.cvUrl : '' });

const COOKIE = 'km_admin';
const SESSION_DAYS = 7;
const enc = new TextEncoder();

const SAFE = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' };
export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...SAFE } });
export const text = (body, status) => new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SAFE } });

export function sameOrigin(request) {
  return request.headers.get('origin') === new URL(request.url).origin;
}

// Mot de passe choisi par « Mot de passe oublié » : { salt, hash, tag }, ou null
async function storedPassword(env) {
  const row = await env.DB.prepare('SELECT value FROM admin_auth WHERE id = ?').bind('password').first();
  return row ? JSON.parse(row.value) : null;
}

// Clé des sessions. Elle dépend du mot de passe : le changer déconnecte tous les appareils.
async function secretOf(env) {
  if (!env.ADMIN_PASSWORD) throw new Error('ADMIN_PASSWORD manquant');
  const stored = await storedPassword(env);
  return [env.SESSION_SECRET || '', env.ADMIN_PASSWORD, stored?.hash || ''].join('|');
}

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export const sha256 = async v => hex(await crypto.subtle.digest('SHA-256', enc.encode(v)));

// Empreinte lente et salée. 20 000 itérations : limite de temps de calcul de l'offre gratuite de Cloudflare.
async function slowHash(secret, salt) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 20000 }, key, 256));
}

// L'empreinte inclut ADMIN_PASSWORD, absent de la base : une copie de la base seule ne suffit pas.
const hashPassword = (env, password, salt) => slowHash(password + '|' + env.ADMIN_PASSWORD, salt);

export async function setPassword(env, password) {
  const salt = crypto.randomUUID();
  const value = JSON.stringify({ salt, hash: await hashPassword(env, password, salt), tag: await slowHash(env.ADMIN_PASSWORD, 'tag' + salt) });
  await env.DB.prepare('INSERT INTO admin_auth (id, value) VALUES (?1, ?2) ON CONFLICT(id) DO UPDATE SET value = ?2').bind('password', value).run();
}

export async function checkPassword(env, password) {
  const stored = await storedPassword(env);
  // Si ADMIN_PASSWORD a été changé sur Cloudflare depuis, c'est lui qui redevient le mot de passe
  if (stored && await safeEqual(stored.tag, await slowHash(env.ADMIN_PASSWORD, 'tag' + stored.salt)))
    return safeEqual(stored.hash, await hashPassword(env, password, stored.salt));
  return safeEqual(password, env.ADMIN_PASSWORD.trim());
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Comparaison à temps constant (évite de deviner le mot de passe caractère par caractère)
export async function safeEqual(a, b) {
  const [ha, hb] = await Promise.all([a, b].map(v => crypto.subtle.digest('SHA-256', enc.encode(String(v)))));
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

export async function sessionCookie(env, request) {
  const expires = Date.now() + SESSION_DAYS * 864e5;
  const token = expires + '.' + await hmac(await secretOf(env), 'admin.' + expires);
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}${secure}`;
}

export const clearCookie = () => `${COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`;

export async function isAdmin(request, env) {
  const cookie = request.headers.get('cookie') || '';
  const match = cookie.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  if (!match) return false;
  const [expires, sig] = match[1].split('.');
  if (!expires || !sig || Number(expires) < Date.now()) return false;
  try {
    return await safeEqual(sig, await hmac(await secretOf(env), 'admin.' + expires));
  } catch { return false; }
}

const ipOf = request => request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || 'local';

export async function clearRateLimit(request, env, bucket) {
  await env.DB.prepare('DELETE FROM rate_limits WHERE key = ?').bind(bucket + ':' + ipOf(request)).run();
}

// Limite le nombre de requêtes par adresse IP sur une période (anti force brute / anti spam).
// Renvoie true si la requête est autorisée.
export async function rateLimit(request, env, bucket, limit, windowMs, who = ipOf(request)) {
  const now = Date.now();
  try {
    const row = await env.DB.prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?1, 1, ?2)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN reset_at < ?3 THEN 1 ELSE count + 1 END,
         reset_at = CASE WHEN reset_at < ?3 THEN ?2 ELSE reset_at END
       RETURNING count`
    ).bind(bucket + ':' + who, now + windowMs, now).first();
    if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM rate_limits WHERE reset_at < ?').bind(now).run();
    return (row?.count ?? 0) <= limit;
  } catch {
    return true; // si la table manque, on ne bloque pas le site
  }
}
