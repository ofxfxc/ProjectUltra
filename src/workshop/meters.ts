import type { Player } from '../player/index.ts'

/** @brief 采样每秒绘制次数。逻辑帧来自模拟器，不把暂停时的重绘当作时间推进。 */
export function meters(p: Player, list: HTMLElement) {
  const tr = p.i18n
  const items = new Map<string, { dt: HTMLElement; dd: HTMLElement }>()
  let count = 0,
    basis = performance.now(),
    refresh = 0,
    fps = '—',
    revision = -1,
    last = -1
  function pair(key: string, value: string) {
    let item = items.get(key)
    if (!item) {
      const dt = document.createElement('dt'),
        dd = document.createElement('dd')
      item = { dt, dd }
      dd.dataset.metric = key
      items.set(key, item)
      list.append(dt, dd)
    }
    item.dt.textContent = key === 'TP' ? key : tr.t('tools.' + key)
    item.dt.hidden = item.dd.hidden = false
    if (item.dd.textContent !== value) item.dd.textContent = value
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
    for (const { dt, dd } of items.values()) dt.hidden = dd.hidden = true
    pair('fps', fps + ' · ' + p.frames)
    const status =
      b?.stage ??
      (p.story.playing ? 'scene' : (p.story.inventory.active ?? (w.dialogue ? 'dialogue' : w.room.id)))
    pair(
      'scene',
      (p.mode === 'world' && p.testing ? tr.t('tools.test') + ' · ' : '') + (a?.mode ?? status),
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
      pair('actor', w.nearby?.id ?? '—')
      pair('sceneCount', w.npcs.length + ' · ' + w.trail.length)
    }
  }
}
