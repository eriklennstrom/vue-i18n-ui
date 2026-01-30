import { defineBuildConfig } from 'unbuild'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default defineBuildConfig({
  failOnWarn: false,
  alias: {
    'vue-i18n-ui/shared': resolve(__dirname, 'src/shared'),
  },
  entries: [
    // Nuxt module
    {
      input: 'src/nuxt/module',
      name: 'module',
    },
    // Runtime files (preserves directory structure and Vue SFCs)
    // Output to dist/nuxt/runtime to preserve path depth for shared imports
    {
      builder: 'mkdist',
      input: 'src/nuxt/runtime',
      outDir: 'dist/nuxt/runtime',
    },
    // Shared utilities (used by both Vue and Nuxt)
    {
      builder: 'mkdist',
      input: 'src/shared',
      outDir: 'dist/shared',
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
