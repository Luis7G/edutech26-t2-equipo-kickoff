-- Esquema OVP Digital. Ver docs/ARQUITECTURA.md (modelo de datos) y docs/spec.md.
-- Todos los datos cargados son sintéticos.

create table public.estudiantes (
  codigo text primary key check (codigo ~ '^EST-[0-9]{3}$'),
  nombre_ficticio text not null,
  curso text not null,
  paralelo text not null,
  anio_nacimiento int not null,
  genero text not null,
  necesidad_educativa text not null default 'ninguna',
  fecha_ingreso date not null
);

create table public.docentes (
  codigo text primary key check (codigo ~ '^DOC-[0-9]{2}$'),
  nombre_ficticio text not null,
  materia_principal text not null
);

create table public.notas (
  id bigint generated always as identity primary key,
  estudiante_codigo text not null references public.estudiantes (codigo),
  anio_lectivo text not null,
  quimestre int not null check (quimestre between 1 and 2),
  parcial int not null check (parcial between 1 and 3),
  materia text not null,
  nota numeric(4, 2) not null check (nota between 0 and 10)
);
create index on public.notas (estudiante_codigo);

create table public.asistencia (
  id bigint generated always as identity primary key,
  estudiante_codigo text not null references public.estudiantes (codigo),
  fecha date not null,
  estado text not null check (estado in ('presente', 'atraso', 'falta_justificada', 'falta_injustificada'))
);
create index on public.asistencia (estudiante_codigo);

create table public.perfiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  rol text not null check (rol in ('estudiante', 'dece')),
  estudiante_codigo text references public.estudiantes (codigo),
  check ((rol = 'estudiante') = (estudiante_codigo is not null))
);

create table public.observaciones (
  id bigint generated always as identity primary key,
  estudiante_codigo text not null references public.estudiantes (codigo),
  docente_codigo text not null references public.docentes (codigo),
  fecha date not null,
  texto text not null
);
create index on public.observaciones (estudiante_codigo);

create table public.evaluaciones (
  id uuid primary key default gen_random_uuid(),
  estudiante_codigo text not null references public.estudiantes (codigo),
  anio_lectivo text not null,
  curso text not null,
  respuestas jsonb not null,
  puntajes jsonb not null,
  codigo_riasec text not null check (codigo_riasec ~ '^[RIASEC]{3}$'),
  sintetica boolean not null default false,
  creada_en timestamptz not null default now()
);
create index on public.evaluaciones (estudiante_codigo);

create table public.informes (
  id uuid primary key default gen_random_uuid(),
  evaluacion_id uuid not null unique references public.evaluaciones (id) on delete cascade,
  estudiante_codigo text not null references public.estudiantes (codigo),
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'borrador', 'redaccion_manual', 'aprobado')),
  contenido jsonb,
  tiene_senales boolean not null default false,
  modelo text,
  error text,
  aprobado_por uuid references auth.users (id),
  aprobado_en timestamptz,
  actualizado_en timestamptz not null default now()
);

-- Cada evaluación nueva crea su informe en estado "pendiente".
create function public.crear_informe_pendiente() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.informes (evaluacion_id, estudiante_codigo)
  values (new.id, new.estudiante_codigo)
  on conflict (evaluacion_id) do nothing;
  return new;
end $$;

create trigger evaluaciones_crea_informe
after insert on public.evaluaciones
for each row execute function public.crear_informe_pendiente();

-- Funciones de rol para RLS.
create function public.es_dece() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.perfiles where user_id = auth.uid() and rol = 'dece')
$$;

create function public.mi_codigo() returns text
language sql stable security definer set search_path = public as $$
  select estudiante_codigo from public.perfiles where user_id = auth.uid()
$$;

alter table public.estudiantes enable row level security;
alter table public.docentes enable row level security;
alter table public.notas enable row level security;
alter table public.asistencia enable row level security;
alter table public.perfiles enable row level security;
alter table public.observaciones enable row level security;
alter table public.evaluaciones enable row level security;
alter table public.informes enable row level security;

create policy "perfil propio" on public.perfiles for select using (user_id = auth.uid());

create policy "dece o propio" on public.estudiantes for select using (public.es_dece() or codigo = public.mi_codigo());
create policy "dece o propio" on public.notas for select using (public.es_dece() or estudiante_codigo = public.mi_codigo());
create policy "dece o propio" on public.asistencia for select using (public.es_dece() or estudiante_codigo = public.mi_codigo());
create policy "dece o propio" on public.evaluaciones for select using (public.es_dece() or estudiante_codigo = public.mi_codigo());
create policy "autenticados" on public.docentes for select using (auth.uid() is not null);

create policy "solo dece" on public.observaciones for select using (public.es_dece());

create policy "estudiante crea la suya" on public.evaluaciones for insert
  with check (estudiante_codigo = public.mi_codigo() and sintetica = false);

create policy "dece lee" on public.informes for select using (public.es_dece());
create policy "estudiante lee aprobado" on public.informes for select
  using (estudiante_codigo = public.mi_codigo() and estado = 'aprobado');
create policy "dece actualiza" on public.informes for update
  using (public.es_dece()) with check (public.es_dece());
