import { json, text, sameOrigin, isAdmin, rateLimit } from '../_lib.js';
import { notifyContact } from '../_notify.js';

// POST /api/contact : un visiteur envoie une demande
export async function onRequestPost(context) {
  const { request, env } = context;
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  try {
    const raw = await request.text();
    if (raw.length > 8000) return text('Trop volumineux', 413);
    const d = JSON.parse(raw);
    if (d.website) return json({ ok: true }); // piège à robots
    const ok =
      typeof d.name === 'string' && d.name.trim() && d.name.length <= 120 &&
      typeof d.email === 'string' && d.email.length <= 200 && /^\S+@\S+\.\S+$/.test(d.email) &&
      typeof d.service === 'string' && d.service.length <= 100 &&
      typeof d.message === 'string' && d.message.trim().length >= 10 && d.message.length <= 4000;
    if (!ok) return text('Champs invalides', 400);
    if (!(await rateLimit(request, env, 'contact', 5, 60 * 60 * 1000)))
      return text('Trop de messages envoyés. Réessayez plus tard ou écrivez sur WhatsApp.', 429);
    const m = { name: d.name.trim(), email: d.email.trim(), service: d.service, message: d.message.trim() };
    await env.DB.prepare(
      'INSERT INTO contact_messages (id, name, email, service, message, created) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(crypto.randomUUID(), m.name, m.email, m.service, m.message, new Date().toISOString()).run();
    // En arrière-plan : le visiteur n'attend pas l'e-mail, et un échec ne bloque pas sa demande
    const sending = notifyContact(env, m, new URL(request.url).origin);
    if (context.waitUntil) context.waitUntil(sending);
    return json({ ok: true });
  } catch {
    return text('Envoi indisponible', 503);
  }
}

// GET /api/contact : liste des demandes (gestion uniquement)
export async function onRequestGet({ request, env }) {
  if (!(await isAdmin(request, env))) return text('Non connecté', 401);
  const { results } = await env.DB.prepare('SELECT * FROM contact_messages ORDER BY created DESC LIMIT 200').all();
  return json(results);
}

// DELETE /api/contact?id=… (gestion uniquement)
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!(await isAdmin(request, env))) return text('Non connecté', 401);
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return text('Identifiant requis', 400);
  await env.DB.prepare('DELETE FROM contact_messages WHERE id = ?').bind(id).run();
  return json({ ok: true });
}
