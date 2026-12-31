/** @file 发射轨的图集、动画和图层。原图读入局部副本，切轨和关窗都会取消迟到的回调。 */
import type { ArtSource, SpriteAsset } from '../../../author/index.ts'
import { drawAsset } from '../../../player/index.ts'
import { readArtwork } from '../../art/files.ts'
import { inkScale } from '../../../chart/ink.ts'
import { glints, glintTags } from '../../art/market/glints.ts'
import {
  orientations,
  pictureFits,
  blends,
  spriteBounds,
  hasPicture,
  type Picture,
} from '../../../chart/image.ts'
import type { Fire } from '../../../chart/model.ts'
import { report } from '../art/report.ts'
import { hint, setText } from '../dom.ts'
import type { Session } from '../state.ts'
import type { ChartBook } from './book.ts'
import { choose, fields, info } from './fields.ts'
import { binding } from './palette.ts'
import type { ChartUI } from './ui.ts'

function tile(asset: SpriteAsset, name: string) {
  const board = document.createElement('canvas')
  board.width = board.height = 48
  board.setAttribute('aria-hidden', 'true')
  const c = board.getContext('2d')!
  const pose = [{ name }]
  const style = { anchor: { x: 0.5, y: 0.5 }, scale: inkScale(asset, name, 42, 42) }
  function draw(time: number) {
    c.clearRect(0, 0, 48, 48)
    drawAsset(c, asset, 24, 24, pose, time, style)
  }
  draw(0)
  return { board, draw }
}

function gallery(
  root: HTMLElement,
  ui: ChartUI,
  active: ArtSource | undefined,
  image: Picture | undefined,
  pick: (clip: string) => void,
) {
  const group = document.createElement('div')
  group.className = 'chart-swatches across'
  group.setAttribute('role', 'group')
  group.setAttribute('aria-label', ui.tr('market'))
  const sheet = glints()
  for (const clip of glintTags) {
    const el = document.createElement('button')
    const selected = active?.asset.pixels === sheet.pixels && image?.clip === clip
    el.setAttribute('aria-pressed', String(selected))
    el.dataset.glint = clip
    hint(el, ui.tr(clip))
    const { board } = tile(sheet, clip)
    el.append(board)
    el.onclick = () => pick(clip)
    group.append(el)
  }
  root.append(group)
}

/** @brief 缩略图从当前动作第一帧起播。低动态偏好下仅显示首帧，不占用战斗模拟的时钟。 */
function sample(root: HTMLElement, b: ChartBook, ui: ChartUI, source: ArtSource, image: Picture) {
  const { board, draw } = tile(source.asset, image.clip)
  board.className = 'chart-pose'
  root.append(board)
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  let last = performance.now(),
    time = 0
  function tick() {
    if (!board.isConnected || ui.signal.aborted) return
    const at = performance.now()
    const row = b.row
    const rate = row?.kind === 'fire' ? row.image?.rate : undefined
    time += (Math.min(120, at - last) * (rate ?? 100)) / 100000
    last = at
    draw(time)
    setTimeout(tick, 50)
  }
  setTimeout(tick, 50)
}

/** @brief 可以保留缺失引用进行修复。显示占位选项时不把其他图集误当成原来的选择。 */
export function imageForm(root: HTMLElement, s: Session, b: ChartBook, ui: ChartUI, c: Fire) {
  const { palette, tr } = ui
  const { image } = c
  const active = palette.all.find((v) => v.id === image?.source)
  const error = document.createElement('small')
  error.setAttribute('role', 'alert')
  error.className = 'chart-image-error across'
  function select(source?: ArtSource, clip?: string) {
    ui.change(
      b.update((row) => {
        if (row.kind !== 'fire') return
        if (!source) {
          delete row.image
          return
        }
        const pose = binding(source)
        row.image = { ...pose, ...row.image, source: pose.source, clip: clip ?? pose.clip }
      }),
      true,
    )
  }
  gallery(root, ui, active, image, (clip) => {
    try {
      select(palette.add(tr('market'), glints()), clip)
    } catch (e) {
      setText(error, s.tr(report(e)))
    }
  })
  const ids = ['', ...palette.all.map((v) => v.id)]
  if (image && !active) ids.push(image.source)
  choose(
    root,
    'image-source',
    tr('imageSource'),
    image?.source ?? '',
    ids,
    (v, i) => (v ? (palette.all[i - 1]?.name ?? '⚠') + ' · ' + v : tr('base')),
    (key) => select(palette.all.find((v) => v.id === key)),
    true,
  )
  const missing = image && !hasPicture(ui.palette.preview.art, image)
  if (missing) setText(error, tr('missing'))
  root.append(error)
  if (image && active) {
    const f = fields(root, b, ui, (v) => (v as Fire).image!, 'image-')
    const labels = Object.keys(active.asset.clips)
    if (missing) labels.push(image.clip)
    const group = document.createElement('div')
    group.className = 'chart-pose-row across'
    if (!missing) sample(group, b, ui, active, image)
    choose(
      group,
      'image-clip',
      tr('clip'),
      image.clip,
      labels,
      (v) => {
        if (missing && v === image.clip) return '⚠ ' + v
        const key = active.asset.pixels === glints().pixels ? glintTags.find((k) => k === v) : undefined
        return key ? tr(key) + ' · ' + v : v
      },
      (key) => select(active, key),
    )
    root.append(group)
    f.choice('fit', pictureFits, 'imageFit', (v) => tr(v === 'frame' ? 'imageFrame' : v), true)
    f.choice('turn', orientations, 'imageTurn', (v) => tr(v === 'body' ? 'spinBody' : v))
    f.choice('draw', blends, 'blend', (v) => tr(v === 'over' ? 'foreground' : v))
    f.number('scale', spriteBounds.scale, 'imageScale')
    f.number('rate', spriteBounds.rate, 'imageRate')
    info(root, tr('imageInfo'))
  }
  const upload = document.createElement('input')
  upload.type = 'file'
  upload.id = 'chart-image-file'
  upload.accept = '.png,.json'
  upload.hidden = true
  upload.multiple = true
  const load = document.createElement('button')
  load.id = 'chart-import'
  load.className = 'across'
  setText(load, tr('import'))
  load.onclick = () => upload.click()
  const current = () => upload.isConnected && !ui.signal.aborted && b.row?.id === c.id
  upload.onchange = async () => {
    if (!upload.files?.length || load.disabled) return
    load.disabled = true
    try {
      const file = await readArtwork(upload.files)
      if (!current()) return
      if ('book' in file) {
        setText(error, tr('bookOnly'))
        return
      }
      select(palette.add(file.name, file.asset))
    } catch (e) {
      if (current()) setText(error, s.tr(report(e)))
    } finally {
      upload.value = ''
      load.disabled = false
    }
  }
  root.append(upload, load)
  info(root, tr('importHelp'))
}
