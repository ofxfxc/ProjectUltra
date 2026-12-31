/** @file 一分钟和一张票。可借同伴之力，也可在缺席时多花一回合独自完成。 */
import type { ActSet } from '../../project/act-set.ts'
import { t } from './language.ts'

export function clockWork(): ActSet {
  return {
    statuses: [
      { id: 1, name: t('分秒不让', 'On the dot', '定刻厳守'), turns: 0, opening: true, seal: 'peace' },
      { id: 2, name: t('慢了一分', 'One minute late', '一分遅れ'), turns: 0 },
      { id: 3, name: t('破例停车', 'Exception', '臨時停車'), turns: 0 },
    ],
    actions: [
      {
        id: 1,
        name: t('对表', 'Set watches', '時計合わせ'),
        mercy: 40,
        cost: 0,
        requires: { status: 1 },
        dispel: 1,
        apply: 2,
        hint: t('先比一比谁的钟快。', 'Compare the two clocks.', '時計を見くらべる。'),
        message: t(
          '你伸出空手腕。整点先生盯了好一会儿，才发现自己慢了一分钟。',
          'You hold out a bare wrist. Mr. Sharp studies it for a minute. Now he’s a minute late.',
          '何もない手首を見せた。時報さんがじっと見ている間に、一分が過ぎた。',
        ),
      },
      {
        id: 2,
        actor: 'group',
        group: [0, 2],
        name: t('借一分钟', 'Borrow a minute', '一分借りる'),
        cost: 5,
        mercy: 60,
        requires: { status: 2 },
        dispel: 2,
        apply: 3,
        hint: t(
          '铃羽和微光，把这一分钟借给九号站。',
          'Pip and Lumen give that minute to Platform Nine.',
          'リンとルメでその一分を九番にあげよう。',
        ),
        lockedHint: t('先对表。', 'Compare watches first.', '先に時計合わせ。'),
        message: t(
          '微光点亮了表盘上的 9。整点先生小声问，回程的时候，你们还坐这班车吗？',
          'Lumen lights up the nine on his dial. “Will you be on my train again on the way back?”',
          'ルメが文字盤の９に灯をともした。「帰りも私の列車に乗りますか」',
        ),
      },
      {
        id: 3,
        name: t('让座', 'Offer seat', '席をゆずる'),
        cost: 0,
        mercy: 30,
        fatigue: 30,
        hint: t('请他坐一会儿。', 'Give those feet a rest.', '少し休んでもらう。'),
        message: t(
          '他坐下时，秒针竟然没响。',
          'When he sits down, his second hand goes quiet.',
          '座ると、秒針の音が止んだ。',
        ),
      },
    ],
  }
}
export function ticketWork(): ActSet {
  return {
    statuses: [
      { id: 1, name: t('票钳卡住', 'Jammed', '鋏が動かない'), turns: 0, opening: true, seal: 'peace' },
      { id: 2, name: t('空白票', 'Blank ticket', '白紙のきっぷ'), turns: 0 },
      { id: 3, name: t('已检票', 'Clipped', '検札済み'), turns: 0 },
    ],
    actions: [
      {
        id: 1,
        name: t('修票钳', 'Fix punch', '鋏を直す'),
        actor: 'partner',
        cost: 0,
        mercy: 50,
        requires: { status: 1 },
        dispel: 1,
        apply: 2,
        hint: t('铆钉能拆开卡住的铰链。', 'Rivet can clear the hinge.', 'リベットなら直せる。'),
        message: t(
          '铆钉从铰链里抽出一张空白票。剪票燕终于合上了嘴。',
          'Rivet slips a blank ticket out of the hinge. Snips can finally close her beak.',
          '蝶番から白紙のきっぷを抜いた。ツバメはやっと口を閉じられた。',
        ),
      },
      {
        id: 2,
        name: t('剪个九', 'Punch a nine', '９を抜く'),
        cost: 0,
        mercy: 50,
        requires: { status: 2 },
        dispel: 2,
        apply: 3,
        hint: t(
          '把九号站印回空白票上。',
          'Punch the missing stop back into the ticket.',
          '白紙のきっぷに９の穴をあける。',
        ),
        lockedHint: t('先把票钳修好。', 'Free the hinge first.', '先に鋏を直そう。'),
        message: t(
          '剪票燕沿着你的指尖打了九个孔。透过它们，能看见远处的九扇窗。',
          'Snips punches nine little holes along your finger. Through them you see nine windows.',
          '指に沿って小さな穴を九つあけた。穴の向こうに、九つの窓が見える。',
        ),
      },
      {
        id: 3,
        name: t('递纸条', 'Feed paper', '紙を差す'),
        mercy: 25,
        cost: 0,
        requires: { status: 1 },
        dispel: 1,
        apply: 2,
        hint: t('没有工具也能慢慢疏通。', 'Free the hinge without tools.', '道具がなくても少しずつ。'),
        message: t(
          '纸条沾着一片碎屑出来了。',
          'The slip comes back with a tiny scrap stuck to it.',
          '紙に小さな切れ端がくっついてきた。',
        ),
      },
      {
        id: 4,
        name: t('顺毛', 'Preen', '羽づくろい'),
        cost: 0,
        mercy: 25,
        fatigue: 29,
        hint: t('理好风吹乱的尾羽。', 'Straighten the tail feathers.', '尾羽を整える。'),
        message: t(
          '剪票燕悄悄把另一边也伸了过来。',
          'Snips quietly offers you her other wing.',
          'そっと、反対の翼も差し出された。',
        ),
      },
    ],
  }
}
