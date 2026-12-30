import { payphone, relayStation, relics } from './relay/station.ts'
import { post } from './tide/encounter.ts'
import { headland, sailboard, tideObjects } from './tide/room.ts'
import { tidefold } from './tide/scene.ts'
import { nightline } from './relay/connections.ts'
import { relay } from './relay/encounter.ts'
import { angler } from './angler/encounter.ts'
import { station, coach } from './railway/chapter.ts'
import { inspection } from './railway/inspection.ts'
import imports from './locales/imports.json' with { type: 'json' }
import { exampleMessages } from './locales/index.ts'
import type { Project } from '../engine/index.ts'
import { fan, hurdles, rain } from './waves.ts'

import { conduct, score, wing } from './strategies.ts'
import { studies } from './studies.ts'
import { warden, vault } from './chapter.ts'

const follow = { formation: 'line', delay: 0.29 } as const
const bounds = { x: 48, y: 278, w: 672, h: 102 }

/** @brief 可编辑同人模板。角色、背包、房间、对话和波次都在引擎之外定义。 */
export const project: Project = {
  id: 'ultra-demo-1',
  locales: { ...exampleMessages, ...imports },
  plugins: [nightline, tidefold],
  prefabs: { ...relics, ...tideObjects },
  armorSlots: 2,
  migrations: [
    (save) => {
      // 旧目录以流星拳套为末项，原装备索引保持不变。
      if (save.campaign.gear.length === 3) save.campaign.gear.push(0, 0)
    },
  ],
  gold: 56,
  recruits: {
    sniplet: { name: '@snip.solo', need: 2, note: '@snip.note' },
    prismite: { need: 2, name: '@recruit.prismite', note: '@recruit.wings' },
  },
  battleRules: {
    transition: { enter: 0.5, exit: 0.28 },
    downTurns: 4,
    attackTP: true,
    timing: { spacing: [0.37, 0.45] },
  },
  gear: [
    { name: '@gear.crescent', slot: 'weapon', attack: 14 },
    {
      name: '@gear.cape',
      slot: 'armor',
      defense: 4,
      grazeBonus: { reach: 0.2, tp: -0.2, time: -0.2 },
      hint: '@gear.capeNote',
    },
    { name: '@gear.gloves', slot: 'weapon', attack: 21 },
    {
      name: '@gear.counter',
      slot: 'armor',
      defense: 1,
      grazeBonus: { time: 0.1 },
      hint: '@gear.counterNote',
    },
    { name: '@gear.charm', slot: 'armor', defense: 2, grazeBonus: { tp: 0.1 }, hint: '@gear.charmNote' },
  ],
  shops: {
    port: {
      name: '@shop.port',
      stock: [
        { item: 0, price: 18 },
        { item: 1, price: 10 },
        { gear: 0, price: 32 },
        { gear: 1, price: 28 },
        { gear: 2, price: 60 },
        { gear: 3, price: 22 },
        { gear: 4, price: 26 },
      ],
      heal: 12,
    },
  },
  heroes: [
    {
      id: 'loy',
      name: '@hero.loy',
      hp: 90,
      attack: 38,
      skills: [
        { name: '@spell.blade', cost: 18, effect: { damage: 52 } },
        {
          name: '@spell.shield',
          cost: 28,
          hint: '@spell.shieldHint',
          effect: {
            ally: true,
            all: true,
            status: { id: 'ward', name: '@status.shield', shield: 18, turns: 2 },
          },
        },
      ],
    },
    {
      id: 'fei',
      name: '@hero.fei',
      hp: 110,
      attack: 46,
      skills: [
        { name: '@spell.fist', cost: 32, effect: { damage: 78 } },
        {
          name: '@spell.frost',
          cost: 44,
          hint: '@spell.frostHint',
          effect: { damage: 84, freeze: true, element: 'ice' },
        },
      ],
    },
    {
      id: 'miru',
      name: '@hero.miru',
      hp: 72,
      attack: 23,
      skills: [
        { name: '@spell.heal', cost: 16, effect: { heal: 45 } },
        { name: '@spell.soothe', cost: 24, effect: { mercy: 60 } },
        { name: '@spell.hush', cost: 16, effect: { pacify: true } },
      ],
    },
  ],
  items: [
    { name: '@item.pie', count: 3, heal: 50 },
    { name: '@item.cocoa', count: 2, heal: 26, tp: 16 },
  ],
  encounters: {
    warden,
    maestro: {
      art: 'maestro',
      boss: true,
      tp: 28,
      rules: { defendTP: 8 },
      defeatLines: ['@maestro.loss1', '@maestro.loss2', '@maestro.loss3'],
      retryAid: {
        after: 2,
        hint: '@maestro.aid',
        minimumTP: 65,
        heal: true,
        status: { id: 'curtain', name: '@maestro.curtain', turns: 3, shield: 16 },
      },
      flavor: '@maestro.flavor',
      enemies: [
        {
          name: '@maestro.name',
          hp: 485,
          react: ({ quality, plan, target }) =>
            target.stage === 1 && plan.command.kind === 'attack' && quality < 0.5
              ? { dodge: true, message: '@maestro.dodge' }
              : undefined,
          defense: 3,
          tiredAt: false,
          gates: [
            { hp: 350, mercy: 32 },
            { hp: 176, mercy: 68 },
          ],
          acts: [
            { name: '@maestro.act', mercy: 12, hint: '@maestro.sync' },
            { name: '@maestro.wait', mercy: 8, hint: '@maestro.rest' },

            {
              name: '@maestro.duet',
              mercy: 36,
              by: 'loy',
              helpers: ['miru'],
              cost: 8,
              hint: '@maestro.duetHint',
            },
            {
              name: '@maestro.chorus',
              mercy: 55,
              by: 'loy',
              helpers: 'all',
              cost: 20,
              hint: '@maestro.chorusHint',
            },
            {
              name: '@maestro.tire',
              mercy: 12,
              hint: '@maestro.tireHint',
              perform: () => ({
                fatigue: 35,
                status: { id: 'weak', name: '@status.weak', turns: 1, attack: -3, harmful: true },
              }),
            },
          ],
        },
      ],
      waves: studies,
      waveNames: [
        '@wave.downbeat',
        '@wave.counterpoint',
        '@wave.targets',
        '@wave.light',
        '@wave.rail',
        '@wave.cross',
        '@wave.reverse',
        '@wave.rest',
        '@wave.bridge',
        '@wave.sync',
        '@wave.lift',
        '@wave.spring',
      ],
      strategy: conduct,
      menu: score,
    },
    moth: {
      flavor: '@moth.flavor',
      enemies: [
        {
          name: '@moth.name',
          hp: 172,
          acts: [
            { name: '@moth.copy', mercy: 50 },
            {
              name: '@moth.watch',
              mercy: 20,
              hint: '@moth.hint',
              perform: (_actor, target) => ({
                message: target.mercy >= 80 ? '@moth.done' : '@moth.advice',
              }),
            },
          ],
        },
      ],
      waves: [rain, fan, hurdles],
      waveNames: ['@wave.rain', '@wave.fan', '@wave.hurdles'],
      tp: 0,
    },
    snip: inspection(),
    shift: inspection(true),
    twins: {
      enemies: [1, 2].map((n) => ({
        name: '@twin.' + n,
        recruit: 'prismite',
        hp: 64,
        acts: [{ name: '@twin.guide', mercy: 100 }],
      })),
      waves: [wing(1), wing(-1)],
      waveNames: ['@wave.wingL', '@wave.wingR'],
      scenarios: [{ name: '@scenario.twins' }],
      strategy: ({ index }) => ({ wave: index, target: 'rotate' }),
      tp: 24,
    },
    angler,
    relay,
    post,
  },
  rooms: [
    {
      id: 'pier',
      follow,
      facing: 'right',
      bounds,
      spawn: { x: 302, y: 328 },
      exits: [
        { x: 704, y: 278, w: 16, h: 102, to: 'cape' },
        {
          x: 48,
          y: 278,
          w: 16,
          h: 102,
          to: 'coach',
          requires: 'depart',
          spawn: { x: 890, y: 344 },
          facing: 'left',
        },
      ],
      npcs: [
        {
          id: 'guide',
          name: '@npc.guide',
          x: 356,
          y: 300,
          lines: [
            {
              text: '@pier.greet',
              portrait: 'guide',
              voice: 4,
              unless: 'clear',
              choices: [
                { text: '@pier.fight', encounter: 'moth', set: 'clear', reward: { gold: 25 } },
                { text: '@pier.later' },
              ],
            },
            { text: '@pier.clear', requires: 'clear' },
          ],
        },
        payphone,
        sailboard,
        {
          id: 'lamp',
          name: '@npc.beacon',
          x: 110,
          y: 314,
          lines: [
            { text: '@pier.lit', unless: 'lit', set: 'lit' },
            { text: '@pier.beacon', requires: 'lit' },
          ],
        },
      ],
    },
    {
      id: 'cape',
      follow,
      facing: 'right',
      bounds,
      spawn: { x: 96, y: 330 },
      exits: [
        { x: 48, y: 278, w: 16, h: 102, to: 'pier', spawn: { x: 650, y: 330 } },
        { x: 704, y: 278, w: 16, h: 102, to: 'vault' },
      ],
      npcs: [
        {
          id: 'shop',
          name: '@npc.vendor',
          x: 232,
          y: 300,
          lines: [
            {
              text: '@cape.greet',
              voice: 1,
              portrait: 'vendor',
              choices: [
                { text: '@cape.shop', shop: 'port' },
                { text: '@cape.ask', lines: [{ text: '@cape.answer' }] },
                { text: '@cape.bye' },
              ],
            },
          ],
        },
        {
          id: 'chest',
          name: '@npc.chest',
          x: 608,
          y: 300,
          hiddenBy: 'open',
          lines: [
            {
              text: '@cape.find',
              reward: { gear: 0, gold: 12 },
              set: 'open',
            },
          ],
        },
        {
          id: 'pair',
          name: '@npc.beacon',
          x: 450,
          y: 316,
          lines: [
            {
              text: '@cape.twins',
              unless: 'pairDone',
              choices: [
                { text: '@cape.near', encounter: 'twins', set: 'pairDone', reward: { gold: 30 } },
                { text: '@cape.go' },
              ],
            },
            { text: '@cape.calm', requires: 'pairDone' },
          ],
        },
      ],
    },
    { ...vault.room, follow, facing: 'right' },
    { ...station.room, follow, facing: 'right' },
    { ...coach.room, follow, facing: 'right' },
    relayStation,
    headland,
  ],
}
