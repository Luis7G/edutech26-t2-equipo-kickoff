# Especificación · OVP Digital

Contrato de comportamiento de la demo. Cada funcionalidad se implementa a partir de estos escenarios (Given / When / Then). Las reglas marcadas con **[TDD]** se desarrollan primero con pruebas unitarias.

## F1 · Acceso por rol

```gherkin
Escenario: estudiante inicia sesión
  Dado un usuario de prueba con rol "estudiante" y código EST-014
  Cuando inicia sesión con su correo y clave
  Entonces ve su panel con el cuestionario y su perfil
  Y no puede ver datos de otros estudiantes

Escenario: DECE inicia sesión
  Dado un usuario de prueba con rol "dece"
  Cuando inicia sesión
  Entonces ve la cola de casos de todos los estudiantes
```

## F2 · Cuestionario de intereses RIASEC

Seis dimensiones: Realista, Investigador, Artístico, Social, Emprendedor y Convencional. Seis ítems originales por dimensión (36 en total). Escala de 1 a 4: "No me gusta", "Me gusta poco", "Me gusta", "Me encanta".

**Reglas de puntaje [TDD]:**
- El puntaje de una dimensión es la suma de sus ítems, normalizada de 0 a 100: `(suma − 6) / 18 × 100`, redondeado al entero.
- El código del estudiante son las tres dimensiones con mayor puntaje, en orden.
- Empate: se ordena por el orden fijo R, I, A, S, E, C y el resultado lo indica.
- Una evaluación con ítems sin responder no se puede enviar.
- Una respuesta fuera de 1 a 4 se rechaza.

```gherkin
Escenario: estudiante completa el cuestionario
  Dado un estudiante con sesión iniciada
  Cuando responde los 36 ítems y envía
  Entonces ve sus seis puntajes de 0 a 100 y su código de tres letras
  Y ve qué ítems suman a cada dimensión
  Y la evaluación queda guardada

Escenario: cuestionario incompleto
  Dado un estudiante con 35 ítems respondidos
  Cuando intenta enviar
  Entonces el envío se bloquea y se señala el ítem faltante
```

## F3 · Perfil del estudiante

```gherkin
Escenario: DECE abre un perfil
  Dado que EST-014 tiene evaluaciones, notas, asistencia y observaciones
  Cuando el DECE abre su perfil
  Entonces ve los puntajes RIASEC por año
  Y el promedio por materia y el porcentaje de asistencia
  Y las observaciones docentes con fecha y código de docente
```

**Reglas [TDD]:**
- Porcentaje de asistencia = días `presente` o `atraso` ÷ días registrados × 100.
- Promedio por materia = media de las notas parciales del año lectivo, con dos decimales.

## F4 · Borrador de informe con n8n e IA

```gherkin
Escenario: se genera el borrador
  Dado que un estudiante guardó una evaluación
  Cuando Supabase llama al workflow ovp-borrador-informe
  Entonces el workflow guarda un informe en estado "borrador"
  Y el informe contiene fortalezas, áreas para explorar, FODA, preguntas para la sesión y señales para conversar
  Y cada señal cita al menos una evidencia existente del perfil

Escenario: la IA responde un JSON inválido
  Dado que la IA devuelve un JSON sin los campos obligatorios
  Cuando el workflow lo valida
  Entonces reintenta una vez
  Y si vuelve a fallar guarda el informe en estado "redaccion_manual"

Escenario: ejecución repetida
  Dado un informe existente para una evaluación
  Cuando el workflow se ejecuta de nuevo para la misma evaluación
  Entonces actualiza ese informe y no crea otro

Escenario: petición sin secreto
  Dado una petición al webhook sin el encabezado secreto
  Cuando llega a n8n
  Entonces se rechaza y no se lee ningún dato
```

**Límites:** la IA no recibe nombres, no diagnostica, no infiere condiciones de salud y no recomienda una carrera única.

## F5 · Revisión del DECE

```gherkin
Escenario: cola de casos
  Dado varios informes en estados distintos
  Cuando el DECE abre la cola
  Entonces ve primero los informes con señales para conversar
  Y luego los borradores sin señales y al final los aprobados

Escenario: aprobar un informe
  Dado un informe en estado "borrador"
  Cuando el DECE edita el texto y lo aprueba
  Entonces el informe pasa a "aprobado" con el usuario y la fecha de aprobación
  Y el estudiante puede ver su informe aprobado

Escenario: borrador no disponible
  Dado un informe en estado "pendiente" o "redaccion_manual"
  Cuando el DECE abre el perfil
  Entonces ve los puntajes y la evidencia
  Y puede redactar el informe a mano
```

## F6 · Observaciones docentes

```gherkin
Escenario: el docente registra una observación
  Dado un docente con sesión iniciada
  Cuando elige a un estudiante y escribe una observación de 5 a 600 caracteres
  Entonces la observación queda registrada con su código de docente y la fecha de hoy
  Y aparece en el perfil que revisa el DECE y en el siguiente informe

Escenario: el docente no puede suplantar a otro
  Dado un docente con código DOC-02
  Cuando intenta registrar una observación con el código DOC-05
  Entonces la base de datos la rechaza
```

**Reglas:** el docente ve la lista de estudiantes, pero no sus notas, asistencia, informes ni observaciones de otros docentes (RLS). Las frases sugeridas describen conductas observables, no diagnósticos.

## Fuera de esta especificación

Modo sin conexión, resumen para la familia, acceso con Google institucional e integración con sistemas reales.
