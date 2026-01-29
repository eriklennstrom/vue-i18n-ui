import { ref, computed, watch, nextTick } from 'vue'
import type { Ref, ComputedRef } from 'vue'
import type { TranslationEntry, TranslationsResponse, DirtyChange } from '../types'

export interface I18nEditorOptions {
  getApiBase: () => string
  getI18nLocales: () => string[]
  getDefaultLocale: () => string
  getCurrentLocale: () => string
  updateLiveTranslation: (key: string, locale: string, value: string) => void
}

export interface I18nEditorState {
  isOpen: Ref<boolean>
  searchQuery: Ref<string>
  translations: Ref<TranslationsResponse | null>
  loading: Ref<boolean>
  saving: Ref<boolean>
  error: Ref<string | null>
  pageOnlyMode: Ref<boolean>
  highlightedKey: Ref<string | null>
  dirtyChanges: Ref<Map<string, DirtyChange>>
  originalValues: Ref<Map<string, string>>
  showAddForm: Ref<boolean>
  newKeyName: Ref<string>
  newKeyFile: Ref<string>
  newKeyValues: Ref<Record<string, string>>
  expandedKeys: Ref<Set<string>>
  pageKeys: Ref<Set<string>>
  elementMap: Ref<Map<string, Set<Element>>>
  focusedField: Ref<{ key: string; locale: string } | null>
  // Import/Export state
  showExportDropdown: Ref<boolean>
  importing: Ref<boolean>
  exporting: Ref<boolean>
  importMessage: Ref<{ type: 'success' | 'error'; text: string } | null>
}

export interface I18nEditorComputed {
  hasDirtyChanges: ComputedRef<boolean>
  dirtyCount: ComputedRef<number>
  totalKeys: ComputedRef<number>
  pageKeysCount: ComputedRef<number>
  filteredKeys: ComputedRef<Record<string, TranslationEntry>>
  keysByFile: ComputedRef<Record<string, Array<{ key: string; entry: TranslationEntry }>>>
}

export interface I18nEditorMethods {
  fetchTranslations: () => Promise<void>
  saveAllChanges: () => Promise<void>
  toggleKey: (key: string) => void
  handleValueChange: (key: string, locale: string, value: string, file: string, originalValue: string) => void
  discardChanges: () => void
  isDirty: (key: string, locale: string) => boolean
  getOriginalValue: (key: string, locale: string, currentValue: string) => string
  handleInputChange: (key: string, locale: string, event: Event, file: string, originalValue: string) => void
  handleInputFocus: (key: string, locale: string) => void
  handleInputBlur: () => void
  addNewKey: () => Promise<void>
  markTranslationElements: () => void
  updateElementStates: () => void
  detectPageTranslations: () => void
  openSidebar: () => void
  // Import/Export methods
  exportAsCSV: () => Promise<void>
  exportAsJSON: () => Promise<void>
  handleImportClick: () => void
  handleFileImport: (event: Event) => Promise<void>
}

