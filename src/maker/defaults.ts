/** @file 三语起始剧本、八拍图样和预设选项。 */
import { originalMap } from './project/placement.ts'
import { messages } from '../../starter/src/messages.ts'
import type { Verse } from './project/members.ts'
import { fields, languages, type Draft, type Lines, type Locale, type Score } from './project/draft.ts'

const taunts = {
  'zh-CN': '别眨眼。{wait:0.2}我要借你一阵风。',
  en: 'Eyes open.{wait:0.2} Let me lend you a breeze.',
  ja: '目を開けて。{wait:0.2}風を貸してあげる。',
}

/** @brief 文章作为纯文本编辑。需要的语音、表情和文字效果由游戏工厂生成。 */
export function starterLines(tag: Locale): Lines {
  const src = { ...messages[tag], taunt: taunts[tag] }
  const lines = {} as Lines
  for (const key of fields) lines[key] = src[key].replace(/\{[^{}]+\}/g, '')
  return lines
}

/** @brief 默认编队的个人台词，在创建时复制进剧本。 */
export function companion(role: number, tag: Locale): Verse {
  if (role % 3 === 1) {
    if (tag === 'ja')
      return {
        moth: 'バラオウギ',
        dance: '一礼する',
        sing: 'アンコール',
        taunt: '幕はまだ下ろさないで。',
      }
    if (tag === 'en')
      return {
        moth: 'Rose Fan',
        dance: 'Take a bow',
        sing: 'Encore',
        taunt: 'Leave the curtain up a little longer.',
      }
    return { moth: '霞扇蝶', dance: '欠身回礼', sing: '喊安可', taunt: '别急着落幕呀。' }
  }
  if (role % 3 === 2) {
    if (tag === 'ja')
      return {
        moth: '月の織り子',
        dance: '糸をほどく',
        sing: '月を織る',
        taunt: '夜明けまでに、あと一針。',
      }
    if (tag === 'en')
      return {
        moth: 'Moon Weaver',
        dance: 'Untangle',
        sing: 'Weave moonlight',
        taunt: 'One more stitch before dawn.',
      }
    return { moth: '月梭蝶', dance: '解开线头', sing: '织月光', taunt: '天亮前，还差一针。' }
  }
  const { moth, dance, sing, taunt } = starterLines(tag)
  return { moth, dance, sing, taunt }
}

/** @brief 每个预设只有八个时间点，可在格子里逐发调整。 */
export function preset(mode: Score['mode']): Score {
  const dots = (rows: number[]) => rows.map((n) => '.'.repeat(n) + 'o' + '.'.repeat(7 - n))
  const space = (gaps: number[]) => gaps.map((n) => 'o'.repeat(n) + '...' + 'o'.repeat(5 - n))
  const columns = {
    free: space([2, 3, 4, 3, 2, 1, 2, 3]),
    guard: dots([2, 4, 6, 0, 3, 1, 7, 5]),
    shot: [
      '..oo....',
      '...oo...',
      '..o..o..',
      '...*....',
      '.oo..oo.',
      '...oo...',
      '....+...',
      '..oooo..',
    ],
    gravity: [
      '......oo',
      '.....ooo',
      '...*....',
      'ooo....o',
      '....+...',
      '......oo',
      '........',
      '.....ooo',
    ],
    dash: [
      '..o..o..',
      '..ooo...',
      '...oo...',
      '...*....',
      '.oooooo.',
      '.....oo.',
      '....++..',
      '..oooo..',
    ],
    light: [
      '.o......',
      '...o....',
      '.....o..',
      '......o.',
      '....o...',
      '..o.....',
      '....o...',
      '...o....',
    ],
    rail: space([3, 2, 1, 0, 1, 2, 3, 4]),
  }[mode]
  return {
    mode,
    columns,
    speed: mode === 'guard' ? 109 : 148,
    beat: mode === 'gravity' ? 940 : 740,
    damage: 9,
    tilt: 0,
  }
}

/** @brief 同一草稿重新导出会保留 ID，新开作品独占存档。 */
export function fresh(locale: Locale = 'zh-CN'): Draft {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(8)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  const lines = {} as Draft['lines']
  for (const tag of languages) lines[tag] = starterLines(tag)
  return {
    format: 'ultra.pier/1',
    id: 'pier-' + id,
    locale,
    multilingual: false,
    lines,
    voice: 4,
    enemyVoice: 6,
    rate: 30,
    effect: 'plain',
    hp: 88,
    mercy: 40,
    menu: 'steady',
    map: originalMap(),
    waves: [preset('free')],
  }
}
