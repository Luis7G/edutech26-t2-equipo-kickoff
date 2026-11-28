-- Rol docente: registra observaciones de sus estudiantes, que alimentan el perfil y el informe.
-- Ver docs/spec.md (F6).

alter table public.perfiles add column docente_codigo text references public.docentes (codigo);
alter table public.perfiles drop constraint perfiles_rol_check;
alter table public.perfiles add constraint perfiles_rol_check check (rol in ('estudiante', 'dece', 'docente'));
alter table public.perfiles add constraint perfiles_docente_codigo check ((rol = 'docente') = (docente_codigo is not null));

alter table public.observaciones add column creada_en timestamptz not null default now();
alter table public.observaciones add constraint observaciones_texto_largo check (char_length(texto) between 5 and 600);

create function public.mi_docente() returns text
language sql stable security definer set search_path = public as $$
  select docente_codigo from public.perfiles where user_id = auth.uid()
$$;

-- El docente ve la lista de estudiantes (código, nombre y curso) para elegir a quién observar.
create policy "docente lista estudiantes" on public.estudiantes for select using (public.mi_docente() is not null);
create policy "docente ve sus observaciones" on public.observaciones for select using (docente_codigo = public.mi_docente());
create policy "docente registra observaciones" on public.observaciones for insert
  with check (docente_codigo = public.mi_docente() and fecha <= current_date);
