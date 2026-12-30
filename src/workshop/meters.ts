import type { SoulMode, Stage } from '../engine/index.ts'
import type { Player } from '../player/index.ts'

type InspectorState =
  | SoulMode
  | Stage
  | NonNullable<Player['story']['inventory']['active']>
  | 'scene'
  | 'dialogue'
const names: Record<InspectorState, string> = {
  free: '@state.free',
  gravity: '@state.gravity',
  shot: '@state.shot',
  guard: '@state.guard',
  rail: '@state.rail',
  dash: '@state.dash',
  light: '@state.light',
  command: '@ui.action',
  target: '@ui.target',
  detail: '@state.detail',
  branch: '@ui.branch',
  escaped: '@ui.departed',
  timing: '@state.timing',
  log: '@state.log',
  speech: '@state.speech',
  wave: '@state.wave',
  won: '@ui.won',
  lost: '@ui.lost',
  scene: '@state.scene',
  dialogue: '@state.dialogue',
  shop: '@state.shop',
  bag: '@bag.bag',
  gear: '@bag.wear',
  buy: '@bag.buy',
  sell: '@bag.sell',
  recruits: '@bag.recruits',
  slot: '@state.slot',
}

/** @brief 采样每秒绘制次数。逻辑帧来自模拟器，不把暂停时的重绘当作时间推进。 */
export function meters(p: Player, list: HTMLElement) {
  const tr = p.i18n
  const items = new Map<string, { dt: HTMLElement; dd: HTMLElement }>()
  const visible = new Set<string>()
  let count = 0,
    basis = performance.now(),
    refresh = 0,
    fps = '—',
    revision = -1,
    last = -1
  function pair(key: string, value: string, code?: string) {
    let item = items.get(key)
    if (!item) {
      const dt = document.createElement('dt'),
        dd = document.createElement('dd')
      item = { dt, dd }
      dd.dataset.metric = key
      items.set(key, item)
      list.append(dt, dd)
    }
    visible.add(key)
    const title = key === 'TP' ? key : tr.t('tools.' + key)
    if (item.dt.textContent !== title) item.dt.textContent = title
    if (item.dd.textContent !== value) item.dd.textContent = value
    if (code !== undefined && item.dd.dataset.code !== code) item.dd.dataset.code = item.dd.title = code
  }
  return (now: number) => {
    count++
    if (now - basis > 550) {
      fps = ((1000 * count) / (now - basis)).toFixed(1)
      basis = now
      count = 0
    }
    if (now < refresh && revision === tr.version && (!p.paused || last === p.frames)) return
    last = p.frames
    revision = tr.version
    refresh = now + 175
    const a = p.arena,
      w = p.game.world,
      b = p.battle
    visible.clear()
    pair('fps', fps + ' · ' + p.frames)
    const status =
      a?.mode ??
      b?.stage ??
      (p.story.playing ? 'scene' : (p.story.inventory.active ?? (w.dialogue ? 'dialogue' : undefined)))
    const name = !status
      ? tr.t('map.' + w.room.id)
      : status.startsWith('user:')
        ? p.story.inventory.title(p.game) || status
        : tr.resolve(names[status] ?? status)
    pair(
      'scene',
      (p.mode === 'world' && p.testing ? tr.t('tools.test') + ' · ' : '') + name,
      status ?? w.room.id,
    )
    if (b) pair('turn', b.round + 1 + ' · ' + b.attempt)
    if (a || b) pair('TP', String(b?.combat.tp ?? a?.tp))
    if (a) {
      const box = a.board.current
      pair('pos', a.x.toFixed(1) + ', ' + a.y.toFixed(1))
      pair('shots', a.bullets.length + ' / ' + a.emitted)
      pair('seconds', a.time.toFixed(3) + ' · ' + a.shield.toFixed(2) + ' s')
      pair('graze', a.graze.count + ' · ' + a.graze.saved.toFixed(3) + ' s')
      pair(
        'box',
        Math.round(box.right - box.left) +
          '×' +
          Math.round(box.bottom - box.top) +
          ' · ' +
          Math.round((box.rotation * 180) / Math.PI) +
          '°',
      )
    } else if (!b) {
      pair('pos', w.hero.x.toFixed(1) + ', ' + w.hero.y.toFixed(1))
      const actor = w.nearby
      pair('actor', actor ? tr.resolve(actor.name) : '—', actor?.id ?? '')
      pair('sceneCount', w.npcs.length + ' · ' + w.trail.length)
    }
    for (const [key, { dt, dd }] of items) {
      const hidden = !visible.has(key)
      dt.toggleAttribute('hidden', hidden)
      dd.toggleAttribute('hidden', hidden)
    }
  }
}
