-- 14 dic 2026: los avisos de estado del chofer (En camino / Ya llegué /
-- Pasajero a bordo / Terminado) van sólo por Telegram ("Status Drivers"),
-- ya no se abre WhatsApp en el teléfono del chofer. Para no perder la
-- ubicación que traía el WhatsApp, chofer_marcar deja el GPS en una variable
-- de la transacción y el trigger de Telegram la agrega como link de Maps.

create or replace function public.chofer_marcar(p_token text, p_folio text, p_estado text, p_lat double precision default null, p_lng double precision default null, p_precision double precision default null)
 returns boolean
 language plpgsql
 security definer
 set search_path to 'public', 'privado'
as $function$
declare
  v_id uuid := privado.chofer_por_token(p_token);
  v_folio text;
  v_gps boolean := p_lat between -90 and 90 and p_lng between -180 and 180;
begin
  if v_id is null or p_estado not in ('en_camino', 'en_sitio', 'a_bordo', 'terminado') then
    return false;
  end if;
  perform set_config('er.gps',
    case when v_gps then round(p_lat::numeric, 6)::text || ',' || round(p_lng::numeric, 6)::text else '' end,
    true);
  update public.reservations
     set driver_status = p_estado, driver_status_at = now()
   where folio = p_folio and driver_id = v_id and status <> 'cancelada'
  returning folio into v_folio;
  if v_folio is null then
    return false;
  end if;
  insert into privado.eventos_chofer (folio, driver_id, estado, lat, lng, precision_m)
  values (v_folio, v_id, p_estado,
          case when v_gps then p_lat end, case when v_gps then p_lng end,
          case when v_gps then p_precision end);
  return true;
end
$function$;

create or replace function public.notify_telegram_driver_status()
 returns trigger
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare
  v_token text;
  v_chat  text;
  v_label text;
  v_hora  text;
  v_gps   text;
  v_text  text;
begin
  if new.driver_status is null or new.driver_status is not distinct from old.driver_status then
    return new;
  end if;

  begin
    select decrypted_secret into v_token from vault.decrypted_secrets where name = 'telegram_bot_token';
    select decrypted_secret into v_chat  from vault.decrypted_secrets where name = 'telegram_chat_id';
    if v_token is null or v_chat is null then
      return new;
    end if;

    v_label := case lower(new.driver_status)
      when 'en_camino'        then '🚗 VIAJE INICIADO — chofer en camino'
      when 'en_sitio'         then '📍 CHOFER EN PUNTO DE RECOGIDA'
      when 'llego'            then '📍 CHOFER EN PUNTO DE RECOGIDA'
      when 'a_bordo'          then '🧍 PICKUP — pasajero a bordo'
      when 'pasajero_a_bordo' then '🧍 PICKUP — pasajero a bordo'
      when 'abordo'           then '🧍 PICKUP — pasajero a bordo'
      when 'pickup'           then '🧍 PICKUP — pasajero a bordo'
      when 'terminado'        then '✅ DROP OFF — servicio terminado'
      when 'finalizado'       then '✅ DROP OFF — servicio terminado'
      when 'dropoff'          then '✅ DROP OFF — servicio terminado'
      when 'drop_off'         then '✅ DROP OFF — servicio terminado'
      else '🔔 Estado del chofer: ' || new.driver_status
    end;

    v_hora := to_char(coalesce(new.driver_status_at, now()) at time zone 'America/Mexico_City', 'DD/MM HH24:MI');
    v_gps  := nullif(current_setting('er.gps', true), '');

    v_text := v_label || E'\n'
      || '🕒 ' || v_hora || E'\n'
      || coalesce('📄 Folio: ' || new.folio || E'\n', '')
      || '👤 Cliente: ' || coalesce(new.name, '—') || E'\n'
      || '🧑‍✈️ Chofer: ' || coalesce(new.driver_name, '—') || E'\n'
      || '🚘 ' || coalesce(new.category, '—') || E'\n'
      || '📍 ' || coalesce(new.origin, '—') || ' → ' || coalesce(new.destination, '—')
      || coalesce(E'\n✈️ Vuelo: ' || nullif(new.flight_number, ''), '')
      || coalesce(E'\n🛰️ Ubicación: https://maps.google.com/?q=' || v_gps, '');

    perform net.http_post(
      url     := 'https://api.telegram.org/bot' || v_token || '/sendMessage',
      body    := jsonb_build_object('chat_id', v_chat, 'text', v_text, 'disable_web_page_preview', true),
      headers := '{"Content-Type":"application/json"}'::jsonb
    );
  exception when others then
    -- Nunca bloquear el botón del chofer por una falla de Telegram
    raise warning 'telegram notify failed: %', sqlerrm;
  end;

  return new;
end;
$function$;
