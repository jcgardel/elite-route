-- Aplicada en Supabase (proyecto eliteroute) el 2026-12-17 como migración
-- `agente_whatsapp_flujo`. Se guarda aquí como referencia.
-- Flujo del agente de WhatsApp aprobado por el dueño el 17 dic 2026.
--
-- Sólo agrega: una tabla nueva, columnas nuevas en privado.whatsapp_chats y
-- funciones wa_*. No toca reservations ni nada de lo que usa el sitio.
--
-- Todo va en el esquema `privado` (la llave pública no lo ve) y se llega por
-- funciones con RESERVAS_TOKEN, igual que el resto del agente.

-- ── Columnas del chat ────────────────────────────────────────────────────
alter table privado.whatsapp_chats
  add column if not exists ultimo_cliente timestamptz,          -- último mensaje del cliente (ventana de 24 h de Meta)
  add column if not exists etapa text,                          -- 'cotizado' | 'link' | null (no hay venta abierta)
  add column if not exists sesion_pago text,                    -- última sesión de Stripe enviada
  add column if not exists seguimiento smallint not null default 0, -- 0 ninguno, 1 recordatorio enviado, 2 equipo avisado
  add column if not exists seguimiento_at timestamptz;

-- ── Lo que el agente le pide al equipo por Telegram ──────────────────────
create table if not exists privado.wa_solicitudes (
  id uuid primary key default gen_random_uuid(),
  tipo text not null check (tipo in ('disponibilidad', 'humano', 'pago')),
  telefono text not null,
  datos jsonb not null default '{}'::jsonb,
  estado text not null default 'abierta',
  respuesta jsonb,
  quien text,
  creada timestamptz not null default now(),
  resuelta timestamptz,
  recordada timestamptz
);
alter table privado.wa_solicitudes enable row level security;
create index if not exists wa_solicitudes_tel_idx on privado.wa_solicitudes (telefono, tipo, creada desc);
create index if not exists wa_solicitudes_abiertas_idx on privado.wa_solicitudes (creada) where estado = 'abierta';

-- ── Chat ─────────────────────────────────────────────────────────────────

/* Agrega UN turno al final. Antes se reescribía el historial completo, y dos
   mensajes seguidos del cliente se pisaban. */
create or replace function public.wa_chat_agregar(p_token text, p_tel text, p_nombre text, p_turno jsonb)
returns void language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
declare v_cliente boolean := p_turno->>'role' = 'user';
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  insert into privado.whatsapp_chats as c (telefono, nombre, mensajes, actualizado, ultimo_cliente)
  values (left(p_tel, 40), left(nullif(p_nombre, ''), 200), jsonb_build_array(p_turno), now(), case when v_cliente then now() end)
  on conflict (telefono) do update set
    mensajes = (
      select coalesce(jsonb_agg(m order by i), '[]'::jsonb)
        from jsonb_array_elements(c.mensajes || jsonb_build_array(p_turno)) with ordinality as t(m, i)
       where i > jsonb_array_length(c.mensajes) + 1 - 80
    ),
    nombre = coalesce(excluded.nombre, c.nombre),
    actualizado = now(),
    ultimo_cliente = case when v_cliente then now() else c.ultimo_cliente end,
    seguimiento = case when v_cliente then 0 else c.seguimiento end;
end $$;

create or replace function public.wa_chat_leer(p_token text, p_tel text)
returns jsonb language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
declare v jsonb;
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  select jsonb_build_object('mensajes', c.mensajes, 'pausado_hasta', c.pausado_hasta, 'nombre', c.nombre,
                            'etapa', c.etapa, 'sesion_pago', c.sesion_pago)
    into v from privado.whatsapp_chats c where c.telefono = p_tel;
  return coalesce(v, jsonb_build_object('mensajes', '[]'::jsonb, 'pausado_hasta', null, 'nombre', null,
                                        'etapa', null, 'sesion_pago', null));
end $$;

/* Pausar nunca acorta una pausa ya puesta; 0 horas = devolver el chat al bot. */
create or replace function public.wa_chat_pausar(p_token text, p_tel text, p_horas integer)
returns void language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
declare v_hasta timestamptz := case when p_horas > 0 then now() + make_interval(hours => p_horas) end;
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  insert into privado.whatsapp_chats as c (telefono, pausado_hasta) values (left(p_tel, 40), v_hasta)
  on conflict (telefono) do update
    set pausado_hasta = case when v_hasta is null then null else greatest(c.pausado_hasta, v_hasta) end,
        actualizado = now();
end $$;

/* En qué va la venta. Sólo se da seguimiento si hay etapa. */
create or replace function public.wa_chat_etapa(p_token text, p_tel text, p_etapa text, p_sesion text)
returns void language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  update privado.whatsapp_chats
     set etapa = nullif(p_etapa, ''), sesion_pago = nullif(p_sesion, ''), actualizado = now()
   where telefono = p_tel;
end $$;

-- ── Solicitudes al equipo ────────────────────────────────────────────────

