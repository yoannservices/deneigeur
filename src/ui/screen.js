/* Écrans de #screen (Nuit Blanche) : fond de nuit sobre, une seule feuille de papier sur l'accueil et le bon de tournée.
   Chaque écran = section.ecran : un corps qui défile et un pied d'actions toujours visible (1366 x 768 sans défiler).
   Accueil, pause, réglages et commandes sont ici ; Board, Garage, Report, MapView construisent leur section avec ecran().
   Réglages : les options de quality.js (Q, save, événement 'gamesettings') et le volume (localStorage, événement 'deneigeur:volume').
   Manette : gamepad.js parcourt les boutons de #screen (stick / croix = focus, A = clic, B = Échap).
   Aucun bouton ne commence par « Reprendre » : quality.js y poserait son cadre commun. */
import { Q, save as saveQ } from '../../../../assets/quality.js';

const root = document.getElementById('screen');
let openedAt = 0;
const VOL_KEY = 'deneigeur.volume', VOL_DEFAUT = 0.8;

export const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
export const btn = (label, fn, cls = '') => { const b = el('button', 'btn ' + cls, label); b.type = 'button'; b.onclick = fn; return b; };
export const euro = (n) => `${Math.round(n).toLocaleString('fr-FR')} €`;
export const hhmm = (m) => `${Math.floor(m / 60)} h ${String(Math.floor(m % 60)).padStart(2, '0')}`;
// ms depuis l'ouverture du dernier écran : la touche Échap injectée par la perte du pointeur ne doit pas le refermer aussitôt
export const sinceOpen = () => performance.now() - openedAt;

// kind : classe de l'écran (titre, board, garage...) ; corps : nœuds qui défilent ; actions : boutons du pied ; entete : bandeau fixe (inutilisé)
export function ecran(kind, corps, actions = [], entete = null) {
  const s = el('section', 'ecran ' + kind);
  if (entete) s.append(entete);
  const c = el('div', 'corps'); c.append(...corps); s.append(c);
  if (actions.length) { const a = el('div', 'actions'); a.append(...actions); s.append(a); }
  return s;
}
// la barre du site n'est visible qu'à l'accueil (classe accueil sur <html>)
export function show(section) {
  const titre = section.classList.contains('titre');
  root.hidden = false; root.replaceChildren(section); openedAt = performance.now();
  document.documentElement.classList.toggle('accueil', titre);
  (section.querySelector('.primaire:not(:disabled)') || section.querySelector('button:not(:disabled)'))?.focus({ preventScroll: true });
}
export function hide() { root.hidden = true; root.replaceChildren(); document.documentElement.classList.remove('accueil'); }

// volume de la nuit, gardé sur cet appareil (préférence de confort, pas une donnée de partie)
export function volume() {
  try { const v = parseFloat(localStorage.getItem(VOL_KEY)); return Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : VOL_DEFAUT; } catch { return VOL_DEFAUT; }
}
function setVolume(v) { try { localStorage.setItem(VOL_KEY, String(v)); } catch { /* stockage refusé : le réglage tient le temps de la page */ } }

// accueil : une seule feuille (titre, une phrase, état de la partie), puis les actions
// G : { S, hasSave, cont(), newGame() }
export function title(G) {
  const L = document.querySelector('script[data-name]')?.dataset || {};
  const feuille = el('div', 'feuille accueil-feuille');
  feuille.append(el('p', 'etiquette', 'Nuit de service'), el('h1', 'titre-nom', L.name || 'Nuit Blanche'), el('p', 'resume', L.description || ''));
  const actions = [];
  if (G.hasSave) {
    feuille.append(el('p', 'lede', `Nuit ${G.S.night} · ${euro(G.S.money)} en caisse`));
    actions.push(btn('Jouer', G.cont, 'primaire'), btn('Nouvelle partie', G.newGame));
    feuille.append(el('p', 'hint', 'Une nouvelle partie remplace la sauvegarde à la fin de la nuit 1.'));
  } else actions.push(btn('Jouer', G.newGame, 'primaire'));
  actions.push(btn('Réglages', () => reglages(() => title(G))), btn('Commandes', () => commandes(() => title(G))));
  const boutons = el('div', 'boutons-accueil'); boutons.append(...actions); feuille.append(boutons);
  show(ecran('titre', [feuille], []));
}

// G : { resume(), endNow(), quit() } ; quatre lignes, centrées
export function pause(G) {
  show(ecran('pause', [
    el('p', 'etiquette', 'Pause'),
    btn('Repartir', G.resume, 'ligne primaire-texte'),
    btn('Réglages', () => reglages(() => pause(G)), 'ligne'),
    btn('Terminer la nuit maintenant', G.endNow, 'ligne'),
    btn('Menu principal', G.quit, 'ligne'),
  ]));
}

