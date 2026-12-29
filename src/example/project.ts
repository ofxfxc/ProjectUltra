import type { Project } from '../engine/index.ts'
import { fan, hurdles, rain } from './waves.ts'

import { studies } from './studies.ts'
import { warden, vault } from './chapter.ts'

const bounds = { x: 48, y: 278, w: 672, h: 102 }

/** @brief 可编辑同人模板。角色、背包、房间、对话和波次都在引擎之外定义。 */
export const project: Project = {
  id: 'ultra-demo-1',
  gold: 56,
  gear: [
    { name: '月牙剑', slot: 'weapon', attack: 14 },
    { name: '潮汐披肩', slot: 'armor', defense: 4 },
    { name: '流星拳套', slot: 'weapon', attack: 21 },
  ],
  shops: {
    port: {
      name: '夜航杂货铺',
      stock: [
        { item: 0, price: 18 },
        { item: 1, price: 10 },
        { gear: 0, price: 32 },
        { gear: 1, price: 28 },
        { gear: 2, price: 60 },
      ],
      heal: 12,
    },
  },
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
    warden,
    maestro: {
      art: 'maestro',
      boss: true,
      tp: 28,
      flavor: '节拍长轻敲指挥棒。不要抢拍。',
      enemies: [
        {
          name: '节拍长',
          hp: 485,
          acts: [
            { name: '合拍', mercy: 12, hint: '跟上节奏，饶恕 +12%' },
            { name: '静听', mercy: 8, hint: '安静听完一小节。' },
          ],
        },
      ],
      waves: studies,
    },
    moth: {
      flavor: '棱镜蝶在空中轻轻振翅。',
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
              text: '钟塔偷走了明天。去右边的夜市找线索吧。\n出发前，要和棱镜蝶切磋吗？',
              portrait: 'guide',
              voice: 4,
              unless: 'clear',
              choices: [
                { text: '开始战斗', encounter: 'moth', set: 'clear', reward: { gold: 25 } },
                { text: '稍后再说' },
              ],
            },
            { text: '获得 25 G。向右走，穿过海岬夜市就到钟塔了。', requires: 'clear' },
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
      exits: [
        { x: 48, y: 278, w: 16, h: 102, to: 'pier', spawn: { x: 650, y: 330 } },
        { x: 704, y: 278, w: 16, h: 102, to: 'vault' },
      ],
      npcs: [
        {
          id: 'shop',
          name: '夜市摊主',
          x: 232,
          y: 300,
          lines: [
            {
              text: '时针一停，生意就来了。{wait:0.2}瞧瞧今天的新货？',
              voice: 1,
              portrait: 'vendor',
              choices: [
                { text: '进店', shop: 'port' },
                { text: '打听钟塔', lines: [{ text: '去东边的门。守夜人在等人回应它的钟声。' }] },
                { text: '再见' },
              ],
            },
          ],
        },
        {
          id: 'chest',
          name: '旧箱子',
          x: 608,
          y: 300,
          hiddenBy: 'open',
          lines: [
            {
              text: '箱底有一把月牙剑和 12 G！按 C 进入背包，用方向键切换队员与装备。',
              reward: { gear: 0, gold: 12 },
              set: 'open',
            },
          ],
        },
        {
          id: 'pair',
          name: '信标',
          x: 450,
          y: 316,
          lines: [
            {
              text: '两只幼蝶在信标前盘旋。',
              unless: 'pairDone',
              choices: [
                { text: '靠近', encounter: 'twins', set: 'pairDone', reward: { gold: 30 } },
                { text: '离开' },
              ],
            },
            { text: '信标恢复了平静。', requires: 'pairDone' },
          ],
        },
      ],
    },
    vault.room,
  ],
}
