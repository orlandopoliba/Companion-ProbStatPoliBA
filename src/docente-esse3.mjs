import { leggiCorso } from './contenuti.mjs?v=5';
import { api } from './docente-pubblicazione.mjs?v=11';

const $ = id => document.getElementById(id);

export function montaEsse3(classe) {
  const form = $('esporta-esse3');
  const modello = $('modello-esse3');
  const prova = $('prova-esse3');
  const prepara = $('prepara-esse3');
  const azioni = $('azioni-esse3');
  const scarica = $('scarica-esse3');
  const esito = $('esito-esse3');
  let url;
  let inCorso = false;

  $('titolo-vista-esse3').textContent = `Esse3 · ${classe.nome}`;

  function azzera() {
    if (url) URL.revokeObjectURL(url);
    url = undefined;
    scarica.removeAttribute('href');
    azioni.hidden = true;
    esito.textContent = '';
  }
  form.addEventListener('change', azzera);
  form.addEventListener('submit', async evento => {
    evento.preventDefault();
    if (inCorso) return;
    azzera();
    const soloPrima = prova.checked;
    const file = modello.files[0];
    if (!file || !/\.xls$/i.test(file.name)) {
      esito.textContent = 'Seleziona un modello Esse3 in formato .xls.';
      return;
    }
    inCorso = prepara.disabled = prova.disabled = modello.disabled = true;
    esito.textContent = 'Caricamento delle lezioni pubblicate…';
    try {
      const { compilaModelloEsse3, righeRegistroEsse3 } = await import('./esse3-xls.mjs');
      const { lezioni, programma } = await api(`bozza?classe=${classe.id}`);
      const righe = righeRegistroEsse3(leggiCorso(lezioni, programma).lezioni, soloPrima);
      if (!righe.length) throw new Error(`Non ci sono ancora lezioni svolte e pubblicate per ${classe.nome}.`);
      const xls = compilaModelloEsse3(await file.arrayBuffer(), righe);
      url = URL.createObjectURL(new Blob([xls], { type: 'application/vnd.ms-excel' }));
      scarica.href = url;
      scarica.download = `Registro-Esse3-${classe.nome}${soloPrima ? '-prova' : ''}.xls`;
      azioni.hidden = false;
      esito.textContent = `${classe.nome}: ${righe.length === 1 ? '1 lezione pronta' : `${righe.length} lezioni pronte`}${soloPrima ? ' (file di prova)' : ''}.`;
      scarica.focus();
    } catch (errore) {
      esito.textContent = errore.stato === 401 ? 'Sessione scaduta. Accedi di nuovo e riprova.' : errore.message;
    } finally {
      inCorso = prepara.disabled = prova.disabled = modello.disabled = false;
    }
  });
}
