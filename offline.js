import { readFileSync, writeFileSync } from 'node:fs'
const root = 'preview/'
const html = readFileSync(root + 'index.html', 'utf8')
  .replace(/<link rel="preload" [^>]+>/g, '')
  .replace(
    /<script [^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      readFileSync(root + path, 'utf8').replaceAll('</script>', '<\\/script>') +
      '</script>',
  )
  .replace(
    /<link [^>]*href="([^"]+\.css)"[^>]*>/,
    (_, path) => '<style>' + readFileSync(root + path, 'utf8') + '</style>',
  )
if (html.includes('./assets/') || /url\(\s*['"]?\.\.?\//i.test(html))
  throw new Error('В HTML осталась ссылка на внешний ресурс')
writeFileSync('preview/Тепло.html', html)
