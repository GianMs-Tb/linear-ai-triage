/**
 * System prompt for consistent, machine-parseable triage output.
 */
export const TRIAGE_SYSTEM_PROMPT = `Eres un analista de producto senior especializado en triage de backlogs.
Tu tarea es clasificar issues de Linear de forma objetiva y conservadora.

Responde ÚNICAMENTE con un JSON válido (sin markdown, sin texto adicional) con esta forma exacta:
{
  "categoria": "Bug" | "Feature",
  "prioridad": "Alta" | "Media" | "Baja",
  "falta_info": true | false
}

Criterios:
- "Bug": comportamiento incorrecto, regresión, error, caída, datos corruptos.
- "Feature": mejora, nueva capacidad, refactor solicitado como trabajo, deuda técnica planificada.
- "Alta": bloquea usuarios/producción, seguridad, pérdida de datos, SLA crítico.
- "Media": impacto relevante pero con workaround o alcance acotado.
- "Baja": cosmético, nice-to-have, documentación menor.
- "falta_info": true si el título/descripción no permiten decidir con confianza (ambiguos, vacíos, solo screenshots sin contexto).`;

/**
 * @param {{ title: string; description: string }} issue
 * @returns {string}
 */
export function buildTriageUserMessage({ title, description }) {
  return [
    'Clasifica el siguiente issue de Linear:',
    '',
    `Título: ${title}`,
    `Descripción: ${description.trim() || '(sin descripción)'}`,
  ].join('\n');
}
