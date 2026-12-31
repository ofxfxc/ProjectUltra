/** @file 跨房间的队伍、物品、装备与交易。所有公开索引从零开始。 */
import { Allotments, sameProduct, type Quota, type Sold } from './allotment.ts'
export type { Quota, Sold } from './allotment.ts'
import type { GameScope } from './events/game-events.ts'
import { Transactions } from './transactions.ts'
import type { Hero, Item } from './combat.ts'
import {
  exchangeTerms,
  planExchange,
  samePlacement,
  type Exchange,
  type ExchangeReceipt,
} from './exchange.ts'
export type { Exchange, ExchangeReceipt, ResourceLine } from './exchange.ts'
import { CatalogOrder } from './catalog.ts'
import { fieldHealing, copyItem } from './combat/rules.ts'
import { StockLedger, type InventoryOptions, type ItemStock } from './stock.ts'
export type { InventoryOptions, ItemStock, ItemPlacement, Space } from './stock.ts'

import {
  accepts,
  checkGear,
  gearSlots,
  outfitted,
  type Gear,
  type Slot,
  type Loadout,
} from './equipment.ts'
export { gearSlots, type Gear, type Slot, type Loadout } from './equipment.ts'

/** @brief 商品引用道具表或装备表，价格单位为金币。 */
export type Product = ({ item: number } | { gear: number }) & { price: number; quota?: Quota }

/** @brief 商品按 stock 的顺序展示。heal 是全队恢复的价格，省略则不提供服务。 */
export interface Shop {
  name: string
  stock: readonly Product[]
  heal?: number
}

/** @brief 剧情奖励。count 为每种指定物品的发放数量，默认各一件。 */
export interface Reward {
  gold?: number
  item?: number
  gear?: number
  count?: number
  heal?: boolean
}

/** @brief 主动发奖的溢出策略。默认要求整批入账，无法重复的演出可选择把超额部分记为待领。 */
export interface AwardOptions {
  defer?: boolean
}

/** @brief 可选的经济系统配置。未配置时仍支持原有道具。 */
export interface CampaignOptions {
  /** @brief 随身物品容量、寄存栏和溢出处理。 */
  inventory?: InventoryOptions
  /** @brief 同时可用的防具槽位数，默认 1。 */
  armorSlots?: 1 | 2
  gold?: number
  gear?: readonly Gear[]
  shops?: Readonly<Record<string, Shop>>
}

/** @brief 装备快照只记目录索引。攻击与防御由原始配置重新计算。 */
export interface CampaignSave {
  /** @brief 按限额编号保存销量。降额时超出的销量仍然保留，余量最低为零。 */
  sold?: Sold[]
  /** @brief 编号与存档物品下标逐一对应，规则见 Item.id。 */
  itemIds?: string[]
  /** @brief 对应装备库存与已穿戴槽位，规则见 Gear.id。 */
  gearIds?: string[]
  /** @brief 和物品目录逐项对齐。旧版存档缺省时寄存栏为空。 */
  storage?: number[]
  /** @brief 无法一次装下的剧情奖励。待领数量不参与使用、出售与穿戴。 */
  pending?: number[]
  gold: number
  gear: number[]
  equipped: Loadout[]
}

const valid = (value: number) => Number.isSafeInteger(value) && value >= 0
const index = (i: number, list: readonly unknown[]) => valid(i) && i < list.length
const credit = (a: number, b: number) => Math.min(Number.MAX_SAFE_INTEGER, a + b)

/** @brief 统一管理菜单操作。宿主只需提供当前商店和是否处于战斗中。 */
export abstract class Campaign {
  readonly party: Hero[]
  readonly bag: Item[]
  private readonly ledger: StockLedger
  private readonly allotments: Allotments
  protected readonly order: CatalogOrder
  /** @brief 队伍物资，可预览领取、检查余量或手动存取。 */
  get stock(): ItemStock {
    return this.ledger.access
  }
  /** @brief 项目开启的装备槽位。 */
  readonly slots: readonly Slot[]
  private readonly options: CampaignOptions & { heroes: Hero[] }
  private readonly catalog: readonly Gear[]
  private account: CampaignSave
  private readonly transactions: Transactions

