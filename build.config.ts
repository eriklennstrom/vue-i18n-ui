import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  entries: [
    // Nuxt module
    {
      input: 'src/nuxt/module',
      outDir: 'dist/nuxt',
      name: 'module',
      externals: ['vue', '#app', '#imports', '@nuxt/kit', '@nuxt/schema'],
    },
    // Vue plugin (for Vite)
    {
      input: 'src/vue/index',
      outDir: 'dist/vue',
      name: 'index',
      externals: ['vue', 'vue-i18n'],
    },
  ],
  declaration: true,
  rollup: {
    emitCJS: true,
    inlineDependencies: true,
  },
  externals: [
    'vue',
    'vue-i18n',
    '#app',
    '#imports',
    '@nuxt/kit',
    '@nuxt/schema',
    'h3',
    'node:fs/promises',
    'node:path',
  ],
})
