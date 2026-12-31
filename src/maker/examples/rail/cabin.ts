/** @file 暮燕号的尾厢。出站后仍可返回。用两个独立的结算信号决定每个检票员留下了什么。 */
import type { ArtBinding } from '../../../author/index.ts'
import { scenery, wall } from './scenery.ts'
import { actor, pose } from './art.ts'
import { names, t } from './language.ts'
import { say, is } from './speech.ts'
import { call, passenger } from './request.ts'

export function cabin(slots: Record<string, ArtBinding>) {
  const { page, save, add } = scenery('cabin', slots)
  save(650, 353)
  add('wick', 104, 260, 'talk', names.mole, actor('mole', { ...pose('idle.right') }), {
    ...wall(48),
    reach: 76,
    tests: [is('F')],
    speech: passenger(),
  })
  const bell = { ...wall(54), reach: 89 }
  add('brake', 384, 248, 'talk', names.stop, actor('fixtures', pose('brake')), {
    ...bell,
    tests: [is('H', true)],
    speech: call(),
  })
  add('nine', 384, 248, 'door', names.terminus, actor('fixtures', pose('enter')), {
    ...bell,
    tests: [is('H')],
    route: { to: 'room-nine', facing: 'right', effect: 'curtain' },
  })
  for (const [i, source] of (['clock', 'punch'] as const).entries()) {
    const x = i ? 612 : 506
    const body = { ...wall(53), reach: 72 }
    const name = i ? names.punch : names.time
    const art = actor(source, { scale: 1, routes: [{ input: 'interact', clip: 'talk' }] })
    add(source, x, 269, 'talk', name, art, {
      ...body,
      tests: [is('H', true)],
      speech: call(),
    })
    add(source + 'ice', x, 269, 'talk', name, actor(source, { scale: 1, ...pose('ice') }), {
      ...body,
      tests: [is(i ? 'L' : 'K')],
      speech: [
        say(
          'sign',
          i
            ? t(
                '半张票冻在冰里。\n上面印着「往返」。',
                'Half a ticket is caught in the ice.\nIt says “round trip.”',
                '氷の中の半券には「往復」とある。',
              )
            : t(
                '分针和秒针叠在一起。\n再也分不开了。',
                'The minute and second hands touch.\nThey never part.',
                '長針と秒針が重なっている。\nもう離れることはない。',
              ),
        ),
      ],
    })
    add(
      source + 'off',
      x,
      269,
      'talk',
      name,
      actor(source, { scale: 1, ...pose('ready'), routes: [{ input: 'interact', clip: 'bow' }] }),
      {
        ...body,
        tests: [is(i ? 'N' : 'M')],
        speech: [
          i
            ? say(
                'punch',
                t(
                  '咔。\n（她把缺了个九的票递给你。）',
                  'Snip.\n(She hands you a ticket with a nine-shaped hole.)',
                  'パチン。\n（９の形の穴があいたきっぷを渡された。）',
                ),
              )
            : say(
                'time',
                t(
                  '回来的时候，敲两下玻璃。\n我帮你们扶着门。',
                  'Tap the window twice on your way back.\nI’ll hold the door.',
                  '帰りは窓を二回たたいて。\n扉を押さえておきます。',
                ),
              ),
        ],
      },
    )
  }
  return page
}
