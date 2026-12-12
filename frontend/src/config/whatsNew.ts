/**
 * What's New entries. Add an object here and its two translation keys
 * (`whatsNew.items.<id>.title` / `.body`) — no layout change is needed.
 * Only real, shipped changes belong in this list.
 */
export interface WhatsNewEntry {
  id: string
  date: string
  tag: 'new' | 'improved' | 'data'
}

export const WHATS_NEW: WhatsNewEntry[] = [
  { id: 'crops', date: '2026-12-12', tag: 'new' },
  { id: 'languages', date: '2026-12-12', tag: 'new' },
  { id: 'liveData', date: '2026-12-12', tag: 'data' },
  { id: 'assistant', date: '2026-12-12', tag: 'new' },
  { id: 'help', date: '2026-12-12', tag: 'improved' },
  { id: 'sharing', date: '2026-12-12', tag: 'new' },
]

const SEEN_KEY = 'agri-intelligence.whats-new-seen'

export function unseenCount(): number {
  try {
    const seen = new Set<string>(JSON.parse(window.localStorage.getItem(SEEN_KEY) ?? '[]'))
    return WHATS_NEW.filter((e) => !seen.has(e.id)).length
  } catch {
    return WHATS_NEW.length
  }
}

export function markAllSeen(): void {
  try {
    window.localStorage.setItem(SEEN_KEY, JSON.stringify(WHATS_NEW.map((e) => e.id)))
  } catch {
    // storage disabled: the badge simply reappears next time
  }
}
