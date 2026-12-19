import axios from 'axios';

type ApiErrorPayload = Record<string, unknown> & {
  message?: unknown;
  error?: unknown;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getApiErrorMessage(error: unknown, fallback: string) {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const status = error.response?.status;
  const data = error.response?.data as ApiErrorPayload | string | undefined;

  if (status === 401) {
    return 'Sesión expirada. Inicia sesión otra vez.';
  }

  // El mensaje del backend es la fuente más precisa (p.ej. EMAIL_YA_EXISTE trae el
  // detalle real). Se usa antes que cualquier texto genérico por status.
  if (typeof data === 'string' && data.trim()) {
    return data;
  }

  if (isPlainObject(data)) {
    if (typeof data.message === 'string' && data.message.trim()) {
      return data.message;
    }

    if (typeof data.error === 'string' && data.error.trim()) {
      return mapErrorCode(data.error);
    }

    const fieldMessage = Object.values(data).find((value) => typeof value === 'string' && value.trim());
    if (typeof fieldMessage === 'string') {
      return fieldMessage;
    }
  }

  // Sin mensaje en el cuerpo: texto genérico según el status.
  if (status === 403) {
    return 'Sin permiso para realizar acción.';
  }

  if (status === 404) {
    return 'Recurso no encontrado.';
  }

  if (status === 409) {
    return 'Ya existe un registro con esos datos.';
  }

  return fallback;
}

// Traduce códigos de error del backend que llegan sin mensaje legible.
const ERROR_CODE_LABELS: Record<string, string> = {
  EMAIL_YA_EXISTE: 'Ya existe una cuenta con ese correo.',
  SUBDOMINIO_OCUPADO: 'Ese subdominio ya está en uso, elige otro.',
  SUBDOMINIO_RESERVADO: 'Ese subdominio está reservado por el sistema.',
};

function mapErrorCode(code: string) {
  return ERROR_CODE_LABELS[code] ?? code;
}