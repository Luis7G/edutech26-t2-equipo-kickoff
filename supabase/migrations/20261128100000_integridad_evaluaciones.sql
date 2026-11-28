-- Integridad de evaluaciones (hallazgos de code review):
-- 1) La base recalcula puntajes y código RIASEC desde las respuestas: el cliente no puede falsificarlos.
-- 2) Año y curso los fija la base, no el cliente.
-- 3) Una sola evaluación real por estudiante y año.
-- 4) guardar_informe tolera "senales" con tipo inesperado.
-- Las reglas replican src/features/cuestionario/puntaje.ts (docs/spec.md, F2).

insert into privado.config (clave, valor) values ('anio_lectivo_actual', '2025-2026')
on conflict (clave) do nothing;

create function public.normalizar_evaluacion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_dims text[] := array['R', 'I', 'A', 'S', 'E', 'C'];
  v_dim text;
  v_i int;
  v_valor jsonb;
  v_suma int;
  v_puntajes jsonb := '{}'::jsonb;
  v_codigo text;
begin
  if new.sintetica then
    return new;
  end if;

  if jsonb_typeof(new.respuestas) is distinct from 'object' then
    raise exception 'Respuestas inválidas' using errcode = '22023';
  end if;

  foreach v_dim in array v_dims loop
    v_suma := 0;
    for v_i in 1..6 loop
      v_valor := new.respuestas -> (v_dim || v_i);
      if v_valor is null or jsonb_typeof(v_valor) <> 'number'
         or (v_valor #>> '{}')::numeric not in (1, 2, 3, 4) then
        raise exception 'Cuestionario incompleto o fuera de rango en %', v_dim || v_i using errcode = '22023';
      end if;
      v_suma := v_suma + (v_valor #>> '{}')::int;
    end loop;
    v_puntajes := v_puntajes || jsonb_build_object(v_dim, round((v_suma - 6) * 100.0 / 18)::int);
  end loop;

  -- Mayor puntaje primero; en empate, el orden fijo RIASEC.
  select string_agg(d, '' order by (v_puntajes ->> d)::int desc, pos) into v_codigo
  from (
    select d, pos from unnest(v_dims) with ordinality as t(d, pos)
    order by (v_puntajes ->> d)::int desc, pos
    limit 3
  ) top;

  new.puntajes := v_puntajes;
  new.codigo_riasec := v_codigo;
  new.anio_lectivo := (select valor from privado.config where clave = 'anio_lectivo_actual');
  new.curso := (select curso from public.estudiantes where codigo = new.estudiante_codigo);
  -- Solo las respuestas de los 36 ítems.
  new.respuestas := (
    select jsonb_object_agg(k, new.respuestas -> k)
    from unnest(v_dims) d, generate_series(1, 6) n, lateral (select d || n as k) x
  );
  return new;
end $$;

revoke execute on function public.normalizar_evaluacion() from public, anon, authenticated;

create trigger evaluaciones_normaliza
before insert on public.evaluaciones
for each row execute function public.normalizar_evaluacion();

create unique index evaluaciones_una_por_anio
on public.evaluaciones (estudiante_codigo, anio_lectivo)
where not sintetica;

create or replace function public.guardar_informe(
  p_evaluacion_id uuid, p_estado text, p_contenido jsonb, p_modelo text, p_error text
) returns jsonb
language sql security definer set search_path = '' as $$
  update public.informes set
    estado = p_estado,
    contenido = p_contenido,
    tiene_senales = case when jsonb_typeof(p_contenido -> 'senales') = 'array'
                         then jsonb_array_length(p_contenido -> 'senales') > 0 else false end,
    modelo = p_modelo,
    error = p_error,
    actualizado_en = now()
  where evaluacion_id = p_evaluacion_id
    and estado <> 'aprobado'
    and p_estado in ('borrador', 'redaccion_manual')
  returning jsonb_build_object('evaluacion_id', evaluacion_id, 'estado', estado);
$$;

revoke execute on function public.guardar_informe(uuid, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.guardar_informe(uuid, text, jsonb, text, text) to service_role;

-- 5) Promedios solo del año lectivo de la evaluación (spec F3).
create or replace function public.perfil_para_informe(p_evaluacion_id uuid) returns jsonb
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
    from public.notas n join ev on n.estudiante_codigo = ev.estudiante_codigo and n.anio_lectivo = ev.anio_lectivo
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

revoke execute on function public.perfil_para_informe(uuid) from public, anon, authenticated;
grant execute on function public.perfil_para_informe(uuid) to service_role;
