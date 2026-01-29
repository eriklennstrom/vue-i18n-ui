# i18n Live Editor

A visual translation editor for Vue and Nuxt applications. Edit your i18n translations in real-time during development without leaving your browser.

![i18n Live Editor](https://via.placeholder.com/800x400?text=i18n+Live+Editor+Screenshot)

## Features

- **Click to Edit** - Click any text on your page to find and edit its translation
- **Live Preview** - See changes instantly without saving to disk
- **Batch Save** - Edit multiple translations, then save all at once
- **Visual Feedback** - Elements being edited or changed are highlighted on the page
- **Missing Translation Detection** - Easily spot and add missing translations
- **Page-Aware** - Filter to show only translations used on the current page
- **Keyboard Shortcuts** - Toggle editor with `Ctrl+Shift+I` (customizable)
- **Zero Dependencies** - No external UI libraries, pure Vue

## Installation

```bash
# npm
npm install i18n-live-editor --save-dev

# yarn
yarn add -D i18n-live-editor

# pnpm
pnpm add -D i18n-live-editor
```

## Usage

### Nuxt 3

Add the module to your `nuxt.config.ts`:

```typescript
export default defineNuxtConfig({
  modules: [
    '@nuxtjs/i18n',
    'i18n-live-editor', // Add after @nuxtjs/i18n
  ],

  i18n: {
    defaultLocale: 'en',
    locales: [
      { code: 'en', name: 'English', files: ['en/common.json', 'en/home.json'] },
      { code: 'fr', name: 'Français', files: ['fr/common.json', 'fr/home.json'] },
    ],
    langDir: 'locales',
  },

  // Optional: customize the editor
  i18nLiveEditor: {
    position: 'bottom-right',
    sidebarWidth: 420,
    shortcut: 'ctrl+shift+i',
  },
})
```

The editor automatically detects your i18n configuration and only runs in development mode.

### Vue 3 + Vite

For plain Vue 3 with vue-i18n, you need both the Vite plugin (for API endpoints) and the Vue plugin (for the UI).

**1. Add the Vite plugin** in `vite.config.ts`:

```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { i18nLiveEditorVite } from 'i18n-live-editor/vue/vite-plugin'

export default defineConfig({
  plugins: [
    vue(),
    i18nLiveEditorVite({
      localesDir: 'src/locales',  // Path to your locale files
      defaultLocale: 'en',
      locales: ['en', 'fr'],      // Optional: auto-detected if not specified
    }),
  ],
})
```

**2. Add the Vue plugin** in `main.ts`:

```typescript
import { createApp } from 'vue'
import { createI18n } from 'vue-i18n'
import { i18nLiveEditorPlugin } from 'i18n-live-editor/vue'
import App from './App.vue'

const i18n = createI18n({
  legacy: false,
  locale: 'en',
  // ... your i18n config
})

const app = createApp(App)
app.use(i18n)
app.use(i18nLiveEditorPlugin, {
  i18n: i18n.global,  // Pass the i18n instance
})
app.mount('#app')
```

## Configuration

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `position` | `'bottom-right' \| 'bottom-left' \| 'top-right' \| 'top-left'` | `'bottom-right'` | Position of the toggle button |
| `sidebarWidth` | `number` | `420` | Width of the sidebar in pixels |
| `shortcut` | `string` | `'ctrl+shift+i'` | Keyboard shortcut to toggle |
| `showToggle` | `boolean` | `true` | Show the floating toggle button |
| `localesDir` | `string` | Auto-detected | Override the locales directory |

## How It Works

1. **Toggle the Editor** - Click the globe button (bottom-right) or press `Ctrl+Shift+I`

2. **Find Translations** - Click any text on your page to highlight its translation key in the sidebar

3. **Edit Values** - Modify translations directly in the sidebar. Changes appear instantly on the page.

4. **Save Changes** - When ready, click "Save All" to write changes to your JSON files

### Visual Indicators

When the editor is open, page elements are highlighted:

- **Blue outline** - Currently editing this translation
- **Orange outline** - Translation has been changed (unsaved)
- **Dashed red border** - Missing translation for current locale

## Project Structure

The editor expects your translation files to follow the standard i18n structure:

```
your-project/
├── i18n/
│   └── locales/
│       ├── en/
│       │   ├── common.json
│       │   └── home.json
│       └── fr/
│           ├── common.json
│           └── home.json
```

Translation files use nested JSON:

```json
{
  "hero": {
    "title": "Welcome to our site",
    "subtitle": "The best place to be"
  },
  "buttons": {
    "submit": "Submit",
    "cancel": "Cancel"
  }
}
```

Keys are displayed in dot notation: `hero.title`, `buttons.submit`, etc.

## Security

**This module only runs in development mode.** It is automatically disabled in production builds.

The editor writes directly to your translation JSON files, so:
- Only use in development
- Don't expose the dev server to untrusted networks
- Files are protected against path traversal attacks

## API Endpoints

The module creates two server endpoints (dev only):

- `GET /api/_i18n-live-editor/translations` - Fetch all translations
- `POST /api/_i18n-live-editor/save` - Save a translation

## Troubleshooting

### Editor doesn't appear

- Ensure you're running in development mode (`nuxt dev`)
- Check that `@nuxtjs/i18n` is configured before this module
- Look for console errors

### Translations not detected on page

- The editor scans text content, so translations in attributes may not be detected
- Very short translations (< 3 characters) are skipped to avoid false matches
- Try switching to "All" mode to see all translations

### Changes not saving

- Check the console for API errors
- Ensure the `i18n/locales` directory exists and is writable

## Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) first.

```bash
# Clone the repo
git clone https://github.com/eriklennstrom/i18n-live-editor.git

# Install dependencies
pnpm install

# Start the playground
pnpm dev
```

## License

[MIT](LICENSE) - Erik Lennstrom
