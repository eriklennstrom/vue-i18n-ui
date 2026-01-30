/**
 * vue-i18n-ui - Vue Plugin
 *
 * For use with Vue 3 + vue-i18n (without Nuxt)
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { vueI18nUiVite } from 'vue-i18n-ui/vue/vite-plugin'
 *
 * export default defineConfig({
 *   plugins: [
 *     vue(),
 *     vueI18nUiVite({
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
 * import { vueI18nUiPlugin } from 'vue-i18n-ui/vue'
 *
 * app.use(vueI18nUiPlugin, {
 *   i18n: i18n.global,
 * })
 * ```
 */

export { vueI18nUiPlugin } from './plugin'
export { setupDevtools, refreshDevtools } from './devtools'
export type { VueI18nLiveEditorOptions, VitePluginOptions } from './types'

// Re-export shared types
export type {
  I18nLiveEditorOptions,
  TranslationEntry,
  TranslationsResponse,
  SaveTranslationRequest,
  DirtyChange,
} from 'vue-i18n-ui/shared/types'
