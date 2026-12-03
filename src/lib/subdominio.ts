// Utilidades para generar y validar el subdominio de una institución.
// El subdominio es la etiqueta previa a kuiweb.com, p.ej. "colegiox" en
// colegiox.kuiweb.com. El frontend de los colegios lo resuelve con
// hostname.split('.')[0], por lo que debe cumplir las reglas de una etiqueta DNS.

// Longitud mínima y máxima de la etiqueta DNS.
export const SUBDOMINIO_MIN = 3;
export const SUBDOMINIO_MAX = 63;

// Etiquetas reservadas que no puede tomar una institución porque colisionan
// con subdominios de infraestructura.
export const SUBDOMINIOS_RESERVADOS = [
  'www',
  'api',
  'api2',
  'app',
  'admin',
  'central',
  'panel',
  'mail',
  'smtp',
  'ftp',
  'static',
  'assets',
  'cdn',
  'dev',
  'test',
  'staging',
];

// Etiqueta DNS válida: minúsculas, dígitos y guiones; no empieza ni termina en guión.
export const SUBDOMINIO_REGEX = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/**
 * Convierte un texto libre (el nombre de la institución) en un subdominio candidato:
 * quita tildes, pasa a minúsculas y reemplaza todo lo que no sea [a-z0-9] por guiones.
 */
export function slugifySubdominio(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // quita diacríticos
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-') // separadores a guión
    .replace(/-{2,}/g, '-') // colapsa guiones repetidos
    .replace(/^-+|-+$/g, '') // sin guiones en los bordes
    .slice(0, SUBDOMINIO_MAX);
}

/**
 * Valida el formato del subdominio. Devuelve un mensaje de error, o null si es válido.
 * No consulta disponibilidad; eso lo hace el backend.
 */
export function validarSubdominio(value: string): string | null {
  const v = value.trim();

  if (v.length < SUBDOMINIO_MIN) {
    return `El subdominio debe tener al menos ${SUBDOMINIO_MIN} caracteres`;
  }
  if (v.length > SUBDOMINIO_MAX) {
    return `El subdominio no puede superar ${SUBDOMINIO_MAX} caracteres`;
  }
  if (!SUBDOMINIO_REGEX.test(v)) {
    return 'Solo minúsculas, números y guiones; sin guión al inicio o final';
  }
  if (SUBDOMINIOS_RESERVADOS.includes(v)) {
    return 'Ese subdominio está reservado por el sistema';
  }
  return null;
}
