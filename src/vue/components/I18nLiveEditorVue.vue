<script setup lang="ts">
/**
 * i18n Live Editor - Vue Version
 *
 * A visual translation editor for Vue 3 applications using vue-i18n.
 * This version works without Nuxt dependencies.
 */

import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import type { TranslationEntry, TranslationsResponse, DirtyChange } from '../../shared/types'

// ============================================================================
// Props
// ============================================================================

const props = withDefaults(defineProps<{
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  sidebarWidth?: number
  shortcut?: string
  showToggle?: boolean
  apiBase?: string
  i18n?: any
}>(), {
  position: 'bottom-right',
  sidebarWidth: 420,
  shortcut: 'ctrl+shift+i',
  showToggle: true,
  apiBase: '/_i18n-live-editor',
})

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

// MutationObserver for tracking DOM changes
let mutationObserver: MutationObserver | null = null
let markDebounceTimer: ReturnType<typeof setTimeout> | null = null

// ============================================================================
// i18n Helpers
// ============================================================================

function getI18nLocales(): string[] {
  try {
    const i18n = props.i18n
    if (i18n?.availableLocales) {
      return i18n.availableLocales
    }
    if (i18n?.locales?.value) {
      return i18n.locales.value.map((l: any) => typeof l === 'string' ? l : l.code)
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Could not get locales:', e)
  }
  return ['en']
}

function getDefaultLocale(): string {
  try {
    const i18n = props.i18n
    if (i18n?.fallbackLocale?.value) return i18n.fallbackLocale.value
    if (i18n?.fallbackLocale) return typeof i18n.fallbackLocale === 'string' ? i18n.fallbackLocale : 'en'
  } catch (e) {
    console.warn('[i18n-live-editor] Could not get default locale:', e)
  }
  return 'en'
}

function getCurrentLocale(): string {
  try {
    const i18n = props.i18n
    if (i18n?.locale?.value) return i18n.locale.value
    if (i18n?.locale) return typeof i18n.locale === 'string' ? i18n.locale : 'en'
  } catch (e) {
    console.warn('[i18n-live-editor] Could not get current locale:', e)
  }
  return 'en'
}

function updateLiveTranslation(key: string, locale: string, value: string): void {
  try {
    const i18n = props.i18n
    if (i18n && typeof i18n.setLocaleMessage === 'function') {
      const messages = i18n.getLocaleMessage(locale) as Record<string, unknown>
      const parts = key.split('.')
      let current: Record<string, unknown> = { ...messages }

      // Need to clone the path to trigger reactivity
      const root = current
      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i]
        if (part) {
          if (!(part in current) || typeof current[part] !== 'object') {
            current[part] = {}
          } else {
            current[part] = { ...(current[part] as object) }
          }
          current = current[part] as Record<string, unknown>
        }
      }

      const lastPart = parts[parts.length - 1]
      if (lastPart) {
        current[lastPart] = value
      }

      i18n.setLocaleMessage(locale, root)
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Could not update live translation:', e)
  }
}

// ============================================================================
// DOM Scanning & Highlighting
// ============================================================================

function injectHighlightStyles(): void {
  // Use a separate ID for fallback highlight styles (in case plugin wasn't used)
  if (document.getElementById('i18n-live-editor-highlight-styles')) return
  // Also skip if main styles already include highlights
  if (document.getElementById('i18n-live-editor-styles')) return

  const style = document.createElement('style')
  style.id = 'i18n-live-editor-highlight-styles'
  style.textContent = `
    .i18n-live-editor-open [data-i18n-key] {
      cursor: pointer !important;
      transition: outline 0.15s ease, background 0.15s ease !important;
    }
    .i18n-live-editor-open [data-i18n-key]:hover {
      outline: 2px dashed rgba(59, 130, 246, 0.5) !important;
      outline-offset: 2px !important;
      background: rgba(59, 130, 246, 0.05) !important;
    }
    [data-i18n-key].i18n-editing {
      outline: 2px solid rgba(59, 130, 246, 0.8) !important;
      outline-offset: 2px !important;
      background: rgba(59, 130, 246, 0.1) !important;
    }
    [data-i18n-key].i18n-edited {
      outline: 2px solid rgba(245, 158, 11, 0.6) !important;
      outline-offset: 2px !important;
      background: rgba(245, 158, 11, 0.08) !important;
    }
    [data-i18n-key].i18n-editing.i18n-edited {
      outline: 2px solid rgba(34, 197, 94, 0.8) !important;
      background: rgba(34, 197, 94, 0.1) !important;
    }
  `
  document.head.appendChild(style)
}

