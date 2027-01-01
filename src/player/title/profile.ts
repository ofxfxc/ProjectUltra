/** @file 剧情档位和播放偏好。偏好损坏、禁用存储或写入失败都不阻止开局。 */
import type { CheckpointStore } from '../../engine/index.ts'
import type { Extensions } from '../extensions.ts'
import { visualModes, useVisuals, type VisualMode, type VisualPreferences } from '../visuals.ts'
import { setMix } from '../audio.ts'
import { controlScheme, type ControlScheme } from '../controls/settings.ts'
import { localSlots } from '../storage.ts'

/** @brief 音量沿用 setMix 的区间 0 至 1。与具体游戏进度独立。 */
export interface SoundLevels {
  music: number
  effects: number
  voice: number
}
type Preferences = SoundLevels &
  VisualPreferences & { slot: number; locale?: string; controls?: ControlScheme }

/** @brief 可使用自有档案服务。storage 仅存偏好，传 null 可完全禁用偏好的持久化。 */
export interface ProfileOptions {
  slots?: number
  files?: CheckpointStore
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null
  mix?: (levels: Readonly<SoundLevels>) => void
}
const buses = ['music', 'effects', 'voice'] as const

/** @brief 跨重开保留当前档位和设置。各模式共享视觉偏好，只有剧情实例连接存档。 */
export class StoryProfile {
  readonly files: CheckpointStore
  private readonly settings: Preferences = {
    slot: 0,
    motion: 'system',
    flashes: 'system',
    music: 0.62,
    effects: 0.86,
    voice: 0.8,
  }
  private readonly key: string
  private readonly options: ProfileOptions
  private persisted = false
  constructor(project: string, options: ProfileOptions = {}) {
    this.options = options
    this.key = 'project-ultra:preferences:' + project
    const store = options.files ?? localSlots(project, options.slots)
    if (!Number.isSafeInteger(store.slots) || store.slots < 1) throw RangeError('可用存档位至少为一个')
    this.files = {
      slots: store.slots,
      selected: () => this.slot,
      read: (slot) => store.read(slot),
      write: (slot, json) => store.write(slot, json),
    }
    try {
      const raw = this.storage()?.getItem(this.key)
      if (raw) {
        const data = JSON.parse(raw)
        if (data?.version === 1) {
          const { slot, locale } = data
          if (this.valid(slot)) this.settings.slot = slot
          if (typeof locale === 'string' && locale.length <= 80) this.settings.locale = locale
          for (const k of ['motion', 'flashes'] as const)
            if (visualModes.includes(data[k])) this.settings[k] = data[k]
          for (const b of buses)
            if (Number.isFinite(data[b]) && data[b] >= 0 && data[b] <= 1) this.settings[b] = data[b]
          if (data.controls !== undefined) {
            try {
              this.settings.controls = controlScheme(data.controls)
            } catch {
              // 旧版偏好或局部损坏不影响语言、音量、档位和其他设置。
            }
          }
          this.persisted = true
        }
      }
    } catch {
      /* 存储被拒绝或 JSON 损坏时沿用默认设置。 */
    }
  }
  private storage() {
    return this.options.storage === undefined ? globalThis.localStorage : this.options.storage
  }
  private valid(slot: number) {
    return Number.isSafeInteger(slot) && slot >= 0 && slot < this.files.slots
  }
  /** @brief 0 对应原单档。 */
  get slot() {
    return this.settings.slot
  }
  /** @brief 可选语言偏好。由宿主与当前可发布语言求交集。 */
  get locale() {
    return this.settings.locale
  }
  /** @brief 按作品保存的键位副本，旧版记录缺少此字段时采用默认设置。 */
  get controls(): ControlScheme {
    return controlScheme(this.settings.controls)
  }
  /** @brief 只写偏好，不改存档。无法持久化时仍保留本次会话的键位，并返回 false。 */
  setControls(value: ControlScheme): boolean {
    this.settings.controls = controlScheme(value)
    this.persist()
    return this.remembered
  }
  /** @brief 最近一次有持久化记录或写入成功。和进度是否保存无关。 */
  get remembered() {
    return this.persisted
  }
  /** @brief 当前三路音量的独立副本。 */
  get levels(): SoundLevels {
    const { music, effects, voice } = this.settings
    return { music, effects, voice }
  }
  private persist() {
    this.persisted = false
    try {
      const storage = this.storage()
      if (!storage) return
      storage.setItem(this.key, JSON.stringify({ version: 1, ...this.settings }))
      this.persisted = true
    } catch {
      /* 保留会话内的设置，存档成功与否由 Checkpoints 另行报告。 */
    }
  }
  private apply() {
    if (this.options.mix) this.options.mix(this.levels)
    else setMix(this.settings.music, this.settings.effects, this.settings.voice)
  }
  /** @brief 改变三路音量中的一路。拒绝未知总线和非有限数。 */
  volume(bus: keyof SoundLevels, value: number) {
    if (!buses.includes(bus) || !Number.isFinite(value)) throw RangeError('音量参数无效')
    this.settings[bus] = Math.max(0, Math.min(1, value))
    this.apply()
    this.persist()
  }
  /** @brief 取得当前动效和闪烁设置的副本。 */
  get visuals(): VisualPreferences {
    return { motion: this.settings.motion, flashes: this.settings.flashes }
  }
  /** @brief 调整视觉表现。按作品保存，不随剧情读档回退。 */
  visual(key: keyof VisualPreferences, value: VisualMode) {
    if ((key !== 'motion' && key !== 'flashes') || !visualModes.includes(value))
      throw new RangeError('视觉偏好无效')
    this.settings[key] = value
    this.persist()
  }
  /** @brief 读档确认后选择本次档位，不读写游戏进度。 */
  select(slot: number) {
    if (!this.valid(slot)) throw RangeError('存档编号超出范围')
    this.settings.slot = slot
    this.persist()
  }
  /** @brief 绑定到现有及将来的剧情实例。成功写入后采用插件实际写入的槽位。返回解除绑定的函数。 */
  connect(extensions: Extensions) {
    this.apply()
    const visualBindings = (['story', 'practice', 'trial', 'playtest'] as const).map((role) =>
      extensions.forRole(role, (_, scope) => {
        useVisuals(scope, this.settings)
      }),
    )
    const unbind = extensions.forStory((game, scope) => {
      game.checkpoints.connect(this.files, scope)
      scope.on('checkpoint:result', ({ data }) => {
        if (data.result === 'saved' && this.valid(data.slot)) this.select(data.slot)
      })
      scope.on('locale:change', ({ data }) => {
        this.settings.locale = data.locale
        this.persist()
      })
    })
    return () => {
      unbind()
      for (const remove of visualBindings) remove()
    }
  }
}
