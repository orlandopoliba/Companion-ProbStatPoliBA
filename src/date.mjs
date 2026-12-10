const dataItalia = new Intl.DateTimeFormat('it-IT', {
  timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit',
});

export function giornoARoma(adesso = new Date()) {
  const parti = Object.fromEntries(dataItalia.formatToParts(adesso).map(({ type, value }) => [type, value]));
  return `${parti.year}-${parti.month}-${parti.day}`;
}

export function dataValida(data) {
  if (typeof data !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(data)) return false;
  const parsed = new Date(`${data}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === data;
}
