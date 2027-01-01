/** @file 两位裁缝的判词分别取自各自的结算。即便同一场赢了，也未必还能一起上工。 */
import type { Speech } from '../../project/speech.ts'
import { is, say, send } from './speech.ts'
import { t } from './words.ts'

export function fitting(): Speech[] {
  return [
    say('spool', t('停。少了一寸。', 'Stop. An inch short.', '止まって。一寸足りん。')),
    say('tin', t('可你还没量呢。', 'You haven’t measured yet!', 'まだ測ってないでしょ。'), {
      expression: 'shock',
    }),
    say(
      'snips',
      t(
        '量过了。刚刚路过的那一寸，多了整整一只兔子。',
        'We did. That inch that just went by?\nA whole rabbit too long.',
        'もう測ったよ。さっき通った一寸、\nウサギ一匹ぶん長かった。',
      ),
    ),
    say(
      'inch',
      t(
        '我在这儿。\n要缝的话，先问我。',
        'I’m here.\nAsk me before you sew anything.',
        'ここにいるよ。\n縫うなら先に私に聞いて。',
      ),
      { expression: 'angry' },
    ),
    say(
      'spool',
      t(
        '这扣子……茸师傅还在教你们拆线？',
        'That clasp… Tuft still teaching kids to unpick seams?',
        'その留め具……モコさんはまだ糸のほどき方を？',
      ),
      { tests: [is('F')] },
    ),
    say(
      'snips',
      t(
        '先别剪。让他们拿好两头。',
        'Hold the blades. Let them take the ends.',
        '切るのは待って。両端を持ってもらおう。',
      ),
      { challenge: true, send: send('G') },
    ),
  ]
}
export function offShift(snips: boolean): Speech[] {
  const together = [is(snips ? 'M' : 'N')],
    frozen = [is(snips ? 'K' : 'L')]
  const gone = [is(snips ? 'M' : 'N', true), is(snips ? 'K' : 'L', true)]
  if (snips)
    return [
      say(
        'snips',
        t(
          '别动。你袖子上有根松线。',
          'Hold still. A loose thread on your cuff.',
          'じっとして。袖にほつれが。',
        ),
        { tests: together },
      ),
      say('spool', t('喂。', 'Ahem.', 'おい。'), { tests: together }),
      say('snips', t('……我知道。先问问它。', '…I know. Ask it first.', '……わかってる。まず糸に聞く。'), {
        tests: together,
      }),
      say(
        'snips',
        t(
          '我把冰沿一点点剪圆。\n他怕扎手。',
          'I’m rounding off the ice.\nHe hates sharp edges.',
          '氷の角を丸くしてるの。\nあの人、とがったものが苦手だから。',
        ),
        { tests: frozen },
      ),
      say(
        'snips',
        t(
          '剪完了。\n……卷起来这一步，我没学。',
          'Cut.\n…I never learned the winding part.',
          '切ったよ。\n……巻くところは習わなかった。',
        ),
        { tests: gone },
      ),
    ]
  return [
    say(
      'spool',
      t(
        '天台在右上。替我看看，太阳有没有按时上班。',
        'Up to the right. Check if the sun clocked in on time.',
        '右上が屋上だ。太陽が遅刻していないか見てくれ。',
      ),
      { tests: together },
    ),
    say(
      'spool',
      t(
        '等她醒了，先剪掉我身上的线。\n我怕她冷，全绕过去了。',
        'When she wakes, cut me loose.\nI wound it all around her for warmth.',
        '目覚めたら私の糸を切ってくれ。\n寒いだろうから全部巻いたんだ。',
      ),
      { tests: frozen },
    ),
    say(
      'spool',
      t(
        '从这儿到门口，二十九寸。\n从门口到这儿，二十九寸。',
        'Twenty-nine inches to the door.\nTwenty-nine inches back.',
        'ここから扉まで二十九寸。\n扉からここまで二十九寸。',
      ),
      { tests: gone },
    ),
  ]
}
export function still(snips: boolean): Speech[] {
  return [
    say(
      'sign',
      snips
        ? t('薄冰里有两片月牙。', 'Two crescent moons in a sliver of ice.', '薄氷に二つの三日月。')
        : t(
            '冰里那根线松了。\n一圈也没散开。',
            'A thread came loose inside the ice.\nNot a single turn unwound.',
            '氷の中で糸がほどけている。\n一巻きもほぐれていない。',
          ),
    ),
  ]
}
