import type { App } from 'vue'
import { createApp, h } from 'vue'
import I18nLiveEditorVue from './components/I18nLiveEditorVue.vue'
import type { VueI18nLiveEditorOptions } from './types'
import { setupDevtools } from './devtools'
import { highlightStyles } from 'vue-i18n-ui/shared/styles/highlight'
import { editorStyles } from 'vue-i18n-ui/shared/styles/editor'

/**
 * Vue plugin that mounts the vue-i18n-ui editor
 *
 * @example
 * ```ts
 * // main.ts
 * import { createApp } from 'vue'
 * import { createI18n } from 'vue-i18n'
 * import { vueI18nUiPlugin } from 'vue-i18n-ui/vue'
 *
 * const i18n = createI18n({ ... })
 * const app = createApp(App)
 *
 * app.use(i18n)
 * app.use(vueI18nUiPlugin, {
 *   i18n: i18n.global,
 *   localesDir: 'src/locales',
 * })
 * ```
 */
export const vueI18nUiPlugin = {
  install(app: App, options: VueI18nLiveEditorOptions = {}) {
    const {
      enabled = true,
      position = 'bottom-right',
      sidebarWidth = 420,
      shortcut = 'ctrl+shift+i',
      showToggle = true,
      apiBase = '/_vue-i18n-ui',
      i18n,
    } = options

    if (!enabled) return

    // Wait for DOM to be ready
    if (typeof document === 'undefined') return

    // Setup Vue DevTools integration
    const resolvedI18n = i18n || app.config.globalProperties.$i18n
    if (resolvedI18n) {
      setupDevtools(app, resolvedI18n)
    }

    const ensureStyles = () => {
      const styleId = 'vue-i18n-ui-styles'
      if (document.getElementById(styleId)) return
      try {
        const style = document.createElement('style')
        style.id = styleId
        style.textContent = highlightStyles + editorStyles
        document.head.appendChild(style)
      } catch {
        // Ignore style injection failures in non-browser/bundled environments
      }
    }

    const mount = () => {
      ensureStyles()
      // Create container
      const container = document.createElement('div')
      container.id = 'vue-i18n-ui-root'
      document.body.appendChild(container)

      // Create and mount the editor
      const editorApp = createApp({
        render: () => h(I18nLiveEditorVue, {
          position,
          sidebarWidth,
          shortcut,
          showToggle,
          apiBase,
          i18n: i18n || app.config.globalProperties.$i18n,
        }),
      })

      editorApp.mount(container)
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', mount)
    } else {
      mount()
    }
  },
}
