# AI-Driven Linear Triage Automator

[![Node.js](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Servicio backend en Node.js que recibe webhooks de **Linear**, clasifica automáticamente cada issue nuevo con un **LLM** (OpenAI o Anthropic) y devuelve —o aplica— metadata estructurada de triage: categoría, prioridad y si falta información.

Diseñado como proyecto de portafolio para demostrar integración de APIs, automatización con IA, arquitectura modular y código listo para producción (validación, errores tipados, tests).

---

## Valor de negocio

El triage manual del backlog consume tiempo de PMs y engineers senior, introduce inconsistencia entre equipos y retrasa el time-to-first-response en incidentes.

| Problema | Solución automatizada |
|----------|------------------------|
| Issues mal categorizados | Clasificación consistente Bug vs Feature |
| Prioridades subjetivas | Señal inicial Alta / Media / Baja antes del refinamiento |
| Tickets incompletos | Flag `falta_info` para pedir contexto antes del sprint |
| Cuello de botella en intake | Webhook → respuesta en segundos, 24/7 |

Este servicio no reemplaza el juicio humano: **acelera el primer paso** para que el equipo invierta energía en lo que importa.

---

## Arquitectura

```
┌─────────────┐     POST /webhook/linear      ┌──────────────────┐
│   Linear    │ ────────────────────────────► │  Express Server  │
│  (Issue)    │         JSON payload          │  (este repo)     │
└─────────────┘                               └────────┬─────────┘
                                                       │
                                                       ▼
                                              ┌──────────────────┐
                                              │ IssueProcessor   │
                                              │ validate + map   │
                                              └────────┬─────────┘
                                                       │
                                                       ▼
                                              ┌──────────────────┐
                                              │  TriageService   │
                                              │  title + desc    │
                                              └────────┬─────────┘
                                                       │
                         ┌─────────────────────────────┼─────────────────────────────┐
                         ▼                             ▼                             ▼
                  ┌─────────────┐              ┌─────────────┐              ┌─────────────┐
                  │    mock     │              │   OpenAI    │              │  Anthropic  │
                  │  (local)    │              │  gpt-4o-*   │              │   Claude    │
                  └─────────────┘              └─────────────┘              └─────────────┘
                                                       │
                                                       ▼
                                              { categoria, prioridad, falta_info }
                                                       │
                                                       ▼ (opcional)
                                              ┌──────────────────┐
                                              │  Linear GraphQL  │
                                              │ comment on issue │
                                              └──────────────────┘
```

**Flujo:** Linear → Webhook → LLM → (opcional) comentario en Linear.

---

## Estructura del proyecto

```
linear-ai-triage/
├── src/
│   ├── index.js                 # Bootstrap y wiring de dependencias
│   ├── app.js                   # Express app (inyectable para tests)
│   ├── config/env.js            # Validación de variables con Zod
│   ├── handlers/                # Adaptadores HTTP
│   ├── routes/                  # Definición de rutas
│   ├── middleware/              # Errores, verificación HMAC Linear
│   ├── schemas/                 # Contratos Zod (webhook + triage)
│   ├── services/
│   │   ├── issueProcessor.service.js
│   │   ├── llm/                  # Triage + providers (mock/openai/anthropic)
│   │   └── linear/               # Cliente GraphQL opcional
│   └── utils/errors.js
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── .env.example
└── README.md
```

---

## Requisitos

- **Node.js** ≥ 20
- Cuenta en [Linear](https://linear.app) (webhooks + API key si aplicas triage)
- API key de **OpenAI** o **Anthropic** (opcional; `mock` funciona sin costo)

---

## Inicio rápido

```bash
git clone <tu-repo>
cd linear-ai-triage
npm install
cp .env.example .env
npm run dev
```

El servidor escucha en `http://localhost:3000` (configurable con `PORT`).

### Probar el webhook localmente

Con el servidor en marcha y `LLM_PROVIDER=mock`:

```bash
curl -s -X POST http://localhost:3000/webhook/linear \
  -H "Content-Type: application/json" \
  -d @tests/fixtures/linearIssueCreated.json | jq
```

Respuesta esperada:

```json
{
  "ok": true,
  "issueId": "issue-uuid-123",
  "identifier": "ENG-42",
  "triage": {
    "categoria": "Bug",
    "prioridad": "Alta",
    "falta_info": false
  },
  "appliedToLinear": false
}
```

Para exponer el puerto a Linear en desarrollo, usa [ngrok](https://ngrok.com/) o similar y registra la URL en **Linear → Settings → API → Webhooks**.

---

## Variables de entorno

| Variable | Descripción | Default |
|----------|-------------|---------|
| `PORT` | Puerto HTTP | `3000` |
| `LLM_PROVIDER` | `mock` \| `openai` \| `anthropic` | `mock` |
| `OPENAI_API_KEY` | Requerida si provider = openai | — |
| `OPENAI_MODEL` | Modelo OpenAI | `gpt-4o-mini` |
| `ANTHROPIC_API_KEY` | Requerida si provider = anthropic | — |
| `ANTHROPIC_MODEL` | Modelo Claude | `claude-3-5-haiku-20241022` |
| `LINEAR_API_KEY` | API key Linear (formato `lin_api_...`) | — |
| `LINEAR_WEBHOOK_SECRET` | Secreto HMAC del webhook | — |
| `LINEAR_APPLY_TRIAGE` | Publicar comentario en el issue | `false` |

Copia `.env.example` a `.env` y completa los valores.

---

## Configurar Linear

1. Crea un **Webhook** en tu workspace apuntando a `https://<tu-host>/webhook/linear`.
2. Filtra eventos: **Issue** → `create` (y opcionalmente `update`).
3. Guarda el **Webhook signing secret** en `LINEAR_WEBHOOK_SECRET`.
4. Si `LINEAR_APPLY_TRIAGE=true`, genera una **Personal API Key** con permisos para comentar en issues.

---

## Contrato de salida del LLM

El modelo debe devolver únicamente JSON con esta forma (validada con Zod):

```json
{
  "categoria": "Bug",
  "prioridad": "Alta",
  "falta_info": false
}
```

| Campo | Valores |
|-------|---------|
| `categoria` | `Bug` \| `Feature` |
| `prioridad` | `Alta` \| `Media` \| `Baja` |
| `falta_info` | `true` si el issue no tiene contexto suficiente |

---

## Tests

```bash
npm test          # suite completa (unit + integration)
npm run test:watch
```

Los tests usan el provider `mock` — sin llamadas externas ni costo de API.

---

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm start` | Producción |
| `npm run dev` | Desarrollo con `--watch` |
| `npm test` | Vitest |
| `npm run lint` | Syntax check de entrypoints |

---

## Decisiones de diseño

- **Sin frontend** — API pura, fácil de desplegar en Railway, Fly.io, Render o Lambda.
- **Inyección de dependencias** — `createApp` y servicios aceptan mocks en tests.
- **Provider pattern** — cambiar LLM es solo `LLM_PROVIDER` en `.env`.
- **Errores tipados** — `AppError` / `ValidationError` mapeados a HTTP en un solo middleware.
- **Seguridad** — verificación opcional de firma HMAC `Linear-Signature`.

---

## Roadmap (extensiones naturales)

- [ ] Mapear `prioridad` → labels/priority nativos de Linear
- [ ] Idempotencia por `issueId` + `webhookTimestamp`
- [ ] Cola (SQS/BullMQ) para picos de volumen
- [ ] Observabilidad (OpenTelemetry, métricas de latencia LLM)

---

## Licencia

MIT — libre para portafolio, demos y extensiones.
