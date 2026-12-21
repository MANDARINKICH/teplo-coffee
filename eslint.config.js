import js from '@eslint/js'
import globals from 'globals'
export default [
  js.configs.recommended,
  { files: ['check.mjs', 'capture.mjs', 'fps.mjs'], languageOptions: { globals: globals.browser } },
  { files: ['src/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['*.js', '*.mjs'], languageOptions: { globals: globals.node } },
]