  /** @brief 注册动态报价。商店显示与玩家结算共用，回调应为纯函数。 */
  get prices() {
    return this.transactions.prices
  }

  /** @brief 当前可交易的商店，探索和战斗时为空。 */
  abstract get shop(): Shop | undefined
  protected abstract get locked(): boolean

  protected constructor(
    options: CampaignOptions & { heroes: Hero[]; items: Item[] },
    scope?: GameScope,
  ) {
    this.transactions = new Transactions(scope)
    this.options = options
    this.slots = gearSlots(options.armorSlots ?? 1)
    this.catalog = options.gear ?? []
    this.party = options.heroes.map((h) => ({
      ...h,
      maxHp: h.maxHp ?? h.hp,
      skills: h.skills.map((skill) => {
        const effect = { ...skill.effect }
        if (effect.status) effect.status = { ...effect.status }
        return { ...skill, effect }
      }),
    }))
    this.bag = options.items.map(copyItem)
    this.order = new CatalogOrder(this.bag, this.catalog)
    this.ledger = new StockLedger(
      this.bag,
      options.inventory,
      (kind, item, count, commit) =>
        !this.locked &&
        this.transactions.apply(this, { kind, item, count }, () => !this.locked && commit()),
    )
    this.allotments = new Allotments(options.shops ?? {})
    this.account = this.initialAccount()
    if (!this.validAccount(this.account)) throw new RangeError('初始金币、道具容量或装备数量无效')
    for (const g of this.catalog) checkGear(g, this.party)
    this.party.forEach((_, i) => this.refresh(i))
    for (const shop of Object.values(options.shops ?? {})) {
      if (shop.heal !== undefined && !valid(shop.heal)) throw new RangeError('治疗价格无效 ' + shop.name)
      for (const product of shop.stock) {
        if (
          !valid(product.price) ||
          ('item' in product
            ? !index(product.item, this.bag) || 'gear' in product
            : !index(product.gear, this.catalog))
        )
          throw new RangeError('商品无效 ' + shop.name)
      }
    }
  }

  /** @brief 按稳定编号定位物品。未找到或目录未启用编号时返回 -1。 */
  itemIndex(id: string) {
    return this.order.itemIndex(id)
  }
  /** @brief 按稳定编号定位装备。未找到或目录未启用编号时返回 -1。 */
  gearIndex(id: string) {
    return this.order.gearIndex(id)
  }

  /** @brief 钱包余额。 */
  get gold() {
    return this.account.gold
  }

  /** @brief 未穿戴的装备数量，索引对应项目装备目录。 */
  get gear(): readonly number[] {
    return this.account.gear
  }

  /** @brief 按队员顺序返回每个槽位的装备目录索引。 */
  get equipped(): readonly Readonly<CampaignSave['equipped'][number]>[] {
    return this.account.equipped
  }

  protected initialAccount(): CampaignSave {
    return {
      gold: this.options.gold ?? 0,
      gear: this.catalog.map((g) => g.count ?? 0),
      equipped: this.party.map(() => ({})),
    }
  }

  protected saveAccount(): CampaignSave {
    return {
      ...this.order.snapshot(),
      ...this.ledger.snapshot(),
      ...this.allotments.snapshot(),
      gold: this.gold,
      gear: [...this.gear],
      equipped: this.equipped.map((s) => ({ ...s })),
    }
  }

  protected validAccount(
    account: CampaignSave,
    pocket: readonly number[] = this.bag.map((row) => row.count),
  ) {
    if (
      !account ||
      !valid(account.gold) ||
      !this.allotments.accepts(account.sold) ||
      !this.ledger.accepts(pocket, account.storage, account.pending) ||
      !Array.isArray(account.gear) ||
      !Array.isArray(account.equipped) ||
      account.gear.length !== this.catalog.length ||
      account.equipped.length !== this.party.length
    )
      return false
    if (!this.catalog.every((_, i) => valid(account.gear[i]))) return false
    return this.party.every((_, i) => {
      const set = account.equipped[i]
      if (!set || typeof set !== 'object' || Object.getPrototypeOf(set) !== Object.prototype)
        return false
      return Object.entries(set).every(
        ([slot, id]) => index(id, this.catalog) && this.fits(i, id, slot as Slot),
      )
    })
  }

