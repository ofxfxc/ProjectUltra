/** @file 只在新建的空白、断网页面中解码本工具刚刚写出的游戏画面，不执行游戏脚本。 */
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { digest } from '../runner.mjs'

async function difference([first, second]) {
  const width = 768,
    height = 432
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const raster = async (src) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + src
    await image.decode()
    if (image.naturalWidth !== width || image.naturalHeight !== height) throw Error('画布尺寸不符')
    ctx.clearRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0)
    return ctx.getImageData(0, 0, width, height)
  }
  const a = await raster(first),
    b = await raster(second)
  const s = a.data,
    t = b.data
  let x0 = width,
    y0 = height,
    x1 = 0,
    y1 = 0,
    pixels = 0
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i += 4) {
      if (s[i] !== t[i] || s[i + 1] !== t[i + 1] || s[i + 2] !== t[i + 2] || s[i + 3] !== t[i + 3]) {
        pixels++
        x0 = Math.min(x, x0)
        x1 = Math.max(x, x1)
        y0 = Math.min(y, y0)
        y1 = Math.max(y, y1)
        s[i] = 255
        s[i + 1] = 109
        s[i + 2] = 98
      } else {
        const l = (s[i] + 2 * s[i + 1] + s[i + 2]) / 16
        s[i] = 12 + l
        s[i + 1] = 17 + l
        s[i + 2] = 28 + l
      }
      s[i + 3] = 255
    }
  if (!pixels) return { pixels }
  ctx.putImageData(a, 0, 0)
  return {
    pixels,
    rect: { x: x0, y: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 },
    png: canvas.toDataURL().split(',')[1],
  }
}

async function png(dir, shot) {
  const file = await readFile(join(dir, 'screens', shot.file))
  if (digest(file) !== shot.sha256) throw Error('画面在对照期间发生变化')
  return file.toString('base64')
}

/** @brief 先比文件摘要。只解码文件不一致的配对，逐张释放浏览器和 Node 侧的二进制。 */
export async function paintChanges(browser, old, next, photos, add) {
  const changed = photos.filter((s) => s.before && s.after && s.before.sha256 !== s.after.sha256)
  if (!changed.length) return
  const context = await browser.newContext({ offline: true, serviceWorkers: 'block' })
  try {
    const page = await context.newPage()
    for (const entry of changed) {
      const { png: raw, ...data } = await page.evaluate(difference, [
        await png(old, entry.before),
        await png(next, entry.after),
      ])
      if (raw) {
        data.mask = 'pixels-' + entry.step + '.png'
        await add(data.mask, Buffer.from(raw, 'base64'))
      }
      entry.change = data
    }
  } finally {
    await context.close()
  }
}
