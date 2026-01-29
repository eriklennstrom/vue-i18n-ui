import type { App } from 'vue'
import { createApp, h } from 'vue'
import I18nLiveEditorVue from './components/I18nLiveEditorVue.vue'
import type { VueI18nLiveEditorOptions } from './types'

/**
 * Vue plugin that mounts the i18n Live Editor
 *
 * @example
 * ```ts
 * // main.ts
 * import { createApp } from 'vue'
 * import { createI18n } from 'vue-i18n'
 * import { i18nLiveEditorPlugin } from 'i18n-live-editor/vue'
 *
 * const i18n = createI18n({ ... })
 * const app = createApp(App)
 *
 * app.use(i18n)
 * app.use(i18nLiveEditorPlugin, {
 *   i18n: i18n.global,
 *   localesDir: 'src/locales',
 * })
 * ```
 */
export const i18nLiveEditorPlugin = {
  install(app: App, options: VueI18nLiveEditorOptions = {}) {
    // Only run in development
    if (import.meta.env?.PROD) {
      return
    }

    const {
      position = 'bottom-right',
      sidebarWidth = 420,
      shortcut = 'ctrl+shift+i',
      showToggle = true,
      apiBase = '/_i18n-live-editor',
      i18n,
    } = options

    // Wait for DOM to be ready
    if (typeof document === 'undefined') return

    const mount = () => {
      // Create container
      const container = document.createElement('div')
      container.id = 'i18n-live-editor-root'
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