  /** @brief 组装存档中的队伍，供战前检查点预检和恢复使用。 */
  protected loadedParty(account: CampaignSave, hp: readonly number[]): Hero[] {
    return this.party.map((h, i) => ({
      ...h,
      ...outfitted(this.options.heroes[i], this.catalog, account.equipped[i]),
      hp: hp[i],
    }))
  }

  protected loadAccount(account: CampaignSave, party: readonly Hero[]) {
    this.ledger.load(account.storage, account.pending)
    this.allotments.load(account.sold)
    this.account = {
      gold: account.gold,
      gear: [...account.gear],
      equipped: account.equipped.map((s) => ({ ...s })),
    }
    this.party.forEach((h, i) => Object.assign(h, party[i]))
  }

  /** @brief 某件装备是否适合角色和槽位，适合商店和换装界面的条件显示。 */
  fits(hero: number, id: number, slot: Slot) {
    return (
      index(hero, this.party) &&
      index(id, this.catalog) &&
      this.slots.includes(slot) &&
      accepts(this.catalog[id], slot, this.party[hero], hero)
    )
  }

  /** @brief 查看换装后属性。传入 undefined 可预览卸下该槽位的效果，无需持有对应物品。 */
  outfit(hero: number, slot: Slot, id?: number) {
    if (
      !index(hero, this.party) ||
      !this.slots.includes(slot) ||
      (id !== undefined && !this.fits(hero, id, slot))
    )
      return
    return outfitted(this.options.heroes[hero], this.catalog, { ...this.equipped[hero], [slot]: id })
  }

  private refresh(i: number) {
    Object.assign(this.party[i], outfitted(this.options.heroes[i], this.catalog, this.equipped[i]))
  }

  private replace(hero: number, slot: Slot, id?: number) {
    if (this.locked || !index(hero, this.party) || !this.slots.includes(slot)) return false
    const previous = this.equipped[hero][slot]
    if (previous === id || (previous !== undefined && !valid(this.gear[previous] + 1))) return false
    const stats = this.outfit(hero, slot, id)
    if (!stats || (id !== undefined && !this.gear[id])) return false
    const gear = id ?? previous!
    return this.transactions.apply(
      this,
      { kind: id === undefined ? 'unequip' : 'equip', hero, gear, slot, previous },
      () => {
        if (
          this.locked ||
          this.equipped[hero][slot] !== previous ||
          (id !== undefined && !this.gear[id]) ||
          (previous !== undefined && !valid(this.gear[previous] + 1))
        )
          return false
        if (previous !== undefined) this.account.gear[previous]++
        if (id === undefined) delete this.account.equipped[hero][slot]
        else {
          this.account.gear[id]--
          this.account.equipped[hero][slot] = id
        }
        Object.assign(this.party[hero], stats)
        return true
      },
    )
  }

  /** @brief 选择可用的空槽。都已占用时默认替换首槽，显式传入槽位可改穿第二件。 */
  equip(hero: number, gear: number, slot?: Slot): boolean {
    if (!index(hero, this.party) || !index(gear, this.catalog)) return false
    const preferred = this.slots.find(
      (s) => this.fits(hero, gear, s) && this.equipped[hero][s] === undefined,
    )
    return this.replace(hero, slot ?? preferred ?? this.catalog[gear].slot, gear)
  }

  /** @brief 卸下指定槽位的装备，返回未穿戴库存。 */
  unequip(hero: number, slot: Slot): boolean {
    return this.replace(hero, slot)
  }

