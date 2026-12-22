// Portfolio Koné Mohamed — page publique
const DEFAULT_DATA = {
  blue: '#1645ed',
  red: '#e93137',
  projects: [
    { title: 'Calebasse Commerce', category: 'Application de gestion', description: 'Gérer sa boutique depuis son téléphone : ventes, stock, caisse, crédits des clients et bénéfice du mois. L’application s’installe sur l’écran d’accueil et fonctionne même sans Internet.', url: 'https://calebasse-commerce.pages.dev/', image: '/projets/calebasse-commerce.jpg' },
    { title: 'Gestion de dépenses', category: 'Application de budget', description: 'Suivre ses revenus et ses dépenses mois par mois : budget, catégories, statistiques, objectifs d’épargne et dettes. L’application s’installe sur le téléphone et fonctionne même sans Internet.', url: 'https://momo8464.github.io/gestion_depense/', image: '/projets/gestion-depenses.jpg' }
  ],
  skills: ['HTML', 'CSS', 'JavaScript', 'PHP'],
  cvUrl: '',
  hasCvFile: false
};

function renderAbout(data) {
  const box = document.getElementById('skills');
  if (Array.isArray(data.skills)) {
    box.replaceChildren(...data.skills.map(s => el('span', { text: s })));
    box.hidden = data.skills.length === 0;
  }
  const hasCv = !!(data.hasCvFile || data.cvUrl);
  document.getElementById('cv-link').hidden = !hasCv;
  document.getElementById('cv-footer').hidden = !hasCv;
}

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

function applyColors(data) {
  const root = document.documentElement.style;
  if (/^#[0-9a-f]{6}$/i.test(data.blue)) root.setProperty('--blue', data.blue);
  if (/^#[0-9a-f]{6}$/i.test(data.red)) root.setProperty('--red', data.red);
}

function renderProjects(data) {
  const grid = document.getElementById('project-grid');
  grid.replaceChildren();
  data.projects.forEach((p, i) => {
    const link = el('a', {
      href: p.url, target: '_blank', rel: 'noopener noreferrer',
      class: 'project-art art-' + (i % 2),
      'aria-label': 'Découvrir ' + p.title + ' (nouvel onglet)'
    });
    if (p.image) {
      link.append(el('img', { src: p.image, alt: 'Aperçu de ' + p.title, loading: 'lazy' }));
    } else {
      link.append(
        el('span', { class: 'art-label', text: p.category }),
        el('span', { class: 'art-title', text: p.title }),
        el('span', { class: 'art-shape', 'aria-hidden': 'true' }),
        el('span', { class: 'art-caption', text: 'DÉCOUVRIR LE PROJET' })
      );
    }
    grid.append(el('article', { class: 'project reveal' }, [
      link,
      el('div', { class: 'project-caption' }, [el('h3', { text: p.title }), el('span', { text: p.category })]),
      el('p', { text: p.description })
    ]));
  });
  observeReveals();
}

let observer;
function observeReveals() {
  if (!('IntersectionObserver' in window)) {
    document.querySelectorAll('.reveal').forEach(e => e.classList.add('visible'));
    return;
  }
  observer ??= new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('visible'); observer.unobserve(e.target); }
  }), { threshold: 0.08 });
  document.querySelectorAll('.reveal:not(.visible)').forEach(e => observer.observe(e));
}

// Menu mobile
const menuBtn = document.querySelector('.menu');
const nav = document.querySelector('header nav');
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', String(open));
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  menuBtn.setAttribute('aria-expanded', 'false');
}));

// Formulaire de contact
const form = document.getElementById('contact-form');
form.addEventListener('submit', async e => {
  e.preventDefault();
  const status = form.querySelector('[role=status]');
  const btn = form.querySelector('button');
  btn.disabled = true; btn.textContent = 'Envoi en cours…'; status.textContent = '';
  try {
    const r = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    if (r.status === 429) throw new Error(await r.text());
    if (!r.ok) throw new Error();
    status.textContent = 'Merci ! Votre message a bien été enregistré.';
    form.reset();
  } catch (err) {
    status.textContent = err.message || 'Envoi impossible. Contactez-moi par e-mail ou WhatsApp.';
  } finally {
    btn.disabled = false; btn.textContent = 'Envoyer ma demande';
  }
});

// Chargement des données
renderProjects(DEFAULT_DATA);
applyColors(DEFAULT_DATA);
fetch('/api/portfolio')
  .then(r => r.ok ? r.json() : DEFAULT_DATA)
  .then(data => { applyColors(data); renderProjects(data); renderAbout(data); })
  .catch(() => {});