function removeHighlightStyles(): void {
  document.getElementById('i18n-live-editor-highlight-styles')?.remove()
}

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

function debouncedMarkTranslations(): void {
  if (markDebounceTimer) {
    clearTimeout(markDebounceTimer)
  }
  markDebounceTimer = setTimeout(() => {
    markTranslationElements()
  }, 100)
}

function setupMutationObserver(): void {
  if (mutationObserver) return

  mutationObserver = new MutationObserver((mutations) => {
    if (!isOpen.value || !translations.value) return

    // Check if any mutations are outside our editor
    const hasRelevantChanges = mutations.some(mutation => {
      const target = mutation.target as Element
      if (target.closest?.('.i18n-live-editor')) return false

      // Check for added/removed nodes or text content changes
      if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
        return true
      }
      if (mutation.type === 'characterData') {
        return true
      }
      return false
    })

    if (hasRelevantChanges) {
      debouncedMarkTranslations()
    }
  })

  mutationObserver.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
  })
}

function disconnectMutationObserver(): void {
  if (mutationObserver) {
    mutationObserver.disconnect()
    mutationObserver = null
  }
  if (markDebounceTimer) {
    clearTimeout(markDebounceTimer)
    markDebounceTimer = null
  }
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

    const response = await fetch(`${props.apiBase}/translations?locales=${localesToLoad.join(',')}`)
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
      const response = await fetch(`${props.apiBase}/save`, {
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

function handlePageClick(event: MouseEvent): void {
  if (!isOpen.value || !translations.value) return

  const target = event.target as HTMLElement
  if (target.closest('.i18n-live-editor')) return

  const markedElement = target.closest('[data-i18n-key]') as HTMLElement | null
  let foundKey: string | null = markedElement?.getAttribute('data-i18n-key') || null

  const clickedText = target.innerText?.trim()

  if (!foundKey) {
    // Only match unmarked elements if they have a direct/exact text match
    // Skip if no text or if text is too long (likely a container with nested content)
    if (!clickedText || clickedText.length < 2 || clickedText.length > 500) return

    const normalizedClickedText = clickedText.replace(/\s+/g, ' ').trim()

    // Only do exact matching - no substring matching to avoid false positives
    for (const [key, entry] of Object.entries(translations.value.keys)) {
      if (key === normalizedClickedText) {
        foundKey = key
        break
      }

      for (const locale of translations.value.locales) {
        const value = entry[locale]
        if (!value) continue

        const normalizedValue = value.replace(/\s+/g, ' ').trim()

        // Exact match only
        if (normalizedValue === normalizedClickedText) {
          foundKey = key
          break
        }
      }
      if (foundKey) break
    }
  }

  if (foundKey) {
    event.stopPropagation()
    event.preventDefault()

    highlightedKey.value = foundKey
    expandedKeys.value.add(foundKey)
    searchQuery.value = ''

    if (pageOnlyMode.value && !pageKeys.value.has(foundKey)) {
      pageOnlyMode.value = false
    }

    const currentLocale = getCurrentLocale()
    nextTick(() => {
      const el = document.querySelector(`[data-key="${foundKey}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })

      setTimeout(() => {
        const input = document.querySelector(
          `[data-key="${foundKey}"] input[data-locale="${currentLocale}"]`
        ) as HTMLInputElement
        input?.focus()
      }, 100)
    })

    setTimeout(() => { highlightedKey.value = null }, 2000)
  }
  // Don't interfere with clicks that didn't match a translation
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
    return
  }

  const shortcutParts = props.shortcut.toLowerCase().split('+')
  const needsCtrl = shortcutParts.includes('ctrl')
  const needsMeta = shortcutParts.includes('meta')
  const needsShift = shortcutParts.includes('shift')
  const needsAlt = shortcutParts.includes('alt')
  const key = shortcutParts.find(p => !['ctrl', 'meta', 'shift', 'alt'].includes(p))

  if (
    key &&
    event.key.toLowerCase() === key &&
    event.ctrlKey === needsCtrl &&
    event.metaKey === needsMeta &&
    event.shiftKey === needsShift &&
    event.altKey === needsAlt
  ) {
    event.preventDefault()
    isOpen.value ? (isOpen.value = false) : openSidebar()
  }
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
// Lifecycle
// ============================================================================

onMounted(() => {
  document.addEventListener('click', handlePageClick, true)
  document.addEventListener('keydown', handleKeydown)
  injectHighlightStyles()
  setupMutationObserver()
})

onUnmounted(() => {
  document.removeEventListener('click', handlePageClick, true)
  document.removeEventListener('keydown', handleKeydown)
  removeHighlightStyles()
  disconnectMutationObserver()
  document.body.classList.remove('i18n-live-editor-open')
  document.querySelectorAll('[data-i18n-key]').forEach(el => {
    el.removeAttribute('data-i18n-key')
    el.classList.remove('i18n-editing', 'i18n-edited')
  })
})

watch(isOpen, (open) => {
  if (open) {
    document.body.classList.add('i18n-live-editor-open')
    if (translations.value) {
      detectPageTranslations()
      nextTick(() => markTranslationElements())
    }
  } else {
    document.body.classList.remove('i18n-live-editor-open')
  }
})

watch(dirtyChanges, () => updateElementStates(), { deep: true })
</script>

<template>
  <div class="i18n-live-editor">
    <!-- Toggle button -->
    <button
      v-if="showToggle"
      class="i18n-live-editor__toggle"
      :class="{
        'i18n-live-editor__toggle--open': isOpen,
        'i18n-live-editor__toggle--dirty': hasDirtyChanges,
        [`i18n-live-editor__toggle--${position}`]: true,
      }"
      @click="isOpen ? (isOpen = false) : openSidebar()"
      title="Toggle i18n Live Editor"
    >
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <span v-if="hasDirtyChanges" class="i18n-live-editor__badge">{{ dirtyCount }}</span>
    </button>

    <!-- Hint -->
    <div v-if="isOpen" class="i18n-live-editor__hint" :class="[`i18n-live-editor__hint--${position}`]">
      <div>Click on text to edit (Esc to close)</div>
      <div class="i18n-live-editor__legend">
        <span><span class="i18n-live-editor__dot i18n-live-editor__dot--blue"></span>Editing</span>
        <span><span class="i18n-live-editor__dot i18n-live-editor__dot--orange"></span>Changed</span>
        <span><span class="i18n-live-editor__dot i18n-live-editor__dot--red"></span>Missing</span>
      </div>
    </div>

    <!-- Sidebar -->
    <div
      class="i18n-live-editor__sidebar"
      :class="{ 'i18n-live-editor__sidebar--open': isOpen }"
      :style="{ width: `${sidebarWidth}px` }"
    >
      <div class="i18n-live-editor__header">
        <h2>i18n Live Editor</h2>
        <button class="i18n-live-editor__close" @click="isOpen = false">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 6L6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <div v-if="hasDirtyChanges" class="i18n-live-editor__save-bar">
        <span>{{ dirtyCount }} unsaved change{{ dirtyCount > 1 ? 's' : '' }}</span>
        <div class="i18n-live-editor__save-actions">
          <button class="i18n-live-editor__btn i18n-live-editor__btn--ghost" @click="discardChanges" :disabled="saving">Discard</button>
          <button class="i18n-live-editor__btn i18n-live-editor__btn--primary" @click="saveAllChanges" :disabled="saving">{{ saving ? 'Saving...' : 'Save All' }}</button>
        </div>
      </div>

      <div class="i18n-live-editor__mode-toggle">
        <button :class="{ active: pageOnlyMode }" @click="pageOnlyMode = true">This Page ({{ pageKeysCount }})</button>
        <button :class="{ active: !pageOnlyMode }" @click="pageOnlyMode = false">All ({{ totalKeys }})</button>
      </div>

      <div class="i18n-live-editor__search">
        <input v-model="searchQuery" type="text" placeholder="Search keys or values..." />
      </div>

      <div class="i18n-live-editor__actions">
        <button class="i18n-live-editor__btn i18n-live-editor__btn--primary" @click="showAddForm = !showAddForm">{{ showAddForm ? 'Cancel' : '+ Add New Key' }}</button>
        <button class="i18n-live-editor__btn" @click="fetchTranslations" :disabled="loading">Refresh</button>
      </div>

      <div v-if="showAddForm" class="i18n-live-editor__form">
        <div class="i18n-live-editor__form-group">
          <label>Key name:</label>
          <input v-model="newKeyName" type="text" placeholder="e.g., buttons.submit" />
        </div>
        <div class="i18n-live-editor__form-group">
          <label>File:</label>
          <select v-model="newKeyFile">
            <option v-for="file in translations?.files" :key="file" :value="file">{{ file }}</option>
          </select>
        </div>
        <div v-for="locale in translations?.locales" :key="locale" class="i18n-live-editor__form-group">
          <label>{{ locale }}:</label>
          <input v-model="newKeyValues[locale]" type="text" :placeholder="`Value for ${locale}`" />
        </div>
        <button class="i18n-live-editor__btn i18n-live-editor__btn--primary i18n-live-editor__btn--full" @click="addNewKey">Add Key</button>
      </div>

      <div v-if="error" class="i18n-live-editor__error">
        {{ error }}
        <button @click="error = null">Dismiss</button>
      </div>

      <div v-if="loading" class="i18n-live-editor__loading">Loading translations...</div>

      <div v-else class="i18n-live-editor__content">
        <div v-for="(items, file) in keysByFile" :key="file" class="i18n-live-editor__file-group">
          <div class="i18n-live-editor__file-header">{{ file }}</div>

          <div
            v-for="{ key, entry } in items"
            :key="key"
            :data-key="key"
            class="i18n-live-editor__key"
            :class="{ 'i18n-live-editor__key--highlighted': highlightedKey === key }"
          >
            <div class="i18n-live-editor__key-header" @click="toggleKey(key)">
              <span class="i18n-live-editor__key-arrow">{{ expandedKeys.has(key) ? '▼' : '▶' }}</span>
              <span class="i18n-live-editor__key-name">{{ key }}</span>
              <span v-if="translations?.locales.some(l => !entry[l] && !isDirty(key, l))" class="i18n-live-editor__missing-badge" title="Missing translations">!</span>
              <span v-if="translations?.locales.some(l => isDirty(key, l))" class="i18n-live-editor__dirty-dot" />
            </div>

            <div v-if="expandedKeys.has(key)" class="i18n-live-editor__key-values">
              <div v-for="locale in translations?.locales" :key="locale" class="i18n-live-editor__locale-row">
                <span class="i18n-live-editor__locale-label" :class="{ 'i18n-live-editor__locale-label--dirty': isDirty(key, locale), 'i18n-live-editor__locale-label--missing': !entry[locale] && !isDirty(key, locale) }">{{ locale }}:</span>
                <input
                  :value="entry[locale] || ''"
                  type="text"
                  class="i18n-live-editor__value-input"
                  :class="{ 'i18n-live-editor__value-input--dirty': isDirty(key, locale), 'i18n-live-editor__value-input--missing': !entry[locale] && !isDirty(key, locale) }"
                  :data-locale="locale"
                  :placeholder="!entry[locale] ? 'Missing - click to add' : ''"
                  @input="handleInputChange(key, locale, $event, entry.file, getOriginalValue(key, locale, entry[locale] || ''))"
                  @focus="handleInputFocus(key, locale)"
                  @blur="handleInputBlur"
                />
              </div>
            </div>
          </div>
        </div>

        <div v-if="Object.keys(filteredKeys).length === 0 && !loading" class="i18n-live-editor__empty">
          {{ searchQuery ? 'No keys match your search' : pageOnlyMode ? 'No translations detected on this page' : 'No translations found' }}
        </div>
      </div>
    </div>
  </div>
</template>

