/** @file 把可编辑的一幕改编为普通的 Project，不依赖创作页 DOM。 */
import type { Project, Plugin } from '../../engine/index.ts'
import { performances } from './performances.ts'
import { costumes } from './costumes.ts'
import { applyBattleLook } from '../../player/index.ts'
import { messages } from '../../../starter/src/messages.ts'
import { languages, type Draft } from './draft.ts'
import { groundStory, plane } from './ground-story.ts'
import { travelArea, wandering } from './placement.ts'
import { scoreWave } from './wave.ts'
import { fieldText, fixture, packageDrop } from './fixtures.ts'
import { prizePrefab, scenePieces } from './use-piece.ts'
import { battleCircuit } from './circuit.ts'
import { menuFor } from './menu.ts'
import { remarks, repertoire } from './reactions.ts'

const effect = { plain: '', shake: '{shake:1}', wave: '{wave:2}', gold: '{color:#ffcd57}' }

/** @brief 作品、编辑预览、正式单页与独立工程共用的游戏入口。 */
export function makeGame(draft: Draft, options: { arrival?: boolean } = {}): Project {
  const { locale, voice, rate: speed } = draft
  const locales = Object.fromEntries(
    (draft.multilingual ? languages : [locale]).map((tag) => {
      const lines = draft.lines[tag]
      return [
        tag,
        {
          ...messages[tag],
          ...lines,
          ...remarks(draft, tag),
          ...(draft.pieces?.length ? fieldText(draft, tag) : {}),
          hello: effect[draft.effect] + lines.hello,
        },
      ]
    }),
  )
  const { look, pieces } = draft
  const plugins: Plugin[] = []
  if (draft.art) plugins.push(costumes(draft.art))
  if (look)
    plugins.push({
      id: 'pier/appearance',
      api: 1,
      setup: (api) => applyBattleLook(api, look, { priority: -10 }),
    })
  const ground = draft.map.ground
  if (ground) plugins.push(groundStory(ground))
  if (pieces?.length) plugins.push(scenePieces(pieces))
  const reels = draft.art && Object.values(draft.art.bindings).some((b) => b.routes?.length)
  if (draft.tactics || reels) plugins.push(battleCircuit(draft.tactics?.rules ?? []))
  if (reels && draft.art) plugins.push(performances(draft.art, options.arrival))
  const guide = { portrait: 'guide', voice, speed }
  return {
    id: draft.id,
    locale,
    locales,
    ...(plugins.length ? { plugins } : {}),
    ...(pieces?.length ? { prefabs: { [prizePrefab]: packageDrop } } : {}),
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
        menu: menuFor(draft),
        waveNames: draft.waves.map(() => '@rain'),
        waves: draft.waves.map(scoreWave),
        enemies: [
          {
            name: '@moth',
            hp: draft.hp,
            moves: repertoire(draft),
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
        bounds: travelArea(draft.map),
        ...(ground ? { tiles: [plane(ground)] } : {}),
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
          ...(pieces ?? []).map(fixture),
        ],
      },
    ],
  }
}
