/** @file 车站常驻物和终点演出。返回列车以后再下车，站灯、鸟巢、人物和对白仍从进度恢复。 */
import type { ArtBinding } from '../../../author/index.ts'
import { frontWall } from '../../project/lens/mount.ts'
import type { Locale } from '../../project/schema.ts'
import { scenery, wall, low } from './scenery.ts'
import { actor, pose, stock } from './art.ts'
import { names, t } from './language.ts'
import { is, say } from './speech.ts'
import { book, gate, near, heard, focus, react, play } from '../rules.ts'
import { agreement } from './agreement.ts'
import { train, umbrella } from './relics.ts'

export function terminus(locale: Locale, slots: Record<string, ArtBinding>) {
  const { page, add, save } = scenery('terminus', slots)
  save(656, 355)
  const front = { ...low, fold: frontWall(), offset: -138 }
  add('shed', 438, 240, 'idle', stock.halt, actor('halt', pose('idle', 'on')), { ...front, pose: 'I' })
  add('nest', 438, 240, 'idle', stock.roost, actor('roost'), {
    ...front,
    offset: -135,
    tests: [is('P')],
  })
  add('return', 68, 260, 'door', names.cabin, actor('sidingKit', pose('train')), {
    ...wall(60),
    reach: 73,
    route: { to: 'room-cabin', facing: 'right', effect: 'curtain' },
  })
  add('bench', 188, 260, 'talk', t('长椅上的伞', 'An umbrella', 'ベンチの傘'), actor('sidingKit'), {
    ...wall(92),
    reach: 66,
    speech: umbrella(),
  })
  add(
    'cart',
    684,
    264,
    'talk',
    t('行李车', 'Luggage trolley', '荷物台車'),
    actor('sidingKit', pose('cases')),
    { ...wall(102), reach: 64, speech: train() },
  )
  add('oiler', 326, 272, 'talk', names.mole, actor('mole', pose('idle.right')), {
    ...wall(44),
    reach: 66,
    tests: [is('F')],
    speech: [
      say(
        'mole',
        t(
          '你来扳，我来修。\n看见那根红杆了吗？',
          'You pull, I mend.\nSee that red handle?',
          '君が引いて、わしが直す。\n赤いレバーが見えるかい？',
        ),
        { tests: [is('P', true)] },
      ),
      say('mole', t('嘘。明天还得起早呢。', 'Hush. Early start tomorrow.', 'しーっ。明日は早いんだ。'), {
        tests: [is('P')],
        expression: 'smile',
      }),
    ],
  })
  add(
    'lens',
    438,
    270,
    'talk',
    t('调灯台', 'Lamp controls', '点灯レバー'),
    actor('sidingKit', pose('lever', 'up')),
    { ...wall(55), reach: 93, pose: 'I', speech: agreement() },
  )
  const cues = book(locale)
  cues.add(
    'stepoff',
    t('旧月台', 'Old platform', '古いホーム'),
    [gate('P', true), near('$hero', 267, 240, 383, 145)],
    [react('$ally2', 'dots', 'nod'), play('step')],
    80,
    true,
  )
  cues.add(
    'together',
    t('回家的乘客', 'Home at last', '家路'),
    [gate('P'), heard('prop-lens', 'dialogue.end')],
    [
      react('$hero', 'heart', 'bow'),
      react('$ally2', 'heart', 'double'),
      react('$ally1', 'notice', 'turn'),
    ],
    0,
    true,
  )
  cues.add(
    'encore',
    t('再听一遍', 'An echo', 'こだま'),
    [gate('P'), heard('prop-lens', 'scene.finish'), heard('prop-lens', 'cue.home')],
    [focus('turn'), play('bellLow')],
    0,
    true,
  )
  cues.add(
    'goodnight',
    t('打个招呼', 'A little wave', 'おやすみ'),
    [gate('P'), gate('F'), heard('prop-lens', 'cue.home')],
    [react('prop-oiler', 'note', 'nod')],
    0,
    true,
  )
  page.logic = cues.rules
  return page
}
