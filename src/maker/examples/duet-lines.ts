/** @file 《请把掌声分成两份》三语字典。选招独白留在各自的招式里，剧本运行时无须加载本文件。 */
import type { Locale, Lines } from '../project/draft.ts'
import type { Verse } from '../project/members.ts'

export const duetLines: Record<Locale, Lines> = {
  'zh-CN': {
    title: '请把掌声分成两份',
    hero: '澜',
    friend: '小烬',
    guide: '检票匣',
    hello: '咔嗒。 两位，正好。\n他们谢幕谢了三十年，谁也不肯先走。\n麻烦把掌声分成两份。',
    yes: '要两张前排的',
    no: '先看看节目单',
    safe: '咔嗒。\n“我们明天还演吗？”\n“明天我们坐下面。给别人鼓掌。”',
    quiet: '咔……\n找零口掉出一枚小小的发条。\n再也没有人来拧紧它了。',
    moth: '昼先生',
    dance: '跟节拍鼓掌',
    sing: '喊他谢幕',
    taunt: '等她转完这个圈儿，\n我就下台。',
    flavor: '他们数了数观众。数到二，又从头数。',
    rain: '两人的谢幕礼',
  },
  en: {
    title: 'Applause for Two',
    hero: 'Lan',
    friend: 'Ember',
    guide: 'Ticket Box',
    hello:
      'Click. Two of you. Perfect.\nThirty years of curtain calls. Neither of them will leave first.\nPlease split the applause evenly.',
    yes: 'Two in the front row.',
    no: 'Let’s see the program.',
    safe: 'Click.\n“Are we on tomorrow?”\n“Tomorrow we sit down there. And clap for someone else.”',
    quiet: 'Cli…\nA little spring rolls out of the coin tray.\nThere’s nobody left to wind it.',
    moth: 'Mr. Day',
    dance: 'Clap in time',
    sing: 'Call for a bow',
    taunt: 'I’ll leave as soon as she finishes that turn.',
    flavor: 'They count the audience. At two, they start over.',
    rain: 'Last curtain call',
  },
  ja: {
    title: 'ふたりぶんの拍手',
    hero: 'ラン',
    friend: 'エン',
    guide: 'もぎり箱',
    hello:
      'カチッ。おふたり様。ちょうどいい。\nどちらも先に帰れず、三十年もおじぎを繰り返しています。\n拍手を半分ずつ、お願いします。',
    yes: '最前列を二枚',
    no: 'プログラムを見る',
    safe: 'カチッ。\n「明日も出る？」\n「明日は客席よ。誰かに拍手するの」',
    quiet: 'カチ……\nおつりの口から小さなゼンマイが転がり出た。\nもう巻いてくれる人はいない。',
    moth: 'おひさま氏',
    dance: '手拍子する',
    sing: 'おじぎを促す',
    taunt: 'あの子がひと回りしたら、ぼくも帰るよ。',
    flavor: '観客を数えている。ふたりで、また最初から。',
    rain: 'ふたりのおじぎ',
  },
}
export const moonRole: Record<Locale, Verse> = {
  'zh-CN': {
    moth: '弦小姐',
    dance: '陪她转圈',
    sing: '为她献花',
    taunt: '等他放下指挥棒，\n我就不转了。',
  },
  en: {
    moth: 'Miss Moon',
    dance: 'Twirl with her',
    sing: 'Offer flowers',
    taunt: 'I’ll stop turning once he puts that baton down.',
  },
  ja: {
    moth: '三日月さん',
    dance: '一緒に回る',
    sing: '花を贈る',
    taunt: 'あの人が指揮棒を置いたら私も止まるわ。',
  },
}
const say = (zh: string, en: string, ja: string) => ({ 'zh-CN': zh, en, ja })
export const duetText = {
  day: say('昼先生', 'Mr. Day', 'おひさま氏'),
  night: say('弦小姐', 'Miss Moon', '三日月さん'),
  stage: say('日月小剧场', 'Day & Night Theatre', '日月小劇場'),
  chair: say('丝绒座椅', 'Velvet seats', 'ビロードの椅子'),
  box: say('检票匣', 'Ticket Box', 'もぎり箱'),
  bell: say('开场铃', 'House bell', '開演ベル'),
  save: say('引座灯', 'Aisle lamp', '足元のランプ'),
  program: say('节目单', 'Program', 'プログラム'),
  roses: say('献花篮', 'Bouquets', '花かご'),
  note: say('一张赠票', 'A spare ticket', '招待券'),
  sign: say(
    '第一幕　各自为对方鼓掌。\n第二幕　花或谢幕，需要 16 TP。让另一人防御就够了。\n谢幕时，别忘了饶恕他们。',
    'Act I – Clap or twirl. Have your partner defend for 16 TP.\nAct II – Ask for a bow or offer flowers. Now SPARE that performer.\nRepeat for the other.',
    '第一幕　手拍子かダンス。もう一人は防御して 16 TP。\n第二幕　おじぎか花束を。続けてその人を見逃そう。\nもう一人にも拍手を。',
  ),
  ring: say(
    '你按响了三十年没人碰过的开场铃。',
    'The opening bell rings for the first time in thirty years.',
    '三十年ぶりに開演ベルが鳴った。',
  ),
  basket: say(
    '花束里藏着一包热茶。\n上面写着「台下也会冷」。',
    'There’s tea tucked between the roses.\n“For those chilly seats.”',
    '花束の中にお茶が入っていた。\n「客席も冷えるでしょう」',
  ),
  back: say(
    '背面有两排字。\n“下次换你们演。”\n“我们一定最早到。”',
    'Two notes on the back.\n“Your turn next time.”\n“We’ll be the first in line.”',
    '裏には二つの筆跡。\n「今度はきみたちの番」\n「私たち、いちばんに並ぶわ」',
  ),
  missing: say(
    '背面写着「两人同行，一人免票」。\n纸上有个小小的圆洞。',
    '“Admit two for the price of one.”\nA small round hole goes right through the words.',
    '「ペアならおひとり様無料」\n文字の真ん中に丸い穴があいている。',
  ),
  dayRelief: say(
    '她坐下了？\n……给我也留个座！',
    'She found a seat?\nSave me one!',
    '座ったの？\nぼくの席も取って！',
  ),
  moonRelief: say(
    '他在台下！\n我第一次看他鼓掌。',
    'He’s out there!\nI’ve never seen him clap.',
    '客席にいる！\nあの人の拍手、初めて。',
  ),
  tempoLine: say(
    '鞋跟轻轻一磕。轮到你了。',
    'A soft tap of a heel. Your turn.',
    'かかとがトンと鳴る。きみの番だ。',
  ),
  missingBeat: say(
    '留给另一个人的半拍，一直空着。',
    'The other half of the beat stays empty.',
    'もう一人のための半拍だけ、音がない。',
  ),
  waitBeat: say('这一拍，谁也不能碰。', 'Let this beat pass.', 'この一拍には手を出せない。'),
  seatClaps: say(
    '掌声从第一排传来。很小，很准。',
    'A tiny clap from the front row. Right on cue.',
    '最前列で小さな拍手。ぴったりのタイミングだ。',
  ),
  soloLine: say(
    '幕布停在半空，等着最后一次鞠躬。',
    'The curtain waits halfway down for one last bow.',
    '幕は途中で止まり、最後のお辞儀を待っている。',
  ),
  bellLine: say(
    '检票匣打了两声响指。',
    'The ticket machine snaps twice.',
    'もぎり機が二回、指を鳴らす。',
  ),
  oneBow: say('独自谢幕', 'Solo bow', '一人の礼'),
  applause: say('等你鼓掌', 'Listening', '拍手待ち'),
  counting: say('在数拍子', 'Counting', '拍を数える'),
  dayLoss: say(
    '第三拍本来是她的。\n……谁来接？',
    'Beat three was hers.\nWho takes it now?',
    '三拍目はあの子だ。\n誰が続けるんだい？',
  ),
  moonLoss: say(
    '我还在转。\n你怎么不数了？',
    'I’m still turning.\nWhy did you stop counting?',
    'まだ回ってるの。\nどうして数えないの？',
  ),
  encore: say('咦？ 又开场了吗？', 'Is it opening night again?', 'また初日なの？'),
  turn: say(
    '左脚，右脚。\n这回有人跟上了。',
    'Left. Right.\nSomeone kept up!',
    '左、右。\nついてこられたのね。',
  ),
  count: say(
    '听见了！\n不是回声。',
    'I heard that!\nIt wasn’t an echo.',
    '聞こえた！\nこだまじゃない。',
  ),
  missed: say(
    '再靠近一点，\n就要踩到裙摆啦。',
    'Any closer and you’ll step on my hem.',
    '近い、近い。\n裾を踏んじゃうわ。',
  ),
  watch: say('小心点！\n那是她的手。', 'Careful!\nThat’s her hand.', '気をつけて！\nあの子の手だよ。'),
  wait: say(
    '我知道了。\n我可以慢一点。',
    'All right. I can go slower.',
    'わかった。\n少しゆっくりにする。',
  ),
}
