const dateTimeFormatter = new Intl.DateTimeFormat('es-CL', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date)
}

const numberFormatter = new Intl.NumberFormat('es-CL')

export function formatMs(value: number | null | undefined): string {
  return value == null ? '—' : `${numberFormatter.format(value)} ms`
}
