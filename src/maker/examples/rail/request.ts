/** @file 车上没有九号站的按钮。不同的乘车过程决定谁先开口。 */
import { t } from './language.ts'
import { say, is } from './speech.ts'

export function call() {
  return [
    say('sign', t('下一站，十号站。', 'Next stop, Ten.', '次は、十番。')),
    say(
      'mole',
      t(
        '不对呀。我才换的灯泡。\n九号怎么又不亮了？',
        'I just changed that bulb.\nWhy’s Nine out again?',
        '球を替えたばかりだ。\n九番がまた消えたのかい？',
      ),
      { tests: [is('F')], expression: 'shock' },
    ),
    say(
      'lumen',
      t(
        '八、十。\n刚才那个提灯的人，是不是在等九？',
        'Eight. Ten.\nWas the man with the lamp waiting for Nine?',
        '八、十。さっき灯りを持ってた人、\n九番で降りたかったのかな。',
      ),
      { tests: [is('F', true)] },
    ),
    say(
      'time',
      t(
        '厂子停工那天，九号站就从时刻表上剪掉了。',
        'The day the factory closed, we cut Nine out of the timetable.',
        '工場が閉じた日に、時刻表から九番を切り取ったのです。',
      ),
    ),
    say('punch', t('咔。', 'Snip.', 'パチン。'), { manner: 'shake' }),
    say(
      'pip',
      t(
        '可窗台上有一排空巢。\n等不到站灯，它们怎么找得着家？',
        'Those empty nests on the sill…\nHow can they find home without the platform light?',
        '窓辺に空っぽの巣が並んでる。\n駅の明かりがなくて、どうやって帰るの？',
      ),
      { expression: 'shock' },
    ),
    say(
      'time',
      t(
        '要补一站，请出示两样东西。\n一张票。还有，一分钟。',
        'To add a stop, I’ll need two things.\nA ticket. And one minute.',
        '停車には二つ必要です。\nきっぷを一枚。それから、一分。',
      ),
      { manner: 'gold', challenge: true, battle: 'dusk' },
    ),
  ]
}
export function passenger() {
  return [
    say(
      'mole',
      t(
        '以前轮到夜班，我总给厂里的窗户留一盏灯。',
        'On nights, I used to leave one light on in the factory windows.',
        '夜勤のときは、工場の窓にひとつだけ灯りを残しておいた。',
      ),
    ),
    say(
      'mole',
      t(
        '燕子记得是哪一扇。\n去按门边的红铃吧。',
        'The swallows remember which one.\nTry the red bell by the door.',
        'ツバメはどの窓か覚えてる。\n扉の赤いベルを押してごらん。',
      ),
      { tests: [is('H', true)], expression: 'smile' },
    ),
    say(
      'mole',
      t('那枚票根，替我收好。', 'Keep that stub safe for me.', '半券、大事に持ってておくれ。'),
      { tests: [is('H'), is('J')] },
    ),
    say(
      'mole',
      t('先下车吧。当心脚下。', 'Go ahead. Mind the step.', 'お先にどうぞ。足もとに気をつけて。'),
      { tests: [is('H')] },
    ),
  ]
}
