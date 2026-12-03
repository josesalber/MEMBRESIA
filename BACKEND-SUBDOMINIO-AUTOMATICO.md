# Backend central — Subdominio automático y validación

Aplica al **backend de la central (backend_central)**, el que ya expone `/api/instituciones` y `/api/licencia`. El panel (front de la central) ya quedó listo: autogenera el subdominio desde el nombre, lo normaliza a formato DNS y consulta disponibilidad en vivo. Falta el soporte en el backend que se describe aquí.

Contexto: cada institución tiene un `subdominio` (etiqueta previa a `kuiweb.com`, p. ej. `colegiox` en `colegiox.kuiweb.com`). El frontend de los colegios resuelve la institución con `hostname.split('.')[0]` y luego llama a `GET /api/licencia/validar/subdominio/{subdominio}`. Por eso el `subdominio` debe ser **único** y una **etiqueta DNS válida**. No hace falta tocar DNS ni SSL por colegio: el wildcard `*.kuiweb.com` (configurado una sola vez) ya cubre cualquier subdominio.

---

## 1. Reglas del subdominio

Una etiqueta DNS válida:

- Solo minúsculas `a-z`, dígitos `0-9` y guion `-`.
- No empieza ni termina en guion.
- Sin guiones dobles.
- Longitud entre **3** y **63** caracteres.
- Regex: `^[a-z0-9]([a-z0-9-]*[a-z0-9])?$`

Reservados (no asignables a una institución):

```
www, api, api2, app, admin, central, panel, mail, smtp, ftp,
static, assets, cdn, dev, test, staging
```

La comparación de unicidad y de reservados es **sin distinción de mayúsculas** (el valor ya llega en minúsculas, pero normaliza por si acaso).

## 2. Generación automática (slug)

Cuando se crea una institución **sin** `subdominio` (p. ej. desde el checkout público), el backend debe generarlo a partir del `nombre`:

1. Quitar tildes/diacríticos (normalizar NFD y descartar marcas).
2. Pasar a minúsculas.
3. Reemplazar todo lo que no sea `[a-z0-9]` por guion.
4. Colapsar guiones repetidos y quitar los de los bordes.
5. Recortar a 63 caracteres.
6. Si queda vacío o ya existe, agregar sufijo numérico incremental hasta encontrar libre: `colegioharvard`, `colegioharvard2`, `colegioharvard3`, …

Ejemplo: `"Colegio Harvard"` → `colegioharvard`.

El panel ya aplica este mismo slug del lado del cliente; el backend debe repetirlo para las altas que no pasan por el panel y como salvaguarda.

## 3. Restricción de unicidad en BD

- Columna `subdominio` **UNIQUE** y **NOT NULL** (si hoy admite null, migrar generando uno a los registros existentes antes de aplicar la restricción).
- Guardar siempre en minúsculas.
- Índice único para que la validación de disponibilidad sea O(1).

## 4. Endpoint nuevo: disponibilidad

El panel lo consume mientras el admin escribe.

```
GET /api/instituciones/subdominio-disponible/{subdominio}?excludeId={id}
```

- `subdominio`: valor a comprobar (ya normalizado por el front, pero vuelve a normalizar y validar).
- `excludeId` (opcional): id de la institución que se está editando, para que su propio subdominio no se marque como ocupado.
- JWT de admin de la central, como el resto de `/api/instituciones`.

Respuesta `200`:

```json
{ "subdominio": "colegiox", "disponible": true, "motivo": null }
```

```json
{ "subdominio": "colegiox", "disponible": false, "motivo": "OCUPADO" }
```

`motivo` cuando `disponible` es `false`: uno de `OCUPADO`, `RESERVADO`, `FORMATO_INVALIDO`. Cuando `disponible` es `true`, `motivo` es `null`.

## 5. Validación en crear y editar

`POST /api/instituciones` y `PUT /api/instituciones/{id}`:

- Si llega `subdominio`: normalizar, validar formato (regex + longitud), rechazar reservados y comprobar unicidad (excluyendo el propio id en el PUT).
- Si **no** llega `subdominio` en el `POST`: generarlo automáticamente (sección 2).
- Error de formato o reservado → `400` con `{"errors": ["subdominio: ..."]}`.
- Subdominio ya en uso → `409` con `{"error": "SUBDOMINIO_OCUPADO"}`.

El panel ya bloquea el envío cuando detecta `disponible: false`, pero el backend es la autoridad: debe rechazar igual aunque el cliente lo omita (defensa en profundidad y protección ante carrera entre dos altas simultáneas).

## 6. Checkout público

El checkout crea instituciones sin pasar por el panel. Debe:

- Generar el subdominio automáticamente desde el nombre comprado (sección 2).
- Garantizar unicidad con sufijo.
- Devolver el `subdominio` final en la respuesta del checkout para mostrárselo al cliente (su URL de acceso: `{subdominio}.kuiweb.com`).

## 7. Qué NO cambia

- `GET /api/licencia/validar/subdominio/{subdominio}` sigue igual; solo depende de que el `subdominio` exista y sea único.
- No se crea DNS ni certificado por institución. El wildcard `*.kuiweb.com` ya resuelve cualquier subdominio al frontend único.
- La API `api2.kuiweb.com` no se toca.

## 8. Cómo probarlo

| Caso | Resultado esperado |
|---|---|
| `POST` sin `subdominio`, nombre "Colegio Harvard" | Se crea con `subdominio: "colegioharvard"` |
| `POST` cuyo slug ya existe | Se crea con sufijo: `colegioharvard2` |
| `GET /subdominio-disponible/colegiox` (libre) | `{"disponible": true}` |
| `GET /subdominio-disponible/colegiox` (ocupado) | `{"disponible": false, "motivo": "OCUPADO"}` |
| `GET /subdominio-disponible/api` | `{"disponible": false, "motivo": "RESERVADO"}` |
| `GET /subdominio-disponible/Colegio X` | `{"disponible": false, "motivo": "FORMATO_INVALIDO"}` |
| `GET /subdominio-disponible/colegiox?excludeId=10` donde 10 ya es colegiox | `{"disponible": true}` |
| `POST`/`PUT` con subdominio duplicado | `409 SUBDOMINIO_OCUPADO` |
| `PUT` del mismo colegio sin cambiar subdominio | OK, no lo marca ocupado |
