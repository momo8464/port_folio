// Espace de gestion du portfolio
const DEFAULT_COLORS = { blue: '#1645ed', red: '#e93137' };
let data = { ...DEFAULT_COLORS, projects: [], skills: [], cvUrl: '', hasCvFile: false };

const $ = id => document.getElementById(id);
const editorForm = $('editor-form');
const editorStatus = $('editor-status');

async function api(path, options = {}) {
  const r = await fetch(path, { credentials: 'same-origin', ...options });
  if (r.status === 401) { showLogin(); throw new Error('Session expirée, reconnectez-vous.'); }
  if (!r.ok) throw new Error((await r.text()) || 'Erreur ' + r.status);
  return r.headers.get('content-type')?.includes('json') ? r.json() : r.text();
}

function showLogin() { $('editor-view').hidden = true; $('login-view').hidden = false; }
async function showEditor() {
  $('login-view').hidden = true; $('editor-view').hidden = false;
  editorStatus.textContent = 'Chargement…';
  try {
    data = await api('/api/portfolio');
    render();
    editorStatus.textContent = '';
    await loadMessages();
  } catch (e) { editorStatus.textContent = e.message || 'Chargement impossible. Actualisez la page.'; }
}

// --- Connexion
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();
  const status = $('login-status');
  status.textContent = 'Connexion…';
  try {
    const r = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: e.target.password.value })
    });
    if (!r.ok) throw new Error(r.status === 401 ? 'Mot de passe incorrect.' : await r.text());
    e.target.reset(); status.textContent = '';
    showEditor();
  } catch (err) { status.textContent = err.message || 'Connexion impossible.'; }
});
$('logout').addEventListener('click', async () => {
  await fetch('/api/logout', { method: 'POST' });
  showLogin();
});

// --- Éditeur
function renderSkills() {
  const list = $('skill-list');
  list.replaceChildren();
  if (!data.skills.length) list.append(Object.assign(document.createElement('em'), { textContent: 'Aucun outil pour le moment.' }));
  data.skills.forEach((s, i) => {
    const chip = document.createElement('span');
    chip.append(s);
    const x = document.createElement('button');
    x.type = 'button'; x.textContent = '×'; x.setAttribute('aria-label', 'Retirer ' + s);
    x.addEventListener('click', () => { data.skills.splice(i, 1); renderSkills(); });
    chip.append(x);
    list.append(chip);
  });
}

function addSkill() {
  const input = $('skill-input');
  const v = input.value.trim();
  if (!v) return;
  if (!data.skills.some(s => s.toLowerCase() === v.toLowerCase())) data.skills.push(v);
  input.value = ''; input.focus();
  renderSkills();
}
$('add-skill').addEventListener('click', addSkill);
$('skill-input').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(); } });

function renderCv() {
  $('cv-url').value = data.cvUrl || '';
  $('cv-delete').hidden = !data.hasCvFile;
  const state = $('cv-state');
  state.replaceChildren();
  if (data.hasCvFile || data.cvUrl) {
    state.append(data.hasCvFile ? 'Un CV en PDF est en ligne. ' : 'Le bouton « Voir mon CV » renvoie vers ton lien. ');
    const a = Object.assign(document.createElement('a'), { href: '/cv', target: '_blank', textContent: 'Ouvrir le CV' });
    state.append(a);
  } else {
    state.append('Aucun CV pour le moment : le bouton « Voir mon CV » est masqué sur le site.');
  }
}
$('cv-url').addEventListener('input', e => { data.cvUrl = e.target.value; });

$('cv-upload').addEventListener('click', async () => {
  const file = $('cv-file').files[0];
  const status = $('cv-status');
  if (!file) { status.textContent = 'Choisis d’abord un fichier PDF.'; return; }
  if (file.size > 1_400_000) { status.textContent = 'Le PDF dépasse 1,4 Mo. Compresse-le ou utilise un lien.'; return; }
  status.textContent = 'Envoi du CV…';
  try {
    await api('/api/cv', { method: 'PUT', headers: { 'Content-Type': 'application/pdf' }, body: file });
    data.hasCvFile = true; $('cv-file').value = '';
    renderCv();
    status.textContent = 'CV en ligne.';
  } catch (e) { status.textContent = e.message || 'Envoi impossible.'; }
});
$('cv-delete').addEventListener('click', async () => {
  if (!confirm('Retirer le CV en PDF du site ?')) return;
  try {
    await api('/api/cv', { method: 'DELETE' });
    data.hasCvFile = false; renderCv();
    $('cv-status').textContent = 'CV retiré.';
  } catch (e) { $('cv-status').textContent = e.message || 'Suppression impossible.'; }
});

