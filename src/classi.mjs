export const classi = Object.freeze([
  Object.freeze({ id: 'a-k', nome: 'A-K', registro: 'lezioni-a-k.md' }),
  Object.freeze({ id: 'l-z', nome: 'L-Z', registro: 'lezioni-l-z.md' }),
]);

export function leggiClasse(ricerca) {
  const valori = new URLSearchParams(ricerca).getAll('classe');
  if (valori.length !== 1) return undefined;
  return classi.find(({ id }) => id === valori[0]);
}
