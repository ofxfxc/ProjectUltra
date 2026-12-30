/** @file 按场合提供可选动作。自定义标签不要求跟随本页用语命名。 */
import { walkingPoses, type SpriteRequest } from '../../../player/index.ts'
import type { Direction } from '../../../engine/index.ts'
import { languages, type Locale } from '../../project/draft.ts'

const titles = {
  idle: ['待机', 'Idle', '待機'],
  speak: ['对白', 'Speaking', '会話中'],
  talk: ['发声', 'Mouth open', '発声'],
  left: ['左', 'Left', '左'],
  right: ['右', 'Right', '右'],
  up: ['上', 'Up', '上'],
  down: ['下', 'Down', '下'],
  run: ['跑步', 'Run', '走る'],
  walk: ['行走', 'Walk', '歩く'],
  ko: ['倒下', 'Downed', 'ダウン'],
  alert: ['警觉', 'Alert', '警戒'],
  chase: ['追击', 'Chase', '追跡'],
  patrol: ['巡逻', 'Patrol', '巡回'],
  return: ['归位', 'Return', '帰還'],
  search: ['搜寻', 'Search', '捜索'],
  guard: ['防御', 'Guard', '防御'],
  hit: ['受击', 'Hit', '被弾'],
  attack: ['攻击', 'Attack', '攻撃'],
  item: ['使用物品', 'Item', 'アイテム'],
  act: ['行动', 'Act', '行動'],
  cast: ['出招', 'Cast', '発動'],
  victory: ['胜利', 'Victory', '勝利'],
  prepare: ['起手', 'Windup', '予備動作'],
  hold: ['保持', 'Hold', '維持'],
  release: ['发射', 'Release', '発射'],
  recover: ['收招', 'Recovery', '戻り'],
  tired: ['疲惫', 'Tired', '疲れ'],
  ready: ['可饶恕', 'Spareable', '見逃せる'],
  dodge: ['闪避', 'Dodge', '回避'],
  hurt: ['受击', 'Hit', '被弾'],
  block: ['格挡', 'Block', 'ガード'],
  spared: ['获饶恕', 'Spared', '見逃し'],
  defeated: ['战败', 'Defeated', '敗北'],
  frozen: ['冰封', 'Frozen', '氷結'],
  pacified: ['安抚', 'Pacified', '鎮静'],
  on: ['开启状态', 'Active', 'オン'],
  off: ['关闭状态', 'Inactive', 'オフ'],
  turnOn: ['开启瞬间', 'Switch on', '起動時'],
  turnOff: ['关闭瞬间', 'Switch off', '停止時'],
}
export function motionTitle(key: string, locale: Locale) {
  const lang = languages.indexOf(locale)
  return key
    .split('.')
    .map((k) => (Object.hasOwn(titles, k) ? titles[k as keyof typeof titles][lang] : k))
    .join(' · ')
}
const walk = ['idle', 'walk', 'run'].flatMap((name) => [
  name,
  ...['left', 'right', 'down', 'up'].map((dir) => name + '.' + dir),
])
const commands = ['attack', 'cast', 'act', 'item'].flatMap((n) => [n, n + '.prepare', n + '.recover'])
export const roles = {
  enemy: [
    'idle',
    'speak',
    'talk',
    'hurt',
    'dodge',
    'block',
    'tired',
    'ready',
    'cast',
    'cast.prepare',
    'cast.hold',
    'cast.release',
    'cast.recover',
    'spared',
    'defeated',
    'frozen',
    'pacified',
  ],
  walker: [...walk, 'ko'],
  hunter: [...walk, 'patrol', 'alert', 'chase', 'search', 'return'],
  guide: ['idle', 'speak'],
  portrait: ['idle', 'talk'],
  object: ['idle', 'off', 'turnOn', 'on', 'turnOff', 'speak'],
  pickup: ['idle'],
  party: ['idle', 'guard', 'hit', 'ko', 'victory', ...commands],
  card: ['idle', 'hit'],
  bag: ['idle', 'ko'],
  trail: commands,
}
export type Role = keyof typeof roles

/** @brief 在预览中保留缺图回退关系，特别是单侧行走、动画阶段和短暂开关。 */
export function requests(action: string): SpriteRequest[] {
  const [base, phase] = action.split('.')
  if (phase && ['left', 'right', 'up', 'down'].includes(phase))
    return walkingPoses({
      x: 0,
      y: 0,
      walk: base === 'idle' ? -1 : 0,
      dir: phase as Direction,
      running: base === 'run',
    }).map(({ name, mirror }) => ({ name, mirror }))
  const rows: SpriteRequest[] = [{ name: action }]
  if (phase) rows.push({ name: base })
  if (action === 'turnOn' || action === 'turnOff')
    rows.push({ name: action === 'turnOn' ? 'on' : 'off' })
  if (action === 'run') rows.push({ name: 'walk' })
  if (action !== 'idle') rows.push({ name: 'idle' })
  return rows
}
