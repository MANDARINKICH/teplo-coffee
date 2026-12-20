import { preview } from 'vite'
import { mkdirSync } from 'node:fs'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { readFileSync } from 'node:fs'
mkdirSync('preview', { recursive: true })
const server = await preview({
  base: '/teplo/',
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
})
const base = 'http://127.0.0.1:4173/teplo/'
try {
  await promisify(execFile)(
    process.execPath,
    [
      'node_modules/lighthouse/cli/index.js',
      base,
      '--quiet',
      '--chrome-flags=--headless=new',
      '--output=html',
      '--output=json',
      '--output-path=./preview/lighthouse',
    ],
    {
      env: {
        ...process.env,
        CHROME_PATH:
          process.env.CHROME_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
      },
    },
  )
  const report = JSON.parse(readFileSync('preview/lighthouse.report.json', 'utf8'))
  for (const [name, category] of Object.entries(report.categories)) console.log(name, category.score)
} finally {
  await server.close()
}
