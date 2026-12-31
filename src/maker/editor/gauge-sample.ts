/** @file 只在临时试战中安排上一名队员的预留。每次拖动都使用标准 TP 结算。 */
import { tensionReadout, type Encounter, type EncounterSpec } from '../../engine/index.ts'

/** @brief 模拟本回合的前一条命令、当前指令价格与环境。计划不会写回作品。 */
export class GaugeSample {
  order: 'none' | 'defend' | 'reserve' = 'none'
  light: 'scene' | 'normal' | 'dark' = 'scene'
  cost = 16
  available = 0
  /** @brief 先处理配置，再构造遭遇。只替换本次被预览的行动。 */
  setup(scene: EncounterSpec, index: number) {
    if (this.light !== 'scene') scene.rules = { ...scene.rules, darkness: this.light === 'dark' }
    scene.enemies = scene.enemies.map((e, i) =>
      i === index
        ? {
            ...e,
            // 即使作者只写一项联动或隐藏了第二项，试算仍可连续提交两次标准行动。
            acts: [e.acts[0], e.acts[1] ?? e.acts[0]].map((a, j) => ({
              name: a.name,
              mercy: a.mercy,
              cost: j ? this.cost : a.cost,
            })),
          }
        : e,
    )
  }
  /** @brief 手动预留一项实际费用。若余额不足则不预扣，显示标准的缺口。 */
  open(b: Encounter, index: number) {
    const multiple = b.combat.living.length > 1
    if (multiple && this.order === 'defend') b.submit({ kind: 'defend', target: 0 })
    if (multiple && this.order === 'reserve' && this.cost > 0 && this.cost <= b.combat.availableTP)
      b.submit({ kind: 'act', index: 1, target: index })
    b.choose(b.options.findIndex((o) => o.id === 1))
    b.choose(b.options.findIndex((o) => o.side === 'enemy' && o.id === index))
    b.focus(b.options.findIndex((o) => o.id === 1))
    this.available = tensionReadout(b).available
  }
}
