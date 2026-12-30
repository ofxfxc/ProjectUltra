/** @file 将物件对白编译为标准 Line 和 Choice。所有分支都经过对话拦截器和剧情提交流程。 */
import type { Event, Gate, Line, Condition, Choice } from '../../engine/index.ts'
import { challenge } from './lineups.ts'
import { send } from './signals.ts'
import { gateName } from './ground-story.ts'
import type { Decision, Speech } from './speech.ts'
import type { Locale } from './schema.ts'
import type { Piece } from './pieces.ts'

const style = { plain: '', shake: '{shake:1}', wave: '{wave:2}', gold: '{color:#ffcd57}' }
const key = (p: Piece, i: number) => p.id + '.line.' + i

export const panelId = (p: Piece, i: number) => key(p, i) + '.panel'
export const reelId = (p: Piece, i: number) => key(p, i) + '.reel'

/** @brief 使用稳定的物件编号区分同名发言人。语种切换只改变词条，分支游标保持不变。 */
export function speechText(p: Piece, locale: Locale, fallback: string) {
  const dict: Record<string, string> = {}
  for (const [i, row] of (p.speech ?? []).entries()) {
    const name = key(p, i)
    const effect = style[row.manner ?? 'plain'] + (row.expression ? '{face:' + row.expression + '}' : '')
    dict[name] = effect + (row.text[locale].trim() ? row.text[locale] : '…')
    for (const [index, track] of (row.reel?.tracks ?? []).entries())
      if (track.kind === 'caption') dict[reelId(p, i) + '.' + index] = track.text[locale].trim() || '…'
    if (row.name) dict[name + '.name'] = row.name[locale].trim() || p.label?.[locale].trim() || fallback
    for (const [index, answer] of (row.answers ?? []).entries()) {
      const base = name + '.pick.' + index
      dict[base] = answer.text[locale].trim() || '…'
      if (answer.reply)
        dict[base + '.reply'] = effect + (answer.reply[locale].trim() ? answer.reply[locale] : '…')
    }
  }
  return dict
}

/** @brief 每行在到达时求值。选项单独筛选。编排顺序就是事件顺序。 */
export function actionFor(d: Decision): Event & Gate {
  const event: Event & Gate = {}
  if (d.tests?.length) {
    const tests = d.tests.map(({ key, off }): Condition => {
      const flag = { flag: gateName(key) }
      return off ? { not: flag } : flag
    })
    event.when = d.any ? { any: tests } : { all: tests }
  }
  if (d.challenge) Object.assign(event, challenge(d.battle))
  const step = d.send
  if (step)
    event.run = ({ world }) => {
      send(world, step.channel, step.write)
    }
  return event
}

type Portraits = boolean | Readonly<Record<string, unknown>>

/** @brief 对话头像和地图物件可独立存活。缺少自定义绑定时退回全宽排版。 */
function picture(p: Piece, face: Speech['face'], custom: Portraits) {
  if (face === 'hero') return '0'
  if (face === 'ally') return '1'
  if (face === 'guide') return 'guide'
  const slot = face === 'self' ? 'portrait/' + p.id : face
  if (!slot || slot === 'none') return
  const ready = typeof custom === 'boolean' ? custom && face === 'self' : Object.hasOwn(custom, slot)
  return ready ? slot.slice('portrait/'.length) : undefined
}
function presentation(p: Piece, row: Speech, name: string, custom: Portraits) {
  const portrait = picture(p, row.face, custom)
  return {
    ...(portrait ? { portrait } : {}),
    ...(row.name ? { speaker: name + '.name' } : {}),
    ...(row.voice !== undefined ? { voice: row.voice } : {}),
    ...(row.speed !== undefined ? { speed: row.speed } : {}),
  }
}

/** @brief 未配置专属头像时不预留空位。回复沿用发言人的音色与头像，不会重复提交动作。 */
export function conversation(p: Piece, custom: Portraits = false): Line[] {
  if (!p.speech) return [{ text: '@' + p.id }]
  return p.speech.map((row, i) => {
    const name = '@' + key(p, i)
    const person = { ...presentation(p, row, name, custom), ...(row.panel && { layout: panelId(p, i) }) }
    // 有选项的行把默认遭遇交给选中的分支，确保只为实际进入的一场写入结局。
    const shared = row.challenge && row.answers?.length
    const base = shared ? { ...row, challenge: false } : row
    const line: Line = { ...person, ...actionFor(base), text: row.auto ? '' : name }
    if (row.reel) line.scene = reelId(p, i)
    if (row.auto) line.auto = true
    if (row.answers)
      line.choices = row.answers.map((entry, index): Choice => {
        const text = name + '.pick.' + index
        return {
          text,
          ...actionFor(
            shared && !entry.challenge ? { ...entry, challenge: true, battle: row.battle } : entry,
          ),
          ...(entry.reply ? { lines: [{ ...person, text: text + '.reply' }] } : {}),
        }
      })
    return line
  })
}
