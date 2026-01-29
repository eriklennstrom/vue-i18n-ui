import {
  defineNuxtModule,
  createResolver,
  addPlugin,
  addServerHandler,
  useLogger,
} from '@nuxt/kit'
import type { I18nLiveEditorOptions, I18nConfig } from '../shared/types'

export type { I18nLiveEditorOptions }

const logger = useLogger('i18n-live-editor')

export default defineNuxtModule<I18nLiveEditorOptions>({
  meta: {
    name: 'i18n-live-editor',
    configKey: 'i18nLiveEditor',
    compatibility: {
      nuxt: '>=3.0.0',
    },
  },
  defaults: {
    position: 'bottom-right',
    sidebarWidth: 420,
    shortcut: 'ctrl+shift+i',
    showToggle: true,
  },
  setup(options, nuxt) {
    // Only activate in development mode
    if (!nuxt.options.dev) {
      logger.info('Skipping in production mode')
      return
    }

    const { resolve } = createResolver(import.meta.url)

    // Extract i18n configuration
    const i18nConfig = extractI18nConfig(nuxt, options)

    if (!i18nConfig) {
      logger.warn('Could not detect i18n configuration. Please ensure @nuxtjs/i18n is installed and configured.')
      return
    }

    // Make config available to runtime
    nuxt.options.runtimeConfig.public.i18nLiveEditor = {
      ...options,
      localesDir: i18nConfig.localesDir,
      defaultLocale: i18nConfig.defaultLocale,
      locales: i18nConfig.locales,
    }

    // Also make it available server-side (for API routes)
    nuxt.options.runtimeConfig.i18nLiveEditor = {
      localesDir: i18nConfig.localesDir,
      defaultLocale: i18nConfig.defaultLocale,
      locales: i18nConfig.locales,
    }

    // Add client plugin that mounts the editor
    addPlugin({
      src: resolve('./nuxt/runtime/plugin.client'),
      mode: 'client',
    })

    // Add server API handlers
    addServerHandler({
      route: '/api/_i18n-live-editor/translations',
      method: 'get',
      handler: resolve('./nuxt/runtime/server/api/translations.get'),
    })

    addServerHandler({
      route: '/api/_i18n-live-editor/save',
      method: 'post',
      handler: resolve('./nuxt/runtime/server/api/save.post'),
    })

    logger.success('i18n Live Editor loaded')
    logger.info(`  Locales directory: ${i18nConfig.localesDir}`)
    logger.info(`  Default locale: ${i18nConfig.defaultLocale}`)
    logger.info(`  Available locales: ${i18nConfig.locales.map(l => l.code).join(', ')}`)
  },
})

/**
 * Extract i18n configuration from Nuxt config
 */
function extractI18nConfig(nuxt: any, options: I18nLiveEditorOptions): I18nConfig | null {
  // Check if user provided explicit localesDir
  if (options.localesDir) {
    return {
      localesDir: options.localesDir,
      defaultLocale: 'en',
      locales: [],
    }
  }

  // Try to get from @nuxtjs/i18n config
  const i18nOptions = nuxt.options.i18n

  if (!i18nOptions) {
    return null
  }

  // Get langDir - this is the base directory for locale files
  // @nuxtjs/i18n uses 'i18n/locales' by default, or custom langDir
  let localesDir = 'i18n/locales'

  if (i18nOptions.langDir) {
    // langDir can be relative to the i18n directory
    localesDir = `i18n/${i18nOptions.langDir}`
  }

  // Get default locale
  const defaultLocale = i18nOptions.defaultLocale || 'en'

  // Get locales configuration
  const locales = (i18nOptions.locales || []).map((locale: any) => {
    if (typeof locale === 'string') {
      return { code: locale }
    }
    return {
      code: locale.code,
      name: locale.name,
      files: locale.files || (locale.file ? [locale.file] : undefined),
    }
  })

  return {
    localesDir,
    defaultLocale,
    locales,
  }
}

// Augment Nuxt types
declare module '@nuxt/schema' {
  interface PublicRuntimeConfig {
    i18nLiveEditor: I18nLiveEditorOptions & {
      localesDir: string
      defaultLocale: string
      locales: Array<{ code: string; name?: string; files?: string[] }>
    }
  }
  interface RuntimeConfig {
    i18nLiveEditor: {
      localesDir: string
      defaultLocale: string
      locales: Array<{ code: string; name?: string; files?: string[] }>
    }
  }
}