function render() {
  editorForm.blue.value = data.blue;
  editorForm.red.value = data.red;
  renderSkills();
  renderCv();
  const list = $('projects');
  list.replaceChildren();
  data.projects.forEach((p, i) => {
    const node = $('project-template').content.firstElementChild.cloneNode(true);
    node.querySelector('legend').textContent = p.title || 'Nouveau projet';
    node.querySelectorAll('[data-k]').forEach(input => {
      const k = input.dataset.k;
      input.value = p[k] || '';
      input.addEventListener('input', () => {
        data.projects[i][k] = input.value;
        if (k === 'title') node.querySelector('legend').textContent = input.value || 'Nouveau projet';
      });
    });
    const up = node.querySelector('[data-act=up]');
    up.disabled = i === 0;
    up.addEventListener('click', () => {
      [data.projects[i - 1], data.projects[i]] = [data.projects[i], data.projects[i - 1]];
      render();
    });
    node.querySelector('[data-act=remove]').addEventListener('click', () => {
      if (confirm('Retirer ce projet de la liste ? Rien n’est supprimé tant que vous n’avez pas enregistré.')) {
        data.projects.splice(i, 1); render();
      }
    });
    list.append(node);
  });
  $('add-project').disabled = data.projects.length >= 50;
}

editorForm.blue.addEventListener('input', e => { data.blue = e.target.value; });
editorForm.red.addEventListener('input', e => { data.red = e.target.value; });
$('reset-colors').addEventListener('click', () => { Object.assign(data, DEFAULT_COLORS); render(); });
$('add-project').addEventListener('click', () => {
  data.projects.push({ title: '', category: '', description: '', url: '', image: '' });
  render();
  $('projects').lastElementChild?.querySelector('input')?.focus();
});

editorForm.addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('save');
  btn.disabled = true; btn.textContent = 'Enregistrement…';
  try {
    const { hasCvFile, ...rest } = data;
    const payload = { ...rest, projects: data.projects.map(p => ({ ...p, image: p.image || undefined })) };
    await api('/api/portfolio', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    editorStatus.textContent = 'Modifications enregistrées en ligne.';
  } catch (err) { editorStatus.textContent = err.message || 'Enregistrement impossible.'; }
  finally { btn.disabled = false; btn.textContent = 'Enregistrer les modifications'; }
});

// --- Messages
async function loadMessages() {
  const box = $('messages');
  const messages = await api('/api/contact');
  box.replaceChildren();
  if (!messages.length) { box.append(Object.assign(document.createElement('p'), { textContent: 'Aucune demande pour le moment.' })); return; }
  for (const m of messages) {
    const art = document.createElement('article');
    art.className = 'message';
    const name = document.createElement('strong'); name.textContent = m.name;
    const meta = document.createElement('p'); meta.textContent = m.service + ' — ' + new Date(m.created).toLocaleString('fr-FR');
    const mail = document.createElement('a'); mail.href = 'mailto:' + m.email; mail.textContent = m.email;
    const body = document.createElement('p'); body.textContent = m.message;
    const del = document.createElement('button');
    del.className = 'button danger'; del.type = 'button'; del.textContent = 'Supprimer';
    del.addEventListener('click', async () => {
      if (!confirm('Supprimer définitivement cette demande ?')) return;
      try { await api('/api/contact?id=' + encodeURIComponent(m.id), { method: 'DELETE' }); await loadMessages(); }
      catch { editorStatus.textContent = 'Suppression impossible.'; }
    });
    art.append(name, meta, mail, body, del);
    box.append(art);
  }
}
$('refresh-messages').addEventListener('click', () => loadMessages().catch(e => { editorStatus.textContent = e.message; }));

// --- Démarrage : connecté ?
fetch('/api/login').then(r => r.ok ? showEditor() : showLogin()).catch(showLogin);
