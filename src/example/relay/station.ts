/** @file 码头的公用电话、夜班记录和录音带。所有决定和后续反应均通过剧情条件与对象模板组合。 */
import { speakerVoice } from '../voices.ts'
import type { Condition, Line, NPC, Prefabs, Room } from '../../engine/index.ts'

const cloche = { speaker: '@relay.bell', portrait: 'cloche', voice: speakerVoice.cloche }
const reel = { speaker: '@relay.reel', portrait: 'reel', voice: speakerVoice.reel }
const raincoat = { portrait: 'courier', voice: speakerVoice.courier }
const courier = { ...raincoat, speaker: '@relay.misaki' }
const tape = { portrait: 'record', speaker: '@relay.record', voice: speakerVoice.record, speed: 17 }
const route = (value: string): Condition => ({
  test: ({ read }) => read('nightline', 'route') === value,
})

/** @brief 老地图只需一台电话即可接入。也能从独立短篇返回码头继续原有章节。 */
export const payphone: NPC = {
  id: 'hotline',
  interaction: { promptY: -122 },
  name: '@relay.phone',
  x: 552,
  y: 294,
  passable: true,
  lines: [
    { text: '@relay.phoneAfter', requires: 'relay.final' },
    { text: '@relay.phoneAgain', requires: 'relay.arrived', unless: 'relay.final' },
    { text: '@relay.phoneIntro', unless: 'relay.arrived', voice: speakerVoice.record },
    {
      text: '@relay.phoneAsk',
      choices: [{ text: '@relay.pick', set: 'relay.ring' }, { text: '@relay.no' }],
    },
  ],
}

const arrival: NPC = {
  id: 'arrival',
  name: '@relay.station',
  x: 129,
  y: 332,
  unless: 'relay.arrived',
  zone: { x: 108, y: 310, w: 41, h: 38 },
  lines: [
    { text: '@relay.entry', scene: 'incoming', voice: speakerVoice.cloche, speed: 22 },
    { text: '@relay.opening', ...raincoat, speaker: '@relay.rider', set: 'relay.arrived' },
  ],
}

const ledger: NPC = {
  id: 'ledger',
  name: '@relay.book',
  x: 230,
  y: 291,
  passable: true,
  lines: [
    { text: '@relay.logbook', unless: 'relay.final', set: 'relay.read' },
    { text: '@relay.extension', unless: 'relay.done', speaker: '@hero.miru', portrait: '2', voice: 2 },
    { text: '@relay.duplicate', requires: 'relay.done', unless: 'relay.final' },
    { text: '@relay.signed', requires: 'relay.final' },
  ],
}

const consoleDesk: NPC = {
  id: 'exchange',
  interaction: { priority: 1, reach: 60, promptY: -149 },
  name: '@relay.desk',
  x: 447,
  y: 306,
  passable: true,
  lines: [
    {
      text: '@relay.returned',
      when: { test: ({ read }) => read('nightline', 'left') === true },
      unless: 'relay.done',
      ...reel,
    },
    { text: '@relay.offDuty', requires: 'relay.done' },
    {
      text: '@relay.warn',
      ...cloche,
      unless: 'relay.done',
      choices: [
        {
          text: '@relay.connect',
          encounter: 'relay',
          set: 'relay.done',
          lines: [
            { text: '@relay.recording', ...tape, when: route('tape'), scene: 'playback' },
            { text: '@relay.crystal', when: route('ice') },
            { text: '@relay.damage', when: route('spring') },
            { text: '@relay.where', speaker: '@hero.loy', portrait: '0', voice: 0 },
          ],
        },
        {
          text: '@relay.question',
          lines: [
            { text: '@relay.answerDesk', ...reel },
            { text: '@relay.reassure', ...cloche },
          ],
        },
        { text: '@relay.no' },
      ],
    },
  ],
}