  /** @brief 在战斗外消耗一件道具治疗队员。满血时不扣除数量。 */
  use(item: number, hero: number): boolean {
    if (this.locked || !index(item, this.bag) || !index(hero, this.party)) return false
    const h = this.party[hero]
    const i = this.bag[item]
    const hp = fieldHealing(i)
    if (!i.count || !hp) return false
    return this.transactions.apply(this, { kind: 'use', item, hero }, () => {
      if (this.locked || !i.count || fieldHealing(i) !== hp) return false
      const targets = (i.all ? this.party : [h]).filter(
        (m) => m.hp < m.maxHp! && (!i.reviveOnly || !m.hp),
      )
      if (!targets.length) return false
      for (const member of targets) member.hp = Math.min(member.maxHp!, member.hp + hp)
      i.count--
      return true
    })
  }

  /** @brief 当前柜台指定行的剩余可购数。未限购为 Infinity，行号无效为 undefined。 */
  stockLeft(stock: number) {
    const shop = this.shop
    if (!shop || !index(stock, shop.stock)) return
    return this.allotments.left(shop.stock[stock].quota)
  }
  /** @brief 为一个共享编号补货，默认恢复全部售出量。受 campaign:before 控制。 */
  restock(id: string, count = this.allotments.used(id)) {
    if (
      this.locked ||
      count === undefined ||
      !valid(count) ||
      !count ||
      count > (this.allotments.used(id) ?? 0)
    )
      return false
    return this.transactions.apply(
      this,
      { kind: 'restock', id, count },
      () => !this.locked && this.allotments.restore(id, count),
    )
  }

  /** @brief 获取当前店铺的最终买价、回收价或恢复费用。无此商品或服务时返回 undefined。 */
  quote(kind: 'buy' | 'sell' | 'heal', stock?: number): number | undefined {
    const shop = this.shop
    if (!shop) return
    if (kind === 'heal')
      return shop.heal === undefined
        ? undefined
        : this.prices.sample(shop.heal, { campaign: this, shop, kind, original: shop.heal })
    if ((kind !== 'buy' && kind !== 'sell') || stock === undefined || !index(stock, shop.stock)) return
    const product = shop.stock[stock]
    if (kind === 'sell' && 'item' in product && this.bag[product.item].kind === 'key') return
    const original = kind === 'buy' ? product.price : Math.floor(product.price / 2)
    return this.prices.sample(original, { campaign: this, kind, shop, stock, original, product })
  }

  private trade(
    stockIndex: number,
    change: 1 | -1,
    expected: number | undefined,
    place: 'pocket' | 'storage' = 'pocket',
  ) {
    const shop = this.shop
    if (this.locked || !shop || !index(stockIndex, shop.stock)) return false
    const p = shop.stock[stockIndex]
    if (place !== 'pocket' && (place !== 'storage' || change > 0 || !('item' in p))) return false
    const product = Object.freeze({ ...p, ...(p.quota ? { quota: Object.freeze({ ...p.quota }) } : {}) })
    const kind = change === 1 ? 'buy' : 'sell'
    const price = this.quote(kind, stockIndex)
    if (
      price === undefined ||
      (expected !== undefined && expected !== price) ||
      (change === 1 && !this.stockLeft(stockIndex))
    )
      return false
    const placement = 'item' in p && change === 1 ? this.stock.plan(p.item) : undefined
    return this.transactions.apply(
      this,
      {
        kind,
        stock: stockIndex,
        price,
        product,
        ...(place === 'storage' ? { from: place } : {}),
        ...(placement ? { placement } : {}),
      },
      () => {
        if (
          this.locked ||
          this.shop !== shop ||
          shop.stock[stockIndex] !== p ||
          !sameProduct(p, product) ||
          this.quote(kind, stockIndex) !== price ||
          (change === 1 && !this.stockLeft(stockIndex))
        )
          return false
        const next = this.gold + (change === 1 ? -price : price)
        if (!valid(next)) return false
        if ('item' in p) {
          if (change === 1) {
            if (!placement || !this.ledger.credit(placement)) return false
          } else if (!this.ledger.sell(p.item, place)) return false
        } else {
          if (!valid(this.gear[p.gear] + change)) return false
          this.account.gear[p.gear] += change
        }
        this.allotments.settle(product.quota, change)
        this.account.gold = next
        return true
      },
    )
  }

