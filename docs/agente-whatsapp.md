# Agente de WhatsApp: cómo se enciende

Flujo aprobado el 17 de diciembre de 2026. El código está completo y **apagado**:
sin `AGENTE_WHATSAPP_ACTIVO=si` no lee, no guarda y no contesta nada.

## Orden

1. ~~Base de datos.~~ Aplicada el 17 dic 2026 (`scripts/sql/2026-12-17-agente-whatsapp-flujo.sql`).
   Sólo agrega; el sitio no usa nada de ahí.
2. **Variables en Vercel** (tabla de abajo).
3. **Telegram.** Registrar el webhook del bot de atención una sola vez:
   `https://api.telegram.org/bot<TOKEN>/setWebhook?url=https://www.eliteroute.mx/api/telegram&secret_token=<TELEGRAM_ATENCION_SECRETO>&allowed_updates=["callback_query"]`
4. **WhatsApp.** En la app de Meta, apuntar el webhook del número de prueba a
   `https://www.eliteroute.mx/api/whatsapp`. Un número tiene UN webhook: lo que
   reciba hoy esos mensajes deja de recibirlos.
5. **Probar** con `AGENTE_SOLO_TELEFONOS` puesto.
6. **Revisión cada 5 min.** Crear el `cron.schedule` del final del SQL.
7. Quitar `AGENTE_SOLO_TELEFONOS` para abrirlo a clientes.

| Variable | Para qué |
| --- | --- |
| `AGENTE_WHATSAPP_ACTIVO` | `si` lo enciende. Cualquier otra cosa, apagado |
| `AGENTE_SOLO_TELEFONOS` | Números separados por coma. Con algo aquí, sólo les contesta a ellos |
| `AGENTE_ALCANCE` | Vacío: sólo traslados de aeropuerto. `todo`: lo que el cotizador sepa cotizar |
| `ANTHROPIC_API_KEY` | Claude |
| `WA_META_TOKEN`, `WA_PHONE_NUMBER_ID` | Mandar mensajes |
| `WA_APP_SECRET`, `WA_WEBHOOK_TOKEN` | Comprobar que el mensaje viene de Meta |
| `TELEGRAM_ATENCION_SECRETO` | Comprobar que el botón viene de Telegram |
| `TELEGRAM_ATENCION_BOT_TOKEN`, `TELEGRAM_ATENCION_CHAT_ID` | Opcionales. Grupo propio; si faltan, usa el de reservas pagadas |
| `AGENTE_CRON_TOKEN` | Clave de la revisión cada 5 min |

## Qué decide una persona, siempre

Disponibilidad, pagos por revisar, reembolsos, asignación de chofer y todo lo
que no sea un traslado de aeropuerto. Los candados están en
`lib/agente-whatsapp.ts` (`categoriasLibres`, `dentroDeAlcance`), no en las
instrucciones del modelo.
