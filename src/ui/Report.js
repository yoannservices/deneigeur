/* Bilan de fin de nuit : une seule feuille en colonne (titre, tableau, total, état, bouton). Un rang par contrat (part propre, étoiles, pénalités, paye). */
import { el, btn, ecran, show, euro } from './screen.js';

// G : { S, garage() } ; info : { night, repBefore, damaged: ['pick-up', ...] }
export function report(G, r, info) {
  const t = el('table', 'report');
  t.innerHTML = '<thead><tr><th>Contrat</th><th>Propre</th><th>Étoiles</th><th>Pénalités</th><th>Paye</th></tr></thead>';
  const body = el('tbody');
  for (const row of r.rows) body.append(el('tr', row.p < 0.7 ? 'fail' : '',
    `<td>${row.name}</td><td>${Math.round(row.p * 100)} %</td><td>${'★'.repeat(row.stars)}${'☆'.repeat(3 - row.stars)}</td><td>${row.penalties ? '-' + euro(row.penalties) : '—'}</td><td>${euro(row.pay)}</td>`));
  t.append(body);
  const d = r.rep - info.repBefore;
  const feuille = el('div', 'feuille bilan-feuille');
  feuille.append(
    el('p', 'etiquette', 'Bilan'),
    el('h2', null, `Nuit ${info.night} terminée`),
    t,
    el('p', 'total', `Total ${euro(r.total)}`),
    el('p', 'lede', `Argent <b>${euro(G.S.money)}</b> · réputation <b>${r.rep}</b> (${d >= 0 ? '+' : ''}${d})`),
  );
  if (info.damaged.length) feuille.append(el('p', 'hint', `Choc pendant la nuit : ${info.damaged.join(', ')}. Réparation au garage.`));
  feuille.append(el('p', 'hint', G.saved ? 'Partie sauvegardée.' : 'Sauvegarde indisponible : la partie ne sera pas gardée.'));
  feuille.append(el('div', 'boutons-feuille', ''));
  feuille.lastChild.append(btn('Garage', G.garage, 'primaire'));
  show(ecran('bilan', [feuille], []));
}
