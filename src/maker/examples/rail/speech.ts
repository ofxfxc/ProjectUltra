/** @file 车班对白。面板和语音是普通行属性，在对白编辑器中可以逐行拆开。 */
import type { Speech } from '../../project/speech.ts'
import type { PatchKey } from '../../project/ground.ts'
import type { Channel } from '../../project/signals.ts'
import type { Translation } from '../../project/schema.ts'
import { names, t } from './language.ts'

export const is = (key: PatchKey, off = false) => ({ key, off })
export const send = (channel: Channel, on = true) => ({
  channel,
  write: on ? ('on' as const) : ('off' as const),
})
const voice = {
  pip: { name: names.pip, face: 'hero', voice: 3 },
  awl: { name: names.awl, face: 'ally', voice: 6 },
  lumen: { name: names.lumen, face: '$ally2', voice: 7 },
  mole: { name: names.mole, face: 'portrait/prop-runner', voice: 2, speed: 23 },
  time: { name: names.time, voice: 1 },
  punch: { name: names.punch, voice: 5 },
  sign: { voice: 4 },
} as const
export function say(who: keyof typeof voice, text: Translation, extra: Partial<Speech> = {}): Speech {
  const right = who === 'awl' || who === 'mole' || who === 'punch'
  return {
    ...voice[who],
    text,
    ...extra,
    panel: {
      dock: 'top',
      size: 22,
      nameSize: 19,
      choiceSize: 19,
      height: extra.answers ? 188 : 149,
      portraitSize: 88,
      portraitSide: right ? 'right' : 'left',
      speakerColor: who === 'lumen' ? '#81fff3' : right ? '#ffe18e' : '#9edaff',
      ...extra.panel,
    },
  }
}
export const greeting = () => [
  say(
    'mole',
    t(
      '等一等！我的灯……\n我的灯还没上车！',
      'Wait! My lamp…\nMy lamp’s still on the platform!',
      '待ってくれ！ ランプが……\nまだ乗ってないんだ！',
    ),
    { expression: 'shock', manner: 'wave' },
  ),
  say('awl', t('人也没上车呢。', 'Neither are you.', 'おじさんもね。'), { expression: 'smile' }),
  say(
    'pip',
    t(
      '左边是车门，右边是信号机。\n得在发车前拿个主意。',
      'Door on the left. Signal on the right.\nI get to make the call.',
      '左が乗車口、右が信号機。\n発車までに決めよう。',
    ),
    { send: send('A') },
  ),
]
export const hail = () => [
  say(
    'mole',
    t(
      '我去九号站换灯泡。\n灯丝断了三天，燕子也绕了三天。',
      'I change bulbs at Nine. Three nights\nnow the swallows have flown in circles.',
      '九番の球が切れて三日だ。\nツバメも三日、旋回しとる。',
    ),
  ),
  say(
    'mole',
    t(
      '燕子可不知道工厂关门了。',
      'Nobody told them the foundry closed.',
      '工場が閉まったなんて、鳥は知らん。',
    ),
    { expression: 'sad' },
  ),
]
export const choose = () => [
  say(
    'lumen',
    t('时刻表从八直接跳到十了。', 'The timetable jumps from eight to ten.', '時刻表、八の次が十だよ。'),
  ),
  say(
    'awl',
    t('可有人还带着九号站的灯。', 'And here comes the light for Nine.', 'でも、九番の灯は来た。'),
  ),
  say(
    'pip',
    t('最后一班。要给他留门吗？', 'Last train. Hold the door?', '最終便だ。ドア、開けておく？'),
    {
      answers: [
        { text: t('等他上车', 'Hold the door', '待つ'), send: send('B') },
        { text: t('准点发车', 'Leave on time', '定刻に出る'), send: send('C') },
      ],
    },
  ),
  say(
    'pip',
    t(
      '铆钉，扳信号。微光，你带路。\n我挡着门。',
      'Rivet, take the signal.\nLumen, guide him. I’ve got the door.',
      'リベットは信号、ルメは案内。\nドアは押さえておく。',
    ),
    { tests: [is('B')], expression: 'smile' },
  ),
  say('lumen', t('那……九号站的灯怎么办？', 'Then… what about the light?', 'じゃあ……九番の灯は？'), {
    tests: [is('C')],
    expression: 'sad',
  }),
]
