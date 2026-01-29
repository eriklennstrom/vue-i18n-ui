/**
 * Configuration options for i18n Live Editor
 */
export interface I18nLiveEditorOptions {
  /**
   * Directory containing locale files (relative to project root)
   * If not specified, will be auto-detected from i18n config
   */
  localesDir?: string

  /**
   * Position of the toggle button
   * @default 'bottom-right'
   */
  position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left'

  /**
   * Width of the sidebar in pixels
   * @default 420
   */
  sidebarWidth?: number

  /**
   * Keyboard shortcut to toggle the editor
   * @default 'ctrl+shift+i' (or 'meta+shift+i' on Mac)
   */
  shortcut?: string

  /**
   * Whether to show the editor toggle button
   * @default true
   */
  showToggle?: boolean

  /**
   * Enable the editor (useful to gate by environment)
   * @default true
   */
  enabled?: boolean
}

/**
 * A single translation entry with values for each locale
 */
export interface TranslationEntry {
  /** The source file this key belongs to */
  file: string
  /** Translation values keyed by locale code */
  [locale: string]: string
}

/**
 * Response from the translations API
 */
export interface TranslationsResponse {
  /** All translation keys with their values */
  keys: Record<string, TranslationEntry>
  /** Available locale codes */
  locales: string[]
  /** Translation file names */
  files: string[]
}

/**
 * Request body for saving a translation
 */
export interface SaveTranslationRequest {
  /** Locale code (e.g., 'en', 'fr') */
  locale: string
  /** Translation key in dot notation (e.g., 'hero.title') */
  key: string
  /** The translation value */
  value: string
  /** Target file name (e.g., 'home.json') */
  file: string
}

/**
 * Tracks an unsaved change
 */
export interface DirtyChange {
  locale: string
  key: string
  value: string
  file: string
  originalValue: string
}

/**
 * i18n configuration detected from the framework
 */
export interface I18nConfig {
  /** Base directory for locale files */
  localesDir: string
  /** Default locale code */
  defaultLocale: string
  /** All available locales */
  locales: LocaleConfig[]
}

/**
 * Configuration for a single locale
 */
export interface LocaleConfig {
  /** Locale code (e.g., 'en', 'fr') */
  code: string
  /** Display name (e.g., 'English', 'Français') */
  name?: string
  /** Translation files for this locale */
  files?: string[]
}
