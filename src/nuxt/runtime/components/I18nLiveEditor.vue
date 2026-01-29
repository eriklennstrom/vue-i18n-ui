<script setup lang="ts">
/**
 * i18n Live Editor - Nuxt Version
 *
 * A visual translation editor for Nuxt applications using @nuxtjs/i18n.
 */

import { onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useNuxtApp, useRuntimeConfig } from '#app'
import { useI18nEditor } from '../../../shared/composables/useI18nEditor'

// ============================================================================
// Props & Config
// ============================================================================

const props = withDefaults(defineProps<{
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'
  sidebarWidth?: number
  shortcut?: string
  showToggle?: boolean
}>(), {
  position: 'bottom-right',
  sidebarWidth: 420,
  shortcut: 'ctrl+shift+i',
  showToggle: true,
})

const config = useRuntimeConfig().public.i18nLiveEditor
const nuxtApp = useNuxtApp()

// ============================================================================
// i18n Helpers
// ============================================================================

function getI18nLocales(): string[] {
  try {
    const i18n = nuxtApp.$i18n as any
    if (i18n?.locales?.value) {
      return i18n.locales.value.map((l: { code: string } | string) =>
        typeof l === 'string' ? l : l.code
      )
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Could not get locales from i18n:', e)
  }
  return config.locales?.map((l: { code: string }) => l.code) || ['en', 'fr']
}

function getDefaultLocale(): string {
  try {
    const i18n = nuxtApp.$i18n as any
    if (i18n?.defaultLocale) {
      return typeof i18n.defaultLocale === 'string'
        ? i18n.defaultLocale
        : i18n.defaultLocale.value
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Could not get default locale:', e)
  }
  return config.defaultLocale || 'en'
}

function getCurrentLocale(): string {
  try {
    const i18n = nuxtApp.$i18n as any
    if (i18n?.locale?.value) {
      return i18n.locale.value
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Could not get current locale:', e)
  }
  return 'en'
}

function updateLiveTranslation(key: string, locale: string, value: string): void {
  try {
    const i18n = nuxtApp.$i18n as any
    if (i18n && typeof i18n.setLocaleMessage === 'function') {
      const messages = i18n.getLocaleMessage(locale) as Record<string, unknown>
      const parts = key.split('.')
      let current: Record<string, unknown> = messages

      for (let i = 0; i < parts.length - 1; i++) {
        const part = parts[i]
        if (part && (!(part in current) || typeof current[part] !== 'object')) {
          current[part] = {}
        }
        if (part) {
          current = current[part] as Record<string, unknown>
        }
      }

      const lastPart = parts[parts.length - 1]
      if (lastPart) {
        current[lastPart] = value
      }

      i18n.setLocaleMessage(locale, messages)
    }
  } catch (e) {
    console.warn('[i18n-live-editor] Could not update live translation:', e)
  }
}

// ============================================================================
// Use Shared Composable
// ============================================================================

const { state, computed: computedProps, methods } = useI18nEditor({
  getApiBase: () => '/api/_i18n-live-editor',
  getI18nLocales,
  getDefaultLocale,
  getCurrentLocale,
  updateLiveTranslation,
})

// Destructure for template access
const {
  isOpen, searchQuery, translations, loading, saving, error,
  pageOnlyMode, highlightedKey, showAddForm, newKeyName, newKeyFile,
  newKeyValues, expandedKeys, showExportDropdown, importing, exporting, importMessage,
} = state

const { hasDirtyChanges, dirtyCount, totalKeys, pageKeysCount, filteredKeys, keysByFile } = computedProps

const {
  fetchTranslations, saveAllChanges, toggleKey, discardChanges, isDirty,
  getOriginalValue, handleInputChange, handleInputFocus, handleInputBlur,
  addNewKey, markTranslationElements, detectPageTranslations, openSidebar,
  exportAsCSV, exportAsJSON, handleImportClick, handleFileImport,
} = methods

// ============================================================================
// DOM Scanning & Highlighting
// ============================================================================

function injectHighlightStyles(): void {
  if (document.getElementById('i18n-live-editor-styles')) return

  const style = document.createElement('style')
  style.id = 'i18n-live-editor-styles'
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
  const style = document.getElementById('i18n-live-editor-styles')
  if (style) style.remove()
}

// ============================================================================
// Event Handlers
// ============================================================================

function handlePageClick(event: MouseEvent): void {
  if (!isOpen.value || !translations.value) return

  const target = event.target as HTMLElement
  if (target.closest('.i18n-live-editor')) return

  const markedElement = target.closest('[data-i18n-key]') as HTMLElement | null
  let foundKey: string | null = markedElement?.getAttribute('data-i18n-key') || null

  const clickedText = target.innerText?.trim()

  // If not found via data attribute, search by text content
  if (!foundKey) {
    if (!clickedText || clickedText.length < 2) return

    let bestMatchLength = 0
    const normalizedClickedText = clickedText.replace(/\s+/g, ' ').trim()

    for (const [key, entry] of Object.entries(translations.value.keys)) {
      // Check if clicked text IS the key name (i18n shows key when translation missing)
      if (key === normalizedClickedText) {
        foundKey = key
        bestMatchLength = Infinity
        break
      }

      // Then check translation values
      for (const locale of translations.value.locales) {
        const value = entry[locale]
        if (!value) continue

        const normalizedValue = value.replace(/\s+/g, ' ').trim()

        if (normalizedValue === normalizedClickedText) {
          foundKey = key
          bestMatchLength = Infinity
          break
        }

        if (normalizedClickedText.includes(normalizedValue) && normalizedValue.length > bestMatchLength) {
          foundKey = key
          bestMatchLength = normalizedValue.length
        }
      }
      if (bestMatchLength === Infinity) break
    }
  }

  if (foundKey) {
    event.stopPropagation()
    event.preventDefault()

    highlightedKey.value = foundKey
    expandedKeys.value.add(foundKey)
    searchQuery.value = ''

    if (pageOnlyMode.value && !state.pageKeys.value.has(foundKey)) {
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

    setTimeout(() => {
      highlightedKey.value = null
    }, 2000)
  } else if (markedElement || target.closest('a, button')) {
    event.stopPropagation()
    event.preventDefault()
  }
}

function handleKeydown(event: KeyboardEvent): void {
  // Close on Escape
  if (event.key === 'Escape' && isOpen.value) {
    isOpen.value = false
    return
  }

  // Toggle with shortcut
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

// ============================================================================
// Lifecycle
// ============================================================================

onMounted(() => {
  document.addEventListener('click', handlePageClick, true)
  document.addEventListener('keydown', handleKeydown)
  injectHighlightStyles()
})

onUnmounted(() => {
  document.removeEventListener('click', handlePageClick, true)
  document.removeEventListener('keydown', handleKeydown)
  removeHighlightStyles()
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
</script>

<template>
  <div class="i18n-live-editor">
    <!-- Floating toggle button -->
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

    <!-- Hint overlay -->
    <div v-if="isOpen" class="i18n-live-editor__hint" :class="[`i18n-live-editor__hint--${position}`]">
      <div>Click on text to edit (Esc to close)</div>
      <div class="i18n-live-editor__legend">
        <span><span class="i18n-live-editor__dot i18n-live-editor__dot--blue"></span>Editing</span>
        <span><span class="i18n-live-editor__dot i18n-live-editor__dot--orange"></span>Changed</span>
        <span><span class="i18n-live-editor__dot i18n-live-editor__dot--red"></span>Missing</span>
      </div>
    </div>

    <!-- Sidebar panel -->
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

      <!-- Save bar -->
      <div v-if="hasDirtyChanges" class="i18n-live-editor__save-bar">
        <span>{{ dirtyCount }} unsaved change{{ dirtyCount > 1 ? 's' : '' }}</span>
        <div class="i18n-live-editor__save-actions">
          <button class="i18n-live-editor__btn i18n-live-editor__btn--ghost" @click="discardChanges" :disabled="saving">
            Discard
          </button>
          <button class="i18n-live-editor__btn i18n-live-editor__btn--primary" @click="saveAllChanges" :disabled="saving">
            {{ saving ? 'Saving...' : 'Save All' }}
          </button>
        </div>
      </div>

      <!-- Mode toggle -->
      <div class="i18n-live-editor__mode-toggle">
        <button :class="{ active: pageOnlyMode }" @click="pageOnlyMode = true">
          This Page ({{ pageKeysCount }})
        </button>
        <button :class="{ active: !pageOnlyMode }" @click="pageOnlyMode = false">
          All ({{ totalKeys }})
        </button>
      </div>

      <!-- Search -->
      <div class="i18n-live-editor__search">
        <input
          v-model="searchQuery"
          type="text"
          placeholder="Search keys or values..."
        />
      </div>

      <!-- Actions -->
      <div class="i18n-live-editor__actions">
        <button class="i18n-live-editor__btn i18n-live-editor__btn--primary" @click="showAddForm = !showAddForm">
          {{ showAddForm ? 'Cancel' : '+ Add New Key' }}
        </button>
        <button class="i18n-live-editor__btn" @click="fetchTranslations" :disabled="loading">
          Refresh
        </button>
      </div>

      <!-- Import/Export Actions -->
      <div class="i18n-live-editor__actions i18n-live-editor__import-export">
        <div class="i18n-live-editor__dropdown">
          <button
            class="i18n-live-editor__btn"
            @click="showExportDropdown = !showExportDropdown"
            :disabled="exporting"
          >
            {{ exporting ? 'Exporting...' : 'Export' }}
            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M6 9l6 6 6-6"/>
            </svg>
          </button>
          <div v-if="showExportDropdown" class="i18n-live-editor__dropdown-menu">
            <button @click="exportAsCSV">Export as CSV</button>
            <button @click="exportAsJSON">Export as JSON</button>
          </div>
        </div>
        <button class="i18n-live-editor__btn" @click="handleImportClick" :disabled="importing">
          {{ importing ? 'Importing...' : 'Import' }}
        </button>
        <input
          id="i18n-import-input"
          type="file"
          accept=".csv,.json"
          style="display: none"
          @change="handleFileImport"
        />
      </div>

      <!-- Import Message -->
      <div v-if="importMessage" class="i18n-live-editor__import-message" :class="`i18n-live-editor__import-message--${importMessage.type}`">
        {{ importMessage.text }}
        <button @click="importMessage = null">Dismiss</button>
      </div>

      <!-- Add new key form -->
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
        <button class="i18n-live-editor__btn i18n-live-editor__btn--primary i18n-live-editor__btn--full" @click="addNewKey">
          Add Key
        </button>
      </div>

      <!-- Error -->
      <div v-if="error" class="i18n-live-editor__error">
        {{ error }}
        <button @click="error = null">Dismiss</button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="i18n-live-editor__loading">Loading translations...</div>

      <!-- Translations list -->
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
              <span
                v-if="translations?.locales.some(l => !entry[l] && !isDirty(key, l))"
                class="i18n-live-editor__missing-badge"
                title="Missing translations"
              >!</span>
              <span v-if="translations?.locales.some(l => isDirty(key, l))" class="i18n-live-editor__dirty-dot" />
            </div>

            <div v-if="expandedKeys.has(key)" class="i18n-live-editor__key-values">
              <div v-for="locale in translations?.locales" :key="locale" class="i18n-live-editor__locale-row">
                <span
                  class="i18n-live-editor__locale-label"
                  :class="{
                    'i18n-live-editor__locale-label--dirty': isDirty(key, locale),
                    'i18n-live-editor__locale-label--missing': !entry[locale] && !isDirty(key, locale)
                  }"
                >{{ locale }}:</span>
                <input
                  :value="entry[locale] || ''"
                  type="text"
                  class="i18n-live-editor__value-input"
                  :class="{
                    'i18n-live-editor__value-input--dirty': isDirty(key, locale),
                    'i18n-live-editor__value-input--missing': !entry[locale] && !isDirty(key, locale)
                  }"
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

<style scoped>
/* Base */
.i18n-live-editor {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  font-size: 14px;
  line-height: 1.5;
}

/* Toggle button */
.i18n-live-editor__toggle {
  position: fixed;
  z-index: 99998;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #3b82f6;
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s, background 0.2s;
}

.i18n-live-editor__toggle--bottom-right { bottom: 20px; right: 20px; }
.i18n-live-editor__toggle--bottom-left { bottom: 20px; left: 20px; }
.i18n-live-editor__toggle--top-right { top: 20px; right: 20px; }
.i18n-live-editor__toggle--top-left { top: 20px; left: 20px; }

.i18n-live-editor__toggle:hover { background: #2563eb; transform: scale(1.05); }
.i18n-live-editor__toggle--open { background: #64748b; }
.i18n-live-editor__toggle--dirty { background: #f59e0b; }
.i18n-live-editor__toggle--dirty:hover { background: #d97706; }

.i18n-live-editor__badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #ef4444;
  color: white;
  font-size: 11px;
  font-weight: 600;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
}

/* Hint */
.i18n-live-editor__hint {
  position: fixed;
  z-index: 99998;
  background: #1e1e2e;
  color: #a6adc8;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  pointer-events: none;
}

.i18n-live-editor__hint--bottom-right { bottom: 76px; right: 20px; }
.i18n-live-editor__hint--bottom-left { bottom: 76px; left: 20px; }
.i18n-live-editor__hint--top-right { top: 76px; right: 20px; }
.i18n-live-editor__hint--top-left { top: 76px; left: 20px; }

.i18n-live-editor__legend {
  display: flex;
  gap: 12px;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid #313244;
  font-size: 11px;
  color: #6c7086;
}

.i18n-live-editor__legend span { display: flex; align-items: center; gap: 4px; }

.i18n-live-editor__dot {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.i18n-live-editor__dot--blue { background: rgba(59, 130, 246, 0.8); }
.i18n-live-editor__dot--orange { background: rgba(245, 158, 11, 0.6); }
.i18n-live-editor__dot--red { background: rgba(248, 113, 113, 0.6); }

/* Sidebar */
.i18n-live-editor__sidebar {
  position: fixed;
  top: 0;
  right: 0;
  max-width: 100vw;
  height: 100vh;
  background: #1e1e2e;
  color: #cdd6f4;
  z-index: 99999;
  transform: translateX(100%);
  transition: transform 0.3s ease;
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 20px rgba(0, 0, 0, 0.3);
}

.i18n-live-editor__sidebar--open { transform: translateX(0); }

.i18n-live-editor__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #313244;
  background: #181825;
}

.i18n-live-editor__header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.i18n-live-editor__close {
  background: none;
  border: none;
  color: #6c7086;
  cursor: pointer;
  padding: 4px;
  display: flex;
  border-radius: 4px;
}

.i18n-live-editor__close:hover { background: #313244; color: #cdd6f4; }

/* Save bar */
.i18n-live-editor__save-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px;
  background: rgba(245, 158, 11, 0.1);
  border-bottom: 1px solid rgba(245, 158, 11, 0.25);
  font-size: 13px;
  color: #f59e0b;
  font-weight: 500;
}

.i18n-live-editor__save-actions { display: flex; gap: 8px; }

/* Buttons */
.i18n-live-editor__btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: 1px solid #313244;
  background: #313244;
  color: #cdd6f4;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}

.i18n-live-editor__btn:hover { background: #45475a; }
.i18n-live-editor__btn:disabled { opacity: 0.5; cursor: not-allowed; }
.i18n-live-editor__btn--primary { background: #3b82f6; border-color: #3b82f6; color: white; }
.i18n-live-editor__btn--primary:hover { background: #2563eb; }
.i18n-live-editor__btn--ghost { background: transparent; border-color: #6c7086; color: #a6adc8; }
.i18n-live-editor__btn--full { width: 100%; }

/* Mode toggle */
.i18n-live-editor__mode-toggle {
  display: flex;
  padding: 12px 20px;
  gap: 8px;
  border-bottom: 1px solid #313244;
  background: #181825;
}

.i18n-live-editor__mode-toggle button {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #313244;
  border-radius: 6px;
  background: #1e1e2e;
  color: #6c7086;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s;
}

.i18n-live-editor__mode-toggle button:hover { border-color: #45475a; color: #a6adc8; }
.i18n-live-editor__mode-toggle button.active { background: #3b82f6; border-color: #3b82f6; color: white; }

/* Search */
.i18n-live-editor__search {
  padding: 12px 20px;
  border-bottom: 1px solid #313244;
}

.i18n-live-editor__search input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #313244;
  border-radius: 6px;
  background: #181825;
  color: #cdd6f4;
  font-size: 14px;
}

.i18n-live-editor__search input:focus { outline: none; border-color: #3b82f6; }
.i18n-live-editor__search input::placeholder { color: #6c7086; }

/* Actions */
.i18n-live-editor__actions {
  display: flex;
  gap: 8px;
  padding: 12px 20px;
  border-bottom: 1px solid #313244;
}

.i18n-live-editor__actions .i18n-live-editor__btn--primary { flex: 1; }

/* Import/Export */
.i18n-live-editor__import-export { border-bottom: 1px solid #313244; }
.i18n-live-editor__dropdown { position: relative; flex: 1; }
.i18n-live-editor__dropdown .i18n-live-editor__btn { width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; }
.i18n-live-editor__dropdown-menu { position: absolute; top: 100%; left: 0; right: 0; margin-top: 4px; background: #313244; border: 1px solid #45475a; border-radius: 6px; overflow: hidden; z-index: 10; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3); }
.i18n-live-editor__dropdown-menu button { width: 100%; padding: 10px 12px; border: none; background: none; color: #cdd6f4; cursor: pointer; font-size: 13px; text-align: left; }
.i18n-live-editor__dropdown-menu button:hover { background: #45475a; }
.i18n-live-editor__dropdown-menu button:first-child { border-bottom: 1px solid #45475a; }

/* Import message */
.i18n-live-editor__import-message { padding: 10px 20px; font-size: 13px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.i18n-live-editor__import-message--success { background: rgba(34, 197, 94, 0.1); color: #22c55e; border-bottom: 1px solid rgba(34, 197, 94, 0.25); }
.i18n-live-editor__import-message--error { background: rgba(248, 113, 113, 0.1); color: #f87171; border-bottom: 1px solid rgba(248, 113, 113, 0.25); }
.i18n-live-editor__import-message button { background: rgba(255, 255, 255, 0.1); border: none; color: inherit; padding: 4px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; }

/* Form */
.i18n-live-editor__form {
  padding: 16px 20px;
  background: #181825;
  border-bottom: 1px solid #313244;
}

.i18n-live-editor__form-group { margin-bottom: 12px; }
.i18n-live-editor__form-group label { display: block; margin-bottom: 4px; font-size: 12px; color: #a6adc8; font-weight: 500; }

.i18n-live-editor__form-group input,
.i18n-live-editor__form-group select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #313244;
  border-radius: 6px;
  background: #1e1e2e;
  color: #cdd6f4;
  font-size: 13px;
}

.i18n-live-editor__form-group input:focus,
.i18n-live-editor__form-group select:focus { outline: none; border-color: #3b82f6; }

/* Error */
.i18n-live-editor__error {
  padding: 12px 20px;
  background: #f87171;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.i18n-live-editor__error button {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  padding: 4px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

/* Loading */
.i18n-live-editor__loading {
  padding: 40px 20px;
  text-align: center;
  color: #6c7086;
}

/* Content */
.i18n-live-editor__content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.i18n-live-editor__file-group { margin-bottom: 8px; }

.i18n-live-editor__file-header {
  padding: 8px 20px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #89b4fa;
  background: #181825;
  position: sticky;
  top: 0;
  z-index: 1;
}

.i18n-live-editor__key {
  border-bottom: 1px solid #313244;
  transition: background 0.3s;
}

.i18n-live-editor__key--highlighted {
  background: rgba(59, 130, 246, 0.12);
  animation: i18n-highlight-pulse 0.5s ease-out;
}

@keyframes i18n-highlight-pulse {
  0% { background: rgba(59, 130, 246, 0.3); }
  100% { background: rgba(59, 130, 246, 0.12); }
}

.i18n-live-editor__key-header {
  padding: 10px 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
}

.i18n-live-editor__key-header:hover { background: #313244; }

.i18n-live-editor__key-arrow { font-size: 10px; color: #6c7086; width: 16px; }

.i18n-live-editor__key-name {
  font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Mono', monospace;
  font-size: 13px;
  color: #f9e2af;
  flex: 1;
}

.i18n-live-editor__missing-badge {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #f87171;
  color: white;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.i18n-live-editor__dirty-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f59e0b;
  flex-shrink: 0;
}

.i18n-live-editor__key-values {
  padding: 8px 20px 12px 44px;
  background: #181825;
}

.i18n-live-editor__locale-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.i18n-live-editor__locale-row:last-child { margin-bottom: 0; }

.i18n-live-editor__locale-label {
  width: 28px;
  font-size: 12px;
  color: #a6adc8;
  font-weight: 500;
}

.i18n-live-editor__locale-label--dirty { color: #f59e0b; }
.i18n-live-editor__locale-label--missing { color: #f87171; }

.i18n-live-editor__value-input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #313244;
  border-radius: 4px;
  background: #1e1e2e;
  color: #cdd6f4;
  font-size: 13px;
}

.i18n-live-editor__value-input:focus { outline: none; border-color: #3b82f6; background: #262637; }
.i18n-live-editor__value-input--dirty { border-color: #f59e0b; }
.i18n-live-editor__value-input--missing { border-color: #f87171; border-style: dashed; background: rgba(248, 113, 113, 0.05); }
.i18n-live-editor__value-input--missing::placeholder { color: #f87171; font-style: italic; }

.i18n-live-editor__empty {
  padding: 40px 20px;
  text-align: center;
  color: #6c7086;
}
</style>
