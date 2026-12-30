/** @file 共用练习目录，供播放器、回放和项目检查使用。 */
import type { GameScope } from '../events/game-events.ts'
import type { Encounter } from '../encounter.ts'
import type { Lifecycle } from './lifecycle.ts'
import type { BattleLineup } from './lineup.ts'
import type { Combat } from '../combat.ts'
import { composeWaves, createArena, decide } from './strategy.ts'
import type { EncounterSpec, PracticeTurn } from './model.ts'

/** @brief 标准训练坐标中战场原点离画布顶部的距离。录像内指针坐标相对战场原点保存。 */
export const practiceTop = 58

/** @brief 独立波次在前，追加实战情境。原波次序号和正式战斗轮换不受影响。 */
export function practiceCount(spec: EncounterSpec) {
  return spec.waves.length + (spec.scenarios?.length ?? 0)
}

/** @brief 取得尚未翻译的练习标题。未命名的独立波次返回 undefined。 */
export function practiceName(spec: EncounterSpec, index: number) {
  return index < spec.waves.length
    ? spec.waveNames?.[index]
    : spec.scenarios?.[index - spec.waves.length]?.name
}

function prepare(b: Combat, turn: PracticeTurn) {
  for (const command of turn.commands ?? []) {
    if (!b.plan(command))
      throw RangeError('练习中无法执行第 ' + (b.round + 1) + ' 回合的 ' + command.kind)
  }
  while (b.actor !== -1) {
    if (!b.plan({ kind: 'defend', target: 0 })) throw RangeError('练习中无法防御')
  }
  b.resolve(turn.quality)
}

/**
 * @brief 构造单波或由敌方实际选招生成的联合攻击。
 * @param spec 该场遭遇，包括项目的共享规则。
 * @param combat 本次独占的新战斗。情境会结算指令并改变回合，请勿传入正在进行的剧情战斗。
 * @param index 从 0 开始的练习序号。
 * @param parent 可选的训练实例作用域。传入后由宿主负责推进时钟。
 */
export function practiceArena(spec: EncounterSpec, combat: Combat, index: number, parent?: GameScope) {
  return buildPractice(spec, combat, index, parent)
}

type Rehearsal = { battle: Encounter; lifecycle: Lifecycle; queue: BattleLineup }

/** @internal 快进只执行确定性结算与决策。不会伪造前几波的子弹命中，也不重放已由作者指定结果的小游戏。 */
export function buildPractice(
  spec: EncounterSpec,
  combat: Combat,
  index: number,
  parent?: GameScope,
  host?: Rehearsal,
) {
  if (!Number.isSafeInteger(index) || index < 0 || index >= practiceCount(spec))
    throw RangeError('无效的训练波次')
  if (index < spec.waves.length) return createArena(spec.waves[index](index, combat), combat, parent)
  if (combat.phase !== 'plan' || combat.round !== 0 || combat.plans.length)
    throw RangeError('练习情境需要新的独立战斗')
  const scene = spec.scenarios![index - spec.waves.length]
  const turns = scene.turns ?? [{}]
  if (!scene.name?.trim() || !turns.length) throw RangeError('练习情境需要标题与至少一个回合')
  if (scene.reactive && !host) throw new Error('事件练习需要使用新建遭遇的 Encounter.rehearse(index)')
  const runtime = scene.reactive ? host : undefined
  const canAttack = () => combat.phase === 'wave'
  const assertRunning = () => {
    if (host && (host.battle.finished || host.battle.scope.disposed)) throw RangeError('练习遭遇已结束')
  }
  for (const [i, turn] of turns.entries()) {
    if (runtime) {
      const ticket = turn.lineup && runtime.queue.request(turn.lineup, 'menu')
      runtime.queue.flush('menu')
      assertRunning()
      if (ticket && ticket.status !== 'applied')
        throw new RangeError('第 ' + (i + 1) + ' 回合练习换阵未完成')
    } else if (turn.lineup && !combat.deploy(turn.lineup)) throw new RangeError('练习换阵失败')
    prepare(combat, turn)
    runtime?.lifecycle.results()
    runtime?.queue.flush('opposition')
    assertRunning()
    if (!canAttack()) throw RangeError('练习指令已结束该战斗')
    if (i + 1 < turns.length) {
      if (runtime) decide(spec, combat, undefined, runtime.lifecycle)
      assertRunning()
      combat.endWave()
      if (runtime) {
        const { battle, lifecycle, queue } = runtime
        lifecycle.aftermath()
        queue.flush('round')
        assertRunning()
        if (combat.actor === -1) throw new RangeError('练习没有可行动的下一轮')
        battle.events.emit('battle:round', { battle, round: battle.round }, battle.id)
        assertRunning()
      }
    }
  }
  const intents = decide(spec, combat, scene.previous, runtime?.lifecycle)
  assertRunning()
  const arena = composeWaves(spec, combat, intents, parent)
  if (!arena) throw RangeError('练习情境的敌人没有发动攻击')
  return arena
}
