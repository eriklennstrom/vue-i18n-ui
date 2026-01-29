/**
 * i18n Live Editor - Vue Plugin
 *
 * For use with Vue 3 + vue-i18n (without Nuxt)
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { i18nLiveEditorVite } from 'i18n-live-editor/vue'
 *
 * export default defineConfig({
 *   plugins: [
 *     vue(),
 *     i18nLiveEditorVite({
 *       localesDir: 'src/locales',
 *       defaultLocale: 'en',
 *     }),
 *   ],
 * })
 * ```
 *
 * @example
 * ```ts
 * // main.ts
 * import { i18nLiveEditorPlugin } from 'i18n-live-editor/vue'
 *
 * app.use(i18nLiveEditorPlugin, {
 *   i18n: i18n.global,
 * })
 * ```
 */

export { i18nLiveEditorPlugin } from './plugin'
export { setupDevtools, refreshDevtools } from './devtools'
export type { VueI18nLiveEditorOptions, VitePluginOptions } from './types'

// Re-export shared types
export type {
  I18nLiveEditorOptions,
  TranslationEntry,
  TranslationsResponse,
  SaveTranslationRequest,
  DirtyChange,
} from '../shared/types'
