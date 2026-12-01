/** Acepta tanto listas planas como respuestas paginadas de DRF ({ results: [...] }). */
export function unwrapList<T>(data: T[] | { results: T[] }): T[] {
  return Array.isArray(data) ? data : data.results
}
