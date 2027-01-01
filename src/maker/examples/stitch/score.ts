/** @file 实际判定和贴图分别配置。旋转的针与刀片跟随实体，红扣不会因方向改变而倾斜。 */
import { scoreBook, listen } from '../score.ts'
import type { Shape } from '../../art/stitch/projectiles.ts'
import { t } from './words.ts'
import { send } from './speech.ts'
export { listen }
export const spool = scoreBook<Shape>('A Stitch Short', (clip) => ({
  source: 'findings',
  clip,
  turn: clip === 'button' || clip === 'star' || clip === 'stud' ? 'upright' : 'body',
  draw: 'instead',
  fit: clip === 'tack' || clip === 'blade' || clip === 'ribbon' ? 'stretch' : 'contain',
  rate: 100,
  scale: clip === 'tack' ? 116 : 106,
}))
export const needle = { shape: 'capsule', length: 18, size: 7 } as const
/** @brief 多个红扣都能绷紧线，但只有首次擦到每组才暂存。装饰粒子没有伤害，也不会制造额外擦弹。 */
export function thread({ fire, mark }: ReturnType<typeof spool>, id: string) {
  mark('tie-' + id, t('绷紧', 'Draw taut', '糸を張る'), 0, 'bellHigh', {
    when: listen(id, 'graze'),
    send: send('H'),
  })
  fire('lint-' + id, t('断线', 'Fray', '糸くず'), 0, 'star', {
    when: listen(id, 'graze', 6),
    anchor: 'contact',
    x: 50,
    y: 50,
    angle: -90,
    speed: 91,
    ax: 10,
    ay: 283,
    count: 4,
    spread: 148,
    size: 6,
    life: 286,
    rule: 'decoration',
    graze: false,
  })
}
