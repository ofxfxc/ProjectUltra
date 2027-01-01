/** @file 柜台。首件活扣只用地上的红线，花光钱也能走通。自备的物资在背包和寄存箱里分别计数。 */
import type { Supplies, Shopfront } from '../../project/supplies/model.ts'
import { names, t } from './words.ts'

function tailor(): Shopfront {
  return {
    voice: 2,
    rate: 27,
    storage: true,
    nextId: 8,
    hello: t(
      '补袖口，补灯芯。影子的事，得问清楚再动针。',
      'I mend cuffs. I mend wicks. For shadows, I ask a few questions first.',
      '袖口に灯心、何でも直すよ。影はね、まず話を聞いてからだ。',
    ),
    tales: [
      {
        id: 'inch',
        name: t('少的一寸', 'The missing inch', '足りない一寸'),
        signal: 'measured',
        text: t(
          '早上她来量过尺寸。偏要一把能遮住自己的伞。\n\n我说，影子还怕晒？她说，今天想去太阳底下站一站。\n\n捡起左下角那卷红线，我给你做枚活扣。回到柜台选「加工」。',
          'She came in this morning for an umbrella. Just big enough for herself.\n\n“A shadow afraid of the sun?” I said. “Today I want to stand in it,” she said.\n\nSee the red thread down to the left? Pick it up, then choose Craft at my counter.',
          '今朝、傘を注文しに来たよ。自分ひとりが入る大きさでね。\n\n影なのに日差しが怖いのかって聞いたら、今日は日の当たる所に立ちたいんだと。\n\n左下の赤い糸を拾って「加工」を選んでごらん。',
        ),
      },
      {
        id: 'pin',
        name: t('活扣怎么用', 'Using the clasp', '留め具の使い方'),
        after: 'inch',
        text: t(
          '按 {bind:key.menu=C} 打开装备栏，给栎别上活扣。要解开的时候，两边都能拉。',
          'Press {bind:key.menu=C} and equip Roan with the clasp. Either end can pull it loose.',
          '{bind:key.menu=C} で装備を開き、ロアンに付けて。両側から外せるんだよ。',
        ),
      },
      {
        id: 'pair',
        name: t('楼上的裁缝', 'The pair upstairs', '上の二人'),
        text: t(
          '一个负责量，一个负责剪。他们两个这辈子只吵过一次。\n\n去年秋天吵起来的。还没吵完。',
          'One measures. One cuts. Only one quarrel in all their years together.\n\nStarted last autumn. Still going.',
          'ひとりは測って、ひとりは切る。長い付き合いでけんかは一度だけ。\n\n去年の秋から、ずっとね。',
        ),
      },
      {
        id: 'tea',
        name: t('这杯茶', 'About the tea', 'お茶のこと'),
        once: true,
        text: t(
          '右下角那杯不收钱。是她替你们点的。',
          'The cup on the right? Paid for. She ordered it for you.',
          '右下のお茶はお代を頂いてるよ。あの子からさ。',
        ),
      },
    ],
    formulas: [
      {
        id: 'clasp',
        name: t('系一枚活扣', 'Tie a clasp', '留め具を作る'),
        after: 'inch',
        signal: 'sewn',
        pay: [{ product: 'item-1', units: 1 }],
        receive: [{ product: 'gear-4', units: 1 }],
        defer: false,
      },
      {
        id: 'blend',
        name: t('双份梨花茶', 'Brew for two', '二人分のお茶'),
        pay: [
          { product: 'tea', units: 2 },
          { product: 'gold', units: 3 },
        ],
        receive: [{ product: 'item-2', units: 1 }],
        defer: true,
      },
    ],
  }
}
export function notions(): Supplies {
  return {
    gold: 36,
    inventory: { pocket: 5, storage: 12, overflow: 'store', access: 'point' },
    armorSlots: 2,
    nextId: 9,
    items: [
      {
        id: 'tea',
        name: names.tea,
        kind: 'supply',
        count: 1,
        heal: 30,
        fieldHeal: 45,
        tp: 8,
        hint: t(
          '平时回 45 HP，战斗中回 30 HP 和 8 TP。',
          'Heals 45 HP in the field or 30 HP and 8 TP in battle.',
          'マップで45 HP、戦闘中は30 HPと8 TP回復。',
        ),
      },
      {
        id: 'item-1',
        name: names.silk,
        kind: 'key',
        count: 0,
        heal: 0,
        tp: 0,
        hint: t(
          '茸师傅能把它编成活扣。',
          'Tuft can tie a slip clasp with this.',
          'モコさんに留め具を作ってもらえる。',
        ),
      },
      {
        id: 'item-2',
        name: t('对杯茶', 'Tea for two', '二人茶'),
        kind: 'supply',
        count: 0,
        heal: 42,
        tp: 12,
        all: true,
        cleanse: true,
        hint: t(
          '全队回 42 HP，清除不利状态。',
          'Heals everyone for 42 HP. Clears harmful conditions.',
          '全員42 HP回復。不利な状態を解除。',
        ),
      },
      {
        id: 'item-3',
        name: t('桂花糖', 'Bloom candy', '花あめ'),
        kind: 'supply',
        count: 0,
        heal: 33,
        tp: 0,
        reviveOnly: true,
        hint: t(
          '唤醒倒下的队友，回 33 HP。',
          'Revive a fallen ally with 33 HP.',
          '倒れた仲間が33 HPで復帰。',
        ),
      },
    ],
    gear: [
      {
        id: 'gear-4',
        name: names.clasp,
        slot: 'armor',
        count: 0,
        attack: 0,
        defense: 2,
        reach: 15,
        wearers: ['lan'],
        hint: t(
          '给栎别上。能接好纸样，能解开两位裁缝打的结。',
          'For Roan. Mends the mat and frees the tailors’ knots.',
          'ロアン専用。型紙をつなぎ、結び目をほどける。',
        ),
      },
      {
        id: 'gear-5',
        name: t('铜顶针', 'Thimble', '銅の指ぬき'),
        slot: 'armor',
        count: 0,
        attack: 0,
        defense: 3,
        tp: 15,
        wearers: ['ember'],
        hint: t(
          '铃专用。擦弹时多得 15% TP。',
          'Tin only. Gain 15% more TP from grazing.',
          'リン専用。かすりの TP が15%増える。',
        ),
      },
      {
        id: 'gear-6',
        name: t('弯月针', 'Moon needle', '三日月針'),
        slot: 'weapon',
        count: 0,
        attack: 5,
        defense: 0,
        time: 20,
        wearers: ['lan'],
        hint: t(
          '擦弹时削减的敌方攻击时间增加 20%。',
          'Grazes cut 20% more time from timed waves.',
          'かすりで短縮する攻撃時間が20%増える。',
        ),
      },
    ],
    shops: [
      {
        id: 'shop-7',
        name: names.shop,
        heal: 6,
        stock: [
          { product: 'tea', price: 7 },
          { product: 'item-3', price: 17, limit: 2 },
          { product: 'gear-5', price: 26, limit: 1, returns: true },
          { product: 'gear-6', price: 24, limit: 1, returns: true },
        ],
        front: tailor(),
      },
    ],
  }
}
