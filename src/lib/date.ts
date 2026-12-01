// Fechas de calendario (vencimiento): "2026-12-30" no tiene hora ni zona.
// new Date("2026-12-30") la toma como medianoche UTC y en Peru (UTC-5)
// se muestra un dia antes. Se formatea el texto sin convertir zona horaria.
export function formatDate(value: string) {
  const [year, month, day] = value.split('T')[0].split('-');
  return `${day}/${month}/${year}`;
}
