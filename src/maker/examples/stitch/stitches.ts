/** @file 同一截线的不同解法。可用装备、行动或擦弹牵动开关。所有线索即使错过也留有不用前置的行动。 */
import type { ActSet } from '../../project/act-set.ts'
import { is, send } from './speech.ts'
import { t } from './words.ts'

export function measure(): ActSet {
  return {
    statuses: [
      { id: 1, name: t('死结', 'Knotted', '固結び'), turns: 0, opening: true, seal: 'spare' },
      { id: 2, name: t('松动', 'Unwinding', 'ほつれ'), turns: 0 },
      { id: 3, name: t('活结', 'Slipknot', 'ほどける結び'), turns: 0, awareness: 'tired' },
    ],
    actions: [
      {
        id: 1,
        name: t('拉住线头', 'Hold the end', '糸を持つ'),
        cost: 0,
        mercy: 45,
        requires: { status: 1 },
        dispel: 1,
        apply: 2,
        send: send('H'),
        hint: t(
          '松开卷先生的死结，绷紧小裁那头的线。',
          'Undo the knot and pull the far end taut.',
          '固結びをほどき、反対側の糸を張る。',
        ),
        message: t(
          '你接过泛白的那一头。卷先生腾出了双手，第一次不知道该往哪儿放。',
          'You take the frayed end. Mr. Spool has two free hands and no idea where to put them.',
          'ほつれた端を持った。マキさんは空いた両手のやり場に困っている。',
        ),
      },
      {
        id: 2,
        name: t('打个活结', 'Slipknot', 'ほどける結び'),
        cost: 0,
        mercy: 55,
        requires: { status: 2 },
        dispel: 2,
        apply: 3,
        hint: t('让两边都能松开。', 'Either end can undo it.', 'どちらからもほどける。'),
        lockedHint: t('先拉住线头。', 'Hold the end first.', '先に糸を持とう。'),
        message: t(
          '你打了一个谁都能解开的结。卷先生拉开它，又自己系了一遍。',
          'You make a knot anyone can undo. He pulls it loose, then ties it again himself.',
          '誰でもほどけるように結んだ。マキさんは一度ほどき、自分でもう一度結んだ。',
        ),
      },
      {
        id: 3,
        name: t('亮出活扣', 'Show clasp', '留め具を見せる'),
        actor: 'lead',
        cost: 12,
        mercy: 100,
        requires: { status: 1 },
        tests: [is('F')],
        dispel: 1,
        apply: 3,
        send: send('H'),
        hint: t(
          '茸师傅的针脚。不用解死结了。',
          'Tuft’s stitch. Skip the knot.',
          'モコさんの縫い目。結び目はそのままでいい。',
        ),
        message: t(
          '栎没找到活扣。卷先生把它从你耳朵后面拿出来，别回原位。',
          'Roan can’t find the clasp. Mr. Spool takes it from behind your ear and pins it back on.',
          'ロアンの留め具がない。マキさんが耳の後ろから取り出して、付け直してくれた。',
        ),
      },
      {
        id: 4,
        name: t('数圈', 'Count turns', '巻き数を数える'),
        cost: 0,
        mercy: 12,
        fatigue: 42,
        hint: t(
          '数到第一百圈会很困。',
          'Counting to a hundred makes him drowsy.',
          '百まで数えると眠くなる。',
        ),
        message: t(
          '你数到了九十九。卷先生的哈欠长得足够再绕两圈。',
          'Ninety-nine. His yawn goes on for two more turns.',
          '九十九。マキさんのあくびは、あと二巻きぶん続いた。',
        ),
      },
    ],
  }
}

export function trim(): ActSet {
  return {
    statuses: [{ id: 1, name: t('收刃', 'Folded', '刃を閉じる'), turns: 0, awareness: 'tired' }],
    actions: [
      {
        id: 1,
        name: t('比剪刀', 'Play scissors', 'チョキを出す'),
        cost: 0,
        mercy: 52,
        hint: t('她只会出剪刀。', 'She only plays scissors.', 'チョキしか出せない。'),
        message: t(
          '你出了剪刀。平局。小裁把你的两根手指并了起来。',
          'You play scissors. A draw. Scissorfin presses your fingers together.',
          'チョキを出した。あいこ。チョキが指を二本、ぴたりと揃えた。',
        ),
      },
      {
        id: 2,
        name: t('剪下线尾', 'Snip the tail', '糸を切る'),
        cost: 0,
        mercy: 100,
        apply: 1,
        tests: [is('H')],
        send: send('H', false),
        hint: t('留一寸给她。', 'Leave her one inch.', '一寸だけ残そう。'),
        lockedHint: t(
          '拉住卷先生的线头，或擦过红扣。',
          'Hold Spool’s thread or graze a red button.',
          '糸を持つか赤いボタンをかすめる。',
        ),
        message: t(
          '小裁只剪掉了一小截。她把那一截郑重地交给一寸。',
          'Scissorfin trims a tiny scrap and solemnly hands it to Inch.',
          'チョキはほんの少し切り、きちんとイッスンに渡した。',
        ),
      },
      {
        id: 3,
        name: t('撑伞', 'Share umbrella', '相合い傘'),
        actor: 'team',
        cost: 14,
        mercy: 100,
        tests: [is('B')],
        apply: 1,
        hint: t(
          '两个人一起，把一寸的话讲完。',
          'Tell Inch’s story together.',
          '二人でイッスンの願いを伝える。',
        ),
        message: t(
          '铃和栎各举起半把伞。小裁钻到伞底下，替你们举住了中间那根。',
          'Tin and Roan lift half an umbrella each. Scissorfin ducks under to hold the middle.',
          '二人で傘の両端を持った。チョキが潜り込み、真ん中を支えてくれた。',
        ),
      },
      {
        id: 4,
        name: t('擦亮刀背', 'Polish', '刃を磨く'),
        cost: 0,
        mercy: 48,
        fatigue: 50,
        hint: t('使小裁犯困。', 'Makes Scissorfin sleepy.', 'チョキが眠くなる。'),
      },
    ],
  }
}
