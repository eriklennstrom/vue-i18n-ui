import type { I18nLiveEditorOptions } from '../shared/types'

export interface VueI18nLiveEditorOptions extends I18nLiveEditorOptions {
  /**
   * The vue-i18n instance to use
   * If not provided, will try to get from app.config.globalProperties.$i18n
   */
  i18n?: any

  /**
   * Base URL for the API endpoints
   * @default '/_i18n-live-editor'
   */
  apiBase?: string
}

export interface VitePluginOptions {
  /**
   * Directory containing locale files (relative to project root)
   */
  localesDir: string

  /**
   * Default locale code
   * @default 'en'
   */
  defaultLocale?: string

  /**
   * Available locale codes
   * If not provided, will scan localesDir for directories
   */
  locales?: string[]

  /**
   * API route prefix
   * @default '/_i18n-live-editor'
   */
  apiBase?: string
}
