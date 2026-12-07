import { DEFAULT_DATA, withDefaults, json, text, sameOrigin, isAdmin } from '../_lib.js';

const isHttps = v => { try { return new URL(v).protocol === 'https:'; } catch { return false; } };
const isColor = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const str = (v, max) => typeof v === 'string' && v.length <= max;

// GET /api/portfolio : couleurs, projets, compétences, CV (public)
export async function onRequestGet({ env }) {
  let data = DEFAULT_DATA, hasCvFile = false;
  try {
    const row = await env.DB.prepare('SELECT value FROM portfolio_settings WHERE id = ?').bind('main').first();
    if (row) data = withDefaults(JSON.parse(row.value));
    hasCvFile = !!(await env.DB.prepare('SELECT id FROM site_files WHERE id = ?').bind('cv').first());
  } catch {}
  return json({ ...data, hasCvFile });
}

// PUT /api/portfolio : enregistrement (gestion uniquement)
export async function onRequestPut({ request, env }) {
  if (!sameOrigin(request)) return text('Accès refusé', 403);
  if (!(await isAdmin(request, env))) return text('Non connecté', 401);
  const raw = await request.text();
  if (raw.length > 100000) return text('Trop volumineux', 413);
  let d;
  try { d = JSON.parse(raw); } catch { return text('Données illisibles', 400); }

  if (!isColor(d.blue) || !isColor(d.red)) return text('Couleurs invalides.', 400);
  if (!Array.isArray(d.projects) || d.projects.length > 50) return text('Liste de projets invalide (50 maximum).', 400);

  const projects = [];
  for (const [i, p] of d.projects.entries()) {
    const n = `Projet ${i + 1}`;
    if (!str(p.title, 120) || !p.title.trim()) return text(`${n} : le titre est obligatoire.`, 400);
    if (!str(p.category, 80)) return text(`${n} : catégorie trop longue.`, 400);
    if (!str(p.description ?? '', 1000)) return text(`${n} : description trop longue.`, 400);
    if (!str(p.url, 2000) || !isHttps(p.url)) return text(`${n} : le lien doit commencer par https://`, 400);
    if (p.image && (!str(p.image, 2000) || !isHttps(p.image))) return text(`${n} : le lien de l’image doit commencer par https://`, 400);
    projects.push({
      title: p.title.trim(), category: p.category.trim(), description: (p.description ?? '').trim(),
      url: p.url.trim(), ...(p.image ? { image: p.image.trim() } : {})
    });
  }

  const skillsIn = d.skills ?? [];
  if (!Array.isArray(skillsIn) || skillsIn.length > 40) return text('Liste de compétences invalide (40 maximum).', 400);
  const skills = [];
  for (const s of skillsIn) {
    if (!str(s, 40) || !s.trim()) return text('Chaque compétence doit faire entre 1 et 40 caractères.', 400);
    if (!skills.some(x => x.toLowerCase() === s.trim().toLowerCase())) skills.push(s.trim());
  }

  const cvUrl = (d.cvUrl ?? '').trim();
  if (cvUrl && (!str(cvUrl, 2000) || !isHttps(cvUrl))) return text('Le lien du CV doit commencer par https://', 400);

  const value = JSON.stringify({ blue: d.blue, red: d.red, projects, skills, cvUrl });
  await env.DB.prepare(
    'INSERT INTO portfolio_settings (id, value) VALUES (?1, ?2) ON CONFLICT(id) DO UPDATE SET value = ?2'
  ).bind('main', value).run();
  return json({ ok: true });
}
