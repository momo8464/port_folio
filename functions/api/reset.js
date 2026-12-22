import { json, text, sameOrigin, sessionCookie, rateLimit, clearRateLimit, setPassword, sha256 } from '../_lib.js';
import { sendEmail } from '../_notify.js';

const MINUTES = 30;
const MIN_LENGTH = 12;

// POST /api/reset : envoie un lien de réinitialisation, uniquement à l'adresse NOTIFY_EMAIL
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!env.RESEND_API_KEY || !env.NOTIFY_EMAIL) return text('L’envoi d’e-mails n’est pas configuré sur le serveur.', 503);
  if (!(await rateLimit(request, env, 'reset', 3, 60 * 60 * 1000)) ||
      !(await rateLimit(request, env, 'reset-jour', 20, 24 * 60 * 60 * 1000, 'tous')))
    return text('Trop de demandes. Réessaie dans une heure.', 429);

  // Seule l'empreinte du jeton est enregistrée : la base seule ne permet pas de refaire le lien
  const token = [...crypto.getRandomValues(new Uint8Array(32))].map(b => b.toString(16).padStart(2, '0')).join('');
  const now = Date.now();
  await env.DB.prepare("DELETE FROM admin_auth WHERE id LIKE 'reset:%' AND CAST(value AS INTEGER) < ?").bind(now).run();
  await env.DB.prepare('INSERT INTO admin_auth (id, value) VALUES (?, ?)')
    .bind('reset:' + await sha256(token), String(now + MINUTES * 60 * 1000)).run();

  // Le jeton est placé après # : le navigateur ne l'envoie ni au serveur ni à d'autres sites
  const link = `${new URL(request.url).origin}/gestion/#reset=${token}`;
  const sent = await sendEmail(env, {
    subject: 'Réinitialiser ton mot de passe de gestion',
    text: `Tu as demandé un nouveau mot de passe pour l’espace de gestion de ton portfolio.\n\nOuvre ce lien pour le choisir :\n${link}\n\nIl fonctionne une seule fois, pendant ${MINUTES} minutes.\n\nSi tu n’as rien demandé, ignore cet e-mail : ton mot de passe ne change pas. Ne transfère ce lien à personne.`
  });
  return sent ? json({ ok: true }) : text('L’e-mail n’a pas pu être envoyé. Réessaie plus tard.', 502);
}

// PUT /api/reset : enregistre le nouveau mot de passe avec le jeton reçu par e-mail
export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!(await rateLimit(request, env, 'reset-essai', 20, 60 * 60 * 1000))) return text('Trop de tentatives. Réessaie dans une heure.', 429);
  let d = {};
  try { d = JSON.parse((await request.text()).slice(0, 2000)) || {}; } catch {}
  const password = typeof d.password === 'string' ? d.password.trim() : '';
  if (password.length < MIN_LENGTH || password.length > 200) return text(`Choisis un mot de passe de ${MIN_LENGTH} caractères minimum.`, 400);

  // Supprimer et lire en une seule opération : un lien ne peut servir qu'une fois
  const row = typeof d.token === 'string' && /^[0-9a-f]{64}$/.test(d.token)
    ? await env.DB.prepare('DELETE FROM admin_auth WHERE id = ? RETURNING value').bind('reset:' + await sha256(d.token)).first()
    : null;
  if (!row || Number(row.value) < Date.now()) return text('Ce lien n’est plus valable. Demande un nouveau lien.', 410);

  await setPassword(env, password);
  await env.DB.prepare("DELETE FROM admin_auth WHERE id LIKE 'reset:%'").run();
  await clearRateLimit(request, env, 'login');
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'Set-Cookie': await sessionCookie(env, request) }
  });
}
