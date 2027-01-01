/** @file 创作页的库存、装备和商店词条。物品引用跟随编号，拖动、改名和翻译不改变编号。 */
import type { Parcel } from '../logic/cargo.ts'
import type { Translation } from '../schema.ts'
import type { InventoryOptions } from '../../../engine/index.ts'
import type { seats } from '../crew/model.ts'

export const stockLimits = {
  capacity: [0, 9999],
  count: [0, 9999],
  heal: [0, 99999],
  tp: [0, 100],
  attack: [0, 9999],
  defense: [0, 9999],
  bonus: [-100, 200],
  gold: [0, 99999999],
  price: [0, 99999999],
} as const
export const stockSizes = { items: 96, gear: 96, shops: 24, stock: 96 } as const
export const goodsKinds = ['supply', 'key', 'material'] as const
export const goodsSlots = ['weapon', 'armor'] as const
export const overflowKinds = ['store', 'refuse'] as const
export const storageDoors = ['menu', 'point', 'custom'] as const
export type SupplyId = 'tea' | `item-${number}`
export type GearId = `gear-${number}`
export type ShopId = `shop-${number}`
export type ProductId = SupplyId | GearId
export type Gift = 'gold' | 'heal' | ProductId
export type Wearer = (typeof seats)[number]
interface Named {
  name: Translation
  hint?: Translation
  count: number
}
/** @brief 物品行。重要物品可经剧情交出，不在战斗中消耗。 */
export interface Supply extends Named {
  id: SupplyId
  kind: (typeof goodsKinds)[number]
  heal: number
  /** @brief 地图回复量。省略时跟随战斗数值。 */
  fieldHeal?: number
  tp: number
  all?: boolean
  cleanse?: boolean
  reviveOnly?: boolean
  pocketOnly?: boolean
}
/** @brief 装备的擦弹加成为百分数，叠加与边界由战斗系统计算。 */
export interface Garment extends Named {
  id: GearId
  slot: (typeof goodsSlots)[number]
  attack: number
  defense: number
  reach?: number
  tp?: number
  time?: number
  wearers?: Wearer[]
}
/** @brief 店面选用剧情和配方。读完话题后，后续话题和加工服务都能依此解锁。 */
export interface OfferText {
  id: string
  name: Translation
  after?: string
  /** @brief 阅读结束或加工成功才由主角发出房间消息。 */
  signal?: string
}
export interface Tale extends OfferText {
  text: Translation
  once?: boolean
}
export interface Formula extends OfferText {
  pay: Parcel[]
  receive: Parcel[]
  defer: boolean
}
export interface Shopfront {
  /** @brief 暂用普通菜单时保留店主、配方和解锁进度。 */
  paused?: boolean
  hello: Translation
  voice: number
  rate: number
  storage: boolean
  tales: Tale[]
  formulas: Formula[]
  nextId?: number
  /** @brief 素材库提供一张完整店景，待机和说话可播放不同片段。 */
  art?: { source: string; clip: string; talk?: string }
}
export const frontLimits = { tales: 32, formulas: 32, hello: 420, body: 1600, name: 64 } as const
/** @brief 定价跟随店铺而非商品。heal 为一次全队恢复的价格。 */
export interface Counter {
  id: ShopId
  front?: Shopfront
  name: Translation
  stock: { product: ProductId; price: number; limit?: number; returns?: boolean }[]
  heal?: number
}
/** @brief 可选的物资目录。旧工程没有此字段，沿用原背包和初始茶。 */
export interface Supplies {
  /** @brief 创作页分配的新编号只增不减，防止重用已经发售过的编号。 */
  nextId?: number
  gold: number
  inventory: InventoryOptions
  armorSlots: 1 | 2
  items: Supply[]
  gear: Garment[]
  shops: Counter[]
}

/** @brief 开启目录时继承旧工程初始物品，其他属性自由修改。 */
export function newSupplies(): Supplies {
  return {
    gold: 0,
    inventory: { storage: 0, overflow: 'store', access: 'menu' },
    armorSlots: 1,
    items: [
      {
        id: 'tea',
        name: { 'zh-CN': '热茶', en: 'Hot Tea', ja: '温かいお茶' },
        kind: 'supply',
        count: 2,
        heal: 30,
        tp: 8,
      },
    ],
    gear: [],
    shops: [],
  }
}
