/** @file 小型冒险的可交换数据格式。所有数值为整数，播放时才转换为秒和弧度。 */
import { readOpening, type Opening } from './opening.ts'
import { readImprint, type Imprint } from './imprint.ts'
import { readCrew } from './crew/read.ts'
import type { Crew } from './crew/model.ts'
import { readArtBook, type ArtBook } from '../../author/index.ts'
import { readSupplies } from './supplies/read.ts'
import { checkSupplies } from './supplies/check.ts'
import type { Supplies } from './supplies/model.ts'
import { readNames, type ChannelNames } from './channel-names.ts'
import type { Lineup } from './lineups.ts'
import { readLineups } from './read-lineups.ts'
import { readAtlas, type Atlas } from './atlas.ts'
import { readBattleLook, type BattleLook } from '../../player/index.ts'
import {
  controls,
  readChart,
  type Chart,
  brushes,
  readBacking,
  type WaveBacking,
} from '../../chart/index.ts'
import { integer, valid, pick, object, languages, menus, type Locale } from './schema.ts'
export { languages, menus, type Locale } from './schema.ts'

import type { Role, Roster } from './members.ts'
import { readRoster } from './formation.ts'
import { readTuning, type Tuning } from './tuning.ts'
import { ranges, textLimits, maxWaves } from './limits.ts'
export { ranges, textLimits } from './limits.ts'

export type Field = keyof typeof textLimits
export type Lines = Record<Field, string>
export const fields = Object.keys(textLimits) as Field[]
export const modes = controls
export const delivery = ['plain', 'wave', 'shake', 'gold'] as const
export { brushes }
export type Brush = (typeof brushes)[number]

/** @brief 八列依时间播放。每个字符串从上到下记录八条入射道，举盾时为从上顺时针的八个方位。 */
export interface Score extends WaveBacking {
  /** @brief 可选的发射、变框、能力与信号时间轴。未设置时只读八拍。 */
  chart?: Chart
}

/** @brief 同一份数据用于编辑、实战和下载的 TypeScript 工程。 */
export interface Draft extends Role, Roster, Atlas {
  format: 'ultra.pier/1'
  id: string
  locale: Locale
  multilingual: boolean
  /** @brief 随游戏一同发布的作品署名、短名、版本与声明。 */
  imprint?: Imprint
  opening?: Opening
  /** @brief A 至 P 的共享译名。改名不迁移关卡进度。 */
  channelNames?: ChannelNames
  lines: Record<Locale, Lines>
  voice: number
  rate: number
  effect: (typeof delivery)[number]
  menu: (typeof menus)[number]
  /** @brief 固定席位、属性与共享法术表。省略时使用兼容的双人阵容。 */
  crew?: Crew
  /** @brief 队伍库存、装备和店铺。未启用时兼容原有茶和旧进度。 */
  supplies?: Supplies
  tuning?: Tuning
  /** @brief 只携带作者改动过的外观。旧稿没有这个字段。 */
  look?: BattleLook
  /** @brief 可选的离线原画与分配表。没有绑定的角色使用默认美术。 */
  art?: ArtBook
  waves: Score[]
  /** @brief 各场次复用角色库。未启用时按原有顺序安排一场。 */
  lineups?: Lineup[]
}

function number(source: Record<string, unknown>, key: keyof typeof ranges) {
  return integer(source[key], ranges[key], key)
}

function readScore(value: unknown, index: number): Score {
  const w = object(value, 'wave')
  return {
    ...(w.chart === undefined ? {} : { chart: readChart(w.chart, 'waves[' + index + '].chart') }),
    ...readBacking(w),
  }
}

/**
 * @brief 只读取声明过的字段，拒绝越界参数和未来格式。允许编辑未完成的空白句子。
 * @param value 仅接受 JSON 数据，绝不执行导入内容。
 * @return 与原始对象完全分离的剧本。
 */
export function readDraft(value: unknown): Draft {
  const src = object(value, 'draft')
  valid(src.format === 'ultra.pier/1', 'format')
  valid(typeof src.id === 'string' && /^pier-[a-f0-9]{16}$/.test(src.id), 'id')
  valid(typeof src.multilingual === 'boolean', 'multilingual')
  const lines = {} as Draft['lines'],
    text = object(src.lines, 'lines')
  for (const lang of languages) {
    const l = object(text[lang], lang),
      target = {} as Lines
    for (const key of fields) {
      const val = l[key]
      valid(
        typeof val === 'string' && val.length <= textLimits[key] && !/[\u0000\r]/.test(val),
        lang + '.' + key,
      )
      target[key] = val
    }
    lines[lang] = target
  }
  valid(Array.isArray(src.waves) && src.waves.length >= 1 && src.waves.length <= maxWaves, 'waves')
  const voice = number(src, 'voice')
  const atlas = readAtlas(src)
  const look = src.look === undefined ? undefined : readBattleLook(src.look)
  const imprint = readImprint(src.imprint)
  const draft: Draft = {
    format: src.format,
    id: src.id,
    locale: pick(languages, src.locale, 'locale'),
    multilingual: src.multilingual,
    ...(imprint ? { imprint } : {}),
    ...(src.channelNames === undefined ? {} : readNames(src.channelNames)),
    lines,
    voice,
    // 早期草稿没有单独的敌人选项。按旧算法迁移一次，此后两者各自独立。
    enemyVoice: src.enemyVoice === undefined ? (voice + 2) % 8 : number(src, 'enemyVoice'),
    rate: number(src, 'rate'),
    effect: pick(delivery, src.effect, 'effect'),
    hp: number(src, 'hp'),
    mercy: number(src, 'mercy'),
    menu: pick(menus, src.menu, 'menu'),
    ...(src.supplies === undefined ? {} : { supplies: readSupplies(src.supplies) }),
    ...(src.crew === undefined ? {} : { crew: readCrew(src.crew) }),
    ...(src.tuning === undefined ? {} : { tuning: readTuning(src.tuning) }),
    ...(src.art === undefined ? {} : { art: readArtBook(src.art) }),
    ...(look && Object.keys(look).length ? { look } : {}),
    ...atlas,
    waves: src.waves.map(readScore),
    ...readRoster(src, src.waves.length),
  }
  if (src.opening !== undefined) draft.opening = readOpening(src.opening, draft.art)
  const lineups = readLineups(src.lineups, draft)
  if (lineups) draft.lineups = lineups
  checkSupplies(draft)
  return draft
}
