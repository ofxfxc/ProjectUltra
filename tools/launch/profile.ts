/** @file 发行计划只保存选项、事项状态和用户自定的材料编号。不要填写合同、证件或银行资料。 */
import { quotes, type Quote } from './budget.ts'
export const products = {
  library: '引擎开发库',
  editor: '创作工具',
  game: '独立游戏',
} as const
export const rights = {
  unknown: '尚未核清',
  original: '自行创作或采购通用素材',
  licensed: '取得了已有作品的书面授权',
  fan: '借用已有作品，授权未落实',
} as const
export const regions = {
  cn: '中国大陆',
  us: '美国',
  eu: '欧盟',
  uk: '英国',
  jp: '日本',
  kr: '韩国',
  tw: '台湾地区',
  other: '其他地区',
} as const
export const stores = {
  source: '公开源码',
  direct: '自建网页或下载',
  itch: 'itch.io',
  steam: 'Steam 国际',
  apple: 'App Store',
  google: 'Google Play',
} as const
export const features = {
  example: '附带可玩内容',
  paid: '收费、内购或广告',
  online: '账号、联机或数据上报',
  youth: '面向儿童',
  plugins: '加载第三方脚本',
  community: '玩家上传或交流',
  ai: '用过生成式 AI',
  live: '游戏内实时生成',
  random: '付费随机物品',
} as const
export type Market = keyof typeof regions
export type Channel = keyof typeof stores
export type Feature = keyof typeof features
export interface Profile {
  product: keyof typeof products
  rights: keyof typeof rights
  regions: Market[]
  stores: Channel[]
  features: Feature[]
}
/** @brief 预填组合只演示如何核对。权利状态始终从待确认开始。 */
export const templates = {
  library: {
    product: 'library',
    rights: 'unknown',
    regions: ['cn', 'us'],
    stores: ['source'],
    features: ['ai'],
  },
  editor: {
    product: 'editor',
    rights: 'unknown',
    regions: ['cn', 'us'],
    stores: ['direct'],
    features: ['plugins', 'example', 'ai'],
  },
  story: {
    product: 'game',
    rights: 'unknown',
    regions: ['cn', 'us'],
    stores: ['itch', 'direct'],
    features: ['ai'],
  },
  steam: {
    product: 'game',
    rights: 'unknown',
    regions: ['us', 'eu', 'jp'],
    stores: ['steam'],
    features: ['paid', 'ai'],
  },
} satisfies Record<string, Profile>

/** @brief 提取实际影响申报路径的条件，供卡片和沟通提纲共用。 */
export function scope(p: Profile) {
  const is = (f: Feature) => p.features.includes(f)
  const has = (r: Market) => p.regions.includes(r)
  const uses = (s: Channel) => p.stores.includes(s)
  const game = p.product === 'game' || is('example')
  const paid = is('paid') || is('random')
  const ai = is('ai') || is('live')
  const web = uses('direct') || uses('itch')
  const mobile = uses('apple') || uses('google')
  const foreign = p.regions.some((k) => k !== 'cn')
  return { is, has, uses, game, paid, ai, web, mobile, foreign }
}
function object(x: unknown, keys: string[], where: string) {
  if (
    !x ||
    typeof x !== 'object' ||
    Array.isArray(x) ||
    Object.getPrototypeOf(x) !== Object.prototype ||
    Object.keys(x).some((k) => !keys.includes(k))
  )
    throw Error('不能识别的字段 · ' + where)
  return x as Record<string, unknown>
}
function one<T extends string>(x: unknown, items: Record<T, string>, where: string): T {
  if (typeof x !== 'string' || !Object.hasOwn(items, x)) throw Error('请核对选项 · ' + where)
  return x as T
}
function many<T extends string>(x: unknown, items: Record<T, string>, where: string, min = 1): T[] {
  if (
    !Array.isArray(x) ||
    x.length < min ||
    x.length > Object.keys(items).length ||
    new Set(x).size !== x.length
  )
    throw Error('请选择' + (min ? '至少一项，' : '有效项目，') + '不要重复 · ' + where)
  const list = Array.from(x, (k) => one(k, items, where))
  return (Object.keys(items) as T[]).filter((k) => list.includes(k))
}
/** @brief 输入文件不提供网址、脚本、判定规则和富文本。 */
export function profile(value: unknown): Profile {
  const {
    product,
    rights: r,
    regions: m,
    stores: s,
    features: f,
  } = object(value, ['product', 'rights', 'regions', 'stores', 'features'], '发行版本')
  const result: Profile = {
    product: one(product, products, '产品'),
    rights: one(r, rights, '作品来源'),
    regions: many(m, regions, '地区'),
    stores: many(s, stores, '渠道'),
    features: many(f, features, '功能', 0),
  }
  if (result.product === 'game' && result.features.includes('example'))
    throw Error('成品无需再选随附游戏')
  return result
}
export const states = { todo: '待整理', ask: '需咨询', ready: '材料已备' } as const
export type State = keyof typeof states
export interface RecordItem {
  state: State
  note: string
}
export type Progress = Record<string, RecordItem>
export const format = 'ultra.launch/1'
export interface Plan {
  format: typeof format
  name: string
  version: string
  profile: Profile
  entries: Progress
  budget: Quote[]
}
function line(value: unknown, n: number, label: string) {
  if (
    typeof value !== 'string' ||
    value.length > n ||
    /[\u0000-\u001f\u007f-\u009f\u2028-\u202e\u2066-\u2069]/u.test(value)
  )
    throw Error(label + ' 仅限一行，最多 ' + n + ' 个字符')
  return value.trim()
}
/** @brief 记录只能应用在同一套选择上。范围更改时由调用方清空进度，防止误用旧材料。 */
export function readPlan(value: unknown, resolve: (p: Profile) => readonly string[]): Plan {
  const x = object(value, ['format', 'name', 'version', 'profile', 'entries', 'budget'], '工作记录')
  if (x.format !== format) throw Error('请选本页导出的计划 JSON')
  const p = profile(x.profile)
  const entries: Progress = {}
  for (const [id, item] of Object.entries(object(x.entries, [...resolve(p)], '事项'))) {
    const { state, note } = object(item, ['state', 'note'], id)
    entries[id] = { state: one(state, states, id), note: line(note, 100, id) }
  }
  return {
    format,
    name: line(x.name, 80, '产品名称'),
    budget: quotes(x.budget),
    version: line(x.version, 40, '拟发行版本'),
    profile: p,
    entries,
  }
}