export function useI18nEditor(options: I18nEditorOptions): {
  state: I18nEditorState
  computed: I18nEditorComputed
  methods: I18nEditorMethods
} {
  const { getApiBase, getI18nLocales, getDefaultLocale, getCurrentLocale, updateLiveTranslation } = options

  // ============================================================================
  // State
  // ============================================================================

  const isOpen = ref(false)
  const searchQuery = ref('')
  const translations = ref<TranslationsResponse | null>(null)
  const loading = ref(false)
  const saving = ref(false)
  const error = ref<string | null>(null)
  const pageOnlyMode = ref(true)
  const highlightedKey = ref<string | null>(null)

  const dirtyChanges = ref<Map<string, DirtyChange>>(new Map())
  const originalValues = ref<Map<string, string>>(new Map())

  const showAddForm = ref(false)
  const newKeyName = ref('')
  const newKeyFile = ref('')
  const newKeyValues = ref<Record<string, string>>({})

  const expandedKeys = ref<Set<string>>(new Set())
  const pageKeys = ref<Set<string>>(new Set())
  const elementMap = ref<Map<string, Set<Element>>>(new Map())
  const focusedField = ref<{ key: string; locale: string } | null>(null)

  // Import/Export state
  const showExportDropdown = ref(false)
  const importing = ref(false)
  const exporting = ref(false)
  const importMessage = ref<{ type: 'success' | 'error'; text: string } | null>(null)

  // ============================================================================
  // Computed
  // ============================================================================

  const hasDirtyChanges = computed(() => dirtyChanges.value.size > 0)
  const dirtyCount = computed(() => dirtyChanges.value.size)
  const totalKeys = computed(() => Object.keys(translations.value?.keys || {}).length)
  const pageKeysCount = computed(() => pageKeys.value.size)

  const filteredKeys = computed(() => {
    if (!translations.value) return {}

    let keys = translations.value.keys

    if (pageOnlyMode.value && pageKeys.value.size > 0) {
      const filtered: Record<string, TranslationEntry> = {}
      for (const key of pageKeys.value) {
        if (keys[key]) filtered[key] = keys[key]
      }
      keys = filtered
    }

    const query = searchQuery.value.toLowerCase().trim()
    if (!query) return keys

    const result: Record<string, TranslationEntry> = {}
    for (const [key, entry] of Object.entries(keys)) {
      if (key.toLowerCase().includes(query)) {
        result[key] = entry
        continue
      }
      for (const locale of translations.value.locales) {
        if (entry[locale]?.toLowerCase().includes(query)) {
          result[key] = entry
          break
        }
      }
    }
    return result
  })

  const keysByFile = computed(() => {
    const grouped: Record<string, Array<{ key: string; entry: TranslationEntry }>> = {}

    for (const [key, entry] of Object.entries(filteredKeys.value)) {
      const file = entry.file || 'unknown'
      if (!grouped[file]) grouped[file] = []
      grouped[file].push({ key, entry })
    }

    for (const file of Object.keys(grouped)) {
      grouped[file]!.sort((a, b) => a.key.localeCompare(b.key))
    }

    return grouped
  })

  // ============================================================================
  // DOM Methods
  // ============================================================================

  function markTranslationElements(): void {
    if (!translations.value || !isOpen.value) return

    document.querySelectorAll('[data-i18n-key]').forEach(el => {
      el.removeAttribute('data-i18n-key')
      el.classList.remove('i18n-editing', 'i18n-edited')
    })
    elementMap.value.clear()

    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          const parent = node.parentElement
          if (!parent) return NodeFilter.FILTER_REJECT
          if (parent.closest('.i18n-live-editor')) return NodeFilter.FILTER_REJECT
          if (parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') return NodeFilter.FILTER_REJECT
          if (node.textContent?.trim()) return NodeFilter.FILTER_ACCEPT
          return NodeFilter.FILTER_REJECT
        }
      }
    )

    const textNodes: { node: Text; parent: Element }[] = []
    let node: Node | null
    while ((node = walker.nextNode())) {
      const parent = (node as Text).parentElement
      if (parent) textNodes.push({ node: node as Text, parent })
    }

    for (const [key, entry] of Object.entries(translations.value.keys)) {
      for (const { node, parent } of textNodes) {
        const text = node.textContent?.trim() || ''
        if (text === key) {
          markElement(key, parent)
          break
        }
      }

      for (const locale of translations.value.locales) {
        const value = entry[locale]
        if (!value || value.length < 3) continue

        for (const { node, parent } of textNodes) {
          const text = node.textContent?.trim() || ''
          if (text === value || (text.length < 200 && text.includes(value))) {
            markElement(key, parent)
            break
          }
        }
      }
    }

    updateElementStates()
  }

  function markElement(key: string, element: Element): void {
    element.setAttribute('data-i18n-key', key)
    if (!elementMap.value.has(key)) {
      elementMap.value.set(key, new Set())
    }
    elementMap.value.get(key)?.add(element)
  }

  function updateElementStates(): void {
    document.querySelectorAll('[data-i18n-key]').forEach(el => {
      const key = el.getAttribute('data-i18n-key')
      if (!key) return

      if (focusedField.value?.key === key) {
        el.classList.add('i18n-editing')
      } else {
        el.classList.remove('i18n-editing')
      }

      const locales = translations.value?.locales || getI18nLocales()
      const isDirtyKey = locales.some(l => dirtyChanges.value.has(`${l}:${key}`))
      if (isDirtyKey) {
        el.classList.add('i18n-edited')
      } else {
        el.classList.remove('i18n-edited')
      }
    })
  }

  function detectPageTranslations(): void {
    if (!translations.value) return

    const pageText = document.body.innerText.toLowerCase()
    const detected = new Set<string>()

    for (const [key, entry] of Object.entries(translations.value.keys)) {
      if (pageText.includes(key.toLowerCase())) {
        detected.add(key)
        continue
      }

      for (const locale of translations.value.locales) {
        const value = entry[locale]
        if (value && value.length > 2 && pageText.includes(value.toLowerCase())) {
          detected.add(key)
          break
        }
      }
    }

    pageKeys.value = detected
  }

  // ============================================================================
  // API Methods
  // ============================================================================

  async function fetchTranslations(): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const defaultLocale = getDefaultLocale()
      const currentLocale = getCurrentLocale()

      const localesToLoad = [defaultLocale]
      if (currentLocale !== defaultLocale) {
        localesToLoad.push(currentLocale)
      }

      const response = await fetch(`${getApiBase()}/translations?locales=${localesToLoad.join(',')}`)
      if (!response.ok) throw new Error('Failed to fetch translations')
      const data = await response.json()

      for (const key of Object.keys(data.keys)) {
        for (const locale of localesToLoad) {
          if (data.keys[key][locale] === undefined) {
            data.keys[key][locale] = ''
          }
        }
      }

      translations.value = { ...data, locales: localesToLoad }

      if (translations.value) {
        for (const locale of translations.value.locales) {
          newKeyValues.value[locale] = ''
        }
        if (translations.value.files.length > 0) {
          newKeyFile.value = translations.value.files[0] ?? ''
        }
      }

      nextTick(() => {
        detectPageTranslations()
        markTranslationElements()
      })
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Unknown error'
    } finally {
      loading.value = false
    }
  }

  async function saveAllChanges(): Promise<void> {
    if (dirtyChanges.value.size === 0) return

    saving.value = true
    error.value = null

    try {
      for (const change of dirtyChanges.value.values()) {
        const response = await fetch(`${getApiBase()}/save`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            key: change.key,
            locale: change.locale,
            value: change.value,
            file: change.file,
          }),
        })

        if (!response.ok) {
          const data = await response.json()
          throw new Error(data.message || 'Failed to save')
        }
      }

      dirtyChanges.value.clear()
      updateElementStates()
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Unknown error'
    } finally {
      saving.value = false
    }
  }

  // ============================================================================
  // Event Handlers
  // ============================================================================

  function toggleKey(key: string): void {
    if (expandedKeys.value.has(key)) {
      expandedKeys.value.delete(key)
    } else {
      expandedKeys.value.add(key)
    }
  }

  function handleValueChange(key: string, locale: string, value: string, file: string, originalValue: string): void {
    const changeKey = `${locale}:${key}`

    if (translations.value?.keys[key]) {
      translations.value.keys[key][locale] = value
    }

    updateLiveTranslation(key, locale, value)

    if (value !== originalValue) {
      dirtyChanges.value.set(changeKey, { locale, key, value, file, originalValue })
    } else {
      dirtyChanges.value.delete(changeKey)
    }
  }

  function discardChanges(): void {
    for (const change of dirtyChanges.value.values()) {
      updateLiveTranslation(change.key, change.locale, change.originalValue)
      if (translations.value?.keys[change.key]) {
        translations.value.keys[change.key][change.locale] = change.originalValue
      }
    }
    dirtyChanges.value.clear()
    updateElementStates()
  }

  function isDirty(key: string, locale: string): boolean {
    return dirtyChanges.value.has(`${locale}:${key}`)
  }

  function getOriginalValue(key: string, locale: string, currentValue: string): string {
    const mapKey = `${locale}:${key}`
    if (!originalValues.value.has(mapKey)) {
      originalValues.value.set(mapKey, currentValue)
    }
    return originalValues.value.get(mapKey) || currentValue
  }

  function handleInputChange(key: string, locale: string, event: Event, file: string, originalValue: string): void {
    const target = event.target as HTMLInputElement
    handleValueChange(key, locale, target.value, file, originalValue)
  }

  function handleInputFocus(key: string, locale: string): void {
    focusedField.value = { key, locale }
    updateElementStates()
  }

  function handleInputBlur(): void {
    focusedField.value = null
    updateElementStates()
  }

  async function addNewKey(): Promise<void> {
    if (!newKeyName.value.trim() || !newKeyFile.value) {
      error.value = 'Key name and file are required'
      return
    }

    if (translations.value?.keys[newKeyName.value]) {
      error.value = 'Key already exists'
      return
    }

    if (translations.value) {
      const newEntry: TranslationEntry = { file: newKeyFile.value }

      for (const locale of translations.value.locales) {
        const value = newKeyValues.value[locale] || ''
        newEntry[locale] = value

        dirtyChanges.value.set(`${locale}:${newKeyName.value}`, {
          locale,
          key: newKeyName.value,
          value,
          file: newKeyFile.value,
          originalValue: '',
        })

        updateLiveTranslation(newKeyName.value, locale, value)
      }

      translations.value.keys[newKeyName.value] = newEntry
    }

    newKeyName.value = ''
    for (const locale of translations.value?.locales || []) {
      newKeyValues.value[locale] = ''
    }
    showAddForm.value = false
  }

  function openSidebar(): void {
    isOpen.value = true
    if (!translations.value) {
      fetchTranslations()
    } else {
      detectPageTranslations()
      nextTick(() => markTranslationElements())
    }
  }

  // ============================================================================
  // Import/Export Functions
  // ============================================================================

  function downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  async function exportAsCSV(): Promise<void> {
    showExportDropdown.value = false
    exporting.value = true
    error.value = null

    try {
      const response = await fetch(`${getApiBase()}/translations?locales=all`)
      if (!response.ok) throw new Error('Failed to fetch translations')
      const data: TranslationsResponse = await response.json()

      const locales = data.locales
      const headers = ['key', 'file', ...locales]
      const rows: string[][] = [headers]

      for (const [key, entry] of Object.entries(data.keys)) {
        const row = [key, entry.file || '']
        for (const locale of locales) {
          const value = entry[locale] || ''
          // Escape values with commas, quotes, or newlines
          if (value.includes(',') || value.includes('"') || value.includes('\n')) {
            row.push(`"${value.replace(/"/g, '""')}"`)
          } else {
            row.push(value)
          }
        }
        rows.push(row)
      }

      const csv = rows.map(row => row.join(',')).join('\n')
      downloadFile(csv, 'translations.csv', 'text/csv')
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Export failed'
    } finally {
      exporting.value = false
    }
  }

  async function exportAsJSON(): Promise<void> {
    showExportDropdown.value = false
    exporting.value = true
    error.value = null

    try {
      const response = await fetch(`${getApiBase()}/translations?locales=all`)
      if (!response.ok) throw new Error('Failed to fetch translations')
      const data: TranslationsResponse = await response.json()

      const output = {
        locales: data.locales,
        keys: data.keys,
      }

      const json = JSON.stringify(output, null, 2)
      downloadFile(json, 'translations.json', 'application/json')
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Export failed'
    } finally {
      exporting.value = false
    }
  }

  function handleImportClick(): void {
    const input = document.getElementById('i18n-import-input') as HTMLInputElement
    input?.click()
  }

  function parseCSV(content: string): Record<string, TranslationEntry> {
    const lines = content.split('\n').filter(line => line.trim())
    if (lines.length < 2) return {}

    const headerLine = lines[0]!
    const headers: string[] = []
    let inQuote = false
    let current = ''

    // Parse header row
    for (let i = 0; i < headerLine.length; i++) {
      const char = headerLine[i]
      if (char === '"') {
        inQuote = !inQuote
      } else if (char === ',' && !inQuote) {
        headers.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    headers.push(current.trim())

    // Find key, file, and locale columns
    const keyIndex = headers.indexOf('key')
    const fileIndex = headers.indexOf('file')
    if (keyIndex === -1) throw new Error('CSV must have a "key" column')

    const localeColumns: { locale: string; index: number }[] = []
    for (let i = 0; i < headers.length; i++) {
      if (i !== keyIndex && i !== fileIndex && headers[i]) {
        localeColumns.push({ locale: headers[i]!, index: i })
      }
    }

    const result: Record<string, TranslationEntry> = {}

    // Parse data rows
    for (let lineNum = 1; lineNum < lines.length; lineNum++) {
      const line = lines[lineNum]!
      const values: string[] = []
      inQuote = false
      current = ''

      for (let i = 0; i < line.length; i++) {
        const char = line[i]
        if (char === '"') {
          if (inQuote && line[i + 1] === '"') {
            current += '"'
            i++
          } else {
            inQuote = !inQuote
          }
        } else if (char === ',' && !inQuote) {
          values.push(current)
          current = ''
        } else {
          current += char
        }
      }
      values.push(current)

      const key = values[keyIndex]?.trim()
      if (!key) continue

      const entry: TranslationEntry = {
        file: fileIndex !== -1 ? (values[fileIndex]?.trim() || '') : '',
      }

      for (const { locale, index } of localeColumns) {
        const value = values[index]
        if (value !== undefined) {
          entry[locale] = value
        }
      }

      result[key] = entry
    }

    return result
  }

  function parseJSON(content: string): Record<string, TranslationEntry> {
    const data = JSON.parse(content)

    if (data.keys && typeof data.keys === 'object') {
      // Standard format: { locales: [...], keys: { ... } }
      return data.keys as Record<string, TranslationEntry>
    }

    throw new Error('Invalid JSON format. Expected { locales: [...], keys: { ... } }')
  }

  function mergeImportedTranslations(imported: Record<string, TranslationEntry>): void {
    if (!translations.value) return

    let changesCount = 0
    let newKeysCount = 0

    for (const [key, entry] of Object.entries(imported)) {
      const existingEntry = translations.value.keys[key]

      if (!existingEntry) {
        // New key - add it to translations
        translations.value.keys[key] = entry
        newKeysCount++

        // Mark all locales as dirty for new key
        for (const locale of translations.value.locales) {
          if (entry[locale] !== undefined) {
            const changeKey = `${locale}:${key}`
            dirtyChanges.value.set(changeKey, {
              locale,
              key,
              value: entry[locale] as string,
              file: entry.file || translations.value.files[0] || 'common.json',
              originalValue: '',
            })
            updateLiveTranslation(key, locale, entry[locale] as string)
          }
        }
      } else {
        // Existing key - check for changes in each locale
        for (const locale of translations.value.locales) {
          const importedValue = entry[locale]
          const currentValue = existingEntry[locale] || ''

          if (importedValue !== undefined && importedValue !== currentValue) {
            changesCount++

            // Update the translations data
            translations.value.keys[key]![locale] = importedValue as string

            // Store original value if not already stored
            const mapKey = `${locale}:${key}`
            if (!originalValues.value.has(mapKey)) {
              originalValues.value.set(mapKey, currentValue)
            }

            // Mark as dirty
            dirtyChanges.value.set(mapKey, {
              locale,
              key,
              value: importedValue as string,
              file: existingEntry.file || '',
              originalValue: originalValues.value.get(mapKey) || currentValue,
            })

            // Update live translation
            updateLiveTranslation(key, locale, importedValue as string)
          }
        }
      }
    }

    updateElementStates()

    const parts: string[] = []
    if (changesCount > 0) parts.push(`${changesCount} change${changesCount > 1 ? 's' : ''}`)
    if (newKeysCount > 0) parts.push(`${newKeysCount} new key${newKeysCount > 1 ? 's' : ''}`)

    if (parts.length > 0) {
      importMessage.value = { type: 'success', text: `Imported ${parts.join(' and ')}. Click "Save All" to persist.` }
    } else {
      importMessage.value = { type: 'success', text: 'No changes detected in import.' }
    }

    setTimeout(() => { importMessage.value = null }, 5000)
  }

  async function handleFileImport(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return

    importing.value = true
    error.value = null
    importMessage.value = null

    try {
      const content = await file.text()
      const ext = file.name.split('.').pop()?.toLowerCase()

      let imported: Record<string, TranslationEntry>

      if (ext === 'csv') {
        imported = parseCSV(content)
      } else if (ext === 'json') {
        imported = parseJSON(content)
      } else {
        throw new Error('Unsupported file format. Please use .csv or .json')
      }

      mergeImportedTranslations(imported)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Import failed'
    } finally {
      importing.value = false
      input.value = '' // Reset input so the same file can be selected again
    }
  }

  // ============================================================================
  // Watchers
  // ============================================================================

  watch(dirtyChanges, () => updateElementStates(), { deep: true })

  watch(showExportDropdown, (show) => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement
      if (!target.closest('.i18n-live-editor__dropdown')) {
        showExportDropdown.value = false
      }
    }

    if (show) {
      document.addEventListener('click', handleClickOutside)
    } else {
      document.removeEventListener('click', handleClickOutside)
    }
  })

  return {
    state: {
      isOpen,
      searchQuery,
      translations,
      loading,
      saving,
      error,
      pageOnlyMode,
      highlightedKey,
      dirtyChanges,
      originalValues,
      showAddForm,
      newKeyName,
      newKeyFile,
      newKeyValues,
      expandedKeys,
      pageKeys,
      elementMap,
      focusedField,
      showExportDropdown,
      importing,
      exporting,
      importMessage,
    },
    computed: {
      hasDirtyChanges,
      dirtyCount,
      totalKeys,
      pageKeysCount,
      filteredKeys,
      keysByFile,
    },
    methods: {
      fetchTranslations,
      saveAllChanges,
      toggleKey,
      handleValueChange,
      discardChanges,
      isDirty,
      getOriginalValue,
      handleInputChange,
      handleInputFocus,
      handleInputBlur,
      addNewKey,
      markTranslationElements,
      updateElementStates,
      detectPageTranslations,
      openSidebar,
      exportAsCSV,
      exportAsJSON,
      handleImportClick,
      handleFileImport,
    },
  }
}
