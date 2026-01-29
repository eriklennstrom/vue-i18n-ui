import { defineEventHandler, readBody, createError } from 'h3'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { resolve, dirname } from 'node:path'
import { useRuntimeConfig } from '#imports'
import { setNestedValue, detectIndent, isPathSafe } from '../../../../shared/utils'
import type { SaveTranslationRequest } from '../../../../shared/types'

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig().i18nLiveEditor
  const body = await readBody<SaveTranslationRequest>(event)

  if (!body.locale || !body.key || body.value === undefined || !body.file) {
    throw createError({
      statusCode: 400,
      message: 'Missing required fields: locale, key, value, file',
    })
  }

  const { locale, key, value, file } = body

  // Validate file name to prevent path traversal
  if (!isPathSafe(file) || !file.endsWith('.json')) {
    throw createError({
      statusCode: 400,
      message: 'Invalid file name',
    })
  }

  // Validate locale to prevent path traversal
  if (!isPathSafe(locale)) {
    throw createError({
      statusCode: 400,
      message: 'Invalid locale',
    })
  }

  const localesDir = resolve(process.cwd(), config.localesDir)
  const filePath = resolve(localesDir, locale, file)

  try {
    // Ensure directory exists
    await mkdir(dirname(filePath), { recursive: true })

    // Read existing file or start fresh
    let json: Record<string, unknown> = {}
    let indent = 2

    try {
      const content = await readFile(filePath, 'utf-8')
      indent = detectIndent(content)
      json = JSON.parse(content)
    } catch (err) {
      console.log(`[i18n-live-editor] Creating new file: ${filePath}`)
    }

    // Set the nested value
    setNestedValue(json, key, value)

    // Write back preserving original indentation
    const output = JSON.stringify(json, null, indent) + '\n'
    await writeFile(filePath, output, 'utf-8')

    return { success: true, key, locale, file }
  } catch (error) {
    console.error('[i18n-live-editor] Failed to save translation:', error)
    throw createError({
      statusCode: 500,
      message: error instanceof Error ? error.message : 'Failed to save translation',
    })
  }
})
