/** @file 跨房间的队伍、物品、装备与交易。所有公开索引从零开始。 */
import type { Hero, Item } from './combat.ts'

/** @brief 每位队员可分别佩戴一件武器和一件防具。 */
export type Slot = 'weapon' | 'armor'

/** @brief 装备目录条目。count 表示初始库存，默认为零。 */
export interface Gear {
  name: string
  slot: Slot
  attack?: number
  defense?: number
  count?: number
}

/** @brief 商品引用道具表或装备表，价格单位为金币。 */
export type Product = { item: number; price: number } | { gear: number; price: number }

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

/** @brief 可选的经济系统配置。未配置时仍支持原有道具。 */
export interface CampaignOptions {
  gold?: number
  gear?: readonly Gear[]
  shops?: Readonly<Record<string, Shop>>
}

/** @brief 装备快照只记目录索引。攻击与防御由原始配置重新计算。 */
export interface CampaignSave {
  gold: number
  gear: number[]
  equipped: Partial<Record<Slot, number>>[]
}

const slots: readonly Slot[] = ['weapon', 'armor']
const valid = (value: number) => Number.isSafeInteger(value) && value >= 0
const index = (i: number, list: readonly unknown[]) => valid(i) && i < list.length
const credit = (a: number, b: number) => Math.min(Number.MAX_SAFE_INTEGER, a + b)

/** @brief 统一管理菜单操作。宿主只需提供当前商店和是否处于战斗中。 */
export abstract class Campaign {
  readonly party: Hero[]
  readonly bag: Item[]
  private readonly options: CampaignOptions & { heroes: Hero[] }
  private readonly catalog: readonly Gear[]
  private account: CampaignSave

  /** @brief 当前可交易的商店，探索和战斗时为空。 */
  abstract get shop(): Shop | undefined
  protected abstract get locked(): boolean

  protected constructor(options: CampaignOptions & { heroes: Hero[]; items: Item[] }) {
    this.options = options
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
    this.bag = options.items.map((i) => ({ ...i }))
    this.account = this.initialAccount()
    if (!this.validAccount(this.account)) throw new RangeError('初始金币或装备数量无效')
    for (const g of this.catalog) {
      if (!slots.includes(g.slot) || !valid(g.attack ?? 0) || !valid(g.defense ?? 0))
        throw new RangeError('装备属性无效 ' + g.name)
    }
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
    return { gold: this.gold, gear: [...this.gear], equipped: this.equipped.map((s) => ({ ...s })) }
  }

  protected validAccount(account: CampaignSave) {
    if (
      !account ||
      !valid(account.gold) ||
      !Array.isArray(account.gear) ||
      !Array.isArray(account.equipped) ||
      account.gear.length !== this.catalog.length ||
      account.equipped.length !== this.party.length
    )
      return false
    if (!this.catalog.every((_, i) => valid(account.gear[i]))) return false
    return this.party.every((_, i) => {
      const set = account.equipped[i]
      if (!set || typeof set !== 'object' || Array.isArray(set)) return false
      return Object.entries(set).every(
        ([slot, id]) => index(id, this.catalog) && this.catalog[id].slot === slot,
      )
    })
  }

  protected loadAccount(account: CampaignSave) {
    this.account = {
      gold: account.gold,
      gear: [...account.gear],
      equipped: account.equipped.map((s) => ({ ...s })),
    }
    this.party.forEach((_, i) => this.refresh(i))
  }

  private refresh(i: number) {
    const base = this.options.heroes[i]
    let attack = base.attack
    let defense = base.defense ?? 0
    for (const slot of slots) {
      const id = this.equipped[i][slot]
      if (id === undefined) continue
      attack = credit(attack, this.catalog[id].attack ?? 0)
      defense = credit(defense, this.catalog[id].defense ?? 0)
    }
    this.party[i].attack = attack
    this.party[i].defense = defense
  }

  /** @brief 穿戴一件库存装备。若槽位已有装备，先归还旧装备。 */
  equip(hero: number, gear: number): boolean {
    if (this.locked || !index(hero, this.party) || !index(gear, this.gear) || !this.gear[gear])
      return false
    const slot = this.catalog[gear].slot
    const previous = this.equipped[hero][slot]
    if (previous === gear || (previous !== undefined && !this.unequip(hero, slot))) return false
    this.account.gear[gear]--
    this.account.equipped[hero][slot] = gear
    this.refresh(hero)
    return true
  }

  /** @brief 卸下指定槽位的装备，返回未穿戴库存。 */
  unequip(hero: number, slot: Slot): boolean {
    if (this.locked || !index(hero, this.party) || !slots.includes(slot)) return false
    const gear = this.equipped[hero][slot]
    if (gear === undefined || !valid(this.gear[gear] + 1)) return false
    this.account.gear[gear]++
    delete this.account.equipped[hero][slot]
    this.refresh(hero)
    return true
  }

  /** @brief 在战斗外消耗一件道具治疗队员。满血时不扣除数量。 */
  use(item: number, hero: number): boolean {
    if (this.locked || !index(item, this.bag) || !index(hero, this.party)) return false
    const h = this.party[hero]
    const i = this.bag[item]
    if (!i.count || !i.heal) return false
    const targets = (i.all ? this.party : [h]).filter((m) => m.hp < m.maxHp! && (!i.reviveOnly || !m.hp))
    if (!targets.length) return false
    for (const member of targets) member.hp = Math.min(member.maxHp!, member.hp + i.heal)
    i.count--
    return true
  }

  private trade(stockIndex: number, change: 1 | -1) {
    const shop = this.shop
    if (this.locked || !shop || !index(stockIndex, shop.stock)) return false
    const p = shop.stock[stockIndex]
    const next = this.gold + (change === 1 ? -p.price : Math.floor(p.price / 2))
    if (!valid(next)) return false
    if ('item' in p) {
      const item = this.bag[p.item]
      if (!valid(item.count + change)) return false
      item.count += change
    } else {
      if (!valid(this.gear[p.gear] + change)) return false
      this.account.gear[p.gear] += change
    }
    this.account.gold = next
    return true
  }

  /** @brief 按当前商店的商品序号购买一件物品。 */
  buy(stockIndex: number) {
    return this.trade(stockIndex, 1)
  }

  /** @brief 出售一件未穿戴物品，回收价为当前标价的一半向下取整。 */
  sell(stockIndex: number) {
    return this.trade(stockIndex, -1)
  }

  /** @brief 使用当前商店的全队恢复服务。全员满血时不收费。 */
  heal(): boolean {
    const price = this.shop?.heal
    if (
      this.locked ||
      price === undefined ||
      price > this.gold ||
      this.party.every((h) => h.hp === h.maxHp)
    )
      return false
    this.account.gold -= price
    this.recover()
    return true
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

  protected grant(r: Reward) {
    const count = r.count ?? 1
    this.account.gold = credit(this.gold, r.gold ?? 0)
    if (r.item !== undefined) this.bag[r.item].count = credit(this.bag[r.item].count, count)
    if (r.gear !== undefined) this.account.gear[r.gear] = credit(this.gear[r.gear], count)
    if (r.heal) this.recover()
  }
}
