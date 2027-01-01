/** @file 《少了一寸的影子》商店画笔。画面和字标分别构图，不访问游戏页、存档或网络。 */
import type { Artwork, Request } from '../plates.ts'
import { landscape, portrait, panorama, closeup, icon } from './seaside.ts'
import { mark } from './logo.ts'
import { fill } from './paper.ts'

/** @brief 使用相对宽度排版。以字标实际中心对齐，避免不同语言共用绝对坐标。 */
function label({ ctx, locale, width, height }: Request, ratio: number, x: number, y: number) {
  const c = mark(locale!)
  const w = Math.round(width * ratio),
    h = Math.round((w * c.height) / c.width)
  ctx.drawImage(c, Math.round(width * x - w / 2), Math.round(height * y - h / 2), w, h)
}
function dim({ ctx, width, height }: Request, vertical = false) {
  const fade = ctx.createLinearGradient(0, 0, vertical ? 0 : width, vertical ? height : 0)
  fade.addColorStop(0, '#090422cb')
  fade.addColorStop(vertical ? 0.27 : 0.45, '#09042291')
  fade.addColorStop(vertical ? 0.5 : 0.62, '#110a3100')
  ctx.fillStyle = fade
  ctx.fillRect(0, 0, width, height)
}
export default {
  languages: [
    { locale: 'en', suffix: 'english' },
    { locale: 'zh-CN', suffix: 'schinese' },
    { locale: 'ja', suffix: 'japanese' },
  ],
  draw(job) {
    const { id, ctx } = job
    switch (id) {
      case 'app':
      case 'shortcut':
        return fill(ctx, icon(id === 'shortcut'))
      case 'hero':
        return fill(ctx, panorama())
      case 'background':
        fill(ctx, landscape())
        ctx.fillStyle = '#0e09258e'
        ctx.fillRect(0, 0, job.width, job.height)
        return
      case 'logo':
        return label(job, 0.98, 0.5, 0.5)
      case 'small':
        fill(ctx, closeup())
        dim(job)
        return label(job, 0.64, 0.34, 0.51)
      case 'vertical':
      case 'capsule':
        fill(ctx, portrait(id === 'capsule'))
        dim(job, true)
        return label(job, 0.84, 0.5, id === 'capsule' ? 0.18 : 0.207)
      case 'cover':
        fill(ctx, landscape(), 0.9)
        dim(job)
        return label(job, 0.565, 0.314, 0.256)
      default:
        fill(ctx, landscape(), 0.88, 0.42)
        dim(job)
        label(job, 0.535, 0.282, 0.51)
    }
  },
} satisfies Artwork
