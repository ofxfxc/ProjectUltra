/** @file 断开的纸样间。踏板与装备可各自补桥，过桥后裁缝的状态由个人战果重建。 */
import type { Locale } from '../../project/schema.ts'
import { newStop } from '../../project/movement.ts'
import { book, gate, set, play, focus, react, call, near } from '../rules.ts'
import { stage, footprint } from './stage.ts'
import { type Slots, actor, pose } from './art.ts'
import { is, say, send } from './speech.ts'
import { names, t } from './words.ts'
import { checkClasp } from './workroom.ts'
import { fitting, offShift, still } from './hem.ts'

/** @brief 遭遇前沿自己的路线巡逻。结束时替换为可交谈的角色、可调查的冰或空地。 */
export function mill(locale: Locale, slots: Slots) {
  const { page, add, save, door } = stage('mill', slots)
  door('down', 80, 184, 'pier', names.shop, { anchor: 'prop-stairs' }, { useOffset: { x: 0, y: 25 } })
  door(
    'up',
    688,
    184,
    'room-roof',
    names.roof,
    { require: 'G' },
    {
      useOffset: { x: 0, y: 25 },
      text: t(
        '两根花线缠住门把。',
        'Two threads loop around the handle.',
        '二本の糸が取っ手に絡んでいる。',
      ),
    },
  )
  save('floorstar', 98, 379)
  add(
    'plate',
    237,
    294,
    'talk',
    t('踩下踏板', 'Press pedal', 'ペダルを踏む'),
    actor('notions', pose('plate', 'pressed')),
    {
      solid: false,
      pose: 'D',
      reach: 62,
      speech: [
        say(
          'sign',
          t(
            '踏板底下刻着两个字。\n「倒缝」',
            'Engraved under the pedal.\n“BACKSTITCH”',
            'ペダルの下に二文字。\n「返縫」',
          ),
          { tests: [is('D', true)] },
        ),
        say(
          'tin',
          t(
            '栎，你踩。我来数。\n一，二，二，一……',
            'You step on it. I’ll count.\nOne, two, two, one…',
            '踏んで。私が数える。\nいち、に、に、いち……',
          ),
          { tests: [is('D', true)], send: send('D') },
        ),
        say(
          'sign',
          t(
            '咔。那头的地板终于和这头对上了。',
            'Click. The two halves line up.',
            'カチリ。両側の床がぴたりと合った。',
          ),
          { tests: [is('D')] },
        ),
      ],
    },
  )
  add('runner', 256, 235, 'idle', names.inch, actor('inch'), {
    show: 'off',
    watch: 'G',
    motion: { dir: 'right', speed: 133 },
    solid: false,
  })
  add('judgment', 460, 296, 'talk', t('试衣', 'Fitting', '試着'), actor('notions'), {
    sensor: 'event',
    show: 'off',
    watch: 'G',
    opacity: 0,
    solid: false,
    speech: fitting(),
  })
  page.paths = []
  for (const snips of [false, true]) {
    const id = snips ? 'fin' : 'spool',
      sheet = snips ? 'scissors' : 'spool'
    const label = snips ? names.snips : names.spool,
      x = snips ? 660 : 546,
      y = snips ? 342 : 264
    const path = 'path-' + id
    page.paths.push({
      id: path,
      title: label[locale],
      finish: 'bounce',
      points: [
        { ...newStop({ x, y }), wait: 872, dir: 'left' },
        { ...newStop({ x: x - (snips ? 84 : 40), y: y + (snips ? -18 : 32) }), wait: 425, dir: 'left' },
      ],
    })
    add(id, x, y, 'idle', label, actor(sheet, { scale: 1 }), {
      show: 'off',
      watch: 'G',
      solid: false,
      motion: { path, dir: 'left', speed: snips ? 68 : 39 },
    })
    const place = footprint(42, 22)
    add(id + 'after', x, y, 'talk', label, actor(sheet, { scale: 1 }), {
      ...place,
      show: 'on',
      watch: snips ? 'N' : 'M',
      speech: offShift(snips),
    })
    add(id + 'ice', x, y, 'talk', label, actor(sheet, { ...pose('ice'), scale: 1 }), {
      ...place,
      show: 'on',
      watch: snips ? 'L' : 'K',
      speech: still(snips),
    })
  }
  const r = book(locale)
  checkClasp(r)
  r.add(
    'button',
    t('倒缝', 'Backstitch', '返し縫い'),
    [gate('F'), gate('D', true)],
    [set('D'), react('prop-plate', 'glint', 'jolt')],
    445,
  )
  r.add(
    'zip',
    t('一针过河', 'One stitch across', 'ひと針で渡る'),
    [gate('D'), gate('G', true)],
    [
      play('shutter'),
      focus('flat'),
      react('prop-runner', 'idea', 'hop'),
      {
        type: 'go',
        phase: 'enter',
        actor: 'prop-runner',
        x: 474,
        y: 229,
        pace: 171,
        run: true,
        watch: false,
        dir: 'right',
      },
    ],
  )
  r.add(
    'thimble',
    t('停在刃前', 'At the blades', '刃の前'),
    [gate('D'), gate('G', true), near('$hero', 452, 186, 300, 222)],
    [
      react('prop-fin', 'notice', 'jolt'),
      react('prop-spool', 'dots', 'turn'),
      play('bellLow'),
      call('judgment'),
    ],
  )
  for (const first of [false, true]) {
    const alone = first ? 'prop-spoolafter' : 'prop-finafter'
    r.add(
      first ? 'single' : 'half',
      first
        ? t('缺了剪刀', 'Missing shears', 'はさみがない')
        : t('空了的线架', 'Empty bobbin', '空の糸巻き'),
      [
        gate('G'),
        gate(first ? 'M' : 'N'),
        gate(first ? 'N' : 'M', true),
        near('$hero', 474, 207, 262, 192),
      ],
      [react(alone, 'dots', 'bow')],
      250,
      true,
    )
  }
  page.logic = r.rules
  return page
}
