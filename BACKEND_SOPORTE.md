# Support module: central backend specification

Consumers:

- **Landing** (`https://kuiweb.com/soporte.html`): creates tickets without login.
- **Central** (MEMBRESIA, admin JWT): lists, creates, updates and answers tickets.

Base URL: `https://api.kuiweb.com`. JSON, UTF-8. Dates in ISO 8601 **with offset** (`2026-11-30T10:15:00-05:00`), all in the same offset so they sort as text.

## 1. Enums

| Enum | Values |
|---|---|
| `estado` | `ABIERTO`, `EN_PROCESO`, `ESPERANDO_CLIENTE`, `RESUELTO`, `CERRADO` |
| `prioridad` | `BAJA`, `MEDIA`, `ALTA`, `CRITICA` |
| `categoria` | `ACCESO`, `ACADEMICO`, `PAGOS`, `ERROR`, `LICENCIA`, `OTRO` |
| `origen` | `LANDING`, `CENTRAL` |

## 2. Data model

`ticket`

| Field | Type | Rules |
|---|---|---|
| id | bigint | primary key |
| codigo | varchar(20) | unique, `KUI-2026-000001`, from a database sequence |
| asunto | varchar(150) | required |
| descripcion | varchar(4000) | required |
| categoria, prioridad, estado, origen | enum | required |
| nombre | varchar(120) | required |
| email | varchar(150) | nullable (central tickets) |
| telefono | varchar(20) | nullable |
| institucion | varchar(150) | nullable, free text or institution name |
| institucion_id | bigint | nullable, FK `instituciones`, `ON DELETE SET NULL` |
| fecha_creacion, fecha_actualizacion | timestamptz | server time |

`ticket_mensaje`: `id`, `ticket_id` (FK, cascade), `autor` varchar(120), `mensaje` varchar(4000), `interno` boolean, `fecha` timestamptz.

Indexes: `ticket(estado)`, `ticket(fecha_actualizacion desc)`, `ticket_mensaje(ticket_id)`.

## 3. Public endpoint

### `POST /api/public/soporte/tickets` (no JWT)

```json
{
  "nombre": "Ana Pérez",
  "institucion": "Colegio San José",
  "email": "ana@colegio.edu.pe",
  "telefono": "999999999",
  "categoria": "ACCESO",
  "prioridad": "ALTA",
  "asunto": "No puedo ingresar",
  "descripcion": "Desde hoy el login muestra error.",
  "website": ""
}
```

Response `201`:

```json
{ "codigo": "KUI-2026-000001" }
```

Rules:

- Required: `nombre`, `institucion`, `email`, `telefono`, `categoria`, `prioridad`, `asunto`, `descripcion` (min 10). Enforce the lengths above.
- Server sets `estado = ABIERTO` and `origen = LANDING`. Ignore any `estado`, `origen`, `id` or `institucionId` in the body.
- `website` is a honeypot. If it is not empty, return `201` with a fake code and store nothing.
- Rate limit: 5 requests per IP per 10 minutes, then `429`. Reject bodies over 16 KB.
- Return only `codigo`. Never return other tickets or internal data.
- After saving, email the code to the client and an alert to `edukui.peru@gmail.com`. A mail failure must not fail the request.

## 4. Admin endpoints (JWT, admin role)

| Method | Path | Body | Response |
|---|---|---|---|
| GET | `/api/soporte/tickets` | | `Ticket[]` without `mensajes`, newest update first |
| GET | `/api/soporte/tickets/{id}` | | `Ticket` with `mensajes`, oldest first |
| POST | `/api/soporte/tickets` | `{asunto, descripcion, categoria, prioridad, institucionId?}` | `201 Ticket` |
| PATCH | `/api/soporte/tickets/{id}` | `{estado?, prioridad?}` | `Ticket` with `mensajes` |
| POST | `/api/soporte/tickets/{id}/mensajes` | `{mensaje, interno}` | `Ticket` with `mensajes` |

`Ticket`:

```json
{
  "id": 1,
  "codigo": "KUI-2026-000001",
  "asunto": "No puedo ingresar",
  "descripcion": "Desde hoy el login muestra error.",
  "categoria": "ACCESO",
  "prioridad": "ALTA",
  "estado": "ABIERTO",
  "origen": "LANDING",
  "nombre": "Ana Pérez",
  "email": "ana@colegio.edu.pe",
  "telefono": "999999999",
  "institucion": "Colegio San José",
  "institucionId": null,
  "fechaCreacion": "2026-11-30T10:15:00-05:00",
  "fechaActualizacion": "2026-11-30T10:15:00-05:00",
  "mensajes": [
    { "id": 1, "autor": "Soporte KUI", "mensaje": "Revisando.", "interno": false, "fecha": "2026-11-30T10:30:00-05:00" }
  ]
}
```

Rules:

- Central creation: `origen = CENTRAL`, `estado = ABIERTO`, `nombre` from the JWT user. Fill `institucion` from `institucionId` when present.
- `autor` comes from the JWT user, never from the body.
- `interno = false`: email the message to the ticket `email` when present. `interno = true`: never send it outside.
- Every change or message updates `fecha_actualizacion`.
- Errors: `400 {"message": "..."}`, `401` expired token, `403` no permission, `404` not found. The central logs the user out on `401`.
- No pagination in this version. Add `?page&size` when tickets pass about 500; the central needs a change then.

## 5. Security and CORS

- CORS: allow `https://kuiweb.com`, `https://www.kuiweb.com` and the central domain. Allow `PATCH`.
- Permit without JWT only `POST /api/public/soporte/tickets` and its `OPTIONS`.
- Store text as plain text. Escape it in email templates (no raw HTML).
- Strip line breaks from `asunto` and `email` before using them in mail headers.
- Do not log descriptions or contact data.

## 6. Acceptance checks

1. Landing form returns a code and the ticket appears in the central.
2. Filled `website` stores nothing.
3. The sixth request in 10 minutes returns `429`.
4. Admin endpoints without token return `401` or `403`.
5. An internal note sends no email.
6. Deleting an institution keeps its tickets.
