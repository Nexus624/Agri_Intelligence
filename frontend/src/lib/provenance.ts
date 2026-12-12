export type Provenance = 'observed' | 'forecast' | 'simulated' | 'synthetic'

/** Labels/help text live in the locale files under `provenance.<kind>`. */
export const PROVENANCE_KINDS: Provenance[] = ['observed', 'forecast', 'simulated', 'synthetic']
