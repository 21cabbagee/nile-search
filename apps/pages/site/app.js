import { documents, topics } from './corpus.mjs';
import { searchDocuments, getHighlight } from './search.mjs';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'nile.saved.v1';
let saved = new Set();
let storageAvailable = true;
let topic = 'All';
let view = 'discover';
let currentDocument = null;
let toastTimer;
try {
  const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
  if (Array.isArray(value)) saved = new Set(value.filter((id) => documents.some((d) => d.id === id)));
} catch { storageAvailable = false; }
$('query').value = new URL(location.href).searchParams.get('q') || '';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function icon(name) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  node.setAttribute('class', 'icon'); node.setAttribute('aria-hidden', 'true');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  use.setAttribute('href', `#i-${name}`); node.append(use); return node;
}
function announce(text) {
  $('toast').textContent = text; $('toast').classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2600);
}
function persistSaved() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify([...saved])); return true; }
  catch { storageAvailable = false; return false; }
}
function toggleSaved(doc) {
  const removing = saved.has(doc.id);
  if (removing) saved.delete(doc.id); else saved.add(doc.id);
  const persisted = persistSaved();
  render();
  if (currentDocument) updateDialogSave();
  announce(persisted ? (removing ? 'Source removed from your saved items' : 'Saved. Good ideas deserve a place.') : 'Saved for this session only; browser storage is unavailable.');
}
function updateURL() {
  const url = new URL(location.href);
  const query = $('query').value.trim();
  if (query) url.searchParams.set('q', query); else url.searchParams.delete('q');
  url.hash = view;
  history.replaceState(null, '', url);
}
function renderTopics() {
  $('topic-filters').replaceChildren();
  topics.forEach((name) => {
    const button = element('button', name === topic ? 'selected' : '', name);
    button.type = 'button'; button.setAttribute('aria-pressed', String(name === topic));
    button.addEventListener('click', () => { topic = name; render(); });
    $('topic-filters').append(button);
  });
}
function sourceCard(doc, index) {
  const card = element('article', 'source-card');
  card.style.animationDelay = `${Math.min(index, 6) * 30}ms`;
  const meta = element('div', 'source-meta');
  const avatar = element('span', 'avatar', doc.initials || doc.title.slice(0, 1));
  avatar.style.background = doc.color || '#e5eafa';
  avatar.style.color = '#35456b';
  const identity = element('div', 'source-identity');
  identity.append(element('b', '', doc.author || new URL(doc.url).hostname), element('span', '', new URL(doc.url).hostname.replace(/^www\./, '')));
  meta.append(avatar, identity, element('span', 'sample-pill', 'SAMPLE SOURCE'));
  const title = element('h3', 'card-title');
  const titleLink = element('a', '', doc.title); titleLink.href = doc.url;
  titleLink.target = '_blank'; titleLink.rel = 'noopener noreferrer'; title.append(titleLink);
  const excerpt = doc.text.length > 210 ? `${doc.text.slice(0, 207).trimEnd()}…` : doc.text;
  const tags = element('div', 'card-tags'); tags.append(element('span', 'topic-tag', doc.topic));
  const footer = element('div', 'card-footer');
  const provenance = element('button', '', ''); provenance.type = 'button';
  provenance.append(icon('link'), element('span', '', 'Source & citation'));
  provenance.addEventListener('click', () => openSource(doc));
  const source = element('a', '', ''); source.href = doc.url; source.target = '_blank'; source.rel = 'noopener noreferrer';
  source.append(icon('external'), element('span', '', 'Read source'));
  const save = element('button', `save-button${saved.has(doc.id) ? ' saved' : ''}`); save.type = 'button';
  save.setAttribute('aria-label', `${saved.has(doc.id) ? 'Unsave' : 'Save'} ${doc.title}`);
  save.setAttribute('aria-pressed', String(saved.has(doc.id)));
  save.append(icon('save'), element('span', '', saved.has(doc.id) ? 'Saved' : 'Save'));
  save.addEventListener('click', () => toggleSaved(doc));
  footer.append(provenance, source, save);
  card.append(meta, title, element('p', 'card-text', excerpt), tags, footer);
  return card;
}
function render() {
  const isAbout = view === 'about';
  $('about-view').hidden = !isAbout;
  $('discover-view').hidden = isAbout;
  $('feed-section').hidden = isAbout;
  $('breadcrumb').textContent = view === 'saved' ? 'Saved sources' : isAbout ? 'About NILE' : 'Discover';
  $('saved-count').textContent = String(saved.size);
  document.querySelectorAll('[data-view]').forEach((link) => {
    const active = link.dataset.view === view;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'page'); else link.removeAttribute('aria-current');
  });
  if (isAbout) return;
  const query = $('query').value.trim();
  const result = searchDocuments(query, { topic, savedIds: view === 'saved' ? [...saved] : null });
  $('feed-title').textContent = view === 'saved' ? 'Your good finds' : query ? 'A little closer to the answer' : 'For the curious';
  $('feed-description').textContent = view === 'saved' ? 'Sources you saved, right here in your browser.' : query ? `Sample sources matching “${query.slice(0, 100)}”.` : 'A handpicked starting point for your next rabbit hole.';
  $('result-count').textContent = `${result.length} ${result.length === 1 ? 'source' : 'sources'}`;
  $('results').replaceChildren(...result.map(sourceCard));
  $('empty-state').hidden = result.length > 0;
  $('empty-title').textContent = view === 'saved' && saved.size === 0 ? 'Your next good find belongs here' : 'No sample sources found';
  $('empty-message').textContent = view === 'saved' && saved.size === 0 ? 'Tap Save on a source card to build a collection. No account needed.' : 'Try a broader query like “React”, “SQLite”, or “search”, or clear the topic filter.';
  document.querySelector('.spotlight').hidden = Boolean(query) || view === 'saved';
  document.querySelector('.headline h1').replaceChildren();
  const heading = document.querySelector('.headline h1');
  heading.append(document.createTextNode(view === 'saved' ? 'Keep your good ' : 'Find your next '), element('em', '', view === 'saved' ? 'finds.' : 'idea.'));
  document.querySelector('.headline .intro').textContent = view === 'saved' ? 'A space for the sources you want to come back to.' : 'Good sources. Clear context. A place to explore.';
  renderTopics();
}
function updateDialogSave() {
  $('dialog-save').textContent = saved.has(currentDocument.id) ? 'Unsave source' : 'Save source';
  $('dialog-save').setAttribute('aria-pressed', String(saved.has(currentDocument.id)));
}
function openSource(doc) {
  currentDocument = doc;
  const highlight = getHighlight(doc, $('query').value);
  $('dialog-title').textContent = doc.title;
  $('dialog-domain').textContent = doc.url;
  $('dialog-highlight').textContent = highlight.text;
  $('dialog-text').textContent = doc.text;
  $('span-label').textContent = `${highlight.start}–${highlight.end}`;
  $('dialog-link').href = doc.url;
  updateDialogSave();
  $('source-dialog').showModal();
}
function readView() {
  const requested = location.hash.slice(1);
  view = ['discover', 'saved', 'about'].includes(requested) ? requested : 'discover';
  render();
}
function runQuery(query) {
  $('query').value = query; topic = 'All'; view = 'discover';
  updateURL(); render(); $('query').focus();
}
$('search-form').addEventListener('submit', (event) => { event.preventDefault(); updateURL(); render(); });
$('query').addEventListener('input', () => { updateURL(); render(); });
$('nav-search').addEventListener('click', () => { view = 'discover'; updateURL(); render(); $('query').focus(); });
document.querySelectorAll('[data-query]').forEach((button) => button.addEventListener('click', () => runQuery(button.dataset.query || '')));
$('explore-dev').addEventListener('click', () => { topic = 'Development'; render(); $('feed-section').scrollIntoView({ block: 'start' }); });
$('reset-search').addEventListener('click', () => { view = 'discover'; topic = 'All'; $('query').value = ''; updateURL(); render(); });
$('clear-data').addEventListener('click', () => {
  saved.clear(); const persisted = persistSaved(); render();
  announce(persisted ? 'Local saved items cleared.' : 'Session saved items cleared; browser storage is unavailable.');
});
$('close-dialog').addEventListener('click', () => $('source-dialog').close());
$('dialog-save').addEventListener('click', () => { if (currentDocument) toggleSaved(currentDocument); });
$('source-dialog').addEventListener('click', (event) => {
  if (event.target === $('source-dialog')) {
    const box = $('source-dialog').getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) $('source-dialog').close();
  }
});
window.addEventListener('hashchange', readView);
window.addEventListener('popstate', () => { $('query').value = new URL(location.href).searchParams.get('q') || ''; readView(); });
window.addEventListener('storage', (event) => {
  if (event.key !== STORAGE_KEY) return;
  try { const ids = JSON.parse(event.newValue || '[]'); saved = new Set(Array.isArray(ids) ? ids.filter((id) => documents.some((d) => d.id === id)) : []); render(); }
  catch { /* Invalid values from another tab do not replace this session's state. */ }
});
document.addEventListener('keydown', (event) => {
  if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName || '') && !$('source-dialog').open) {
    event.preventDefault(); view = 'discover'; updateURL(); render(); $('query').focus();
  }
});
readView();
if (!storageAvailable) announce('Browser storage is unavailable. Saves work for this session only.');
