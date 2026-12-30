/** @file 影厅和剪辑室的实际对白。台词只修改自己的开关，不在分镜中提交剧情。 */
import type { Speech, TestFlag } from '../project/speech.ts'
import type { Channel } from '../project/signals.ts'
import type { PatchKey } from '../project/ground.ts'
import { label as l, t } from './film-lines.ts'
import { firstPrint, opening } from './film-reels.ts'

export const on = (key: PatchKey): TestFlag => ({ key })
export const off = (key: PatchKey): TestFlag => ({ key, off: true })
export const flip = (channel: Channel, value = true) => ({
  channel,
  write: value ? ('on' as const) : ('off' as const),
})
export const kip = { name: l.friend, face: 'ally' as const, voice: 3, speed: 35 }
export const wan = { name: l.hero, face: 'hero' as const, voice: 1, speed: 28 }
const usher = { name: l.heron, face: 'self' as const, voice: 5, speed: 37 }

export function tickets(): Speech[] {
  return [
    {
      ...kip,
      expression: 'shock',
      tests: [off('done')],
      reel: opening(),
      text: t(
        '阿晚，门口贴着拆迁告示。你确定是今晚？',
        'Wan, there’s a demolition notice on the door. Are you sure it’s tonight?',
        'ヨイ、入り口に取り壊しのお知らせがあるよ。本当に今夜？',
      ),
    },
    {
      ...wan,
      expression: 'sad',
      tests: [off('done')],
      text: t(
        '妈走的时候留下了两张票。背面是她的字。',
        'Mum left two tickets. That’s her writing on the back.',
        '母さんが残した切符が二枚。裏に母さんの字がある。',
      ),
    },
    {
      tests: [off('done')],
      manner: 'gold',
      speed: 22,
      text: t(
        '“最后一天。散场以后。\n带上七秒的那卷。”',
        '“Last night. After the show.\nBring the seven seconds.”',
        '「最終日、終映後。\nあの七秒を持ってきて」',
      ),
    },
    {
      ...usher,
      expression: 'smile',
      tests: [off('done')],
      text: t(
        '正好。七号座天天跑来问，你们什么时候到。\n挑个位置吧。',
        'Good. Seat Seven keeps asking when you’ll be here.\nWhere would you like to sit?',
        'お待ちしてました。七番シートが毎日聞きに来るんです。\nどちらの席がいいですか？',
      ),
      answers: [
        {
          text: l.window,
          send: flip('A'),
          reply: t(
            '那扇窗子，银幕上也有一扇一模一样的。',
            'There’s a window just like it on the screen.',
            'スクリーンにも、同じ窓がありますよ。',
          ),
        },
        {
          text: l.aisle,
          send: flip('A', false),
          reply: t(
            '离银幕最近。连她的口型都看得清。',
            'Right up front. You can read her lips.',
            'いちばん前。口の動きまで見えます。',
          ),
        },
      ],
    },
    {
      ...usher,
      tests: [off('done')],
      challenge: true,
      text: t(
        '最后一道手续。给我验票，给它暖座。\n两位也可以直接闯进去。不过，它会挠人。',
        'One last formality. Let me punch the tickets and warm the seat.\nOr barge in. Mind the claws.',
        '最後に、切符に穴を。席も温めてください。\n押し通ってもいいですが、ひっかかれますよ。',
      ),
    },
    ...atExit(),
  ]
}

export function atExit(): Speech[] {
  return [
    {
      ...usher,
      expression: 'smile',
      tests: [on('J'), on('I')],
      text: t(
        '往右走，亮灯以后找七号座。我得在这里等最后一位。',
        'Go right. Look for Seven when the lights come on.\nI’m waiting for one more guest.',
        '右へ。灯りがついたら七番を探してください。\n私はもうひとり待ちます。',
      ),
    },
    {
      ...usher,
      expression: 'sad',
      tests: [on('J'), off('I')],
      text: t(
        '往右走。七号座的票留在这儿吧。它跟我要了好多年。',
        'To the right. Leave Seven’s ticket here. It’s been asking for one for years.',
        '右へ。七番の切符はここに。何年も欲しがっていましたから。',
      ),
    },
    {
      tests: [on('done'), off('J')],
      text: t(
        '一张对折的票，指向右边的影厅。',
        'A folded ticket points right, toward the auditorium.',
        '折れた切符が右のホールを指している。',
      ),
    },
  ]
}