// Réglages : mêmes options que le panneau de quality.js (Q), présentées à la main. back() ramène à l'écran précédent.
export function reglages(back) {
  const guide = !!document.documentElement.dataset.guide;
  const rows = [
    ['Image', () => Q.mode, [['auto', 'Auto'], ['haut', 'Belle'], ['moyen', 'Moyenne'], ['bas', 'Légère']], (v) => { Q.mode = v; }],
    ['Ombres', () => +Q.shadows, [[1, 'Oui'], [0, 'Non']], (v) => { Q.shadows = v === 1; }],
    ['Portée de vue', () => Q.dist, [['court', 'Courte'], ['normal', 'Normale'], ['long', 'Longue']], (v) => { Q.dist = v; }],
    ['Petits détails au loin', () => +Q.small, [[1, 'Oui'], [0, 'Non']], (v) => { Q.small = v === 1; }],
    ['Images par seconde', () => +Q.fps30, [[0, '60'], [1, '30']], (v) => { Q.fps30 = v === 1; }],
  ];
  if (guide) rows.push(['Guidage', () => Q.guide, [['haut', 'Flèche en haut'], ['sol', 'Tracé au sol'], ['both', 'Les deux'], ['none', 'Rien']], (v) => { Q.guide = v; }]);

  // après un clic, l'écran est refait : le focus reste sur le même bouton (souris, clavier, manette)
  const redo = (i) => { const y = document.querySelector('#screen .corps')?.scrollTop || 0; show(page()); document.querySelectorAll('#screen button')[i]?.focus({ preventScroll: true }); const c = document.querySelector('#screen .corps'); if (c) c.scrollTop = y; };
  const idx = () => [...document.querySelectorAll('#screen button')].indexOf(document.activeElement);
  const change = (fn) => { const i = idx(); fn(); saveQ(); dispatchEvent(new CustomEvent('gamesettings', { detail: { ...Q } })); redo(i); };
  const changeVol = (d) => {
    const i = idx(), v = Math.round(Math.min(1, Math.max(0, volume() + d)) * 10) / 10;
    setVolume(v); dispatchEvent(new CustomEvent('deneigeur:volume', { detail: v })); redo(i);
  };

  function page() {
    const list = el('div', 'reglages');
    for (const [nom, cur, opts, set] of rows) {
      const r = el('div', 'reglage', `<span class="nom">${nom}</span>`), ch = el('div', 'choix');
      for (const [v, t] of opts) {
        const on = String(cur()) === String(v), b = btn(t, () => change(() => set(v)), 'petit');
        b.setAttribute('aria-pressed', String(on)); if (on) b.classList.add('on');
        ch.append(b);
      }
      r.append(ch); list.append(r);
    }
    const pct = Math.round(volume() * 100);
    const vr = el('div', 'reglage', '<span class="nom">Volume</span>'), vc = el('div', 'choix');
    vc.append(btn('− 10 %', () => changeVol(-0.1), 'petit'), el('span', 'valeur', `${pct} %`), btn('+ 10 %', () => changeVol(0.1), 'petit'));
    vr.append(vc); list.append(vr);
    return ecran('reglages', [el('h2', null, 'Réglages'), el('p', 'lede', 'Gardés sur cet appareil. Le détail des bâtiments change au prochain chargement.'), list],
      [btn('Retour', back, 'primaire'), btn('Commandes', () => commandes(() => reglages(back)))]);
  }
  show(page());
}

// Commandes : le texte de data-controls (loader.js) : « # Titre » ouvre un bloc, « touche : action » par ligne, séparées par |
export function commandes(back) {
  const txt = document.querySelector('script[data-controls]')?.dataset.controls || '';
  const aide = el('div', 'aide');
  let bloc = null;
  for (const line of txt.split('|').filter(Boolean)) {
    if (line.startsWith('#') || !bloc) {
      bloc = el('div', 'bloc'); bloc.append(el('h3', null, line.startsWith('#') ? line.slice(1).trim() : 'Commandes')); aide.append(bloc);
      if (line.startsWith('#')) continue;
    }
    // une action qui contient ' · ' (ex. la manette) devient une ligne par action, la touche n'est écrite qu'à la première
    const i = line.indexOf(':'), k = i < 0 ? '' : line.slice(0, i).trim();
    (i < 0 ? line : line.slice(i + 1)).split(' · ').forEach((p, n) => {
      const t = el('div', 'touche'), kb = el('kbd'), a = el('span');
      kb.textContent = n ? '' : k; a.textContent = p.trim(); t.append(kb, a); bloc.append(t);
    });
  }
  show(ecran('commandes', [el('h2', null, 'Commandes'), aide], [btn('Retour', back, 'primaire')]));
}
