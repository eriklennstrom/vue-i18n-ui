import { defineNuxtPlugin } from '#app'
import { createApp, h } from 'vue'
import I18nLiveEditor from './components/I18nLiveEditor.vue'

export default defineNuxtPlugin((nuxtApp) => {
  // Only mount in browser
  if (typeof document === 'undefined') return

  // Get config from runtime
  const config = nuxtApp.$config.public.i18nLiveEditor

  // Create a container for the editor
  const container = document.createElement('div')
  container.id = 'i18n-live-editor-root'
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
