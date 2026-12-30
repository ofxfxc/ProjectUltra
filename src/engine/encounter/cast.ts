/** @file 按来源和实发时刻采样攻击动作。动画不控制伤害、弹体或战斗框的时钟。 */
import type { Encounter } from '../encounter.ts'

/** @brief 每招的蓄力、出手、收势秒数。缺省值为 0.36、0.115、0.195，零会跳过该段。 */
export interface CastTiming {
  prepare?: number
  release?: number
  recover?: number
}

/** @brief 按攻击者、实际发射和延迟独立采样的动作。负 age 表示尚未出手。 */
export interface CastPose {
  phase: 'prepare' | 'hold' | 'release' | 'recover'
  progress: number
  volley: number
  age: number
}

export function validateCast(timing: CastTiming) {
  if (!timing || typeof timing !== 'object' || Array.isArray(timing))
    throw new TypeError('攻击动作时长配置必须是对象')
  for (const key of ['prepare', 'release', 'recover'] as const) {
    const t = timing[key]
    if (t !== undefined && (!Number.isFinite(t) || t < 0))
      throw new RangeError('无效攻击动作时长 cast.' + key)
  }
}

/** @brief 从相对发射时间取姿势，供素材图集、时间轴和自定义绘制复用。
 * @param age 负值从预备到首次射击倒数，非负值为发射后经过的秒数。
 * @param timing 动作各段时长。蓄力较短时在其开始前保持起手姿势。
 * @param volley 已发生的发射编号。传 -1 表示仍未发射，倒数结束后只等待。
 */
export function sampleCast(age: number, timing?: CastTiming, volley = 0): CastPose {
  if (!Number.isFinite(age) || !Number.isSafeInteger(volley) || volley < -1)
    throw new RangeError('攻击动作采样时间或发射编号无效')
  if (timing !== undefined) validateCast(timing)
  const prepare = timing?.prepare ?? 0.36
  const release = timing?.release ?? 0.115
  const recover = timing?.recover ?? 0.195
  if (age < 0 && prepare > 0)
    return { phase: 'prepare', progress: Math.max(0, 1 + age / prepare), age, volley }
  if (age >= 0 && volley >= 0) {
    if (age < release) return { phase: 'release', progress: age / release, age, volley }
    if (age < release + recover)
      return { phase: 'recover', progress: Math.min(1, (age - release) / recover), age, volley }
  }
  return { phase: 'hold', progress: 1, age, volley }
}

/** @brief 按本次攻击的局部时间和最近发射计算蓄力、出手、收势状态。 */
export function castPose(b: Encounter, index: number): CastPose | undefined {
  if (b.stage !== 'wave' || !b.arena || !b.combat.agents[index]?.active) return
  const intent = b.intents.find((i) => i.source === index && i.wave !== undefined)
  if (!intent) return
  const wave = b.waveFrame
  const fired = b.arena.volley(index)
  const volley = fired?.index ?? -1
  let age = b.arena.globalTime - (fired?.start ?? Math.round((intent.delay ?? 0) * 120) / 120)
  if (wave?.phase === 'exit') return { phase: 'recover', progress: 1 - wave.open, age, volley }
  if (!fired && wave?.phase === 'enter') age -= (1 - wave.open) * (b.spec.rules?.transition?.enter ?? 0)
  return sampleCast(age, intent.cast, volley)
}
