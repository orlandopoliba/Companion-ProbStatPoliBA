import { leggiCorso } from './contenuti.mjs?v=5';
import { montaChiusura } from './docente-chiusura.mjs?v=20';
import { montaEsse3 } from './docente-esse3.mjs?v=18';
import { montaPianoComune } from './docente-piano-comune.mjs?v=23';
import { classi, leggiClasse } from './classi.mjs';
import { preparaPubblicazione } from './docente-pubblicazione.mjs?v=22';
import { scriviLezioni } from './pianificazione.mjs?v=9';

const menu = [...document.querySelectorAll('#menu-docente a')];
let aggiornaChiusura;
let autenticata = false;
const comune = location.hash === '#gestisci' || new URLSearchParams(location.search).get('piano') === 'entrambe';
const classe = comune ? undefined : leggiClasse(location.search);
const selettore = document.querySelector('#classi-docente');
const tema = document.querySelector('#tema-scuro');
const radice = document.documentElement;
const titolo = document.querySelector('#titolo-sezione');
const header = document.querySelector('.student-header');
const misuraBarre = new ResizeObserver(voci => {
  for (const { target } of voci) {
    const proprieta = target === header ? '--altezza-intestazione' : '--altezza-toolbar';
    radice.style.setProperty(proprieta, `${target.offsetHeight}px`);
  }
});
misuraBarre.observe(header);
misuraBarre.observe(document.querySelector('#menu-docente'));
if (classe) radice.dataset.classe = classe.id;
function applicaTema() {
  radice.dataset.tema = tema.checked ? 'scuro' : 'chiaro';
  document.querySelector('meta[name="theme-color"]').content = getComputedStyle(radice).backgroundColor;
}
let preferenza;
try { preferenza = localStorage.getItem('probstat-tema'); } catch { /* Memoria non disponibile. */ }
tema.checked = preferenza ? preferenza === 'scuro' : matchMedia('(prefers-color-scheme: dark)').matches;
applicaTema();
tema.addEventListener('change', () => {
  applicaTema();
  try { localStorage.setItem('probstat-tema', radice.dataset.tema); } catch { /* Solo per questa apertura. */ }
});

function mostraVista(focalizza = false) {
  const richiesta = location.hash.slice(1);
  const vista = !autenticata ? 'accedi' : comune ? 'gestisci' : ['accedi', 'esse3'].includes(richiesta) ? richiesta : 'chiudi';
  if (vista === 'chiudi') aggiornaChiusura?.();
  if (vista === 'chiudi' || vista === 'esse3') {
    document.getElementById(`vista-${vista}`).prepend(selettore);
    for (const link of selettore.querySelectorAll('a[data-classe]')) {
      link.href = `?classe=${link.dataset.classe}#${vista}`;
    }
  }
  for (const voce of menu) {
    const nome = voce.hash.slice(1);
    const sezione = document.getElementById(`vista-${nome}`);
    if (autenticata || nome === 'accedi') voce.removeAttribute('aria-disabled');
    else voce.setAttribute('aria-disabled', 'true');
    sezione.hidden = nome !== vista;
    if (nome === vista) {
      voce.setAttribute('aria-current', 'page');
      titolo.textContent = voce.textContent.trim();
      if (focalizza) {
        window.scrollTo(0, 0);
        titolo.focus();
      }
    } else voce.removeAttribute('aria-current');
  }
}

function mostraClassi() {
  for (const { id, nome } of classi) {
    const voce = document.createElement('a');
    voce.dataset.classe = id;
    voce.className = 'scelta-classe';
    voce.textContent = `Classe ${nome}`;
    if (id === classe?.id) voce.setAttribute('aria-current', 'page');
    selettore.append(voce);
  }
  if (!classe) return;
  for (const pannello of document.querySelectorAll('[data-registro-classe]')) pannello.hidden = false;
  document.querySelector('#titolo-pubblicazione').textContent = `Riepilogo prima di pubblicare · ${classe.nome}`;
  selettore.querySelector('[aria-current]').addEventListener('click', evento => {
    evento.preventDefault();
    evento.stopPropagation();
  });
}

async function avvia() {
  try {
    const pubblicazione = await preparaPubblicazione(classe);
    if (!pubblicazione) return mostraVista();
    if (comune) {
      await montaPianoComune();
      for (const voce of menu) {
        if (voce.hash !== '#gestisci') voce.href = `?${voce.hash}`;
      }
    } else {
      mostraClassi();
      if (classe) {
        const corso = leggiCorso(pubblicazione.lezioni, pubblicazione.programma);
        montaEsse3(classe);
        aggiornaChiusura = montaChiusura(corso, () => {
          try { pubblicazione.aggiorna(scriviLezioni(corso.lezioni, corso.titoloChecklist)); }
          catch (errore) { pubblicazione.aggiorna('', errore.message); }
        });
      }
    }
    autenticata = true;
    mostraVista();
  } catch (errore) {
    console.error(errore);
    document.querySelector('#stato-accesso-docente').textContent = `Non è stato possibile aprire l’area docente: ${errore.message}`;
  }
}

document.querySelector('#menu-docente').addEventListener('click', evento => {
  if (evento.target.closest('[aria-disabled="true"], [aria-current="page"]')) evento.preventDefault();
});
window.addEventListener('hashchange', () => mostraVista(true));
avvia();
