/** @file 从这里改队伍、遭遇和剧情。文件可直接由 Node 的校验器加载。 */
import type { TitleOptions } from 'project-ultra/player'
import { continuousGraze, sequence, type Project, type WaveFactory } from 'project-ultra'
import { messages } from './messages.ts'

/** @brief 六道风从右侧吹来，每道留出两格缺口。 */
export const headwind: WaveFactory = () => ({
  box: { left: 250, right: 518, top: 36, bottom: 236 },
  duration: 6,
  grazeRules: continuousGraze,
  pattern: sequence({
    at: 0,
    interval: 0.77,
    repeat: 6,
    fire(a, i) {
      const gap = [2, 3, 4, 2, 1, 3][i]
      for (let n = 0; n < 8; n++)
        if (n < gap || n > gap + 1) {
          a.emit({ x: 518, y: 48 + n * 25, dx: -148, dy: 0, radius: 6, damage: 9 })
        }
    },
  }),
})

/** @brief 默认进入 pier 房间，在渡口向导身边出生。 */
export const project: Project = {
  id: 'ultra-starter',
  locale: 'zh-CN',
  locales: messages,
  heroes: [
    { id: 'lan', name: '@hero', hp: 82, attack: 23, skills: [] },
    {
      id: 'ember',
      name: '@friend',
      hp: 70,
      attack: 21,
      skills: [{ name: '@heal', cost: 16, effect: { heal: 35 } }],
    },
  ],
  items: [{ name: '@tea', count: 2, heal: 30, tp: 8 }],
  battleRules: { attackTP: true, transition: { enter: 0.5, exit: 0.28 }, downTurns: 3 },
  encounters: {
    dusk: {
      flavor: '@flavor',
      waveNames: ['@rain'],
      waves: [headwind],
      enemies: [
        {
          name: '@moth',
          hp: 88,
          acts: [
            { name: '@dance', mercy: 40 },
            { name: '@sing', mercy: 60, cost: 16 },
          ],
        },
      ],
    },
  },
  rooms: [
    {
      id: 'pier',
      spawn: { x: 288, y: 334 },
      bounds: { x: 48, y: 278, w: 672, h: 102 },
      facing: 'right',
      follow: { formation: 'line', delay: 0.29 },
      npcs: [
        {
          id: 'guide',
          name: '@guide',
          x: 343,
          y: 314,
          lines: [
            {
              text: '@hello',
              portrait: 'guide',
              voice: 4,
              unless: 'done',
              choices: [
                { text: '@yes', encounter: 'dusk', set: 'done', onSpare: 'safe', onDefeat: 'quiet' },
                { text: '@no' },
              ],
            },
            { text: '@safe', requires: 'safe', portrait: 'guide', voice: 4 },
            { text: '@quiet', requires: 'quiet', portrait: 'guide', voice: 4 },
          ],
        },
      ],
    },
  ],
}
/** @brief 设成 { slots: 3 } 开启标题页和选档。省略时沿用单槽直接开局。 */
export const opening: (TitleOptions & { slots: number }) | undefined = undefined
