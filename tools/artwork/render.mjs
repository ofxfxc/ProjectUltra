/** @file 用本地可信画笔直接按目标画幅绘制。尺寸、透明度和编码检查通过后交给输出方。 */
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
import { fontPath } from '../notices.mjs'
import { jobs } from './plates.ts'

async function bundle(entry) {
  const result = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    platform: 'browser',
    target: 'es2022',
    format: 'iife',
    globalName: 'ProjectArtwork',
    logLevel: 'silent',
    loader: { '.png': 'dataurl', '.webp': 'dataurl', '.woff2': 'dataurl' },
  })
  if (result.outputFiles.length !== 1) throw Error('画笔须打包成单个浏览器模块')
  return result.outputFiles[0].text
}

/** @brief 在隔离的浏览器上下文加载一个作品画笔。此隔离只用于稳定复现，入口必须可信。 */
export async function render(browser, entry, only, receive) {
  const [code, font] = await Promise.all([bundle(entry), readFile(fontPath, 'base64')])
  const context = await browser.newContext({
    offline: true,
    acceptDownloads: false,
    serviceWorkers: 'block',
  })
  try {
    const page = await context.newPage()
    const issues = []
    page.on('pageerror', (error) => issues.push(error.message))
    await context.route('**/*', (r) => {
      issues.push('检测到外部请求')
      return r.abort()
    })
    await page.setContent('<!doctype html><meta charset="UTF-8"><title>ProjectUltra</title>')
    await page.evaluate(async (value) => {
      const font = new FontFace('UltraPixel', 'url(data:font/woff2;base64,' + value + ')')
      document.fonts.add(await font.load())
    }, font)
    await page.addScriptTag({ content: code })
    if (issues.length) throw Error(issues[0])
    const editions = await page.evaluate(async () => {
      const paint = window.ProjectArtwork?.default
      if (!paint || typeof paint.draw !== 'function') throw Error('入口需要默认导出包含 draw 函数的对象')
      await paint.prepare?.()
      await document.fonts.ready
      return paint.languages
    })
    for (const item of jobs(editions, only)) {
      const { width, height, medium, file, id, surface, locale } = item
      const raw = await page
        .evaluate(
          async (job) => {
            const { medium, ...request } = job
            const { width, height } = request
            const c = document.createElement('canvas')
            c.width = width
            c.height = height
            const ctx = c.getContext('2d', { willReadFrequently: true })
            ctx.imageSmoothingEnabled = false
            await window.ProjectArtwork.default.draw({ ...request, ctx })
            if (c.width !== width || c.height !== height) throw Error('画笔改动了目标尺寸')
            const data = ctx.getImageData(0, 0, width, height).data
            let visible = false,
              clear = false,
              partial = false
            for (let i = 3; i < data.length; i += 4) {
              const alpha = data[i]
              if (alpha > 0) visible = true
              if (alpha === 0) clear = true
              if (alpha < 255) partial = true
            }
            if (!visible) throw Error('画笔未绘制任何像素')
            if (medium === 'transparent' && !clear) throw Error('独立标志应保留透明背景')
            if ((medium === 'opaque' || medium === 'jpeg') && partial)
              throw Error('本画幅应完全铺满背景')
            return c.toDataURL(medium === 'jpeg' ? 'image/jpeg' : 'image/png', 1)
          },
          { width, height, medium, id, surface, locale },
        )
        .catch((error) => {
          throw Error(file + ' · ' + error.message)
        })
      if (issues.length) throw Error(file + ' · ' + issues[0])
      const header = medium === 'jpeg' ? 'data:image/jpeg;base64,' : 'data:image/png;base64,'
      if (!raw.startsWith(header)) throw Error(file + ' · 编码失败')
      const bytes = Buffer.from(raw.slice(header.length), 'base64')
      await receive(item, bytes)
    }
  } finally {
    await context.close()
  }
}