const delivery: Line[] = [
  {
    text: '@relay.claim',
    ...courier,
    choices: [
      {
        text: '@relay.play',
        when: route('tape'),
        set: 'relay.heard',
        lines: [
          { text: '@relay.recording', ...tape, scene: 'playback' },
          { text: '@relay.onion', ...courier },
        ],
      },
      {
        text: '@relay.recover',
        when: {
          test: ({ read, has }) =>
            read('nightline', 'route') !== 'tape' && has('relay.read') && has('relay.copied'),
        },
        set: 'relay.recovered',
        lines: [
          { text: '@relay.partial', ...tape, scene: 'playback' },
          { text: '@relay.memory', ...courier },
        ],
      },
      { text: '@relay.hand', lines: [{ text: '@relay.private', ...courier }] },
      { text: '@relay.later', set: 'relay.waiting' },
    ],
  },
  {
    text: '@relay.sign',
    ...courier,
    unless: 'relay.waiting',
    set: 'relay.final',
    emit: 'user:nightline/mail',
  },
  { text: '@relay.final', requires: 'relay.final', scene: 'daybreak' },
]

const post: NPC = {
  id: 'courier',
  interaction: { promptY: -107 },
  name: '@relay.rider',
  x: 668,
  y: 348,
  passable: true,
  patrol: {
    facing: 'left',
    speed: 42,
    pause: 1.2,
    waypoints: [
      { x: 500, y: 368 },
      { x: 306, y: 373 },
      { x: 671, y: 368 },
    ],
  },
  lines: [
    { text: '@relay.shift', ...raincoat, unless: 'relay.done' },
    { text: '@relay.missed', ...raincoat, requires: 'relay.done', unless: 'relay.seen' },
    { text: '@relay.morning', ...courier, requires: 'relay.final' },
    {
      text: '@relay.found',
      ...courier,
      requires: 'relay.seen',
      unless: 'relay.final',
      clear: 'relay.waiting',
      choices: [{ text: '@relay.askName', lines: delivery }, { text: '@relay.no' }],
    },
  ],
}

/** @brief 使用同一模板还原本场留下的物证。读取物证和查阅日志的先后次序不受限制。 */
export const relics: Prefabs = {
  trace: ({ data }) => {
    const title = data === 'tape' ? '@relay.tape' : data === 'ice' ? '@relay.ice' : '@relay.spring'
    return {
      name: title,
      interaction: { reach: 54 },
      tags: ['lost-mail'],
      passable: true,
      lines: [
        {
          text:
            data === 'tape'
              ? '@relay.turnTape'
              : data === 'ice'
                ? '@relay.turnIce'
                : '@relay.turnSpring',
          unless: 'relay.final',
          set: 'relay.copied',
        },
        {
          text: '@relay.restoreHint',
          when: { test: ({ read, has }) => read('nightline', 'route') !== 'tape' && !has('relay.read') },
          unless: 'relay.final',
        },
        { text: '@relay.postmark', requires: 'relay.final' },
      ],
    }
  },
  delivery: {
    name: '@relay.package',
    passable: true,
    lines: [
      { text: '@relay.replyHeard', requires: 'relay.heard' },
      { text: '@relay.replyFixed', requires: 'relay.recovered' },
      {
        text: '@relay.replyKept',
        when: { test: ({ has }) => !has('relay.heard') && !has('relay.recovered') },
      },
    ],
  },
}

export const relayStation: Room = {
  id: 'relay',
  follow: { formation: 'line', delay: 0.29 },
  facing: 'right',
  bounds: { x: 38, y: 278, w: 692, h: 108 },
  spawn: { x: 128, y: 332 },
  exits: [{ x: 38, y: 278, w: 18, h: 108, to: 'pier', spawn: { x: 515, y: 330 }, facing: 'left' }],
  solids: [
    { x: 387, y: 278, w: 120, h: 23 },
    { x: 204, y: 278, w: 51, h: 10 },
  ],
  npcs: [arrival, ledger, consoleDesk, post],
}
