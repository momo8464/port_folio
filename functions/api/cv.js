import { json, text, sameOrigin, isAdmin } from '../_lib.js';

const MAX = 1_400_000; // 1,4 Mo (limite de taille d'une ligne D1)

function toBase64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

// PUT /api/cv : dépose le CV (PDF), gestion uniquement
export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!(await isAdmin(request, env))) return text('Non connecté', 401);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX) return text('Le PDF dépasse 1,4 Mo. Compresse-le (ex. ilovepdf.com) ou utilise un lien.', 413);
  if (String.fromCharCode(...bytes.subarray(0, 5)) !== '%PDF-') return text('Le fichier doit être un PDF.', 400);
  await env.DB.prepare(
    'INSERT INTO site_files (id, mime, data, updated) VALUES (?1, ?2, ?3, ?4) ON CONFLICT(id) DO UPDATE SET mime = ?2, data = ?3, updated = ?4'
  ).bind('cv', 'application/pdf', toBase64(bytes), new Date().toISOString()).run();
  return json({ ok: true });
}

// DELETE /api/cv : retire le CV déposé, gestion uniquement
export async function onRequestDelete({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!(await isAdmin(request, env))) return text('Non connecté', 401);
  await env.DB.prepare('DELETE FROM site_files WHERE id = ?').bind('cv').run();
  return json({ ok: true });
}