  /** @brief 按当前商店的商品序号购买一件物品。 */
  buy(stockIndex: number, expected?: number) {
    return this.trade(stockIndex, 1, expected)
  }

  /** @brief 出售一件物品或未穿戴装备。寄存物品可直接出售。expected 与当前报价不同时整单作废。 */
  sell(stockIndex: number, place: 'pocket' | 'storage' = 'pocket', expected?: number) {
    return this.trade(stockIndex, -1, expected, place)
  }

  /** @brief 使用当前商店的全队恢复服务。全员满血时不收费。 */
  heal(expected?: number): boolean {
    const shop = this.shop
    const price = this.quote('heal')
    if (
      this.locked ||
      price === undefined ||
      (expected !== undefined && expected !== price) ||
      price > this.gold ||
      this.party.every((h) => h.hp === h.maxHp)
    )
      return false
    return this.transactions.apply(this, { kind: 'heal', price }, () => {
      if (
        this.locked ||
        this.shop !== shop ||
        this.quote('heal') !== price ||
        this.gold < price ||
        this.party.every((h) => h.hp === h.maxHp)
      )
        return false
      this.account.gold -= price
      this.recover()
      return true
    })
  }

  private recover() {
    for (const hero of this.party) hero.hp = hero.maxHp!
  }

  protected validateReward(r: Reward) {
    if (
      !valid(r.gold ?? 0) ||
      !valid(r.count ?? 1) ||
      r.count === 0 ||
      (r.item !== undefined && !index(r.item, this.bag)) ||
      (r.gear !== undefined && !index(r.gear, this.catalog))
    )
      throw new RangeError('剧情奖励无效')
  }

  /** @brief 预览整笔交换的去向。资源、余量或目录编号不合法时返回 undefined。不会发出交易事件。 */
  previewExchange(value: Exchange): ExchangeReceipt | undefined {
    if (this.locked) return
    const terms = exchangeTerms(this, value)
    return terms && planExchange(this, this.ledger, terms)?.receipt
  }

  /** @brief 一次成交多项消耗和产物。可用来制作材料合成、钥匙换票或有代价的剧情分支。
   * @return 只有全部提交时返回 true。拦截、支付不足、容量变化和数值溢出都不会部分入账。
   */
  exchange(value: Exchange): boolean {
    const receipt = this.previewExchange(value)
    if (!receipt) return false
    return this.transactions.apply(this, { kind: 'exchange', receipt }, () => {
      if (this.locked) return false
      const next = planExchange(this, this.ledger, receipt)
      if (!next || !samePlacement(receipt, next.receipt)) return false
      this.account.gold = next.gold
      next.gear.forEach((count, i) => {
        this.account.gear[i] = count
      })
      next.pocket.forEach((count, i) => {
        this.bag[i].count = count
      })
      this.ledger.load(next.storage, next.pending)
      return true
    })
  }

  /** @brief 向当前队伍发放一份奖励。战斗中应在获胜剧本或返回世界后结算。 */
  award(reward: Reward, options: AwardOptions = {}) {
    if (this.locked) return false
    return this.grant(reward, undefined, options.defer === true)
  }

  protected grant(value: Reward, together?: (credit: () => boolean) => boolean, defer = false) {
    const r = Object.freeze({ ...value })
    this.validateReward(r)
    const count = r.count ?? 1
    const placement = r.item === undefined ? undefined : this.ledger.plan(r.item, count, defer)
    return this.transactions.apply(
      this,
      { kind: 'reward', reward: r, ...(placement ? { placement } : {}) },
      () => {
        const creditReward = () => {
          if (r.item !== undefined && (!placement || !this.ledger.credit(placement))) return false
          this.account.gold = credit(this.gold, r.gold ?? 0)
          if (r.gear !== undefined) this.account.gear[r.gear] = credit(this.gear[r.gear], count)
          if (r.heal) this.recover()
          return true
        }
        return together ? together(creditReward) : creditReward()
      },
    )
  }
}
