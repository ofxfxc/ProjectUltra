/** @file 四份可编辑的行动页。所有条件只依赖当前目标携带的本地状态。 */
import type { ActSet, ActSpec, StatusSpec } from '../project/act-set.ts'
import type { Translation } from '../project/schema.ts'
import { label as l, t } from './film-lines.ts'

const state = (id: number, name: Translation, extra: Partial<StatusSpec> = {}): StatusSpec => ({
  id,
  name,
  turns: 0,
  ...extra,
})
const act = (
  id: number,
  name: Translation,
  mercy: number,
  message: Translation,
  extra: Partial<ActSpec> = {},
): ActSpec => ({ id, name, mercy, cost: 0, message, ...extra })
export function usherActs(): ActSet {
  return {
    statuses: [
      state(1, t('未剪票', 'Unpunched', '未入鋏'), { opening: true, seal: 'peace' }),
      state(2, t('两个小孔', 'Twin holes', '二つの穴'), { attack: -2 }),
    ],
    actions: [
      act(
        1,
        l.stamp,
        45,
        t(
          '咔。咔。两个圆圆的月亮掉进了掌心。',
          'Snip. Snip. Two little moons fall into your palm.',
          'ぱちん、ぱちん。手のひらに小さな月が二つ。',
        ),
        {
          dispel: 1,
          apply: 2,
          requires: { status: 1 },
          hint: t('先在两张票上各打一个孔。', 'Punch both stubs first.', 'まず二枚に穴をあける。'),
        },
      ),
      act(
        2,
        l.fold,
        55,
        t(
          '两个小孔叠在一起。透过去，正好能看见一颗星星。',
          'The holes line up. You can see a single star through them.',
          '穴をぴったり重ねた。向こうに星が一つ見える。',
        ),
        {
          requires: { status: 2 },
          lockedHint: t('还没有打孔。', 'Punch the tickets first.', '先に穴をあけよう。'),
        },
      ),
      act(
        3,
        t('数观众', 'Count heads', '人数を数える'),
        25,
        t(
          '你、阿剪，还有镜头后面那个人。三位。',
          'You, Kip and the one behind the camera. Three.',
          'ヨイとキリ、それにカメラの後ろの人。三名。',
        ),
        { fatigue: 14 },
      ),
    ],
  }
}
export function seatActs(): ActSet {
  return {
    statuses: [
      state(1, t('暖座', 'Warm cushion', 'ぬくもり'), { defense: -2 }),
      state(2, t('呼噜声', 'Purring', 'ゴロゴロ'), { turns: 2, pause: true, awareness: 'tired' }),
    ],
    actions: [
      act(
        1,
        l.hush,
        50,
        t(
          '座垫发出轻轻的一声喵。',
          'The cushion gives a tiny meow.',
          'クッションが小さくニャアと鳴いた。',
        ),
        { apply: 1 },
      ),
      act(
        2,
        l.pair,
        55,
        t(
          '你们给中间那个从没坐过的人留了个位置。',
          'You leave the middle seat for someone who never sat down.',
          '一度も座れなかった人のために、真ん中を空けた。',
        ),
        {
          requires: { status: 1 },
          lockedHint: t('先把座垫坐暖。', 'Warm the cushion first.', 'まず座って温めよう。'),
          actor: 'team',
          apply: 2,
          heal: 6,
        },
      ),
      act(
        3,
        t('挠扶手', 'Scratch armrest', 'ひじ掛けをかく'),
        35,
        t(
          '爪子松开了。现在正好可以哄它睡着。',
          'The claws retract. A good time to put it to sleep.',
          '爪が引っ込んだ。今なら眠らせられる。',
        ),
        { apply: 2, cost: 16 },
      ),
    ],
  }
}
export function crabActs(): ActSet {
  return {
    statuses: [
      state(1, t('跳针', 'Skipping', '針飛び'), { opening: true, seal: 'peace' }),
      state(2, t('对准音轨', 'In the groove', '溝の上'), { attack: -3 }),
      state(3, t('软耳塞', 'Earplugs', '耳栓'), { turns: 2, shield: 11 }),
    ],
    actions: [
      act(
        1,
        l.song,
        42,
        t(
          '唱针落进沟槽。七秒钟的站台，居然有八秒的声音。',
          'The needle drops. Seven seconds of film, eight seconds of sound.',
          '針が溝に入った。映像は七秒なのに、音が八秒ある。',
        ),
        { apply: 2, dispel: 1 },
      ),
      act(
        2,
        l.wind,
        62,
        t(
          '多出来的一秒里，有人笑了一声。',
          'In that spare second someone laughs.',
          '余った一秒。誰かの笑い声。',
        ),
        {
          requires: { status: 2 },
          actor: 'team',
          cost: 12,
          lockedHint: t('唱针还在跳。', 'Steady the needle first.', '針がまだ飛んでいる。'),
        },
      ),
      act(
        3,
        t('塞住耳朵', 'Plug ears', '耳をふさぐ'),
        15,
        t(
          '尖锐的杂音隔着外套，听起来像海。',
          'Through your sleeves the static sounds like the sea.',
          '袖越しの雑音は海みたいだ。',
        ),
        {
          support: 3,
          hint: t('全队获得两回合护盾。', 'Shield the party for two turns.', '全員を二ターン守る。'),
        },
      ),
    ],
  }
}
export function projectionActs(): ActSet {
  return {
    statuses: [
      state(1, t('卡卷', 'Film jam', '絡まり'), { opening: true, seal: 'peace' }),
      state(2, t('断片', 'Torn film', '切れたフィルム'), { seal: 'peace', attack: 2 }),
      state(3, t('余光', 'Afterglow', '残光'), { defense: -3 }),
      state(4, t('遮光', 'Blackout', '暗幕'), { shield: 10, turns: 2 }),
    ],
    actions: [
      act(
        1,
        l.crank,
        35,
        t(
          '第一格是白的。第二格也是。第三格，天亮了。',
          'White. White. On the third frame, day breaks.',
          '一コマ目は白。二コマ目も。三コマ目で夜が明けた。',
        ),
        {
          requires: { status: 1 },
          hint: t('让第一卷走到头。', 'Wind through the first reel.', '一本目を最後まで回す。'),
        },
      ),
      act(
        2,
        l.splice,
        35,
        t(
          '阿剪稳住断口。你用半截票根把它接上。',
          'Kip holds the torn edges. You mend them with half a ticket.',
          'キリが端を押さえ、あなたは半券でつないだ。',
        ),
        {
          requires: { status: 2 },
          actor: 'team',
          cost: 12,
          lockedHint: t('只能在第二卷接片。', 'Only on the second reel.', '二本目でつなげられる。'),
        },
      ),
      act(
        3,
        l.wait,
        50,
        t(
          '你把手放在开关上。放映员等了好久，才慢慢地把手放下。',
          'Your hand rests on the switch. At last the projectionist lowers both hands.',
          'あなたはスイッチに手を置いた。映写技師はゆっくり両手を下ろした。',
        ),
        {
          requires: { status: 3 },
          lockedHint: t('片子还没接好。', 'Mend the film first.', 'フィルムはまだ切れている。'),
        },
      ),
      act(
        4,
        t('拉上侧幕', 'Draw side curtain', '脇幕を引く'),
        12,
        t('少了一片刺眼的光。', 'The glare softens.', 'まぶしさが和らいだ。'),
        { support: 4, heal: 8, cost: 8 },
      ),
    ],
  }
}