create or replace function public.wa_solicitud_crear(p_token text, p_tipo text, p_tel text, p_datos jsonb)
returns uuid language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
declare v uuid;
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  -- Una disponibilidad nueva deja sin efecto la anterior del mismo cliente.
  if p_tipo = 'disponibilidad' then
    update privado.wa_solicitudes set estado = 'reemplazada', resuelta = now()
     where telefono = p_tel and tipo = 'disponibilidad' and estado in ('abierta', 'resuelta');
  end if;
  insert into privado.wa_solicitudes (tipo, telefono, datos) values (p_tipo, left(p_tel, 40), coalesce(p_datos, '{}'::jsonb))
  returning id into v;
  return v;
end $$;

/* Cambia el estado UNA sola vez: si dos personas tocan el botón, la segunda
   recibe null. */
create or replace function public.wa_solicitud_mover(p_token text, p_id uuid, p_de text[], p_a text, p_respuesta jsonb, p_quien text)
returns jsonb language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
declare v jsonb;
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  update privado.wa_solicitudes s
     set estado = p_a, respuesta = coalesce(p_respuesta, s.respuesta), quien = left(p_quien, 100), resuelta = now()
   where s.id = p_id and s.estado = any (p_de)
  returning to_jsonb(s) into v;
  return v;
end $$;

create or replace function public.wa_solicitud_leer(p_token text, p_id uuid)
returns jsonb language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  return (select to_jsonb(s) from privado.wa_solicitudes s where s.id = p_id);
end $$;

/* La disponibilidad vigente del cliente: abierta, o confirmada hace menos de 6 h. */
create or replace function public.wa_disponibilidad(p_token text, p_tel text)
returns jsonb language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;
  return (select to_jsonb(s) from privado.wa_solicitudes s
           where s.telefono = p_tel and s.tipo = 'disponibilidad'
             and (s.estado = 'abierta' or (s.estado = 'resuelta' and s.resuelta > now() - interval '6 hours'))
           order by s.creada desc limit 1);
end $$;

-- ── Revisión periódica (cada 5 min) ──────────────────────────────────────

/* Devuelve lo que toca hacer y lo marca en el mismo paso, para que dos
   corridas seguidas no manden lo mismo dos veces.
   - seguimiento: 2 h sin respuesta con una venta abierta. Uno solo, de 8 a
     21 h, y dentro de las 24 h en que Meta deja escribir texto libre.
   - sin_respuesta: 12 h después del seguimiento, sólo aviso al equipo.
   - atrasada: 10 min sin que nadie conteste en Telegram. Un solo recordatorio. */
create or replace function public.wa_revision(p_token text)
returns jsonb language plpgsql security definer set search_path to 'public', 'privado', 'pg_temp' as $$
declare v_hora int := extract(hour from now() at time zone 'America/Mexico_City');
        v_seg jsonb := '[]'; v_sin jsonb; v_atr jsonb;
begin
  if not public.wa_token_ok(p_token) then raise exception 'no autorizado'; end if;

  if v_hora between 8 and 20 then
    with x as (
      update privado.whatsapp_chats c set seguimiento = 1, seguimiento_at = now()
       where c.etapa is not null and c.seguimiento = 0
         and c.actualizado < now() - interval '2 hours'
         and c.ultimo_cliente > now() - interval '23 hours'
         and (c.pausado_hasta is null or c.pausado_hasta < now())
         and c.mensajes->-1->>'role' = 'assistant'
      returning c.telefono, c.nombre, c.etapa)
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_seg from x;
  end if;

  with x as (
    update privado.whatsapp_chats c set seguimiento = 2
     where c.etapa is not null and c.seguimiento = 1 and c.seguimiento_at < now() - interval '12 hours'
       and (c.pausado_hasta is null or c.pausado_hasta < now())
    returning c.telefono, c.nombre, c.etapa)
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_sin from x;

  with x as (
    update privado.wa_solicitudes s set recordada = now()
     where s.estado = 'abierta' and s.recordada is null
       and s.creada < now() - interval '10 minutes' and s.creada > now() - interval '24 hours'
    returning s.*)
  select coalesce(jsonb_agg(to_jsonb(x)), '[]') into v_atr from x;

  return jsonb_build_object('seguimiento', v_seg, 'sin_respuesta', v_sin, 'atrasada', v_atr);
end $$;

-- ── Programación ─────────────────────────────────────────────────────────
-- Se enciende AL FINAL, cuando el agente ya esté probado. `agente_cron_token`
-- se guarda en Vault y es el mismo valor que AGENTE_CRON_TOKEN en Vercel.
--
-- select cron.schedule('agente_whatsapp_revision', '*/5 * * * *', $cron$
--   select net.http_post(
--     url := 'https://www.eliteroute.mx/api/whatsapp/revision',
--     headers := jsonb_build_object('Authorization', 'Bearer ' ||
--       (select decrypted_secret from vault.decrypted_secrets where name = 'agente_cron_token')),
--     timeout_milliseconds := 60000);
-- $cron$);
