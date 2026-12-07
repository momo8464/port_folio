import { json, text, sameOrigin, safeEqual, sessionCookie, clearCookie, isAdmin, rateLimit } from '../_lib.js';

// GET /api/login : suis-je connecté ?
export async function onRequestGet({ request, env }) {
  return (await isAdmin(request, env)) ? json({ ok: true }) : text('Non connecté', 401);
}

// POST /api/login : connexion avec le mot de passe
export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!(await rateLimit(request, env, 'login', 10, 15 * 60 * 1000)))
    return text('Trop de tentatives. Réessaie dans 15 minutes.', 429);
  if (!env.ADMIN_PASSWORD) return text('Mot de passe administrateur non configuré sur le serveur (ADMIN_PASSWORD).', 500);
  let password = '';
  try { password = String((await request.json()).password || ''); } catch {}
  if (!password || !(await safeEqual(password, env.ADMIN_PASSWORD.trim()))) {
    await new Promise(r => setTimeout(r, 800)); // ralentit les essais en série
    return new Response('Mot de passe incorrect', { status: 401, headers: { 'Set-Cookie': clearCookie() } });
  }
  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json', 'Set-Cookie': await sessionCookie(env, request), 'Cache-Control': 'no-store' }
  });
}
