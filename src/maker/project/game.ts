/** @file 把可编辑的一幕改编为普通的 Project，不依赖创作页 DOM。 */
import type { MenuScript, Project } from '../../engine/index.ts'
import { applyBattleLook } from '../../player/index.ts'
import { messages } from '../../../starter/src/messages.ts'
import { languages, type Draft } from './draft.ts'
import { area, wandering } from './placement.ts'
import { scoreWave } from './wave.ts'

function menuFor(mode: Draft['menu']): MenuScript | undefined {
  if (mode === 'steady') return
  return ({ time, stage, round }) => {
    if (stage !== 'command') return {}
    const bar = time / 4
    return {
      offsets: Array.from({ length: 6 }, (_, i) => ({
        x: 0,
        y: Math.round(4 * Math.sin(time * 3.5 + i)),
      })),
      hazards:
        mode === 'attack'
          ? [
              {
                id: round + '-' + Math.floor(bar),
                x: 810 * (bar % 1) - 21,
                y: 316,
                radius: 8,
                damage: 3,
                warning: bar % 1 < 0.065,
              },
            ]
          : [],
    }
  }
}

const effect = { plain: '', shake: '{shake:1}', wave: '{wave:2}', gold: '{color:#ffcd57}' }

/** @brief 作品、编辑预览、正式单页与独立工程共用的游戏入口。 */
export function makeGame(draft: Draft): Project {
  const { locale, voice, rate: speed } = draft
  const locales = Object.fromEntries(
    (draft.multilingual ? languages : [locale]).map((tag) => {
      const lines = draft.lines[tag]
      return [tag, { ...messages[tag], ...lines, hello: effect[draft.effect] + lines.hello }]
    }),
  )
  const look = draft.look
  const guide = { portrait: 'guide', voice, speed }
  return {
    id: draft.id,
    locale,
    locales,
    ...(look
      ? {
          plugins: [
            {
              id: 'pier/appearance',
              api: 1 as const,
              setup: (api) => applyBattleLook(api, look, { priority: -10 }),
            },
          ],
        }
      : {}),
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
        menu: menuFor(draft.menu),
        waveNames: draft.waves.map(() => '@rain'),
        waves: draft.waves.map(scoreWave),
        enemies: [
          {
            name: '@moth',
            hp: draft.hp,
            acts: [
              { name: '@dance', mercy: draft.mercy },
              { name: '@sing', mercy: 100 - draft.mercy, cost: 16 },
            ],
          },
        ],
        strategy: ({ round }) => ({
          wave: round % draft.waves.length,
          lines: [{ text: '@taunt', voice: draft.enemyVoice, speed, hold: 0.78 }],
        }),
      },
    },
    rooms: [
      {
        id: 'pier',
        spawn: draft.map.spawn,
        bounds: area,
        facing: draft.map.post.x >= draft.map.spawn.x ? 'right' : 'left',
        follow: { formation: 'line', delay: draft.map.delay / 1000 },
        npcs: [
          {
            id: 'guide',
            name: '@guide',
            ...draft.map.post,
            lines: [
              {
                ...guide,
                text: '@hello',
                unless: 'done',
                choices: [
                  { text: '@yes', encounter: 'dusk', set: 'done', onSpare: 'safe', onDefeat: 'quiet' },
                  { text: '@no' },
                ],
              },
              { ...guide, text: '@safe', requires: 'safe' },
              { ...guide, text: '@quiet', requires: 'quiet' },
            ],
          },
          ...wandering(draft.map),
        ],
      },
    ],
  }
}
