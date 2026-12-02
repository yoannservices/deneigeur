/* Bon de tournée avant la nuit : une feuille de service, une ligne par contrat (adresse, outil, heure limite, paye).
   Le bulletin météo est l'en-tête de la feuille. Le joueur coche au moins un contrat. */
import { el, btn, ecran, show, euro, hhmm } from './screen.js';

const TOOL = { pelle: 'pelle', fraise: 'fraise', quad: 'quad' };

// G : { S, start(accepted), garage() }
export function board(G, weather, contracts) {
  const w = weather;
  const feuille = el('div', 'feuille bon');
  feuille.append(el('div', 'bon-tete', `<span class="etiquette">Bon de tournée · nuit ${G.S.night}</span><span class="argent">${euro(G.S.money)} · réputation ${G.S.rep}</span>`));
  const meteo = el('dl', 'meteo');
  meteo.innerHTML = `<div><dt>Neige au sol 4 h</dt><dd>${w.startCm} cm</dd></div>`
    + `<div><dt>Chute</dt><dd>+${w.cmPerHour} cm/h</dd></div>`
    + `<div><dt>Température</dt><dd>${String(w.tempC).replace('.', ',')} °C</dd></div>`
    + `<div class="note"><dt>État</dt><dd>${w.wet ? 'neige mouillée : moins de contrats, payés +25 %' : 'poudreuse'}${w.tempC >= -1 && w.tempC <= 1 ? ' · verglas possible' : ''}${w.early ? ' · un habitant pressé : heure limite -30 min' : ''}</dd></div>`;
  feuille.append(meteo);

  const picked = new Set(), go = btn('Commencer la nuit', () => G.start(contracts.filter((k) => picked.has(k))), 'primaire');
  go.disabled = true;
  const lignes = el('div', 'lignes-bon');
  lignes.append(el('div', 'entete-ligne', '<span></span><span>Adresse</span><span>Outil</span><span>Heure limite</span><span>Paye</span>'));
  for (const k of contracts) {
    const b = el('button', 'ligne-bon', `<span class="case" aria-hidden="true"></span><span class="adresse">${k.name}</span><span>${TOOL[k.tool]}</span><span class="heure">${hhmm(k.deadline)}</span><span class="paye">${euro(k.base)}</span>`);
    b.type = 'button'; b.setAttribute('aria-pressed', 'false');
    b.onclick = () => {
      if (picked.has(k)) picked.delete(k); else picked.add(k);
      b.classList.toggle('on', picked.has(k)); b.setAttribute('aria-pressed', String(picked.has(k))); go.disabled = !picked.size;
    };
    lignes.append(b);
  }
  feuille.append(lignes, el('p', 'hint', 'Un contrat accepté et tenu sous 70 % coûte 2 points de réputation.'));
  show(ecran('board', [feuille], [go, btn('Garage', G.garage)]));
}
