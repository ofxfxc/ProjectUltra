/** @file 两名队员的职业、施法和属性。装备来自地图的物品栏。 */
import { newMember, type Crew } from '../../project/crew/model.ts'
import { t } from './words.ts'
export function friends(): Crew {
  return {
    count: 2,
    members: [
      { ...newMember(0), hp: 88, attack: 23, spells: [1, 2], reach: 14 },
      { ...newMember(1), hp: 78, attack: 20, spells: [3, 4, 5], tp: 12, support: undefined },
    ],
    statuses: [{ id: 1, name: t('夹棉', 'Padded', '綿入り'), turns: 2, shield: 10 }],
    spells: [
      {
        id: 1,
        name: t('夹棉', 'Padding', '綿入れ'),
        cost: 15,
        side: 'party',
        all: true,
        apply: 1,
        hint: t(
          '全队获得10点护盾，持续两回合。',
          'A 10 HP shield for everyone for two turns.',
          '味方全員に２ターン、１０の盾。',
        ),
      },
      {
        id: 2,
        name: t('收针', 'Cast off', '糸始末'),
        cost: 12,
        side: 'pacify',
        hint: t('送犯困的对手去歇一会。', 'Let one tired foe rest.', '眠い相手をひとり休ませる。'),
      },
      {
        id: 3,
        name: t('补一针', 'Patch up', 'ひと針'),
        cost: 14,
        side: 'party',
        heal: 33,
        hint: t('恢复一位队友33 HP。', 'Restore 33 HP to one ally.', '仲間ひとりのＨＰを３３回復。'),
      },
      {
        id: 4,
        name: t('霜花', 'Cold lace', '霜のレース'),
        cost: 34,
        side: 'enemy',
        damage: 81,
        freeze: true,
        hint: t(
          '81点伤害。最后一击使对手永久冰封。',
          '81 damage. A finishing blow leaves a frozen statue.',
          '８１ダメージ。とどめを刺すと氷像になる。',
        ),
      },
      {
        id: 5,
        name: t('摇篮铃', 'Cradle bell', 'ゆりかごの鈴'),
        cost: 22,
        side: 'enemy',
        all: true,
        fatigue: 66,
        hint: t(
          '摇响一串小铃，让两位裁缝犯困。',
          'Make both tailors drowsy.',
          '鈴を鳴らして二人を眠くする。',
        ),
      },
    ],
  }
}
