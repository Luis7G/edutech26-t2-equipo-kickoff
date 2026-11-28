-- Resumen agregado para el panel del DECE: indicadores por curso e intereses RIASEC.
-- Solo el DECE puede ejecutarlo; devuelve conteos, nunca datos individuales.

create function public.resumen_dece() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_anio text := (select valor from privado.config where clave = 'anio_lectivo_actual');
begin
  if not public.es_dece() then
    raise exception 'Solo el DECE puede ver el resumen' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'anio_lectivo', v_anio,
    'total_estudiantes', (select count(*) from public.estudiantes),
    'por_curso', (
      select coalesce(jsonb_agg(to_jsonb(c) order by c.orden), '[]'::jsonb) from (
        select e.curso,
          case e.curso when '8vo EGB' then 1 when '9no EGB' then 2 when '10mo EGB' then 3
                       when '1ro BGU' then 4 when '2do BGU' then 5 else 6 end as orden,
          count(*) as estudiantes,
          count(*) filter (where a.pct < 85) as asistencia_baja,
          round(avg(n.promedio), 2) as promedio_general,
          count(*) filter (where ev.id is not null) as evaluados_anio,
          count(*) filter (where e.necesidad_educativa <> 'ninguna') as con_nee
        from public.estudiantes e
        left join lateral (
          select 100.0 * count(*) filter (where estado in ('presente', 'atraso')) / nullif(count(*), 0) as pct
          from public.asistencia where estudiante_codigo = e.codigo
        ) a on true
        left join lateral (
          select avg(nota) as promedio from public.notas where estudiante_codigo = e.codigo and anio_lectivo = v_anio
        ) n on true
        left join lateral (
          select id from public.evaluaciones where estudiante_codigo = e.codigo and anio_lectivo = v_anio and not sintetica limit 1
        ) ev on true
        group by e.curso
      ) c
    ),
    'intereses_por_curso', (
      select coalesce(jsonb_agg(to_jsonb(i)), '[]'::jsonb) from (
        select ev.curso, left(ev.codigo_riasec, 1) as dimension, count(*) as total
        from public.evaluaciones ev
        group by ev.curso, left(ev.codigo_riasec, 1)
      ) i
    ),
    'informes', (
      select jsonb_build_object(
        'total', count(*),
        'con_senales', count(*) filter (where tiene_senales and estado <> 'aprobado'),
        'por_revisar', count(*) filter (where estado in ('borrador', 'redaccion_manual', 'pendiente')),
        'aprobados', count(*) filter (where estado = 'aprobado')
      )
      from public.informes inf join public.evaluaciones ev on ev.id = inf.evaluacion_id
      where ev.anio_lectivo = v_anio
    )
  );
end $$;

revoke execute on function public.resumen_dece() from public, anon;
grant execute on function public.resumen_dece() to authenticated;
