import type { Project } from '../engine/index.ts'
import { fan, hurdles, rain } from './waves.ts'

const bounds = { x: 48, y: 278, w: 672, h: 102 }

/** @brief 可编辑同人模板。角色、背包、房间、对话和波次都在引擎之外定义。 */
export const project: Project = {
  id: 'ultra-demo-1',
  heroes: [
    { name: '洛伊', hp: 90, attack: 38, skills: [{ name: '星刃', cost: 18, effect: { damage: 52 } }] },
    { name: '绯', hp: 110, attack: 46, skills: [{ name: '重拳', cost: 32, effect: { damage: 78 } }] },
    {
      name: '米露',
      hp: 72,
      attack: 23,
      skills: [
        { name: '治愈', cost: 16, effect: { heal: 45 } },
        { name: '安抚', cost: 24, effect: { mercy: 60 } },
      ],
    },
  ],
  items: [
    { name: '苹果派', count: 3, heal: 50 },
    { name: '热可可', count: 2, heal: 26 },
  ],
  encounters: {
    moth: {
      enemies: [
        {
          name: '棱镜蝶',
          hp: 172,
          acts: [
            { name: '模仿振翅', mercy: 50 },
            {
              name: '观察',
              mercy: 20,
              hint: '查看敌人的弱点，饶恕 +20%',
              perform: (_actor, target) => ({
                message: target.mercy >= 80 ? '它愿意离开了。' : '它喜欢被模仿。试试两次「模仿振翅」。',
              }),
            },
          ],
        },
      ],
      waves: [rain, fan, hurdles],
      tp: 0,
    },
    twins: {
      enemies: [1, 2].map((n) => ({ name: '幼蝶 ' + n, hp: 64, acts: [{ name: '引路', mercy: 100 }] })),
      waves: [fan, hurdles],
      tp: 24,
    },
  },
  rooms: [
    {
      id: 'pier',
      bounds,
      spawn: { x: 302, y: 328 },
      exits: [{ x: 704, y: 278, w: 16, h: 102, to: 'cape' }],
      npcs: [
        {
          id: 'guide',
          name: '向导',
          x: 356,
          y: 300,
          lines: [
            {
              text: '要和棱镜蝶切磋吗？',
              unless: 'clear',
              choices: [{ text: '开始战斗', encounter: 'moth', set: 'clear' }, { text: '稍后再说' }],
            },
            { text: '切磋结束。向右走，可以去海岬。', requires: 'clear' },
          ],
        },
        {
          id: 'lamp',
          name: '信标',
          x: 110,
          y: 314,
          lines: [
            { text: '你点亮了信标。', unless: 'lit', set: 'lit' },
            { text: '海岬上还有另一盏信标。', requires: 'lit' },
          ],
        },
      ],
    },
    {
      id: 'cape',
      bounds,
      spawn: { x: 96, y: 330 },
      exits: [{ x: 48, y: 278, w: 16, h: 102, to: 'pier', spawn: { x: 650, y: 330 } }],
      npcs: [
        {
          id: 'pair',
          name: '信标',
          x: 450,
          y: 316,
          lines: [
            {
              text: '两只幼蝶在信标前盘旋。',
              unless: 'pairDone',
              choices: [{ text: '靠近', encounter: 'twins', set: 'pairDone' }, { text: '离开' }],
            },
            { text: '信标恢复了平静。', requires: 'pairDone' },
          ],
        },
      ],
    },
  ],
}
