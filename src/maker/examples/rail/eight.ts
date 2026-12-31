/** @file 八号站台。上车和等候用同一个踏板，物件条件交接时保留它的交互距离和站位。 */
import type { ArtBinding } from '../../../author/index.ts'
import type { Locale } from '../../project/schema.ts'
import { newStop } from '../../project/movement.ts'
import { actor, pose } from './art.ts'
import { dispatch } from './dispatch.ts'
import { names, t } from './language.ts'
import { scenery, wall } from './scenery.ts'
import { greeting, hail, choose, is } from './speech.ts'

export function eight(locale: Locale, slots: Record<string, ArtBinding>) {
  const { add, save, page } = scenery('platform', slots)
  page.logic = dispatch(locale)
  page.paths = [
    {
      id: 'path-arrive',
      title: t('拖着箱子', 'With luggage', '荷物を引いて')[locale],
      finish: 'stay',
      points: [
        { ...newStop({ x: 572, y: 312 }), run: true, pace: 151, wait: 360, dir: 'left' },
        { ...newStop({ x: 475, y: 318 }), dir: 'left', cue: 'sigh' },
      ],
    },
    {
      id: 'path-board',
      title: t('穿过站台', 'Cross the platform', 'ホームを渡る')[locale],
      finish: 'stay',
      points: [
        { ...newStop({ x: 302, y: 318 }), dir: 'left', cue: 'case', wait: 364, run: true, pace: 163 },
        { ...newStop({ x: 164, y: 308 }), dir: 'left', run: true, pace: 146 },
        { ...newStop({ x: 164, y: 263 }), dir: 'up' },
      ],
    },
  ]
  save(68, 351)
  add('supply', 676, 361, 'drop', names.crate, actor('fixtures', pose('crate', 'open')), {
    ...wall(52),
    gift: 'tea',
    amount: 1,
    reach: 72,
    landing: { dx: -65, dy: 0, radius: 36, route: true, clear: true },
  })
  slots['npc/prop-supply-prize'] = actor('fixtures', pose('tea'))
  add('runner', 689, 314, 'talk', names.mole, actor('mole', { walkCycle: 44, runCycle: 62 }), {
    reach: 68,
    solid: false,
    show: 'off',
    watch: 'F',
    motion: { speed: 86, dir: 'left', talk: 'hero', path: 'path-arrive' },
    speech: hail(),
  })
  const fallback = t('远处的喊声', 'A distant call', '遠くの呼び声')
  add('hello', 24, 90, 'talk', fallback, actor('fixtures', pose('ticket')), {
    opacity: 0,
    solid: false,
    reach: 24,
    show: 'off',
    watch: 'A',
    speech: greeting(),
  })
  add('signal', 644, 252, 'talk', names.switch, actor('fixtures', pose('stop', 'go')), {
    ...wall(43),
    pose: 'D',
    reach: 74,
    speech: choose(),
    tests: [is('B', true), is('C', true)],
  })
  add('lever', 644, 252, 'idle', names.switch, actor('fixtures', pose('stop', 'go')), {
    ...wall(43),
    pose: 'D',
    show: 'always',
    tests: [is('B'), is('C')],
    any: true,
  })
  const step = { ...wall(62), reach: 82 }
  add('hold', 164, 246, 'talk', names.board, actor('fixtures', pose('enter')), {
    ...step,
    tests: [is('B', true), is('C', true)],
    speech: choose(),
  })
  add('board', 164, 246, 'door', names.board, actor('fixtures', pose('enter')), {
    ...step,
    show: 'on',
    watch: 'G',
    route: { to: 'room-cabin', facing: 'right', effect: 'curtain' },
  })
  return page
}
