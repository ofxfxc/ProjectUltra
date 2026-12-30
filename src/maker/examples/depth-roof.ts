/** @file 放球台与旧晒衣场。约定影响抵达时的称呼，战斗结果改变物件、天气、回程对白。 */
import { labels as l, phrase as t } from './depth-lines.ts'
import { on, off, raise } from './depth-call.ts'
import type { Speech } from '../project/speech.ts'

const swift = { name: l.swift, voice: 6, face: 'self' as const }
export const forecastTalk: Speech[] = [
  {
    ...swift,
    text: t(
      '早上好。\n……抱歉，念到明天那一行了。',
      'Good morning.\n…Sorry, I skipped ahead a day.',
      'おはようございます。\n……失礼、明日の行を読んでしまいました。',
    ),
  },
  {
    ...swift,
    tests: [on('H')],
    text: t(
      '你答应去接她的事，我听见了。\n风向刚好。',
      'I heard you promise to come get her.\nThe wind was right.',
      '迎えに行くって、聞こえましたよ。\nちょうど追い風で。',
    ),
  },
  {
    ...swift,
    text: t(
      '明早七点，晴。\n你想改？那得先把我拆开。',
      'Seven tomorrow morning. Clear skies.\nWant a revision? You’ll have to unfold me first.',
      '明朝七時、晴れ。\n書き直すなら、まず私をひらいてもらいます。',
    ),
    answers: [
      { text: t('请给我们五分钟雨', 'Five minutes of rain', '五分間の雨がほしい'), challenge: true },
      {
        text: t('再等等', 'Give us a minute', 'ちょっと待って'),
        reply: t(
          '没关系。明天还有好几个小时才来。',
          'Take your time. Tomorrow is hours away.',
          'どうぞ。明日まで、まだ何時間もありますから。',
        ),
      },
    ],
  },
]
export const goodbye: Speech[] = [
  {
    ...swift,
    text: t(
      '你们写字太用力了。\n“雨”字的最后一点，刚刚从我背上滴下去。',
      'You pressed too hard.\nThe dot of the i in “rain” just dripped down my back.',
      '筆圧が強いですね。\n「雨」の最後の点が、背中からぽたっと落ちました。',
    ),
  },
]
const parasol = { name: l.raincoat, face: 'self' as const, voice: 9, speed: 27 }
export const roof: Speech[] = [
  {
    text: t(
      '排水沟边，靠着一把小红伞。\n伞柄上缠着一圈电话线。',
      'A little red umbrella rests against the gutter.\nA phone cord is wound around the handle.',
      '雨どいに小さな赤い傘が立てかけてある。\n持ち手に電話線が巻きついている。',
    ),
  },
  {
    ...parasol,
    tests: [on('H')],
    text: t('……你真的来了。', '…You really came.', '……本当に来てくれた。'),
  },
  {
    ...parasol,
    tests: [off('H')],
    text: t(
      '喂，气象台吗？\n奇怪。怎么不戴听筒也听得见了？',
      'Hello? Weather station?\nOdd. I can hear you without the receiver.',
      'もしもし、気象台ですか？\nあれ？ 受話器がなくても聞こえる。',
    ),
  },
  {
    ...parasol,
    tests: [on('safe')],
    text: t(
      '咦？\n第一滴已经到了。还早了整整一夜。',
      'Oh!\nThere’s the first drop. A whole night early.',
      'あっ。\nもうひとつぶ、来ました。ひと晩も早いのに。',
    ),
    send: raise('E'),
  },
  {
    ...parasol,
    tests: [on('quiet')],
    text: t(
      '这么晴的夜里，连海底的灯都看得见。\n你们就是从那盏灯那儿来的吧。',
      'Such a clear night. I can see the lights on the sea floor.\nYou came from that one, didn’t you?',
      '晴れた晩は、海の底のあかりまで見えます。\nあそこから来たんでしょう？',
    ),
  },
  {
    ...parasol,
    text: t('我能送你们回去吗？', 'May I walk you home?', '送っていってもいいですか？'),
    answers: [
      {
        text: t('一起回气象台', 'Back to the station', '気象台へ帰ろう'),
        reply: t(
          '好。\n拐弯时请替我留神门框。',
          'All right.\nMind the doorframe when you turn.',
          'はい。\n曲がるときは、ドアのふちに気をつけてね。',
        ),
        send: raise('D'),
      },
      {
        text: t('再看会儿海', 'Stay a little longer', 'もう少し海を見る'),
        reply: t(
          '那我先把上头的水甩一甩。',
          'I’ll shake off the water, then.',
          'じゃあ、その間に水を切っておきます。',
        ),
      },
    ],
  },
]
