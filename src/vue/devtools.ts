// @ts-nocheck - @vue/devtools-api types have circular reference issues
import type { App } from 'vue'

const INSPECTOR_ID = 'i18n-live-editor'
const PLUGIN_ID = 'i18n-live-editor-devtools'

interface I18nDevtoolsState {
  translations: Record<string, Record<string, string>>
  locales: string[]
  currentLocale: string
  i18n: any
}

let devtoolsApi: any = null
let state: I18nDevtoolsState = {
  translations: {},
  locales: [],
  currentLocale: 'en',
  i18n: null,
}

export async function setupDevtools(app: App, i18n: any): Promise<void> {
  // Dynamically import to avoid type issues
  const { setupDevtoolsPlugin } = await import('@vue/devtools-api')

  setupDevtoolsPlugin(
    {
      id: PLUGIN_ID,
      label: 'i18n Live Editor',
      packageName: 'i18n-live-editor',
      homepage: 'https://github.com/eriklennstrom/i18n-live-editor',
      app,
      enableEarlyProxy: true,
    },
    (api: any) => {
      devtoolsApi = api
      state.i18n = i18n

      // Get initial state from i18n
      updateStateFromI18n()

      // Register custom inspector
      api.addInspector({
        id: INSPECTOR_ID,
        label: 'Translations',
        icon: 'translate',
        treeFilterPlaceholder: 'Search translations...',
      })

      // Handle tree requests
      api.on.getInspectorTree((payload: any) => {
        if (payload.inspectorId !== INSPECTOR_ID) return

        const filter = payload.filter?.toLowerCase() || ''
        const nodes: any[] = []

        // Group by file or namespace
        const grouped = groupTranslationsByNamespace(state.translations)

        for (const [namespace, keys] of Object.entries(grouped)) {
          const filteredKeys = Object.keys(keys).filter((key) => {
            if (!filter) return true
            const fullKey = namespace ? `${namespace}.${key}` : key
            if (fullKey.toLowerCase().includes(filter)) return true
            // Also search in values
            for (const locale of state.locales) {
              const value = (keys as any)[key]?.[locale]
              if (value?.toLowerCase().includes(filter)) return true
            }
            return false
          })

          if (filteredKeys.length === 0) continue

          const children = filteredKeys.map((key) => {
            const fullKey = namespace ? `${namespace}.${key}` : key
            const values = (keys as any)[key] || {}
            const hasMissing = state.locales.some((l) => !values[l])

            return {
              id: fullKey,
              label: key,
              tags: hasMissing
                ? [{ label: 'missing', textColor: 0xffffff, backgroundColor: 0xf87171 }]
                : [],
            }
          })

          if (namespace) {
            nodes.push({
              id: `ns:${namespace}`,
              label: namespace,
              children,
            })
          } else {
            nodes.push(...children)
          }
        }

        payload.rootNodes = nodes
      })

      // Handle state requests
      api.on.getInspectorState((payload: any) => {
        if (payload.inspectorId !== INSPECTOR_ID) return
        if (payload.nodeId.startsWith('ns:')) return

        const key = payload.nodeId
        const values = getTranslationValues(key)

        payload.state = {
          'Translation Key': [
            {
              key: 'key',
              value: key,
              editable: false,
            },
          ],
          Values: state.locales.map((locale) => ({
            key: locale,
            value: values[locale] || '',
            editable: true,
          })),
        }
      })

      // Handle state edits
      api.on.editInspectorState((payload: any) => {
        if (payload.inspectorId !== INSPECTOR_ID) return

        const key = payload.nodeId
        const locale = payload.path[0] as string
        const newValue = payload.state.value as string

        // Update i18n
        updateTranslation(key, locale, newValue)

        // Refresh the inspector
        api.sendInspectorState(INSPECTOR_ID)
      })
    }
  )
}

function updateStateFromI18n(): void {
  if (!state.i18n) return

  try {
    // Get available locales
    if (state.i18n.availableLocales) {
      state.locales = [...state.i18n.availableLocales]
    } else if (state.i18n.locales?.value) {
      state.locales = state.i18n.locales.value.map((l: any) =>
        typeof l === 'string' ? l : l.code
      )
    }

    // Get current locale
    if (state.i18n.locale?.value) {
      state.currentLocale = state.i18n.locale.value
    } else if (typeof state.i18n.locale === 'string') {
      state.currentLocale = state.i18n.locale
    }

    // Get all translations
    state.translations = {}
    for (const locale of state.locales) {
      const messages = state.i18n.getLocaleMessage?.(locale) || {}
      flattenMessages(messages, '', locale)
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Failed to update devtools state:', e)
  }
}

function flattenMessages(
  obj: Record<string, unknown>,
  prefix: string,
  locale: string
): void {
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (typeof value === 'string') {
      if (!state.translations[fullKey]) {
        state.translations[fullKey] = {}
      }
      state.translations[fullKey][locale] = value
    } else if (typeof value === 'object' && value !== null) {
      flattenMessages(value as Record<string, unknown>, fullKey, locale)
    }
  }
}

function groupTranslationsByNamespace(
  translations: Record<string, Record<string, string>>
): Record<string, Record<string, Record<string, string>>> {
  const grouped: Record<string, Record<string, Record<string, string>>> = {}

  for (const [key, values] of Object.entries(translations)) {
    const parts = key.split('.')
    if (parts.length > 1) {
      const namespace = parts[0]!
      const localKey = parts.slice(1).join('.')
      if (!grouped[namespace]) {
        grouped[namespace] = {}
      }
      grouped[namespace][localKey] = values
    } else {
      if (!grouped['']) {
        grouped[''] = {}
      }
      grouped[''][key] = values
    }
  }

  return grouped
}

function getTranslationValues(key: string): Record<string, string> {
  return state.translations[key] || {}
}

function updateTranslation(key: string, locale: string, value: string): void {
  if (!state.i18n) return

  try {
    const messages = state.i18n.getLocaleMessage(locale) as Record<string, unknown>
    const parts = key.split('.')
    let current: Record<string, unknown> = { ...messages }
    const root = current

    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]!
      if (!(part in current) || typeof current[part] !== 'object') {
        current[part] = {}
      } else {
        current[part] = { ...(current[part] as object) }
      }
      current = current[part] as Record<string, unknown>
    }

    const lastPart = parts[parts.length - 1]!
    current[lastPart] = value

    state.i18n.setLocaleMessage(locale, root)

    // Update local state
    if (!state.translations[key]) {
      state.translations[key] = {}
    }
    state.translations[key][locale] = value
  } catch (e) {
    console.warn('[i18n-live-editor] Failed to update translation:', e)
  }
}

export function refreshDevtools(): void {
  if (!devtoolsApi) return
  updateStateFromI18n()
  devtoolsApi.sendInspectorTree(INSPECTOR_ID)
  devtoolsApi.sendInspectorState(INSPECTOR_ID)
}
