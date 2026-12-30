/** @file 从不可信剧本恢复弹幕时间轴。先断开引用，后检查图结构、时间与最坏情况下的开销。 */
import {
  inputInteger as integer,
  inputObject as object,
  inputChoice as pick,
  assertInput as valid,
} from '../author/index.ts'
import { readPicture } from './image.ts'
import { channels, writes } from './signals.ts'
import {
  aims,
  anchors,
  causes,
  controls,
  conditionKeys,
  cuesLimit,
  eventLimit,
  fireKeys,
  focusKeys,
  frameKeys,
  heartKeys,
  kinds,
  paints,
  projectileLimit,
  pulls,
  rules,
  shapes,
  soundKeys,
  spanRange,
  timeKeys,
  type Chart,
  type Cue,
  type Source,
} from './model.ts'

type Bounds = Record<string, readonly [number, number]>
function values<T extends Bounds>(keys: T, row: Record<string, unknown>, path: string) {
  const result = {} as Record<keyof T, number>
  for (const k of Object.keys(keys) as (keyof T & string)[])
    result[k] = integer(row[k], keys[k], path + '.' + k)
  return result
}
function flag(v: unknown, path: string) {
  valid(typeof v === 'boolean', path)
  return v
}
function id(v: unknown, path: string) {
  valid(typeof v === 'string' && /^[a-z][a-z0-9_-]{0,31}$/.test(v), path)
  return v
}
function condition(raw: unknown, path: string): Source {
  const w = object(raw, path)
  return {
    from: id(w.from, path + '.from'),
    on: pick(causes, w.on, path + '.on'),
    ...values(conditionKeys, w, path),
    consume: flag(w.consume, path + '.consume'),
  }
}
function send(v: unknown, path: string) {
  const pair = object(v, path)
  return {
    channel: pick(channels, pair.channel, path + '.channel'),
    write: pick(writes, pair.write, path + '.write'),
  }
}
export function readCue(v: unknown, path = 'cue'): Cue {
  const c = object(v, path)
  const kind = pick(kinds, c.kind, path + '.kind')
  valid(
    typeof c.title === 'string' && c.title.length <= 36 && !/[\0\r\n]/.test(c.title),
    path + '.title',
  )
  const common = {
    id: id(c.id, path + '.id'),
    title: c.title,
    enabled: flag(c.enabled, path + '.enabled'),
    ...values(timeKeys, c, path),
    ...(c.when === undefined ? {} : { when: condition(c.when, path + '.when') }),
  }
  switch (kind) {
    case 'fire': {
      const spec = values(fireKeys, c, path)
      valid(spec.warning < spec.life, path + '.warning')
      return {
        ...common,
        kind,
        ...spec,
        anchor: pick(anchors, c.anchor, path + '.anchor'),
        aim: pick(aims, c.aim, path + '.aim'),
        ...(c.end === undefined
          ? {}
          : { end: values(focusKeys, object(c.end, path + '.end'), path + '.end') }),
        shape: pick(shapes, c.shape, path + '.shape'),
        rule: pick(rules, c.rule, path + '.rule'),
        paint: pick(paints, c.paint, path + '.paint'),
        ...(c.image === undefined ? {} : { image: readPicture(c.image, path + '.image') }),
        persistent: flag(c.persistent, path + '.persistent'),
        outside: flag(c.outside, path + '.outside'),
        graze: flag(c.graze, path + '.graze'),
      }
    }
    case 'frame': {
      const spec = values(frameKeys, c, path)
      valid(!spec.sides || spec.sides >= 3, path + '.sides')
      return { ...common, kind, ...spec }
    }
    case 'heart':
      return {
        ...common,
        kind,
        ...values(heartKeys, c, path),
        mode: pick(controls, c.mode, path + '.mode'),
        pull: pick(pulls, c.pull, path + '.pull'),
      }
    case 'mark':
      return {
        ...common,
        kind,
        sound: pick(soundKeys, c.sound, path + '.sound'),
        ...(c.send === undefined ? {} : { send: send(c.send, path + '.send') }),
      }
  }
}

/** @brief 按每条来源的最大触发数估算。编辑器可在应用前显示实际超限的对象。 */
export function budget(cues: readonly Cue[]) {
  let shots = 0,
    events = 0
  for (const row of cues) {
    const n = (row.when?.limit ?? 1) * (row.kind === 'fire' ? row.repeat : 1)
    events += n
    if (row.kind === 'fire') shots += n * row.count
  }
  return { shots, events }
}

/** @brief 触发器只能指向本谱的发射轨。允许先写子弹再排母弹，与列表次序无关。 */
export function checkLinks(cues: readonly Cue[], path = 'chart') {
  const map = new Map<string, Cue>()
  for (const [i, c] of cues.entries()) {
    valid(!map.has(c.id), path + '.cues[' + i + '].id')
    map.set(c.id, c)
  }
  for (const [i, c] of cues.entries()) {
    const seen = new Set<string>()
    let node = c
    while (node.when) {
      const base = path + '.cues[' + i + '].when'
      seen.add(node.id)
      const from = node.when.from
      valid(!seen.has(from), base + '.cycle')
      const parent = map.get(from)
      valid(parent?.kind === 'fire', base + '.from')
      node = parent
    }
  }
}

/** @brief 从外部数据构建独立副本。检查字段、循环引用、触发上限和同一波内的最大发射数。失败时用字段路径抛出 RangeError。 */
export function readChart(raw: unknown, path = 'chart'): Chart {
  const data = object(raw, path)
  valid(Array.isArray(data.cues) && data.cues.length <= cuesLimit, path + '.cues')
  const duration = integer(data.duration, spanRange, path + '.duration')
  const cues = Array.from(data.cues, (v, i) => {
    const p = path + '.cues[' + i + ']'
    const c = readCue(v, p)
    valid(c.at < duration, p + '.at')
    if (c.kind === 'fire' && !c.when) valid(c.anchor !== 'contact' && c.aim !== 'heading', p + '.when')
    return c
  })
  checkLinks(cues, path)
  const { shots, events } = budget(cues)
  valid(shots <= projectileLimit, path + '.projectiles')
  valid(events <= eventLimit, path + '.events')
  const credit = data.credit
  valid(
    credit === undefined ||
      (typeof credit === 'string' && credit.length <= 1024 && !/[\r\0]/.test(credit)),
    path + '.credit',
  )
  return { grid: flag(data.grid, path + '.grid'), duration, cues, ...(credit && { credit }) }
}
