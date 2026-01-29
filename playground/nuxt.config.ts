export default defineNuxtConfig({
  modules: [
    '@nuxtjs/i18n',
    '../src/nuxt/module',
  ],

  i18n: {
    defaultLocale: 'en',
    locales: [
      {
        code: 'en',
        name: 'English',
        files: ['en/common.json', 'en/home.json'],
      },
      {
        code: 'fr',
        name: 'Français',
        files: ['fr/common.json', 'fr/home.json'],
      },
    ],
    langDir: 'locales',
    strategy: 'prefix_except_default',
  },

  // Optional: customize the editor
  i18nLiveEditor: {
    position: 'bottom-right',
    sidebarWidth: 420,
  },

  devtools: { enabled: true },
  compatibilityDate: '2024-11-01',
})
