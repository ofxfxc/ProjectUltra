/** @file 一盏灯，一声铃。选择发生在本行，下一行读取刚刚写入的进度。 */
import type { Speech } from '../../project/speech.ts'
import { say, send, is } from './speech.ts'
import { t } from './language.ts'
import { reel } from './reel.ts'

export function agreement(): Speech[] {
  const first = is('P', true),
    here = is('F'),
    away = is('C'),
    torch = is('O'),
    bell = is('O', true)
  return [
    say(
      'sign',
      t(
        '灯下贴了一张新排班表。\n名字那一栏，画着四对脚印。',
        'A fresh duty roster.\nUnder Names, four pairs of footprints.',
        '新しい当番表。名前の欄に、四組の足跡。',
      ),
      { tests: [is('P'), is('I')] },
    ),
    say(
      'sign',
      t(
        '只有把耳朵贴上去，\n才能听到里面小小的呼噜声。',
        'Put an ear to the glass.\nThere’s a tiny snore inside.',
        'ガラスに耳を当てたら、\n小さないびきが聞こえた。',
      ),
      { tests: [is('P'), is('I', true)] },
    ),
    say(
      'awl',
      t(
        '扳杆在，电线在。\n灯座里怎么塞了张时刻表？',
        'Lever, wires… check.\nWho put a timetable in the socket?',
        'レバーよし、配線よし。\nなんでソケットに時刻表が？',
      ),
      { tests: [first], expression: 'shock' },
    ),
    say(
      'pip',
      t(
        '它一直停在我们下车的那一分钟。',
        'It’s stuck on the minute we got off.',
        '降りたときの時刻で止まったままだ。',
      ),
      { tests: [first, is('K')], expression: 'sad' },
    ),
    say(
      'lumen',
      t(
        '本来还想请她剪四张小票的。',
        'I wanted her to punch four tiny tickets.',
        'あの子に小さなきっぷを四枚、\n切ってほしかったな。',
      ),
      { tests: [first, is('L')], expression: 'sad' },
    ),
    say(
      'pip',
      t(
        '刚才擦过衣袖的票，正好补上这个洞。\n八、九、十。',
        'That ticket on my cuff fits the gap.\nEight, Nine, Ten.',
        'さっき袖をかすめたきっぷ、ぴったりだ。\n八、九、十。',
      ),
      { tests: [first, is('J')], manner: 'gold' },
    ),
    say(
      'pip',
      t(
        '给我支笔。\n八、九、十。九要写大一点。',
        'Pass me a pen.\nEight, Nine, Ten. Make Nine nice and big.',
        'ペン貸して。八、九、十。\n九番は大きく書こう。',
      ),
      { tests: [first, is('J', true)] },
    ),
    say(
      'mole',
      t(
        '小心，别碰里面那根线。\n这个得我来。',
        'Mind that wire inside.\nLet me get it.',
        '中の線にさわっちゃいかん。\nここは任せておくれ。',
      ),
      { tests: [first, here], expression: 'smile' },
    ),
    say(
      'lumen',
      t(
        '灯还在八号站……\n我的光能顶一小会儿。',
        'The lamp’s back at Eight…\nI can shine for a little while.',
        'ランプは八番に置いてきちゃった。\nちょっとなら、私も光れるよ。',
      ),
      { tests: [first, away], expression: 'sad' },
    ),
    say('pip', t('风里听得见翅膀声。', 'I hear wings in the wind.', '風に羽音がまじってる。'), {
      tests: [first, away],
      answers: [
        { text: t('轮流照一会儿', 'Take turns shining', '交代で照らす'), send: send('O') },
        { text: t('敲响下车铃', 'Ring the stop bell', '降車ベルを鳴らす'), send: send('O', false) },
      ],
    }),
    say(
      'awl',
      t(
        '我把扳手擦亮。\n你休息，我来反光。',
        'I’ll polish my wrench.\nYou rest, I’ll reflect.',
        'レンチを磨いとくよ。\n休むあいだ、光を反射させる。',
      ),
      { tests: [first, away, torch], expression: 'smile' },
    ),
    say(
      'pip',
      t(
        '铃声响的时候，乘客就知道到家了。',
        'That’s how passengers know they’re home.',
        'ベルが鳴れば、乗客は家に着いたってわかる。',
      ),
      { tests: [first, away, bell] },
    ),
    say(
      'mole',
      t(
        '你们去吧。我还有一班要等。\n早班。',
        'Run along. I’ve got one more train to meet.\nThe first one.',
        '行っておいで。もう一本待つんだ。\n始発をね。',
      ),
      { tests: [first, here], expression: 'smile', reel: reel('wick'), send: send('I') },
    ),
    say(
      'awl',
      t(
        '谁把我扳手上的螺帽拆了？',
        'Hey. Who took the nut off my wrench?',
        'おい。誰だ、レンチのナット外したの。',
      ),
      { tests: [first, away, torch], expression: 'shock', reel: reel('share'), send: send('I') },
    ),
    say(
      'lumen',
      t(
        '嘘。\n它们坐了一整天的车呢。',
        'Shh.\nThey’ve been travelling all day.',
        'しーっ。一日中、旅をしてたんだよ。',
      ),
      { tests: [first, away, bell], expression: 'smile', reel: reel('ring') },
    ),
    { tests: [first], auto: true, send: send('P'), text: t('交班', 'Handover', '引き継ぎ') },
  ]
}
