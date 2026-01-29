import { defineEventHandler, getQuery } from 'h3'
import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { useRuntimeConfig } from '#imports'
import { flattenObject } from '../../../../shared/utils'
import type { TranslationEntry, TranslationsResponse } from '../../../../shared/types'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig().i18nLiveEditor
  const localesDir = resolve(process.cwd(), config.localesDir)
  const query = getQuery(event)

  // Get locales from query param, or use configured locales
  let locales: string[]

  if (query.locales === 'all') {
    // Fetch all available locales from directory
    try {
      const localeDirs = await readdir(localesDir)
      locales = localeDirs.filter(d => !d.startsWith('.'))
    } catch {
      locales = [config.defaultLocale || 'en']
    }
  } else if (query.locales && typeof query.locales === 'string') {
    // Use specified locales (default locale should be first)
    locales = query.locales.split(',').filter(Boolean)
  } else if (config.locales?.length > 0) {
    // Use configured locales, default first
    locales = [config.defaultLocale]
    for (const locale of config.locales) {
      if (locale.code !== config.defaultLocale) {
        locales.push(locale.code)
      }
    }
  } else {
    // Fallback: read from folder structure
    try {
      const localeDirs = await readdir(localesDir)
      locales = localeDirs.filter(d => !d.startsWith('.'))
    } catch {
      locales = ['en']
    }
  }

  try {
    const allKeys: Record<string, TranslationEntry> = {}
    const allFiles = new Set<string>()

    // Process locales in order (default locale first ensures all keys are captured)
    for (const locale of locales) {
      const localeDir = join(localesDir, locale)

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
          } catch {
            console.error(`[i18n-live-editor] Failed to parse ${filePath}`)
          }
        }
      } catch {
        console.warn(`[i18n-live-editor] Locale directory not found: ${localeDir}`)
      }
    }

    const response: TranslationsResponse = {
      keys: allKeys,
      locales: locales,
      files: Array.from(allFiles).sort(),
    }

    return response
  } catch (error) {
    console.error('[i18n-live-editor] Failed to read translations:', error)
    throw createError({
      statusCode: 500,
      message: 'Failed to read translations',
    })
  }
})
