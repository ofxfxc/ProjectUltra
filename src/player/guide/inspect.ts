/** @file 在目标选择中查看详情。临时活动独占输入，退出时释放画笔和事件，战斗计划不变。 */
import { topActivity, type Encounter, type GameScope, type Text } from '../../engine/index.ts'
import { synchronous } from '../../engine/events/diagnostics.ts'
import { present } from '../activity.ts'
import { sfx, type Cue } from '../audio.ts'
import { layers } from '../layers.ts'
import type { TargetView } from '../battle/targets.ts'
import type { Typeface } from '../typography.ts'
import { addDock } from './button.ts'
import { targetGuideCard, type GuideCard } from './contents.ts'
import { guideHit, guideLayout, type GuideLayout } from './plan.ts'
import { paintGuide, type GuideView } from './paint.ts'

/** @brief 内容与布局分开。按钮可以只保留快捷键。内容回调只处理显示数据，剧情响应监听 menu:inspect。 */
export interface GuideOptions extends Typeface {
  button?: Text | false
  sound?: ((cue: Cue) => void) | false
  describe?: (v: Readonly<TargetView>, card: GuideCard) => GuideCard
  plan?: (v: Readonly<TargetView>, card: GuideCard, face: Typeface) => GuideLayout
}

/** @brief 为本场战斗当前目标打开详情。手动绘制时先调 drawBattle 再调 drawActivity。 */
export function openTargetGuide(b: Encounter, options: GuideOptions = {}, owner: GameScope = b.scope) {
  if (owner.events !== b.events) throw new TypeError('guide.owner')
  if (
    owner.disposed ||
    b.scope.disposed ||
    b.stage !== 'target' ||
    b.menu.suspend ||
    topActivity(b.events)
  )
    return
  const opt = b.options[b.cursor]
  if (!opt?.side) return
  const key = b.optionKey(opt),
    actor = b.combat.actor
  const current = () =>
    b.stage === 'target' &&
    actor === b.combat.actor &&
    b.options[b.cursor] &&
    b.optionKey(b.options[b.cursor]) === key &&
    !b.menu.suspend
  let frame: Readonly<TargetView> | undefined
  let layout: GuideLayout | undefined
  let index = 0
  let missing = false
  const sound = (cue: Cue) => {
    if (options.sound !== false) synchronous((options.sound ?? sfx)(cue))
  }
  return present(owner, {
    id: 'guide/' + key,
    start(a) {
      const scope = a.scope
      if (owner !== b.scope)
        scope.own(
          b.scope.own(() => {
            if (!scope.disposed) a.cancel()
          }),
        )
      // 捕获主题、作者和后装插件共同解析出的最终行，不从底层属性另画一套血量。
      layers.target.wrap(
        scope,
        (v, next) => {
          if (v.battle === b && v.selected && b.optionKey(v.button.opt) === key) frame = v
          next()
        },
        1000,
      )
      scope.on('locale:change', () => {
        frame = layout = undefined
        index = 0
      })
      sound('menu')
    },
    step({ activity, pressed, pointer }) {
      if (missing || !current()) {
        activity.cancel()
        return
      }
      const hit = pointer && pressed.has('ok') && layout ? guideHit(layout, pointer) : undefined
      const n = layout?.pages.length ?? 1
      const ok = pressed.has('ok') && !pointer
      if (hit === 'close' || pressed.has('back') || pressed.has('menu') || (ok && n === 1)) {
        sound('back')
        activity.finish()
        return
      }
      const up =
        hit === 'previous' || pressed.has('left') || pressed.has('up') || pressed.has('previous')
      const down =
        hit === 'next' || pressed.has('right') || pressed.has('down') || pressed.has('next') || ok
      if (n > 1 && up !== down) {
        index = (index + (up ? -1 : 1) + n) % n
        sound('move')
      }
    },
    draw(c) {
      const row = frame
      frame = undefined
      missing = !row
      if (!row) {
        layout = undefined
        return
      }
      const face = {
        font: options.font ?? row.style.font,
        size: options.size,
        lineHeight: options.lineHeight,
      }
      const core = targetGuideCard(row)
      const card = options.describe ? options.describe(row, core) : core
      synchronous(card)
      layout = options.plan ? options.plan(row, card, face) : guideLayout(c, card, face)
      synchronous(layout)
      if (!layout.pages.length || !layout.pages.every((r) => Array.isArray(r)))
        throw new RangeError('guide.pages')
      const view: GuideView = { ...row, c, card, layout, face, page: index % layout.pages.length }
      layers.guide.draw(b.events, view, () => paintGuide(view))
    },
  })
}

/** @brief 在此场战斗中安装可撤销的查看键。普通监听器先处理请求，可取消或自行打开另一活动。 */
export function targetGuide(b: Encounter, options: GuideOptions = {}, owner: GameScope = b.scope) {
  if (owner.events !== b.events || owner.disposed || b.scope.disposed) throw new TypeError('guide.owner')
  const scope = owner.fork(b.scope)
  const top = addDock(b, scope, options.button === false ? '' : (options.button ?? '@guide.tool'))
  scope.on(
    'menu:inspect',
    (e) => {
      if (
        !e.cancelled &&
        e.data.battle === b &&
        e.data.stage === 'target' &&
        top() &&
        e.data.index === b.cursor &&
        e.data.actor === b.combat.actor
      ) {
        const option = b.options[b.cursor]
        if (option && e.data.key === b.optionKey(option)) openTargetGuide(b, options, scope)
      }
    },
    { priority: -100 },
  )
  return () => scope.dispose()
}
