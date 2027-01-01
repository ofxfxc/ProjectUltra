/** @file 地图对象层。存档只保存模板键、坐标和数据，重建时重新绑定行为。 */
import { copyValue, type SaveValue } from '../events/memory.ts'
import type { NPC, Point, Room } from './model.ts'
import { permanent } from './field.ts'
import { checkBody, checkOffset } from './body.ts'
import { checkInteraction, walkable } from './terrain.ts'

/** @brief 世界中一个可持久化的实例。房间内 id 唯一，可覆盖作者放置的同名对象。 */
export interface Entity extends Point {
  room: string
  id: string
  prefab: string
  data?: SaveValue
}

/** @brief 创建或替换对象，或移除原地图上的对象。 */
export type ObjectChange = Entity | { room: string; id: string; removed: true }

/** @brief 模板可直接给出 NPC 配置，或根据实例数据创建配置。工厂必须是同步纯函数。 */
export type Prefab =
  | Omit<NPC, 'x' | 'y' | 'id' | 'prefab' | 'data'>
  | ((instance: Readonly<Entity>) => Omit<NPC, 'x' | 'y' | 'id' | 'prefab' | 'data'>)

/** @brief 项目内稳定的模板键名表，文件中不保存回调函数。 */
export type Prefabs = Readonly<Record<string, Prefab>>

type Slot = { entry: ObjectChange; actor?: NPC }
type Layer = Map<string, Slot>
const validName = (s: unknown) => typeof s === 'string' && s.length > 0 && s.length <= 256

export class Objects {
  private readonly templates: Map<string, Prefab>
  private readonly rooms: ReadonlyMap<string, Room>
  private readonly layers: Map<string, Layer>
  constructor(
    rooms: ReadonlyMap<string, Room>,
    templates: Map<string, Prefab>,
    layers = new Map<string, Layer>(),
  ) {
    this.rooms = rooms
    this.templates = templates
    this.layers = layers
  }
  get empty() {
    return this.layers.size === 0
  }
  get(room: string, id: string) {
    return this.layers.get(room)?.get(id)?.entry
  }

  create(raw: ObjectChange): Slot {
    const room = this.rooms.get(raw.room)
    if (!room || !validName(raw.id)) throw new RangeError('对象标识或房间无效')
    const { id } = raw
    if ('removed' in raw) {
      if (raw.removed !== true || !room.npcs?.some((n) => n.id === id))
        throw new Error('移除的原始对象不存在 ' + id)
      return { entry: { room: room.id, id, removed: true } }
    }
    const prefab = this.templates.get(raw.prefab)
    if (!prefab) throw new Error('未注册的对象模板 ' + raw.prefab)
    if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y) || !walkable(permanent(room), raw))
      throw new RangeError('对象脚底必须在可行走区域内 ' + id)
    const entry: Entity = {
      room: room.id,
      id,
      prefab: raw.prefab,
      x: raw.x,
      y: raw.y,
      ...(raw.data === undefined ? {} : { data: copyValue(raw.data) }),
    }
    const blueprint = typeof prefab === 'function' ? prefab(structuredClone(entry)) : prefab
    if (!blueprint || typeof blueprint.name !== 'string' || !Array.isArray(blueprint.lines))
      throw new TypeError('模板必须返回名字和台词数组 ' + raw.prefab)
    if (blueprint.body !== undefined) checkBody(blueprint.body)
    if (blueprint.interaction !== undefined) checkInteraction(blueprint.interaction)
    const actor: NPC = {
      ...blueprint,
      id,
      prefab: raw.prefab,
      x: raw.x,
      y: raw.y,
      ...(entry.data === undefined ? {} : { data: structuredClone(entry.data) }),
    }
    checkOffset(actor)
    return { entry, actor }
  }
  /** @brief 按房间写时复制，使无效更改能完整回滚。 */
  change(room: string, id: string, action: 'put' | 'remove' | 'reset', instance?: Entity) {
    const base = this.rooms.get(room)
    if (!base || !validName(id)) throw new Error('无效对象 ' + id)
    const layers = new Map(this.layers),
      next = new Map(layers.get(room))
    if (action === 'put') next.set(id, this.create(instance!))
    else if (action === 'remove' && base.npcs?.some((n) => n.id === id))
      next.set(id, { entry: { room, id, removed: true } })
    else next.delete(id)
    if (next.size) layers.set(room, next)
    else layers.delete(room)
    return new Objects(this.rooms, this.templates, layers)
  }

  room(id: string): Room | undefined {
    const base = this.rooms.get(id),
      layer = this.layers.get(id)
    if (!base || !layer) return base
    const visible = new Map(base.npcs?.map((n) => [n.id, n]))
    for (const [key, slot] of layer) {
      if (slot.actor) visible.set(key, slot.actor)
      else visible.delete(key)
    }
    return { ...base, npcs: [...visible.values()] }
  }

  snapshot(): ObjectChange[] {
    const rows: ObjectChange[] = []
    for (const layer of this.layers.values())
      for (const v of layer.values()) rows.push(structuredClone(v.entry))
    return rows
  }

  load(rows: readonly ObjectChange[]) {
    if (!Array.isArray(rows) || rows.length > 16384) throw new RangeError('地图对象列表无效')
    const layers = new Map<string, Layer>()
    for (const entry of rows) {
      const slot = this.create(entry)
      const layer = layers.get(entry.room) ?? new Map<string, Slot>()
      if (layer.has(entry.id)) throw new Error('同一房间存在重复的对象 ' + entry.id)
      layer.set(entry.id, slot)
      layers.set(entry.room, layer)
    }
    return new Objects(this.rooms, this.templates, layers)
  }
}
