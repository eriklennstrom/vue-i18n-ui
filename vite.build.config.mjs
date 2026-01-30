import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      'vue-i18n-ui/shared': resolve(__dirname, 'src/shared'),
    },
  },
  build: {
    lib: {
      entry: 'src/vue/index.ts',
      name: 'I18nLiveEditorVue',
      formats: ['es', 'cjs'],
      fileName: (format) => (format === 'cjs' ? 'index.cjs' : 'index.mjs'),
    },
    outDir: 'dist/vue',
    emptyOutDir: false,
    rollupOptions: {
      external: ['vue', 'vue-i18n', '@vue/devtools-api'],
    },
  },
})
