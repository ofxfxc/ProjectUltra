/** @file 在分页、测量和命中测试之前合并主题与插件。绘制装饰器仍由 layers 管理。 */
import {
  Lifetime,
  Pipeline,
  type GameBus,
  type GameScope,
  type Game,
  type Dialogue,
  type Encounter,
  type SpeechFrame,
  type Transform,
} from '../engine/index.ts'
import type { TensionStyle, TensionView } from './battle/gauge.ts'
import type { DialogueStyle } from './dialogue-layout.ts'
import type { BubbleStyle } from './bubbles.ts'

/** @brief 以游戏实例隔离的排版规则。高优先级后执行，失败时保留前一层结果。 */
export class StyleLayer<S extends object, C extends object> {
  private readonly channels = new WeakMap<GameBus, Pipeline<S, C>>()
  private readonly name: string
  constructor(name: string) {
    this.name = name
  }
  /** @brief 注册变换，作用域结束时恢复原规则。传入完整样式对象，返回新对象。 */
  patch(scope: GameScope, transform: Transform<S, C>, priority = 0) {
    const bus = scope.events
    let channel = this.channels.get(bus)
    if (!channel) {
      const name = 'style.' + this.name
      channel = new Pipeline<S, C>(new Lifetime(name, bus.diagnostics), name, (style) => {
        if (!style || typeof style !== 'object' || Array.isArray(style))
          throw new TypeError('样式必须是对象')
      })
      this.channels.set(bus, channel)
    }
    return channel.patch(transform, scope, priority)
  }
  /** @brief 从同一初始样式求值，重绘和翻页不会叠加上一帧的偏移。 */
  resolve(bus: GameBus, style: S, context: C): S {
    return this.channels.get(bus)?.sample(style, context) ?? style
  }
}

/** @brief 分别调整敌方发言与场景对话。用当前 line 和战斗或世界上下文选择字体、大小、对齐与自定义画笔。 */
export const styles = {
  gauge: new StyleLayer<TensionStyle, Pick<TensionView, 'battle' | 'time' | 'readout'>>('gauge'),
  bubble: new StyleLayer<BubbleStyle, { battle: Encounter; line: SpeechFrame }>('bubble'),
  dialogue: new StyleLayer<DialogueStyle, { game: Game; line: Dialogue }>('dialogue'),
}
