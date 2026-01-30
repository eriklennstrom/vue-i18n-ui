/**
 * Global Highlight Styles
 * Exported as a string for compatibility with unbuild.
 * These styles target [data-i18n-key] elements in the user's page.
 */

export const highlightStyles = `
.vue-i18n-ui-open [data-i18n-key] {
  cursor: pointer !important;
  transition: outline 0.15s ease, background 0.15s ease !important;
}
.vue-i18n-ui-open [data-i18n-key]:hover {
  outline: 2px dashed rgba(59, 130, 246, 0.5) !important;
  outline-offset: 2px !important;
  background: rgba(59, 130, 246, 0.05) !important;
}
[data-i18n-key].i18n-editing {
  outline: 2px solid rgba(59, 130, 246, 0.8) !important;
  outline-offset: 2px !important;
  background: rgba(59, 130, 246, 0.1) !important;
}
[data-i18n-key].i18n-edited {
  outline: 2px solid rgba(245, 158, 11, 0.6) !important;
  outline-offset: 2px !important;
  background: rgba(245, 158, 11, 0.08) !important;
}
[data-i18n-key].i18n-editing.i18n-edited {
  outline: 2px solid rgba(34, 197, 94, 0.8) !important;
  background: rgba(34, 197, 94, 0.1) !important;
}
`
