/** @file 银幕后的对白。挑战后的台词先读结算结果，再决定用哪份分镜和收尾。 */
import type { Speech } from '../project/speech.ts'
import { label as l, t } from './film-lines.ts'
import { on, off, kip, wan, flip } from './film-story.ts'
import { burned, print, endCard } from './film-reels.ts'

const show = { name: l.operator, face: 'self' as const, voice: 6, speed: 26 }

function finishes(): Speech[] {
  return [
    {
      tests: [off('G')],
      reel: burned(),
      text: t(
        '放映员伸手去接。那片光从指缝里漏完了。',
        'The projectionist tries to catch it. The light runs out between those fingers.',
        '映写技師は手を伸ばした。光は指のすきまからこぼれきった。',
      ),
    },
    {
      ...wan,
      tests: [on('G'), off('E'), off('A')],
      reel: print(false, false),
      text: t(
        '我好像读懂了。她说的是“过来”。',
        'I think I can read it now. She’s saying “Come here.”',
        '読めた気がする。「こっちにおいで」だ。',
      ),
    },
    {
      ...kip,
      expression: 'shock',
      tests: [on('G'), off('E'), on('A')],
      reel: print(false, true),
      text: t(
        '阿晚，右边数第二扇窗。\n你爸也在里面。',
        'Wan. Second window from the right.\nYour dad’s in the picture too.',
        'ヨイ、右から二番目の窓。\nお父さんも映ってるよ。',
      ),
    },
    {
      ...wan,
      expression: 'smile',
      tests: [on('G'), on('E'), off('A')],
      reel: print(true, false),
      text: t(
        '我记起来了。爸每次拍完照，都自己先笑。',
        'I remember now. Whenever Dad took a picture, he was the first to laugh.',
        '思い出した。父さん、写真を撮るといつも真っ先に笑うんだ。',
      ),
    },
    {
      ...wan,
      expression: 'smile',
      tests: [on('G'), on('E'), on('A')],
      reel: print(true, true),
      text: t(
        '原来他们俩早就合过影了。\n我一直只看着站台。',
        'They were in it together all along.\nI only ever looked at the platform.',
        '最初から二人で写ってた。\nずっとホームばかり見てた。',
      ),
    },
    {
      ...kip,
      expression: 'sad',
      tests: [off('G'), on('E')],
      text: t(
        '唱片还在。你拿着。\n我替你记住她挥手的样子。',
        'We still have the record. Take it.\nI’ll remember how she waved for you.',
        'レコードは残ったよ。持ってて。\n手を振る姿は私が覚えておく。',
      ),
    },
  ]
}

/** @brief 观众可以回来重放，不会再次领取金钱、补给或提交遭遇。 */
export function projection(): Speech[] {
  return [
    {
      ...show,
      tests: [off('F')],
      text: t(
        '你妈妈每次都让我多放一秒。\n片子一共才七秒。你说，我上哪儿找那一秒去？',
        'Your mother always asked me for one more second.\nThere are only seven on this film. Where was I supposed to find it?',
        'お母さんはいつも、もう一秒と言ったよ。\n七秒のフィルムだ。あと一秒、どこを探せばいい？',
      ),
    },
    {
      ...wan,
      tests: [off('F'), on('E')],
      text: t(
        '在这里。唱片的最后。',
        'Here. At the end of the record.',
        'ここ。レコードのいちばん最後。',
      ),
    },
    {
      ...kip,
      expression: 'sad',
      tests: [off('F'), off('E')],
      text: t('没有声音，也能接吗？', 'Can you fix it without the sound?', '音がなくても、つなげる？'),
    },
    {
      ...show,
      expression: 'smile',
      tests: [off('F')],
      challenge: true,
      battle: 'battle-2',
      text: t(
        '那就借我两双手。\n先转手柄，断了就接。最后，别急着关灯。',
        'Then lend me four hands.\nTurn the crank. Splice the tear. And leave the light on.',
        '二人とも手を貸して。\n回して、切れたらつないで。灯りはまだ消さないで。',
      ),
    },
    ...curtainCall(),
  ]
}

/** @brief 按已定的放映对象重播。首次选择只写入一个标记，读档和重看不再提问。 */
export function curtainCall(): Speech[] {
  return [
    ...finishes(),
    {
      ...kip,
      expression: 'smile',
      tests: [on('G'), off('H'), off('N')],
      text: t(
        '天快亮了。散场之前，还想给谁看一遍？',
        'It’s nearly morning. One last show? Who’s it for?',
        'もうすぐ朝だね。最後に誰と見る？',
      ),
      answers: [
        { text: t('只给我们俩', 'Just us', 'ふたりだけ'), send: flip('H') },
        { text: t('把银幕朝向街上', 'Turn it to the street', '通りに向ける'), send: flip('N') },
      ],
    },
    {
      tests: [on('G'), on('H'), on('I')],
      reel: endCard(true),
      text: t(
        '最后一场，两位观众。七号座悄悄挪开了中间的扶手。',
        'Two admissions to the last show. Seat Seven quietly raised the middle armrest.',
        '最後の上映、観客は二人。七番シートがそっとひじ掛けを上げた。',
      ),
    },
    {
      tests: [on('G'), on('H'), off('I')],
      reel: endCard(true),
      text: t(
        '最后一场，两位观众。阿剪把外套叠了两层，垫在你们身下。',
        'Two admissions to the last show. Kip folds a coat in half for the two of you to sit on.',
        '最後の上映、観客は二人。キリが上着を二つ折りにして敷いてくれた。',
      ),
    },
    {
      tests: [on('G'), on('N')],
      reel: endCard(false),
      text: t(
        '第一班电车晚了七秒。\n司机没有挨骂。站台上每个人都在挥手。',
        'The first tram left seven seconds late.\nNobody minded. Everyone on the platform was waving.',
        '始発は七秒遅れ。誰も怒らなかった。\nホームのみんなが手を振っていた。',
      ),
    },
    {
      tests: [off('G')],
      text: t(
        '拆迁队来的时候，阿晚正拿一支铅笔，在票根背面画她的手。',
        'When the demolition crew arrived, Wan was drawing her hand on the back of a ticket.',
        '解体の人が来た時、ヨイは半券の裏に母の手を描いていた。',
      ),
    },
    {
      tests: [on('F')],
      manner: 'gold',
      text: t(
        '《散场以后》  完\n走近这里可以重看片尾。',
        'ONE MORE FRAME    END\nCome back here to replay the ending.',
        'エンドロールのあとで    終\nここで結末をもう一度見られます。',
      ),
    },
  ]
}
