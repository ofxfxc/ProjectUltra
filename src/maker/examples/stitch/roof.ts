/** @file 一寸的约会。初次上楼、同行、分开和自主决定的场景对象各不相同。 */
import type { Locale } from '../../project/schema.ts'
import type { Speech } from '../../project/speech.ts'
import { book, focus, gate, near, play, react } from '../rules.ts'
import { stage, footprint } from './stage.ts'
import { type Slots, actor, pose, stock } from './art.ts'
import { is, say, send } from './speech.ts'
import { names, t } from './words.ts'
import { routes, parting, sunrise } from './dawn.ts'
import { checkClasp } from './workroom.ts'

/** @brief 第一次上楼的对话与回放分开。回放没有写入、奖品或再一次的选择。 */
function wish(): Speech[] {
  return [
    say(
      'inch',
      t(
        '你听。海那边，\n天快亮的时候有拆线的声音。',
        'Listen. Across the bay.\nIt sounds like stitches coming out.',
        '聞いて。海の向こう。\n明け方は糸をほどく音がする。',
      ),
    ),
    say('tin', t('那是早班船的汽笛。', 'That’s the first ferry.', '始発の船の汽笛だよ。')),
    say(
      'inch',
      t(
        '……你就不能晚两秒再告诉我吗？',
        '…Couldn’t you have waited two seconds?',
        '……あと二秒、黙っててほしかった。',
      ),
      { expression: 'sad' },
    ),
    say('roan', t('明天还来吗？', 'Same time tomorrow?', '明日も来る？'), { tests: [is('B')] }),
    say(
      'inch',
      t(
        '我想试一次。\n站在太阳底下，看看我有没有影子。',
        'Just once, I want to stand in the sun.\nTo see if I cast a shadow.',
        '一度だけ日なたに立ちたいの。\n私にも影があるか、見てみたい。',
      ),
      { tests: [is('B', true)] },
    ),
    say(
      'inch',
      t(
        '线松开了。\n下楼以后呢？',
        'The thread’s loose.\nWhat do we do downstairs?',
        '糸がほどけた。\n下に着いたらどうする？',
      ),
      {
        panel: { height: 209 },
        answers: [
          { text: t('各走一条街', 'Take different streets', '別々の道を行く'), send: send('I') },
          { text: t('你走前面', 'You go first', '先を歩いて'), send: send('J') },
          {
            text: t('把伞递给她，等一等', 'Hand her the umbrella', '傘を渡して待つ'),
            send: send('O'),
            tests: [is('B')],
          },
        ],
      },
    ),
    ...routes.map((key) =>
      say('inch', parting(key), {
        tests: [is(key)],
        expression: 'smile',
        reel: sunrise(key),
        send: send('P'),
      }),
    ),
  ]
}
function memories(): Speech[] {
  return [
    say(
      'sign',
      t(
        '手柄上挂着一张纸条。\n「天亮前，请先叫醒撑伞的那位。」',
        'A note on the crank.\n“Before dawn, wake the one with the umbrella.”',
        'ハンドルにメモ。\n「夜明けの前に、傘を持った子を起こすこと」',
      ),
      { tests: [is('P', true)] },
    ),
    ...routes.map((key) =>
      say(
        'sign',
        t(
          '手柄转了一圈，又回到了原位。',
          'The crank makes a full turn and settles.',
          'ハンドルが一周して元に戻った。',
        ),
        { tests: [is('P'), is(key)], reel: sunrise(key) },
      ),
    ),
  ]
}
export function roof(locale: Locale, slots: Slots) {
  const { page, add, save } = stage('roof', slots)
  add('loft', 108, 274, 'door', names.mill, actor('loft'), {
    reach: 61,
    solid: false,
    route: { to: 'room-mill', anchor: 'prop-up', effect: 'curtain', facing: 'down', stride: 66 },
  })
  add('loom', 636, 338, 'talk', stock.loom, actor('loom'), {
    pose: 'P',
    reach: 99,
    ...footprint(90, 72),
    speech: memories(),
  })
  save('daystar', 237, 301)
  add('lookout', 448, 296, 'talk', names.inch, actor('inch', pose('fold')), {
    show: 'off',
    watch: 'P',
    ...footprint(33, 15),
    speech: wish(),
    reach: 72,
  })
  add('leader', 452, 320, 'talk', names.inch, actor('inch'), {
    motion: { speed: 112, dir: 'left' },
    solid: false,
    tests: [is('P'), is('J')],
    reach: 41,
    priority: -5,
    speech: [
      say('inch', t('你慢了半拍。', 'You’re half a step behind.', '半歩遅れてるよ。')),
      say('roan', t('那就对了。', 'Just right, then.', 'それでいいよ。'), { expression: 'smile' }),
    ],
  })
  add('double', 448, 296, 'talk', names.inch, actor('inch', pose('free')), {
    ...footprint(34, 14),
    tests: [is('P'), is('O')],
    speech: [
      say(
        'inch',
        t('我叫它「七点零三分」。', 'I named it Seven Oh Three.', '「七時三分」って名づけたの。'),
        { expression: 'smile' },
      ),
      say('tin', t('生日？', 'Birthday?', '誕生日？')),
      say('inch', t('嗯。', 'Mm-hm.', 'うん。'), { expression: 'smile' }),
    ],
  })
  add(
    'rain',
    514,
    327,
    'idle',
    t('七点零三分', 'Seven Oh Three', '七時三分'),
    actor('inch', { scale: 1, ...pose('free') }),
    { motion: { dir: 'left', speed: 48 }, show: 'always', solid: false, tests: [is('P'), is('O')] },
  )
  add('post', 448, 296, 'talk', t('红线', 'Loose end', '糸の端'), actor('notions', pose('thread')), {
    tests: [is('P'), is('I')],
    solid: false,
    speech: [
      say(
        'sign',
        t(
          '一根细线拐了个弯，从栏杆那边垂下去。',
          'A thread turns a corner and trails over the railing.',
          '細い糸が角を曲がり、手すりの下へ続いている。',
        ),
      ),
      say('roan', t('寄到裁缝铺吧。', 'The tailor’s will do.', '仕立て屋さんに送ってね。'), {
        expression: 'smile',
      }),
    ],
  })
  const r = book(locale)
  checkClasp(r)
  r.add(
    'look',
    t('海风', 'Sea breeze', '潮風'),
    [gate('P', true), near('$hero', 285, 250, 273, 160)],
    [react('prop-lookout', 'dots', 'sway'), play('bellLow')],
    120,
    true,
  )
  r.add(
    'bright',
    t('天亮', 'Morning', '朝'),
    [gate('P')],
    [focus('flat'), react('prop-loom', 'glint', 'jolt')],
    0,
    true,
  )
  r.add(
    'walk',
    t('跟着脚印走', 'Footsteps', '足あと'),
    [gate('J'), gate('P')],
    [
      {
        type: 'follow',
        phase: 'enter',
        actor: 'prop-leader',
        other: '$hero',
        distance: 53,
        dx: 0,
        dy: 0,
        run: false,
        pace: 162,
        watch: false,
      },
    ],
  )
  r.add(
    'rainfall',
    t('学走路', 'First steps', 'よちよち'),
    [gate('O'), gate('P'), near('$hero', 390, 260, 175, 130)],
    [
      {
        type: 'go',
        phase: 'enter',
        actor: 'prop-rain',
        x: 478,
        y: 317,
        pace: 48,
        run: false,
        watch: false,
        dir: 'left',
      },
      {
        type: 'go',
        phase: 'leave',
        actor: 'prop-rain',
        x: 517,
        y: 324,
        pace: 58,
        run: false,
        watch: false,
        dir: 'right',
      },
    ],
  )
  page.logic = r.rules
  return page
}
