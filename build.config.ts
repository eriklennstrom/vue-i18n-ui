import { defineBuildConfig } from 'unbuild'

export default defineBuildConfig({
  failOnWarn: false,
  entries: [
    // Nuxt module
    {
      input: 'src/nuxt/module',
      outDir: 'dist/nuxt',
      name: 'module',
      externals: ['vue', '#app', '#imports', '@nuxt/kit', '@nuxt/schema'],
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
