/** @file 三席分工。铃羽号令、铆钉保养工具、微光放出冷光。所有数值可在队伍页改。 */
import { newMember, type Crew } from '../../project/crew/model.ts'
import { t, names } from './language.ts'

export function team(): Crew {
  return {
    count: 3,
    members: [
      { ...newMember(0), hp: 86, spells: [1, 2], reach: 10 },
      { ...newMember(1), hp: 93, attack: 25, defense: 1, spells: [3], support: undefined },
      { ...newMember(2), name: names.lumen, hp: 64, attack: 17, tp: 15, spells: [4, 5, 6] },
    ],
    statuses: [
      { id: 1, name: t('同一节拍', 'In time', '同じ拍子'), turns: 2, shield: 9 },
      { id: 2, name: t('精密调校', 'Tuned up', '整備済み'), turns: 3, attack: 6, defense: 1 },
    ],
    spells: [
      {
        id: 1,
        name: t('齐步', 'In step', '足並み'),
        cost: 18,
        side: 'party',
        all: true,
        apply: 1,
        hint: t(
          '全员获得 9 点护盾，持续两回合。',
          'All allies get a 9 HP shield for two turns.',
          '全員に２ターン、９のシールド。',
        ),
      },
      {
        id: 2,
        name: t('熄灯', 'Lights out', '消灯'),
        cost: 16,
        side: 'pacify',
        hint: t('送一位疲惫的对手入睡。', 'Send a tired foe to sleep.', '疲れた相手を眠らせる。'),
      },
      {
        id: 3,
        name: t('上油', 'Tune up', '油差し'),
        cost: 15,
        side: 'party',
        heal: 28,
        apply: 2,
        hint: t(
          '修复 28 HP，三回合内攻防提升。',
          'Heal 28 HP. Raise attack and defense for three turns.',
          '28 HP回復。３ターン攻撃と守りが上がる。',
        ),
      },
      {
        id: 4,
        name: t('冷凝', 'Cold snap', '凍結光'),
        cost: 32,
        side: 'enemy',
        damage: 78,
        freeze: true,
        hint: t(
          '造成 78 点伤害。最后一击会让对手永久结冰。',
          '78 damage. A finishing blow leaves the target frozen.',
          '78ダメージ。とどめなら氷に閉じ込める。',
        ),
      },
      {
        id: 5,
        name: t('夜灯', 'Night light', '常夜灯'),
        cost: 25,
        side: 'party',
        all: true,
        heal: 22,
        cleanse: true,
        hint: t(
          '为全员恢复 22 HP 并驱散不利状态。',
          'Heal everyone for 22 HP and clear harmful effects.',
          '全員の悪い状態を消して22 HP回復。',
        ),
      },
      {
        id: 6,
        name: t('催眠曲', 'Dim glow', 'まどろみ'),
        cost: 21,
        side: 'enemy',
        all: true,
        fatigue: 56,
        hint: t('让全体对手犯困。', 'Make the other side drowsy.', '相手全員を眠くさせる。'),
      },
    ],
  }
}
