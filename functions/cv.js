// GET /cv : affiche le CV déposé depuis la gestion (ou renvoie vers le lien du CV)
import { withDefaults } from './_lib.js';

export async function onRequestGet({ env }) {
  const file = await env.DB.prepare('SELECT mime, data FROM site_files WHERE id = ?').bind('cv').first();
  if (file) {
    const bytes = Uint8Array.from(atob(file.data), c => c.charCodeAt(0));
    return new Response(bytes, {
      headers: {
        'Content-Type': file.mime,
        'Content-Disposition': 'inline; filename="CV-Kone-Mohamed.pdf"',
        'Cache-Control': 'no-cache'
      }
    });
  }
  const row = await env.DB.prepare('SELECT value FROM portfolio_settings WHERE id = ?').bind('main').first();
  const { cvUrl } = withDefaults(row ? JSON.parse(row.value) : {});
  if (cvUrl) return Response.redirect(cvUrl, 302);
  return new Response('CV bientôt disponible.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
