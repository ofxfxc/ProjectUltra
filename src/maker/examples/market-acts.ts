/** @file 摊主的行动按对象分别解锁。鲸灯的结则能由行动、伤害或时间推动，用阶段状态决定菜单。 */
import type { ActSet, ActSpec, StatusSpec } from '../project/act-set.ts'
import type { Translation } from '../project/schema.ts'
import { t } from './market-lines.ts'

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
  extra: Partial<ActSpec>,
): ActSpec => ({ id, name, mercy, cost: 0, message, ...extra })

export function catchSet(): ActSet {
  return {
    statuses: [
      state(1, t('热气腾腾', 'Steaming', '熱々'), { opening: true, seal: 'peace' }),
      state(2, t('三颗齐了', 'Full skewer', '三つそろい')),
      state(3, t('吃饱了', 'Full', '満腹'), { turns: 2, regen: 3 }),
    ],
    actions: [
      act(
        1,
        t('接团子', 'Catch three', '三つ受ける'),
        45,
        t(
          '你用笔杆接住两颗。第三颗稳稳落在栗的鼻尖。',
          'Two land on the brush. A third balances on Kit’s nose.',
          '筆の柄で二つ受けた。三つめはクリの鼻の上。',
        ),
        {
          requires: { status: 1 },
          dispel: 1,
          apply: 2,
          hint: t(
            '凑齐三颗，接着分给大家。',
            'Catch all three, then share.',
            '三つ受けて、みんなで分けよう。',
          ),
        },
      ),
      act(
        2,
        t('分着吃', 'Share', '分ける'),
        55,
        t(
          '团团说自己不饿。第五条触手却悄悄伸了过来。',
          'Puff says she isn’t hungry. A fifth arm sneaks over.',
          'おなかいっぱいと言いながら、モチの五本めの手が伸びてきた。',
        ),
        {
          requires: { status: 2 },
          support: 3,
          heal: 4,
          lockedHint: t('先接住一串。', 'Catch a skewer first.', 'まず一本受けよう。'),
        },
      ),
      act(
        3,
        t('合开小摊', 'Run the stall', 'ふたりで店番'),
        100,
        t(
          '你们包下了摊子。团团终于能坐下来吃顿热的。',
          'You take over the stall. Puff finally has a hot meal.',
          'ふたりで店番をした。モチはようやく温かいご飯を食べた。',
        ),
        {
          actor: 'team',
          cost: 22,
          dispel: 1,
          apply: 2,
          hint: t(
            '两人合力，直接盖下圆章。',
            'Team up for the round stamp.',
            'ふたりで丸い判子をもらう。',
          ),
        },
      ),
    ],
  }
}

export function rhythmSet(): ActSet {
  return {
    statuses: [
      state(1, t('等回声', 'Listening', '耳をすます'), { opening: true, seal: 'peace' }),
      state(2, t('合拍', 'In time', '息ぴったり'), { attack: -1 }),
      state(3, t('敲累了', 'Worn out', '打ち疲れ'), { turns: 2, awareness: 'tired' }),
    ],
    actions: [
      act(
        1,
        t('回一拍', 'Tap once', '一つ返す'),
        50,
        t(
          '你拍了一下手。远处的桥也响了一声。',
          'You clap once. The distant bridge answers.',
          '手を一つたたく。遠くで橋が鳴った。',
        ),
        {
          requires: { status: 1 },
          dispel: 1,
          apply: 2,
          hint: t('锵仔在等第三拍。', 'Clack is waiting for beat three.', '三拍めを待っている。'),
        },
      ),
      act(
        2,
        t('合奏', 'Play along', '合わせる'),
        50,
        t(
          '锵仔把钳子往票上一夹。孔的形状像一颗心。',
          'Clack pinches the ticket. The hole looks like a heart.',
          'カン吉が切符をチョキン。穴はハートの形だ。',
        ),
        { requires: { status: 2 }, lockedHint: t('先回一拍。', 'Tap once first.', '一つ返してから。') },
      ),
      act(
        3,
        t('加演', 'Encore', 'アンコール'),
        15,
        t(
          '加演到第九段。两只钳子开始一快一慢。',
          'Nine encores. The claws start keeping different time.',
          '九曲め。二本のハサミが別々の速さで鳴り始めた。',
        ),
        {
          cost: 4,
          requires: { status: 1, absent: true },
          fatigue: 45,
          apply: 3,
          hint: t(
            '让鼓手疲惫，栗可以安抚它。',
            'Tire Clack out so Kit can pacify him.',
            '疲れたらクリがなだめられる。',
          ),
        },
      ),
    ],
  }
}

export function strings(): ActSet {
  return {
    statuses: [
      state(1, t('缠在灯架上', 'Tethered', '櫓につながる'), { opening: true, seal: 'peace' }),
      state(2, t('尾结', 'Tail knot', '尾の結び目'), { seal: 'peace' }),
      state(3, t('轻飘飘', 'Afloat', 'ふわふわ'), { defense: -2 }),
      state(4, t('纸伞', 'Paper shade', '紙の傘'), { turns: 2, shield: 7 }),
    ],
    actions: [
      act(
        1,
        t('顺着线摸', 'Trace the cord', '糸をたどる'),
        36,
        t(
          '芦顺着灯线摸到了一道结。结上刻着去年的日期。',
          'Reed finds a knot in the line. It has last year’s date on it.',
          'アシが糸をたどると、結び目に去年の日付が残っていた。',
        ),
        {
          requires: { status: 1 },
          hint: t('找到灯架上的第一道结。', 'Free the first knot.', '櫓の結び目を見つける。'),
        },
      ),
      act(
        2,
        t('拆尾结', 'Free the tail', '尾をほどく'),
        36,
        t(
          '倒过来一看，原来是只蝴蝶结。',
          'From underneath it looks just like a bow.',
          '下から見たら、ただのちょうちょ結びだった。',
        ),
        {
          requires: { status: 2 },
          lockedHint: t(
            '等尾巴落到身边。',
            'Wait for the tail to come down.',
            '尾が下りてくるのを待つ。',
          ),
        },
      ),
      act(
        3,
        t('递票', 'Offer ticket', '切符を渡す'),
        48,
        t(
          '鲸灯把票贴在眼前，看了好久好久。',
          'Whalelight holds the ticket up to one eye for a long time.',
          'クジラ灯は片目の前で切符をずっと見つめていた。',
        ),
        {
          requires: { status: 3 },
          lockedHint: t('先让它离开灯架。', 'Loosen both knots first.', '二つの結び目をほどこう。'),
        },
      ),
      act(
        4,
        t('撑纸伞', 'Raise a shade', '傘をさす'),
        12,
        t(
          '栗撑开一把小伞，接住了火星。',
          'Kit opens a tiny parasol and catches the sparks.',
          'クリが小さな傘を開く。火の粉が屋根で踊った。',
        ),
        {
          cost: 10,
          actor: 'partner',
          support: 4,
          heal: 5,
          hint: t(
            '全队回复 5，得到两轮护盾。',
            'Heal 5 HP and shield the party for two turns.',
            '全員を 5 回復。二ターン守る。',
          ),
        },
      ),
    ],
  }
}
