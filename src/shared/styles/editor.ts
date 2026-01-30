/**
 * Editor Component Styles
 * Exported as a string for runtime injection.
 */

export const editorStyles = `
/* Base */
.vue-i18n-ui {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif;
  font-size: 14px;
  line-height: 1.5;
}

/* Toggle button */
.vue-i18n-ui__toggle {
  position: fixed;
  z-index: 99998;
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: #3b82f6;
  color: white;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  transition: transform 0.2s, background 0.2s;
}

.vue-i18n-ui__toggle--bottom-right { bottom: 20px; right: 20px; }
.vue-i18n-ui__toggle--bottom-left { bottom: 20px; left: 20px; }
.vue-i18n-ui__toggle--top-right { top: 20px; right: 20px; }
.vue-i18n-ui__toggle--top-left { top: 20px; left: 20px; }

.vue-i18n-ui__toggle:hover { background: #2563eb; transform: scale(1.05); }
.vue-i18n-ui__toggle--open { background: #64748b; }
.vue-i18n-ui__toggle--dirty { background: #f59e0b; }
.vue-i18n-ui__toggle--dirty:hover { background: #d97706; }

.vue-i18n-ui__badge {
  position: absolute;
  top: -4px;
  right: -4px;
  background: #ef4444;
  color: white;
  font-size: 11px;
  font-weight: 600;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 5px;
}

/* Hint */
.vue-i18n-ui__hint {
  position: fixed;
  z-index: 99998;
  background: #1e1e2e;
  color: #a6adc8;
  padding: 10px 14px;
  border-radius: 6px;
  font-size: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  pointer-events: none;
}

.vue-i18n-ui__hint--bottom-right { bottom: 76px; right: 20px; }
.vue-i18n-ui__hint--bottom-left { bottom: 76px; left: 20px; }
.vue-i18n-ui__hint--top-right { top: 76px; right: 20px; }
.vue-i18n-ui__hint--top-left { top: 76px; left: 20px; }

.vue-i18n-ui__legend {
  display: flex;
  gap: 12px;
  margin-top: 6px;
  padding-top: 6px;
  border-top: 1px solid #313244;
  font-size: 11px;
  color: #6c7086;
}

.vue-i18n-ui__legend span { display: flex; align-items: center; gap: 4px; }

.vue-i18n-ui__dot {
  width: 10px;
  height: 10px;
  border-radius: 2px;
}

.vue-i18n-ui__dot--blue { background: rgba(59, 130, 246, 0.8); }
.vue-i18n-ui__dot--orange { background: rgba(245, 158, 11, 0.6); }
.vue-i18n-ui__dot--red { background: rgba(248, 113, 113, 0.6); }

/* Sidebar */
.vue-i18n-ui__sidebar {
  position: fixed;
  top: 0;
  right: 0;
  max-width: 100vw;
  height: 100vh;
  background: #1e1e2e;
  color: #cdd6f4;
  z-index: 99999;
  transform: translateX(100%);
  transition: transform 0.3s ease;
  display: flex;
  flex-direction: column;
  box-shadow: -4px 0 20px rgba(0, 0, 0, 0.3);
}

.vue-i18n-ui__sidebar--open { transform: translateX(0); }

.vue-i18n-ui__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid #313244;
  background: #181825;
}

.vue-i18n-ui__header h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.vue-i18n-ui__close {
  background: none;
  border: none;
  color: #6c7086;
  cursor: pointer;
  padding: 4px;
  display: flex;
  border-radius: 4px;
}

.vue-i18n-ui__close:hover { background: #313244; color: #cdd6f4; }

/* Save bar */
.vue-i18n-ui__save-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 20px;
  background: rgba(245, 158, 11, 0.1);
  border-bottom: 1px solid rgba(245, 158, 11, 0.25);
  font-size: 13px;
  color: #f59e0b;
  font-weight: 500;
}

.vue-i18n-ui__save-actions { display: flex; gap: 8px; }

/* Buttons */
.vue-i18n-ui__btn {
  padding: 8px 16px;
  border-radius: 6px;
  border: 1px solid #313244;
  background: #313244;
  color: #cdd6f4;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
}

.vue-i18n-ui__btn:hover { background: #45475a; }
.vue-i18n-ui__btn:disabled { opacity: 0.5; cursor: not-allowed; }
.vue-i18n-ui__btn--primary { background: #3b82f6; border-color: #3b82f6; color: white; }
.vue-i18n-ui__btn--primary:hover { background: #2563eb; }
.vue-i18n-ui__btn--ghost { background: transparent; border-color: #6c7086; color: #a6adc8; }
.vue-i18n-ui__btn--full { width: 100%; }

/* Mode toggle */
.vue-i18n-ui__mode-toggle {
  display: flex;
  padding: 12px 20px;
  gap: 8px;
  border-bottom: 1px solid #313244;
  background: #181825;
}

.vue-i18n-ui__mode-toggle button {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid #313244;
  border-radius: 6px;
  background: #1e1e2e;
  color: #6c7086;
  cursor: pointer;
  font-size: 13px;
  font-weight: 500;
  transition: all 0.15s;
}

.vue-i18n-ui__mode-toggle button:hover { border-color: #45475a; color: #a6adc8; }
.vue-i18n-ui__mode-toggle button.active { background: #3b82f6; border-color: #3b82f6; color: white; }

/* Search */
.vue-i18n-ui__search {
  padding: 12px 20px;
  border-bottom: 1px solid #313244;
}

.vue-i18n-ui__search input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #313244;
  border-radius: 6px;
  background: #181825;
  color: #cdd6f4;
  font-size: 14px;
}

.vue-i18n-ui__search input:focus { outline: none; border-color: #3b82f6; }
.vue-i18n-ui__search input::placeholder { color: #6c7086; }

/* Actions */
.vue-i18n-ui__actions {
  display: flex;
  gap: 8px;
  padding: 12px 20px;
  border-bottom: 1px solid #313244;
}

.vue-i18n-ui__actions .vue-i18n-ui__btn--primary { flex: 1; }

/* Import/Export */
.vue-i18n-ui__import-export { border-bottom: 1px solid #313244; }
.vue-i18n-ui__dropdown { position: relative; flex: 1; }
.vue-i18n-ui__dropdown .vue-i18n-ui__btn { width: 100%; display: flex; align-items: center; justify-content: center; gap: 6px; }
.vue-i18n-ui__dropdown-menu { position: absolute; top: 100%; left: 0; right: 0; margin-top: 4px; background: #313244; border: 1px solid #45475a; border-radius: 6px; overflow: hidden; z-index: 10; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3); }
.vue-i18n-ui__dropdown-menu button { width: 100%; padding: 10px 12px; border: none; background: none; color: #cdd6f4; cursor: pointer; font-size: 13px; text-align: left; }
.vue-i18n-ui__dropdown-menu button:hover { background: #45475a; }
.vue-i18n-ui__dropdown-menu button:first-child { border-bottom: 1px solid #45475a; }

/* Import message */
.vue-i18n-ui__import-message { padding: 10px 20px; font-size: 13px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.vue-i18n-ui__import-message--success { background: rgba(34, 197, 94, 0.1); color: #22c55e; border-bottom: 1px solid rgba(34, 197, 94, 0.25); }
.vue-i18n-ui__import-message--error { background: rgba(248, 113, 113, 0.1); color: #f87171; border-bottom: 1px solid rgba(248, 113, 113, 0.25); }
.vue-i18n-ui__import-message button { background: rgba(255, 255, 255, 0.1); border: none; color: inherit; padding: 4px 12px; border-radius: 4px; cursor: pointer; font-size: 12px; }

/* Form */
.vue-i18n-ui__form {
  padding: 16px 20px;
  background: #181825;
  border-bottom: 1px solid #313244;
}

.vue-i18n-ui__form-group { margin-bottom: 12px; }
.vue-i18n-ui__form-group label { display: block; margin-bottom: 4px; font-size: 12px; color: #a6adc8; font-weight: 500; }

.vue-i18n-ui__form-group input,
.vue-i18n-ui__form-group select {
  width: 100%;
  padding: 8px 12px;
  border: 1px solid #313244;
  border-radius: 6px;
  background: #1e1e2e;
  color: #cdd6f4;
  font-size: 13px;
}

.vue-i18n-ui__form-group input:focus,
.vue-i18n-ui__form-group select:focus { outline: none; border-color: #3b82f6; }

/* Error */
.vue-i18n-ui__error {
  padding: 12px 20px;
  background: #f87171;
  color: white;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.vue-i18n-ui__error button {
  background: rgba(255, 255, 255, 0.2);
  border: none;
  color: white;
  padding: 4px 12px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 12px;
}

/* Loading */
.vue-i18n-ui__loading {
  padding: 40px 20px;
  text-align: center;
  color: #6c7086;
}

/* Content */
.vue-i18n-ui__content {
  flex: 1;
  overflow-y: auto;
  padding: 12px 0;
}

.vue-i18n-ui__file-group { margin-bottom: 8px; }

.vue-i18n-ui__file-header {
  padding: 8px 20px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #89b4fa;
  background: #181825;
  position: sticky;
  top: 0;
  z-index: 1;
}

.vue-i18n-ui__key {
  border-bottom: 1px solid #313244;
  transition: background 0.3s;
}

.vue-i18n-ui__key--highlighted {
  background: rgba(59, 130, 246, 0.12);
  animation: i18n-highlight-pulse 0.5s ease-out;
}

@keyframes i18n-highlight-pulse {
  0% { background: rgba(59, 130, 246, 0.3); }
  100% { background: rgba(59, 130, 246, 0.12); }
}

.vue-i18n-ui__key-header {
  padding: 10px 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 8px;
}

.vue-i18n-ui__key-header:hover { background: #313244; }

.vue-i18n-ui__key-arrow { font-size: 10px; color: #6c7086; width: 16px; }

.vue-i18n-ui__key-name {
  font-family: 'SF Mono', 'Monaco', 'Inconsolata', 'Fira Mono', monospace;
  font-size: 13px;
  color: #f9e2af;
  flex: 1;
}

.vue-i18n-ui__missing-badge {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: #f87171;
  color: white;
  font-size: 11px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.vue-i18n-ui__dirty-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f59e0b;
  flex-shrink: 0;
}

.vue-i18n-ui__key-values {
  padding: 8px 20px 12px 44px;
  background: #181825;
}

.vue-i18n-ui__locale-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.vue-i18n-ui__locale-row:last-child { margin-bottom: 0; }

.vue-i18n-ui__locale-label {
  width: 28px;
  font-size: 12px;
  color: #a6adc8;
  font-weight: 500;
}

.vue-i18n-ui__locale-label--dirty { color: #f59e0b; }
.vue-i18n-ui__locale-label--missing { color: #f87171; }

.vue-i18n-ui__value-input {
  flex: 1;
  padding: 8px 10px;
  border: 1px solid #313244;
  border-radius: 4px;
  background: #1e1e2e;
  color: #cdd6f4;
  font-size: 13px;
}

.vue-i18n-ui__value-input:focus { outline: none; border-color: #3b82f6; background: #262637; }
.vue-i18n-ui__value-input--dirty { border-color: #f59e0b; }
.vue-i18n-ui__value-input--missing { border-color: #f87171; border-style: dashed; background: rgba(248, 113, 113, 0.05); }
.vue-i18n-ui__value-input--missing::placeholder { color: #f87171; font-style: italic; }

.vue-i18n-ui__empty {
  padding: 40px 20px;
  text-align: center;
  color: #6c7086;
}
`
