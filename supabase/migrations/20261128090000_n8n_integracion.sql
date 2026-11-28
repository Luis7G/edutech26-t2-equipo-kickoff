-- Integración con n8n: disparo por pg_net, perfil para la IA y guardado del informe.
-- Ver docs/spec.md (F4) y n8n/README.md. Las funciones solo las puede llamar service_role (n8n).

create extension if not exists pg_net with schema extensions;

create schema if not exists privado;
revoke all on schema privado from public, anon, authenticated;

create table privado.config (clave text primary key, valor text not null);
revoke all on privado.config from public, anon, authenticated;

-- Permite guardar la URL y el secreto del webhook sin escribirlos en Git.
create function public.configurar_n8n(p_url text, p_secreto text) returns void
language sql security definer set search_path = '' as $$
  insert into privado.config (clave, valor) values ('n8n_url', p_url), ('n8n_secreto', p_secreto)
  on conflict (clave) do update set valor = excluded.valor;
$$;

-- Al guardar una evaluación real (no sintética), avisa a n8n con datos mínimos.
create function public.avisar_n8n() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_url text := (select valor from privado.config where clave = 'n8n_url');
  v_secreto text := (select valor from privado.config where clave = 'n8n_secreto');
begin
  if new.sintetica or v_url is null then
    return new;
  end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('evaluacion_id', new.id, 'estudiante_codigo', new.estudiante_codigo),
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-ovp-secret', v_secreto),
    timeout_milliseconds := 5000
  );
  return new;
end $$;

create trigger evaluaciones_avisa_n8n
after insert on public.evaluaciones
for each row execute function public.avisar_n8n();

-- Perfil agregado para la IA. Sin nombres: solo códigos, puntajes, promedios, asistencia y observaciones.
create function public.perfil_para_informe(p_evaluacion_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with ev as (
    select * from public.evaluaciones where id = p_evaluacion_id
  ), est as (
    select e.codigo, e.curso, e.necesidad_educativa from public.estudiantes e join ev on ev.estudiante_codigo = e.codigo
  ), hist as (
    select h.anio_lectivo, h.curso, h.codigo_riasec, h.puntajes
    from public.evaluaciones h join ev on h.estudiante_codigo = ev.estudiante_codigo
    where h.id <> ev.id order by h.anio_lectivo
  ), prom as (
    select n.materia, round(avg(n.nota), 2) as promedio
    from public.notas n join ev on n.estudiante_codigo = ev.estudiante_codigo
    group by n.materia order by n.materia
  ), asis as (
    select round(100.0 * count(*) filter (where a.estado in ('presente', 'atraso')) / nullif(count(*), 0), 1) as pct
    from public.asistencia a join ev on a.estudiante_codigo = ev.estudiante_codigo
  ), obs as (
    select 'OBS-' || o.id as id, o.docente_codigo, d.materia_principal, o.fecha, o.texto
    from public.observaciones o join ev on o.estudiante_codigo = ev.estudiante_codigo
    join public.docentes d on d.codigo = o.docente_codigo
    order by o.fecha
  )
  select case when not exists (select 1 from ev) then null else jsonb_build_object(
    'evaluacion_id', (select id from ev),
    'estudiante', (select to_jsonb(est) from est),
    'evaluacion_actual', (select jsonb_build_object('anio_lectivo', anio_lectivo, 'curso', curso, 'codigo_riasec', codigo_riasec, 'puntajes', puntajes) from ev),
    'historial_riasec', coalesce((select jsonb_agg(to_jsonb(hist)) from hist), '[]'::jsonb),
    'promedios', coalesce((select jsonb_agg(to_jsonb(prom)) from prom), '[]'::jsonb),
    'asistencia_pct', (select pct from asis),
    'observaciones', coalesce((select jsonb_agg(to_jsonb(obs)) from obs), '[]'::jsonb),
    'evidencias_validas',
      jsonb_build_array('RIASEC-ACTUAL', 'ASISTENCIA')
      || coalesce((select jsonb_agg('RIASEC-' || anio_lectivo) from hist), '[]'::jsonb)
      || coalesce((select jsonb_agg('NOTA-' || materia) from prom), '[]'::jsonb)
      || coalesce((select jsonb_agg(id) from obs), '[]'::jsonb)
  ) end
$$;

-- Guarda el resultado del workflow. Idempotente por evaluacion_id y nunca pisa un informe aprobado.
create function public.guardar_informe(
  p_evaluacion_id uuid, p_estado text, p_contenido jsonb, p_modelo text, p_error text
) returns jsonb
language sql security definer set search_path = '' as $$
  update public.informes set
    estado = p_estado,
    contenido = p_contenido,
    tiene_senales = coalesce(jsonb_array_length(p_contenido -> 'senales'), 0) > 0,
    modelo = p_modelo,
    error = p_error,
    actualizado_en = now()
  where evaluacion_id = p_evaluacion_id
    and estado <> 'aprobado'
    and p_estado in ('borrador', 'redaccion_manual')
  returning jsonb_build_object('evaluacion_id', evaluacion_id, 'estado', estado);
$$;

revoke execute on function public.configurar_n8n(text, text) from public, anon, authenticated;
revoke execute on function public.perfil_para_informe(uuid) from public, anon, authenticated;
revoke execute on function public.guardar_informe(uuid, text, jsonb, text, text) from public, anon, authenticated;
revoke execute on function public.avisar_n8n() from public, anon, authenticated;
grant execute on function public.configurar_n8n(text, text) to service_role;
grant execute on function public.perfil_para_informe(uuid) to service_role;
grant execute on function public.guardar_informe(uuid, text, jsonb, text, text) to service_role;
