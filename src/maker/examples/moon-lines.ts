/** @file 《借一碗月亮》。台词、路牌和敌人插话均可在一幕剧场逐句改写。 */
import type { Lines, Locale } from '../project/draft.ts'

export const moonLines: Record<Locale, Lines> = {
  'zh-CN': {
    title: '借一碗月亮',
    guide: '摆摊婆婆',
    hero: '澜',
    friend: '小烬',
    hello:
      '那只小蛾，每晚都来借碗。\n说井底住着个朋友，没见过月亮。\n可它一低头，碗里的月亮就没了。\n……这已经是我最后一只碗啦。',
    yes: '我来帮它端',
    no: '先去点灯',
    safe: '你俩一人捧一边。它总算舍得把脑袋挪开了。\n井底传来呱的一声。\n……哎，碗都没还呢。',
    quiet: '我从井口打上来一桶水。\n水里一轮好端端的月亮。\n桶沿上，沾着一层金粉。',
    moth: '端碗蛾',
    dance: '托住碗底',
    sing: '指给它看',
    rain: '碗沿的涟漪',
    flavor: '六只小脚全忙着。它用触角挠了挠鼻头。',
    taunt: '别往水里瞧。\n月亮怕生。',
  },
  en: {
    title: 'A Bowl of Moonlight',
    guide: 'Stall keeper',
    hero: 'Lan',
    friend: 'Ember',
    hello:
      'That little moth borrows a bowl every night.\nIts friend down the well has never seen the moon.\nBut whenever the moth looks down, the moon slips out of the bowl.\n…This is my last one.',
    yes: 'Give it a hand',
    no: 'Light the lamps first',
    safe: 'You took one side each. At last the moth moved its head.\nA single croak rose from the well.\n…Hey! My bowl!',
    quiet:
      'I drew a bucket of water.\nThere was the moon, all in one piece.\nA dusting of gold clung to the rim.',
    moth: 'Ladle Moth',
    dance: 'Steady the bowl',
    sing: 'Point to the moon',
    rain: 'Ripples on the rim',
    flavor: 'All six feet are busy. An antenna scratches the tip of its nose.',
    taunt: 'Don’t peek.\nThe moon is shy.',
  },
  ja: {
    title: 'お月さまをひと椀',
    guide: '屋台のばあば',
    hero: 'ラン',
    friend: 'エン',
    hello:
      'あの子、毎晩お椀を借りに来るんだよ。\n井戸の底の友だちに、お月さまを見せてやりたいんだって。\nでも、のぞきこむたびに、お椀から月が消えちまう。\n……これで最後のひとつだよ。',
    yes: '一緒に運ぶ',
    no: '先に灯りをつける',
    safe: '二人で両端を持ったら、ようやくあの子も顔を上げたね。\n井戸の底で、ケロッとひと声。\n……ちょいと、お椀は？',
    quiet: '井戸の水をくみ上げたよ。\n桶の中に、まんまるのお月さま。\nふちに金色の粉がついていた。',
    moth: 'オワンガ',
    dance: '底を支える',
    sing: '月を指さす',
    rain: 'お椀のさざ波',
    flavor: '六本の足はどれもふさがっている。触角で鼻の頭をかいた。',
    taunt: 'のぞかないで。\nお月さまは、はずかしがりや。',
  },
}
function words(zh: string, en: string, ja: string) {
  return { 'zh-CN': zh, en, ja }
}
export const moonText = {
  boardName: words('渡桥须知', 'Bridge guide', '橋の案内'),
  soupName: words('汤摊存档', 'Save at the stall', '屋台でセーブ'),
  wellName: words('井边的小蛙', 'Tree frog', '井戸のカエル'),
  noteName: words('碗底的纸条', 'A damp note', 'ぬれたメモ'),
  chipName: words('白瓷片', 'Porcelain chip', '白いかけら'),
  kettleName: words('收下谢礼', 'Take the gift', 'お礼をもらう'),
  sign: words(
    '夜市渡桥\n请踩东西两头的方砖。点一盏灯，就有一座桥。\n\n小字写着「两盏都亮，我就能看清你们的脸了。呱。」',
    'NIGHT MARKET\nStep on the square tiles at either end. One lamp, one bridge.\n\nTiny letters below. “Light both and I can see your faces. Ribbit.”',
    '夜店へお越しの方へ\n東西の端にある四角い石を踏んでください。灯りひとつで橋が一本。\n\n小さな字で「ふたつともついたら、みんなの顔が見えるケロ」',
  ),
  lamp: words('夜市的汤摊', 'The soup stall', '夜店の汁物屋'),
  letter: words(
    '碗底压着一张湿漉漉的便条。\n「看见啦。我也借你一颗。」\n你一抬头。井口只有那么大一圈天，偏偏装得下一颗星星。',
    'A damp note under the bowl.\n“I saw it! Here’s one for you.”\nYou look up. The sky over the well is just big enough for one star.',
    'お椀の下にぬれた紙。\n「見えたよ。お返しにひとつ貸してあげる」\n見上げると、井戸の口ほどの空に、星がひとつ、ぴったり収まった。',
  ),
  frog: words(
    '呱。\n它试着用两只前脚比划月亮有多大。\n比到一半，仰面翻了过去。',
    'Ribbit.\nIt spreads its front feet to show you how big the moon was.\nHalfway through, it tips over backwards.',
    'ケロッ。\nお月さまの大きさを教えようと、前足をぐんと広げた。\n途中でひっくり返った。',
  ),
  shard: words(
    '一小片白瓷。还留着一点汤的热气。',
    'A chip of white porcelain. Still warm from the soup.',
    '白い陶器のかけら。まだ少し、おつゆのぬくもりが残っている。',
  ),
  pair: words(
    '两边都亮了！\n你能看见我吗？',
    'Both lamps!\nCan you see me?',
    '両方ついた！\nぼくのこと、見える？',
  ),
  spill: words('啊，洒出来了！', 'Ah! It spilled!', 'あっ、こぼれた！'),
  west: words(
    '左边沉。\n劳驾，抬高点。',
    'Heavy on the left.\nA little higher?',
    '左が重いよ。\nもうちょっと上げて。',
  ),
  east: words('右边歪了。\n慢一点……', 'It’s tipping right.\nSlowly…', '右にかたむいた。\nそーっとね……'),
  wait: words(
    '你们都不动……\n那我可要歇会儿了。',
    'Nobody’s moving…\nMind if I rest?',
    'ふたりとも動かないね。\nぼく、休んでもいい？',
  ),
}
