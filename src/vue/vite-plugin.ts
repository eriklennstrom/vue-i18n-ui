import type { Plugin, ViteDevServer } from 'vite'
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises'
import { join, resolve, dirname } from 'node:path'
import { flattenObject, setNestedValue, detectIndent, isPathSafe } from '../shared/utils'
import type { TranslationsResponse, SaveTranslationRequest } from '../shared/types'
import type { VitePluginOptions } from './types'

/**
 * Vite plugin that provides API endpoints for the i18n Live Editor
 *
 * @example
 * ```ts
 * // vite.config.ts
 * import { i18nLiveEditorVite } from 'i18n-live-editor/vue'
 *
 * export default defineConfig({
 *   plugins: [
 *     vue(),
 *     i18nLiveEditorVite({
 *       localesDir: 'src/locales',
 *       defaultLocale: 'en',
 *       locales: ['en', 'fr'],
 *     }),
 *   ],
 * })
 * ```
 */
export function i18nLiveEditorVite(options: VitePluginOptions): Plugin {
  const {
    localesDir,
    defaultLocale = 'en',
    locales: configuredLocales,
    apiBase = '/_i18n-live-editor',
  } = options

  let resolvedLocalesDir: string

  return {
    name: 'i18n-live-editor',
    apply: 'serve', // Only run in dev mode

    configResolved(config) {
      resolvedLocalesDir = resolve(config.root, localesDir)
    },

    configureServer(server: ViteDevServer) {
      // GET translations
      server.middlewares.use(`${apiBase}/translations`, async (req, res) => {
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        try {
          const url = new URL(req.url || '', `http://${req.headers.host}`)
          const localesParam = url.searchParams.get('locales')

          let locales: string[]
          if (localesParam === 'all') {
            // Fetch all available locales from directory
            try {
              const dirs = await readdir(resolvedLocalesDir)
              locales = dirs.filter(d => !d.startsWith('.'))
            } catch {
              locales = [defaultLocale]
            }
          } else if (localesParam) {
            locales = localesParam.split(',').filter(Boolean)
          } else if (configuredLocales) {
            locales = [defaultLocale, ...configuredLocales.filter(l => l !== defaultLocale)]
          } else {
            // Scan directory for locales
            try {
              const dirs = await readdir(resolvedLocalesDir)
              locales = dirs.filter(d => !d.startsWith('.'))
            } catch {
              locales = [defaultLocale]
            }
          }

          const allKeys: Record<string, any> = {}
          const allFiles = new Set<string>()

          for (const locale of locales) {
            const localeDir = join(resolvedLocalesDir, locale)

            try {
              const files = await readdir(localeDir)
              const jsonFiles = files.filter(f => f.endsWith('.json'))

              for (const file of jsonFiles) {
                allFiles.add(file)
                const filePath = join(localeDir, file)

                try {
                  const content = await readFile(filePath, 'utf-8')
                  const json = JSON.parse(content)
                  const flattened = flattenObject(json)

                  for (const [key, value] of Object.entries(flattened)) {
                    if (!allKeys[key]) {
                      allKeys[key] = { file }
                    }
                    allKeys[key][locale] = value
                  }
                } catch (e) {
                  console.error(`[i18n-live-editor] Failed to parse ${filePath}`)
                }
              }
            } catch {
              // Locale directory doesn't exist
            }
          }

          const response: TranslationsResponse = {
            keys: allKeys,
            locales,
            files: Array.from(allFiles).sort(),
          }

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify(response))
        } catch (error) {
          console.error('[i18n-live-editor] Failed to read translations:', error)
          res.statusCode = 500
          res.end(JSON.stringify({ message: 'Failed to read translations' }))
        }
      })

      // POST save
      server.middlewares.use(`${apiBase}/save`, async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }

        try {
          // Parse body
          let body = ''
          for await (const chunk of req) {
            body += chunk
          }
          const data: SaveTranslationRequest = JSON.parse(body)

          if (!data.locale || !data.key || data.value === undefined || !data.file) {
            res.statusCode = 400
            res.end(JSON.stringify({ message: 'Missing required fields' }))
            return
          }

          const { locale, key, value, file } = data

          // Validate paths
          if (!isPathSafe(file) || !file.endsWith('.json')) {
            res.statusCode = 400
            res.end(JSON.stringify({ message: 'Invalid file name' }))
            return
          }

          if (!isPathSafe(locale)) {
            res.statusCode = 400
            res.end(JSON.stringify({ message: 'Invalid locale' }))
            return
          }

          const filePath = resolve(resolvedLocalesDir, locale, file)

          // Ensure directory exists
          await mkdir(dirname(filePath), { recursive: true })

          // Read existing file or start fresh
          let json: Record<string, unknown> = {}
          let indent = 2

          try {
            const content = await readFile(filePath, 'utf-8')
            indent = detectIndent(content)
            json = JSON.parse(content)
          } catch {
            // File doesn't exist, start fresh
          }

          // Set the nested value
          setNestedValue(json, key, value)

          // Write back
          const output = JSON.stringify(json, null, indent) + '\n'
          await writeFile(filePath, output, 'utf-8')

          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ success: true, key, locale, file }))
        } catch (error) {
          console.error('[i18n-live-editor] Failed to save:', error)
          res.statusCode = 500
          res.end(JSON.stringify({ message: 'Failed to save translation' }))
        }
      })
    },
  }
}
