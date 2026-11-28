import type { Dimension } from './items'

/** Color e ícono de cada dimensión RIASEC, compartidos por la vista del estudiante y la del DECE. */
export const COLOR_DIMENSION: Record<Dimension, string> = {
  R: 'var(--color-r)',
  I: 'var(--color-i)',
  A: 'var(--color-a)',
  S: 'var(--color-s)',
  E: 'var(--color-e)',
  C: 'var(--color-c)',
}

export const EMOJI_DIMENSION: Record<Dimension, string> = {
  R: '🛠️',
  I: '🔬',
  A: '🎨',
  S: '🤝',
  E: '🚀',
  C: '🗂️',
}
