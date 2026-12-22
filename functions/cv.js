// GET /cv : affiche le CV déposé depuis la gestion (ou renvoie vers le lien du CV)
import { withDefaults } from './_lib.js';

export async function onRequestGet({ request, env }) {
  // Déjà téléchargé et inchangé : on répond « 304 » sans relire ni renvoyer le PDF
  const info = await env.DB.prepare('SELECT updated FROM site_files WHERE id = ?').bind('cv').first();
  const etag = info && `W/"${info.updated}"`;
  const headers = { ETag: etag, 'Cache-Control': 'no-cache' };
  if (etag && request.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers });

  const file = info && await env.DB.prepare('SELECT mime, data FROM site_files WHERE id = ?').bind('cv').first();
  if (file) {
    const bytes = Uint8Array.from(atob(file.data), c => c.charCodeAt(0));
    return new Response(bytes, {
      headers: {
        'Content-Type': file.mime,
        'Content-Disposition': 'inline; filename="CV-Kone-Mohamed.pdf"',
        ...headers
      }
    });
  }
  const row = await env.DB.prepare('SELECT value FROM portfolio_settings WHERE id = ?').bind('main').first();
  const { cvUrl } = withDefaults(row ? JSON.parse(row.value) : {});
  if (cvUrl) return Response.redirect(cvUrl, 302);
  return new Response('CV bientôt disponible.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
