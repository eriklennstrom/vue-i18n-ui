/**
 * Flatten a nested object to dot notation keys
 *
 * @example
 * flattenObject({ hero: { title: 'Hello' } })
 * // Returns: { 'hero.title': 'Hello' }
 */
export function flattenObject(
  obj: Record<string, unknown>,
  prefix = ''
): Record<string, string> {
  const result: Record<string, string> = {}

  for (const [key, value] of Object.entries(obj)) {
    const newKey = prefix ? `${prefix}.${key}` : key

    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value as Record<string, unknown>, newKey))
    } else if (typeof value === 'string') {
      result[newKey] = value
    }
  }

  return result
}

/**
 * Set a nested value in an object using dot notation key
 *
 * @example
 * const obj = {}
 * setNestedValue(obj, 'hero.title', 'Hello')
 * // obj is now: { hero: { title: 'Hello' } }
 */
export function setNestedValue(
  obj: Record<string, unknown>,
  key: string,
  value: string
): void {
  const parts = key.split('.')
  let current: Record<string, unknown> = obj

  for (let i = 0; i < parts.length - 1; i++) {
    const part = parts[i]
    if (part === undefined) continue

    if (!(part in current) || current[part] === null || typeof current[part] !== 'object') {
      current[part] = {}
    }
    current = current[part] as Record<string, unknown>
  }

  const lastPart = parts[parts.length - 1]
  if (lastPart !== undefined) {
    current[lastPart] = value
  }
}

/**
 * Detect indentation from a JSON string
 * Returns the number of spaces used for indentation
 */
export function detectIndent(content: string): number {
  const match = content.match(/\n(\s+)"/)
  if (match && match[1]) {
    return match[1].length
  }
  return 2
}

/**
 * Check if a path contains path traversal attempts
 */
export function isPathSafe(path: string): boolean {
  return !path.includes('..') && !path.includes('/')
}

/**
 * Normalize whitespace in a string for comparison
 */
export function normalizeWhitespace(str: string): string {
  return str.replace(/\s+/g, ' ').trim()
}
