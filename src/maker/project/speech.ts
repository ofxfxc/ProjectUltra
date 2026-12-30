/** @file 可编排的地图对白。条件和动作同样适用于整行、某个选项或无声事件。 */
import { readSpeechStyle, type SpeechStyle } from './speech-style.ts'
import { readReel, type Reel } from './reel.ts'
import { patchKeys, type PatchKey } from './ground.ts'
import { ranges } from './limits.ts'
import { channels, writes, type Channel, type Write } from './signals.ts'
import { object, pick, integer, valid, translated, type Translation } from './schema.ts'

export const maxSpeech = { lines: 16, answers: 4, tests: 3, bytes: 1024 * 1024 } as const
export const speechLengths = { name: 20, text: 420, answer: 26, reply: 420 } as const
export const manners = ['plain', 'wave', 'shake', 'gold'] as const
export const speakers = ['none', 'guide', 'hero', 'ally', 'self'] as const

export interface TestFlag {
  key: PatchKey
  off?: boolean
}
/** @brief 在确认动作后改变场景。存在遭遇时等待胜利，失败不提交本行和所选分支。 */
export interface Decision {
  tests?: TestFlag[]
  any?: boolean
  send?: { channel: Channel; write: Write }
  challenge?: boolean
  /** @brief 独立遭遇 ID。省略时使用首场。 */
  battle?: string
}
export interface Answer extends Decision {
  text: Translation
  /** @brief 分支内的单独回应。说完回到主线，后续行可以继续检查本次选择写入的条件。 */
  reply?: Translation
}
export interface Speech extends Decision {
  text: Translation
  name?: Translation
  voice?: number
  speed?: number
  manner?: (typeof manners)[number]
  /** @brief 借用其他人物已绑定的头像时填写完整槽位名。去掉绑定后仍能读到整行文字。 */
  face?: (typeof speakers)[number] | `portrait/${string}`
  /** @brief 表情由头像的 face.<名称> 和 face.<名称>.talk 动作决定。 */
  expression?: string
  /** @brief 同一行台词和回答附言复用这份样式。 */
  panel?: SpeechStyle
  answers?: Answer[]
  /** @brief 等待本行确认前播放的分镜。跳过时不会自动提交本行。 */
  reel?: Reel
  /** @brief 不等待玩家确认。适用于改变场景和直接进入遭遇。 */
  auto?: boolean
}

export function emptyWords(): Translation {
  return { 'zh-CN': '', en: '', ja: '' }
}

/** @brief 发行时的逐项检验和单语打包共同使用这份清单。 */
export function* phrases(rows: Speech[]) {
  for (const [i, row] of rows.entries()) {
    yield { phrase: row.text, needed: !row.auto, index: i }
    for (const [track, s] of (row.reel?.tracks ?? []).entries())
      if (s.kind === 'caption') yield { phrase: s.text, needed: true, index: i, track }
    if (row.name) yield { phrase: row.name, needed: false, index: i }
    for (const [index, a] of (row.answers ?? []).entries()) {
      yield { phrase: a.text, needed: true, index: i, answer: index }
      if (a.reply) yield { phrase: a.reply, needed: true, index: i, answer: index }
    }
  }
}

function mark(src: Record<string, unknown>, key: string, label: string) {
  const v = src[key]
  valid(v === undefined || typeof v === 'boolean', label + '.' + key)
  return !!v
}
function tests(list: unknown, at: string): TestFlag[] {
  valid(Array.isArray(list) && list.length > 0 && list.length <= maxSpeech.tests, at)
  return Array.from(list, (entry, i) => {
    const label = at + '.' + i,
      t = object(entry, label)
    return {
      key: pick(patchKeys, t.key, label + '.key'),
      ...(mark(t, 'off', label) ? { off: true } : {}),
    }
  })
}
function decision(row: Record<string, unknown>, label: string): Decision {
  const out: Decision = {}
  if (row.tests !== undefined) out.tests = tests(row.tests, label + '.tests')
  if (mark(row, 'any', label) && out.tests) out.any = true
  if (mark(row, 'challenge', label)) out.challenge = true
  if (row.battle !== undefined) {
    valid(
      out.challenge &&
        typeof row.battle === 'string' &&
        /^(?:dusk|battle-[1-9][0-9]{0,7})$/.test(row.battle),
      label + '.battle',
    )
    out.battle = row.battle
  }
  if (row.send !== undefined) {
    const op = object(row.send, label + '.send')
    out.send = {
      channel: pick(channels, op.channel, label + '.send.channel'),
      write: pick(writes, op.write, label + '.send.write'),
    }
  }
  return out
}

function small(value: unknown, size: number, key: string) {
  const t = translated(value, size, key)
  valid(
    Object.values(t).every((s) => !s.includes('\n')),
    key,
  )
  return t
}
function answers(list: unknown, at: string): Answer[] {
  valid(Array.isArray(list) && list.length > 0 && list.length <= maxSpeech.answers, at)
  return Array.from(list, (entry, i) => {
    const label = at + '.' + i,
      a = object(entry, label)
    return {
      ...decision(a, label),
      text: small(a.text, speechLengths.answer, label + '.text'),
      ...(a.reply === undefined
        ? {}
        : { reply: translated(a.reply, speechLengths.reply, label + '.reply') }),
    }
  })
}

/** @brief 入口验证不执行剧情。不允许自动事件携带看不到的选项。 */
export function readSpeech(value: unknown, at: string): Speech[] {
  valid(Array.isArray(value) && value.length >= 1 && value.length <= maxSpeech.lines, at)
  return Array.from(value, (v, i) => {
    const label = at + '.' + i,
      row = object(v, label)
    const line: Speech = {
      ...decision(row, label),
      text: translated(row.text, speechLengths.text, label + '.text'),
    }
    if (row.name !== undefined) line.name = small(row.name, speechLengths.name, label + '.name')
    if (row.voice !== undefined) line.voice = integer(row.voice, ranges.voice, label + '.voice')
    if (row.speed !== undefined) line.speed = integer(row.speed, ranges.rate, label + '.speed')
    if (row.manner !== undefined) line.manner = pick(manners, row.manner, label + '.manner')
    if (row.face !== undefined) {
      if (typeof row.face === 'string' && row.face.startsWith('portrait/')) {
        valid(
          row.face.length <= 112 && row.face.slice(9).trim() && !/[\x00-\x1f]/.test(row.face),
          label + '.face',
        )
        line.face = row.face as Speech['face']
      } else line.face = pick(speakers, row.face, label + '.face')
    }
    if (row.expression !== undefined) {
      valid(
        typeof row.expression === 'string' && /^[\w.-]{1,64}$/.test(row.expression),
        label + '.expression',
      )
      line.expression = row.expression
    }
    if (row.panel !== undefined) line.panel = readSpeechStyle(row.panel, label + '.panel')
    if (row.reel !== undefined) line.reel = readReel(row.reel, label + '.reel')
    if (row.answers !== undefined) line.answers = answers(row.answers, label + '.answers')
    if (mark(row, 'auto', label)) {
      valid(!line.answers && !line.reel, label + '.auto')
      line.auto = true
    }
    return line
  })
}

/** @brief 将尖括号转义和全部语种算进同一个数据岛预算。与图集预算分开。 */
export function speechBytes(items: readonly { speech?: Speech[] }[]) {
  let size = 0
  for (const { speech } of items) {
    if (!speech) continue
    const serialized = JSON.stringify({ speech }).replaceAll('<', '\\u003c')
    size += new TextEncoder().encode(serialized).length
  }
  return size
}
