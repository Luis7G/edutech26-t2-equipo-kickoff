export async function leerTodas<T>(pagina: (desde: number, hasta: number) => PromiseLike<{ data: T[] | null; error: unknown }>) {
  const datos: T[] = []
  const tamano = 500
  for (let desde = 0; ; desde += tamano) {
    const { data, error } = await pagina(desde, desde + tamano - 1)
    if (error || !data) return { data: null, error: error ?? new Error('No se recibieron los datos.') }
    datos.push(...data)
    if (data.length < tamano) return { data: datos, error: null }
  }
}
