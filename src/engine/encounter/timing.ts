/** @brief 全体命中条共享的时间轴，全部时长以秒表示。省略配置时使用独立的逐人判定。 */
export interface AttackPattern {
  /** @brief 第一条到达靶心的时间，默认 0.975。 */
  lead?: number
  /** @brief 相邻命中点的间隔，按攻击顺序循环取值。零间隔表示同按一次键。 */
  spacing?: number | readonly number[]
  /** @brief 靶心两侧的满伤窗口，默认各 0.04 秒。 */
  perfect?: number
  /** @brief 最早允许确认的提前量。更早按下不消耗本击，省略时允许立即确认。 */
  early?: number
  /** @brief 晚于靶心多久算失误，默认 0.2 秒。 */
  late?: number
}

/** @brief 一根可供播放器绘制的攻击条。at 是所有队员共用时间轴上的绝对时刻。 */
export interface StrikeLane {
  actor: number
  at: number
  judged?: number
  quality?: number
}

/** @brief 校验并复制节奏设置。错误配置在进入战斗前报出。 */
export function attackPattern(pattern?: AttackPattern) {
  if (pattern !== undefined && (!pattern || typeof pattern !== 'object' || Array.isArray(pattern)))
    throw new TypeError('攻击判定需要节奏配置')
  const lead = pattern?.lead ?? 0.975
  const perfect = pattern?.perfect ?? (pattern ? 0.04 : 0)
  const early = pattern?.early ?? Number.MAX_VALUE
  const late = pattern?.late ?? (pattern ? 0.2 : 0.325)
  const gap = pattern?.spacing ?? 0.4
  if (typeof gap !== 'number' && !Array.isArray(gap)) throw new RangeError('无效的攻击判定间隔')
  const spacing = typeof gap === 'number' ? [gap] : Array.from(gap)
  if (
    ![lead, early, perfect, late, ...spacing].every(Number.isFinite) ||
    !spacing.length ||
    spacing.some((t) => t < 0) ||
    lead <= 0 ||
    late <= 0 ||
    perfect < 0 ||
    early <= 0 ||
    perfect > Math.min(lead, early, late)
  )
    throw new RangeError('无效的攻击判定时序')
  return { lead, perfect, early, late, spacing, shared: !!pattern }
}

const epsilon = 1e-8

/** @brief 同时推进多个攻击条。低帧率时逐个结算错过的命中点，单次输入只确认一个时刻。 */
export class AttackTrack {
  private readonly lanes: StrikeLane[]
  private readonly config: ReturnType<typeof attackPattern>
  private head = 0
  private clock = 0
  private readonly results: number[] = []
  private blocked = false

  /** @brief 以队伍下标索引成绩，跳过未参与的成员。 */
  get scores(): readonly number[] {
    return this.results
  }

  constructor(actors: readonly number[], pattern?: AttackPattern) {
    if (
      !actors.every((i) => Number.isSafeInteger(i) && i >= 0) ||
      new Set(actors).size !== actors.length
    )
      throw new RangeError('无效的攻击成员')
    this.config = attackPattern(pattern)
    const { lead, spacing, shared } = this.config
    let at = lead
    this.lanes = actors.map((actor, i) => {
      if (i > 0) at += shared ? spacing[(i - 1) % spacing.length] : lead
      if (!Number.isFinite(at + this.config.late)) throw new RangeError('攻击判定时刻溢出')
      return { actor, at }
    })
  }

  /** @brief 从进入攻击判定开始经过的秒数。 */
  get time() {
    return this.clock
  }
  /** @brief 未命中任何条时仍使用此时间归一化绘制行程。 */
  get lead() {
    return this.config.lead
  }
  /** @brief 靶心之前可确认的秒数。 */
  get early() {
    return this.config.early
  }
  /** @brief 本次输入是否落在有效区间之前。 */
  get premature() {
    return this.blocked
  }
  /** @brief 当前该行是否已经进入可确认区间。 */
  get ready() {
    return !!this.next && this.time + epsilon >= this.next.at - this.early
  }
  /** @brief 满伤判定半宽。 */
  get perfect() {
    return this.config.perfect
  }
  /** @brief 保留已命中的条，以便在剩余行上显示反馈。 */
  get rows(): readonly Readonly<StrikeLane>[] {
    return this.lanes
  }
  /** @brief 下一次判定对应的行。 */
  get next(): Readonly<StrikeLane> | undefined {
    return this.lanes[this.head]
  }
  /** @brief 旧式单条显示使用的归一化值，0.75 为靶心。 */
  get meter() {
    if (!this.next) return 1
    const delta = this.time - this.next.at
    return Math.max(
      0,
      Math.min(1, 0.75 + delta * (delta > 0 ? 0.25 / this.config.late : 0.75 / this.lead)),
    )
  }

  private record(lane: StrikeLane, score: number) {
    lane.judged = this.time
    this.results[lane.actor] = lane.quality = score
    this.head++
  }

  /** @internal 遭遇脚本只可改写本轮已判定的同一实例，过期引用无效。 */
  applyGrade(row: Readonly<StrikeLane>, quality: number) {
    const lane = this.lanes.find((l) => l === row)
    if (!lane || lane.judged === undefined || !Number.isFinite(quality) || quality < 0 || quality > 1)
      throw RangeError('攻击成绩必须属于当前已判定队员且在 0 到 1 之间')
    this.results[lane.actor] = lane.quality = quality
  }

  /** @brief 按时间依次处理超时和确认，返回本步刚完成的各行。 */
  advance(dt: number, pressed: boolean): readonly Readonly<StrikeLane>[] {
    if (!Number.isFinite(dt) || dt < 0) throw new RangeError('无效的攻击判定步长')
    if (!Number.isFinite(this.clock + dt)) throw new RangeError('攻击判定时钟溢出')
    this.clock += dt
    const first = this.head
    const { shared, perfect, late, lead } = this.config
    while (this.next && this.time >= this.next.at + late - epsilon) {
      this.record(this.lanes[this.head], 0)
      if (!shared) break
    }
    this.blocked = pressed && !!this.next && !this.ready && (shared || this.head === first)
    if (pressed && this.next && this.ready && (shared || this.head === first)) {
      const at = this.next.at
      const distance = Math.abs(this.time - at)
      const score = shared
        ? Math.max(0.15, distance <= perfect + epsilon ? 1 : 1 - (distance - perfect) * 1.38)
        : Math.max(0.15, 1 - Math.abs(this.meter - 0.75) * 1.7)
      do this.record(this.lanes[this.head], score)
      while (this.next && Math.abs(this.next.at - at) < epsilon)
    }
    if (first === this.head) return []
    if (!shared) {
      for (let i = this.head; i < this.lanes.length; i++)
        this.lanes[i].at = this.time + lead * (i - this.head + 1)
    }
    return this.lanes.slice(first, this.head)
  }
}
