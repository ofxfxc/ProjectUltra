/** @file 仅在工作台加载。预览和实战使用同一套文字度量与排版。 */
import { styles, type BubbleStyle, type Player } from '../player/index.ts'
import { bubbleSample, invalidateBubble } from '../player/bubbles.ts'
import { downloadFile } from './files.ts'

const previewId = 'workshop/preview-bubble'
type Target = { id: string; index: number; count: number }
function luminance(hex: string) {
  return [0.2126, 0.7152, 0.0722].reduce((y, factor, i) => {
    const s = parseInt(hex.slice(i * 2 + 1, i * 2 + 3), 16) / 255
    return y + factor * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4)
  }, 0)
}

/** @brief 插件源码只插入验证过的数字、颜色、序列化的字体名和静态项目中的稳定键。预览文本不出现在插件中。 */
function moduleText(style: BubbleStyle, selector: Target | undefined, key: number) {
  return `/** @file ProjectUltra · Enemy bubble style. Adjust the values below, then load the file with F3. */
const style = ${JSON.stringify(style, null, 2)}
const target = ${JSON.stringify(selector ? { battle: selector.id, source: selector.index } : null)}

/** @param {import('project-ultra/player').PluginKit} kit */
export default function speech({ styles }) {
  return {
    id: 'bubble/design-${key}',
    api: 1,
    setup(scope) {
      return styles.bubble.patch(scope, (base, { battle, line }) => {
        if (target && (battle.id !== target.battle || line.source !== target.source)) return base
        return style
      })
    },
  }
}
`
}

export function bubbleTools(p: Player) {
  const get = (key: string) => document.getElementById('bubble-' + key)!
  const box = document.getElementById('bubbles') as HTMLDetailsElement
  const select = get('target') as HTMLSelectElement
  const img = get('preview') as HTMLImageElement
  const line = get('line') as HTMLTextAreaElement
  const prev = get('prev') as HTMLButtonElement
  const next = get('next') as HTMLButtonElement
  const live = get('live') as HTMLInputElement
  const align = get('align') as HTMLSelectElement
  const fields = Array.from(box.querySelectorAll<HTMLInputElement>('input:not([type=checkbox])'))
  const canvas = document.createElement('canvas')
  const c = canvas.getContext('2d')!
  const targets: Target[] = []
  const t = (id: string) => p.i18n.t('bubble.' + id)
  const input = (key: string) => get(key) as HTMLInputElement
  const num = (key: string) => input(key).valueAsNumber
  let page = 0,
    revision = -1,
    active = false
  let target: Target | undefined,
    style: BubbleStyle = {}
  function paint() {
    if (!box.open) return
    target = targets[select.selectedIndex - 1]
    const size = num('size')
    input('leading').min = String(size)
    const font = input('font').value.trim()
    style = {
      font: !font
        ? undefined
        : /^(system-ui|sans-serif|serif|monospace|cursive|fantasy)$/i.test(font)
          ? font
          : JSON.stringify(font),
      size,
      lineHeight: num('leading'),
      rows: num('rows'),
      balance: input('balance').checked,
      padding: num('padding'),
      tail: num('tail'),
      maxWidth: num('width'),
      align: align.value as BubbleStyle['align'],
      color: input('fg').value,
      background: input('bg').value,
      border: input('border').value,
    }
    for (const field of fields)
      if (field.type === 'range') field.nextElementSibling!.textContent = field.value
    const a = luminance(style.color!),
      b = luminance(style.background!)
    const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
    get('contrast').textContent =
      ratio < 4.5 ? p.i18n.t('bubble.contrast', { ratio: ratio.toFixed(2) }) : ''
    const sample = bubbleSample(
      c,
      line.value || line.placeholder,
      style,
      target?.count ?? 2,
      page,
      target?.index,
      p.project.heroes.length,
    )
    page = sample.page
    prev.disabled = page === 0
    next.disabled = page === sample.pages - 1
    const { w, h } = sample.body
    img.src = canvas.toDataURL()
    img.alt = line.value || line.placeholder
    get('page').textContent =
      page + 1 + ' / ' + sample.pages + ' · ' + w + '×' + h + ' · ' + sample.size + 'px'
  }

  function refresh() {
    if (!box.open) return
    if (active && !p.extensions.ids.includes(previewId)) live.checked = active = false
    if (revision === p.i18n.version) return
    revision = p.i18n.version
    const i = select.selectedIndex
    targets.length = 0
    select.replaceChildren(new Option(t('all')))
    for (const [id, entry] of Object.entries(p.project.encounters)) {
      entry.enemies.forEach((enemy, index) => {
        const name = p.i18n.resolve(enemy.name)
        select.add(new Option(name + ' · ' + id + ' #' + (index + 1)))
        targets.push({ id, index, count: entry.enemies.length })
      })
    }
    select.selectedIndex = Math.max(0, i)
    line.placeholder = t('line')
    paint()
  }
  box.ontoggle = () => {
    refresh()
    paint()
  }
  box.oninput = (e) => {
    if (e.target === live) return
    page = 0
    paint()
  }
  prev.onclick = () => {
    page--
    paint()
  }
  next.onclick = () => {
    page++
    paint()
  }
  live.onchange = () => {
    const message = get('error')
    message.textContent = ''
    try {
      if (live.checked) {
        p.extensions.install({
          id: previewId,
          api: 1,
          setup(scope) {
            return styles.bubble.patch(
              scope,
              (base, { battle, line }) =>
                target && (target.id !== battle.id || target.index !== line.source) ? base : style,
              1000,
            )
          },
        })
      } else if (!p.extensions.uninstall(previewId)) {
        live.checked = active && p.extensions.ids.includes(previewId)
        if (live.checked) message.textContent = p.i18n.t('plugin.used', { name: previewId })
      }
      active = live.checked
    } catch (error) {
      live.checked = active
      const reason = String(error instanceof Error ? error.message : error)
      message.textContent = p.i18n.t('plugin.failed', { reason })
      ;(p.battle?.events ?? p.arena?.events ?? p.game.events).diagnostics.fault(
        'module',
        'preview',
        error,
        previewId,
      )
    }
  }
  get('reset').onclick = () => {
    get('error').textContent = ''
    input('leading').min = '10'
    for (const f of fields) f.value = f.defaultValue
    select.selectedIndex = align.selectedIndex = page = 0
    input('balance').checked = true
    line.value = ''
    if (live.checked) live.click()
    paint()
  }
  get('export').onclick = () => {
    const key = select.selectedIndex
    downloadFile(
      'ultra-bubble-' + key + '.mjs',
      moduleText(style, target, key),
      'text/javascript;charset=utf-8',
    )
  }
  document.fonts?.addEventListener('loadingdone', () => {
    invalidateBubble(c)
    paint()
  })
  return refresh
}
