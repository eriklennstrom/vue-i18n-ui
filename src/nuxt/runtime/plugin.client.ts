import { defineNuxtPlugin } from '#app'
import { createApp, h } from 'vue'
import I18nLiveEditor from './components/I18nLiveEditor.vue'
import { highlightStyles } from 'vue-i18n-ui/shared/styles/highlight'
import { editorStyles } from 'vue-i18n-ui/shared/styles/editor'

export default defineNuxtPlugin((nuxtApp) => {
  // Only mount in browser
  if (typeof document === 'undefined') return

  // Get config from runtime
  const config = nuxtApp.$config.public.vueI18nUi

  // Inject all styles (highlight + editor)
  const ensureStyles = () => {
    const styleId = 'vue-i18n-ui-styles'
    if (document.getElementById(styleId)) return
    const style = document.createElement('style')
    style.id = styleId
    style.textContent = highlightStyles + editorStyles
    document.head.appendChild(style)
  }
  ensureStyles()

  // Create a container for the editor
  const container = document.createElement('div')
  container.id = 'vue-i18n-ui-root'
  document.body.appendChild(container)

  // Mount the editor component with config as props
  const app = createApp({
    render: () => h(I18nLiveEditor, {
      position: config.position,
      sidebarWidth: config.sidebarWidth,
      shortcut: config.shortcut,
      showToggle: config.showToggle,
    }),
  })

  // Share the parent app's i18n instance
  if (nuxtApp.$i18n) {
    app.config.globalProperties.$i18n = nuxtApp.$i18n
  }

  app.mount(container)
})
