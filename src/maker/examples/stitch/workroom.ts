/** @file 起点。店铺、拾取物和装备不相互调用。房间只听话题、成交通知和实际穿戴结果。 */
import type { Locale } from '../../project/schema.ts'
import type { Fact } from '../../project/logic/model.ts'
import { book, set, heard, call, react, play, gate } from '../rules.ts'
import { stage, footprint } from './stage.ts'
import { type Slots, actor, pose } from './art.ts'
import { say, is, send } from './speech.ts'
import { names, t } from './words.ts'

/** @brief 进门、读档和中途脱下都从实物回算。D 由桥自己维持。 */
export function checkClasp(r: ReturnType<typeof book>) {
  const wearing: Fact = { type: 'quantity', product: 'gear-4', place: 'worn', member: 0, min: 1 }
  r.add(
    'clasp',
    t('别上活扣', 'Pin it on', '留める'),
    [wearing, gate('F', true)],
    [set('F'), play('bellHigh'), react('$hero', 'glint', 'nod')],
  )
  r.add(
    'remove',
    t('解开活扣', 'Unpin', '外す'),
    [{ ...wearing, not: true }, gate('F')],
    [set('F', false)],
  )
}
function hello() {
  return [
    say('tin', t('栎，别动。', 'Roan. Hold still.', 'ロアン、動かないで。')),
    say('roan', t('……我没动。', '…I am.', '……動いてないよ。')),
    say(
      'tin',
      t(
        '那你右手边那个，自己撑开伞的……',
        'Then who’s that on your right?\nThe one opening your umbrella…',
        'じゃあ右の、勝手に傘を開いたのは……',
      ),
      { expression: 'shock', send: send('A') },
    ),
  ]
}
function ask() {
  const first = [is('B', true)]
  return [
    say('inch', t('能不能请你把脚抬一下？', 'Would you lift your foot?', '足、ちょっと上げてくれる？'), {
      tests: first,
    }),
    say(
      'roan',
      t('对不起。我踩到你哪儿了？', 'Sorry! Which bit am I standing on?', 'ごめん！ どこ踏んでた？'),
      { tests: first, expression: 'shock' },
    ),
    say(
      'inch',
      t(
        '哪儿也没有。\n我就想看看，不跟你一起抬脚行不行。',
        'Nowhere.\nI wanted to see if I could keep mine down.',
        'どこも。私の足は上げずにいられるか、試したかったの。',
      ),
      { tests: first, expression: 'smile' },
    ),
    say(
      'inch',
      t(
        '我在天台约了人。\n约的是……明早的太阳。',
        'I have a date on the roof.\nWith… tomorrow morning’s sun.',
        '屋上で待ち合わせ。\n明日の朝のお日さまと。',
      ),
      { tests: first, send: send('B') },
    ),
    say(
      'tin',
      t(
        '问问柜台里的茸师傅。她懂线头。',
        'Talk to Tuft at the counter.\nShe knows loose ends.',
        'カウンターのモコさんに聞こう。糸なら任せて。',
      ),
      { tests: [is('C', true), is('E', true)] },
    ),
    say(
      'inch',
      t(
        '左下角，红线。告诉师傅别打死结。',
        'Red thread, down on the left.\nTell Tuft to leave a loose end.',
        '左下の赤い糸。ほどけるように頼んでね。',
      ),
      { tests: [is('C'), is('E', true)] },
    ),
    say(
      'tin',
      t(
        '按 {bind:key.menu=C}，给栎装备活扣。\n这回别把两只袖子扣在一起了。',
        'Press {bind:key.menu=C} to equip Roan with the clasp.\nOne sleeve at a time, please.',
        '{bind:key.menu=C} でロアンに留め具を装備。\n両袖をくっつけないでよ。',
      ),
      { tests: [is('E'), is('F', true)] },
    ),
    say(
      'inch',
      t(
        '右边的门通往纸样间。要是碰上两把尺子，替我说一声……\n\n算了，我自己去说。',
        'Right door to the cutting room. If you see the tailors, tell them…\n\nNever mind. I’ll tell them myself.',
        '右の扉が型紙の部屋。仕立て屋に会ったら伝えて……\n\nううん。自分で言う。',
      ),
      { tests: [is('F')], expression: 'smile' },
    ),
  ]
}
export function shop(locale: Locale, slots: Slots) {
  const { page, add, save, door } = stage('shop', slots)
  add('counter', 384, 236, 'shop', names.tuft, actor('desk', pose('idle', 'on')), {
    ...footprint(227, 53),
    shop: 'shop-7',
    reach: 88,
    pose: 'E',
  })
  add('box', 88, 260, 'storage', names.box, actor('notions', pose('box', 'open')), {
    ...footprint(72, 31),
    reach: 74,
  })
  save('star', 186, 232)
  add('silk', 208, 336, 'take', names.silk, actor('notions', pose('thread')), {
    gift: 'item-1',
    amount: 1,
    reach: 36,
  })
  add('cup', 618, 366, 'take', names.tea, actor('notions', pose('tea')), {
    gift: 'tea',
    amount: 1,
    reach: 35,
  })
  add('inch', 554, 302, 'talk', names.inch, actor('inch'), {
    ...footprint(34, 14),
    reach: 70,
    speech: ask(),
    tests: [is('D', true)],
  })
  add('bell', 26, 64, 'talk', t('门铃', 'Doorbell', '呼び鈴'), actor('notions'), {
    reach: 24,
    sensor: 'event',
    opacity: 0,
    solid: false,
    show: 'off',
    watch: 'A',
    speech: hello(),
  })
  door('stairs', 672, 198, 'room-mill', names.mill, {}, { useOffset: { x: 0, y: 28 } })
  const r = book(locale)
  r.add(
    'arrival',
    t('没跟上来', 'Left behind', 'ついてこない'),
    [gate('A', true), gate('D', true)],
    [play('bellLow'), react('prop-inch', 'dots', 'hop'), call('bell')],
    586,
  )
  r.add(
    'measure',
    t('量尺寸', 'Measurement', '採寸'),
    [heard('$hero', 'msg.measured')],
    [set('C'), react('prop-counter', 'idea', 'nod')],
  )
  r.add(
    'sewn',
    t('活扣做好了', 'Clasp ready', '仕上がり'),
    [heard('$hero', 'msg.sewn')],
    [set('E'), react('prop-counter', 'glint', 'double'), play('chuckle')],
  )
  r.add(
    'found',
    t('发现红线', 'Thread found', '糸を発見'),
    [{ type: 'trade', kind: 'give', product: 'item-1', within: 0 }],
    [react('prop-counter', 'notice', 'nod')],
  )
  checkClasp(r)
  page.logic = r.rules
  return page
}