export function matinee(): Speech[] {
  return [
    {
      tests: [off('B')],
      text: t(
        '过道上的引路灯灭了。沿着地毯，从左边走过来试试。',
        'The aisle lights are out. Walk along the carpet from the left.',
        '足元の灯りが消えている。左からじゅうたんの上を歩こう。',
      ),
    },
    {
      ...kip,
      expression: 'smile',
      tests: [on('B'), off('C'), on('I')],
      text: t(
        '它把扶手抬起来了。好像在给谁让座。',
        'It’s raised the armrest. Making room for somebody.',
        'ひじ掛けを上げてくれた。誰かの席を空けるみたいに。',
      ),
    },
    {
      tests: [on('B'), off('C'), off('I')],
      text: t(
        '七号座上只剩两枚螺钉。你们站着看。',
        'Two screws mark Seat Seven. You watch standing up.',
        '七番の場所にねじが二本。立ったまま見ることにした。',
      ),
    },
    {
      ...wan,
      expression: 'sad',
      tests: [on('B'), off('C')],
      text: t(
        '这是爸给妈拍的。他从来没出现在镜头里。\n我连他笑起来什么样都不记得了。',
        'Dad filmed Mum. He never got in front of the camera.\nI’ve forgotten what he looked like when he laughed.',
        '父さんが母さんを撮ったんだ。自分は一度も映らなかった。\n笑った顔も、もう思い出せない。',
      ),
    },
    {
      ...kip,
      tests: [on('C')],
      text: t(
        '右边是剪辑室，再过去才是银幕后面。想再看一遍就留在这儿。',
        'The cutting room is on the right. Beyond it, the back of the screen. Stay for a replay.',
        '右は編集室。その先がスクリーンの裏。もう一度ならここで。',
      ),
    },
    {
      ...wan,
      expression: 'shock',
      tests: [on('B')],
      reel: firstPrint(),
      send: flip('C'),
      text: t(
        '妈一直在招手。我以为她是在说再见。\n阿剪，去右边的剪辑室看看吧。',
        'She keeps waving. I always thought it meant goodbye.\nKip, let’s try the cutting room on the right.',
        'ずっと手を振ってる。さよならだと思ってた。\nキリ、右の編集室へ行こう。',
      ),
    },
  ]
}

export function recording(): Speech[] {
  const crab = { name: l.echo, face: 'self' as const, voice: 2, speed: 32 }
  return [
    {
      ...crab,
      expression: 'shock',
      tests: [off('D'), off('F')],
      text: t(
        '这卷只有七秒。可唱片有八秒！\n最后那一秒，卡在我的钳子里了。',
        'Seven seconds of film. Eight on the record!\nThat extra second got caught in my claw.',
        '映像は七秒、レコードは八秒！\n余った一秒がハサミに挟まったの。',
      ),
      answers: [
        { text: t('帮忙取出来', 'Free the needle', '針を外す'), challenge: true, battle: 'battle-1' },
        {
          text: t('先去银幕后面', 'Go on without it', '先に裏へ行く'),
          reply: t(
            '过了右边的门，记得把胶片交给放映员。',
            'Take the film to the projectionist through the right door.',
            '右の扉の先で映写技師にフィルムを渡して。',
          ),
        },
      ],
    },
    {
      ...crab,
      expression: 'smile',
      tests: [on('E')],
      text: t(
        '带上它，给放映员听。\n我后来想想，多一秒也不算什么坏事。',
        'Play it for the projectionist.\nAn extra second isn’t such a bad thing, is it?',
        '映写技師に聞かせてね。\n一秒くらい長いのも悪くない。',
      ),
    },
    cracked(),
    {
      tests: [on('F'), off('D')],
      text: t('唱针已经回到架子上。', 'The needle is back on its rest.', '針はもう台に戻っている。'),
    },
  ]
}

export function cracked(): Speech {
  return {
    tests: [on('D'), off('E')],
    text: t(
      '唱片裂成两半。凑在一起，裂缝里全是灰。',
      'The record broke in two. Dust fills the seam.',
      'レコードは真っ二つ。合わせても隙間にはほこりばかり。',
    ),
  }
}
