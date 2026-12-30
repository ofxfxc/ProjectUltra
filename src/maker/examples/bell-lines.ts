/** @file 《等到第八声》的三语原稿。每段敌人对白也能在「战斗 → 选招规则」里单独改写。 */
import type { Lines, Locale } from '../project/draft.ts'

export const bellLines: Record<Locale, Lines> = {
  'zh-CN': {
    title: '等到第八声',
    guide: '守钟人',
    hero: '澜',
    friend: '小烬',
    hello: '末班船听见八声钟才靠岸。\n可这只灯蛾，每到第七声，就抱住钟舌不松爪。\n……我连梯子都搬来了。',
    yes: '爬上去看看',
    no: '先去拨拉杆',
    safe: '第八声很轻。船长还是听见了。\n你瞧，船员名册上多了个爪印。\n职务……嗯？夜灯？',
    quiet: '钟又响了，响了好久。\n老船长下船来，朝灯那边伸出一根手指。\n一直没有什么落上去。',
    moth: '抱钟蛾',
    dance: '轻敲七下',
    sing: '让它敲第八下',
    rain: '钟舌的影子',
    flavor: '小爪子在黄铜上抠出了一排月牙。',
    taunt: '再等一下。\n他走得慢。',
  },
  en: {
    title: 'The Eighth Bell',
    guide: 'Bell keeper',
    hero: 'Lan',
    friend: 'Ember',
    hello:
      'The last ferry docks on the eighth bell.\nOn the seventh, that moth grabs the clapper and hangs on for dear life.\nI even brought a ladder.',
    yes: 'Climb up',
    no: 'Try the lever first',
    safe: 'The eighth note was so soft. The captain heard it anyway.\nA tiny claw mark on the crew list.\nJob title… Night light?',
    quiet:
      'The bell rang and rang.\nThe old captain stepped ashore and held a finger out toward the lamp.\nNothing landed on it.',
    moth: 'Bell Moth',
    dance: 'Tap seven times',
    sing: 'Offer the eighth',
    rain: 'Brass echoes',
    flavor: 'Tiny claws have scratched a row of crescents into the brass.',
    taunt: 'Just a minute.\nHe walks slowly.',
  },
  ja: {
    title: '八つ目の鐘を待って',
    guide: '鐘守',
    hero: 'ラン',
    friend: 'エン',
    hello:
      '鐘が八つ鳴ると、最終便が岸に着く。\nところが七つ目で、あの蛾が鐘の舌にしがみつくんだ。\n……はしごまで持ってきたのに。',
    yes: '登ってみる',
    no: '先にレバーを引く',
    safe: '八つ目の音は小さかった。船長にはちゃんと届いたよ。\n船員名簿に小さな爪あと。\n役職は……え、常夜灯？',
    quiet:
      '鐘はいつまでも鳴り続けた。\n年老いた船長が船を降り、灯に向けて指を一本差し出した。\n何も、とまらなかった。',
    moth: 'カネシガミ',
    dance: '七つたたく',
    sing: '八つ目をまかせる',
    rain: '鐘の舌の影',
    flavor: '小さな爪が、真鍮に三日月の列を刻んでいる。',
    taunt: 'もうちょっと。\n歩くの、遅いの。',
  },
}

function words(zh: string, en: string, ja: string) {
  return { 'zh-CN': zh, en, ja }
}
export const bellText = {
  board: words(
    '候船须知\n岸上还有人时，请拉下右手边的拉杆。小花亮起，船长就知道了。\n\n「人」字被添了两只触角。',
    'WHILE YOU WAIT\nIf anyone is still here, pull the lever to the right. The captain can see the flower light up.\n\nSomeone drew antennae on the word “anyone.”',
    'お待ちのお客様へ\nどなたか残っているときは、右のレバーを引いてください。花が光れば船長に伝わります。\n\n「どなたか」の字に、触角が二本描き足してある。',
  ),
  file: words('钟楼下的避风处', 'Belfry shelter', '鐘楼の下'),
  note: words(
    '花瓣下压着一张旧船票。背面是船长的笔迹。\n「没有你的那盏灯，我可不敢开夜船。迟了就再跑一趟。」',
    'A ferry ticket under a petal. The captain wrote on the back.\n“I can’t sail at night without your light. If you’re late, I’ll make another trip.”',
    '花びらの下に古い乗船券。裏には船長の字。\n「おまえの灯がないと夜の海には出られんよ。遅れたら、もう一度迎えに行くさ」',
  ),
  seat: words(
    '船长的手套。食指尖上织着一小块软垫。',
    'A captain’s glove. A tiny cushion is sewn into the tip of the index finger.',
    '船長の手袋。人さし指の先に小さな座布団が縫いつけてある。',
  ),
  signal: words(
    '花亮了！\n……他能看见吗？',
    'It lit up!\nCan he see it?',
    '花が光った！\n……見えるかな。',
  ),
  wait: words(
    '你们也在等人？\n那我来挡风。',
    'Waiting too?\nI’ll block the wind.',
    'きみたちも待ってるの？\n風は、ぼくがふせぐよ。',
  ),
  seventh: words(
    '七。\n再一下……\n让我来，好吗？',
    'Seven.\nCan I do the last one?',
    'ななつ。\n最後のひとつは……\nぼくが鳴らしていい？',
  ),
  alarm: words(
    '别催！\n他膝盖不好。',
    'Don’t rush him!\nHis knees hurt.',
    'せかさないで！\nひざが悪いんだよ。',
  ),
  light: words(
    '我在他指头上……\n站了十七个夏天。',
    'Seventeen summers.\nThat’s how long I sat on his finger.',
    'あの指にとまって……\n夏を十七回、過ごしたよ。',
  ),
}
