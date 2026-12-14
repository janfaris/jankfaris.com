const KEY = 'bahia-motion'

/** Current choice for text effects outside React. */
export const motion = { reduced: false }

export function readReducedPreference() {
  const system = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  try {
    const preference = localStorage.getItem(KEY)
    return preference === null ? system : preference === 'reduced'
  } catch {
    return system
  }
}

export function writeReducedPreference(reduced: boolean) {
  try {
    if (reduced === window.matchMedia('(prefers-reduced-motion: reduce)').matches) localStorage.removeItem(KEY)
    else localStorage.setItem(KEY, reduced ? 'reduced' : 'full')
  } catch {
    // Storage can be unavailable. The choice then lasts for this visit.
  }
}
