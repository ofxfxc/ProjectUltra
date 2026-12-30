/** @file 《寄给长大的我》。一封按身高投递的信，旧自行车还靠在墙上。 */
import type { Lines, Locale } from '../project/draft.ts'

export const postLines: Record<Locale, Lines> = {
  'zh-CN': {
    title: '寄给长大的我',
    guide: '鸢尾',
    hero: '澜',
    friend: '小烬',
    hello: '澜？ 又长高啦。\n这封信，收件人写着「长大后的我」。\n去年你说还差一点。\n……今年呢？',
    yes: '今年我来签收',
    no: '再量一次',
    safe: '签这儿。 嗯？\n你小时候写「澜」字，三点水是一条小鱼。\n……现在还这么写呀。',
    quiet: '邮袋里只剩下一把碎纸。\n拼了半天，拼出一条蓝色的小鱼。\n你认得它。',
    moth: '夜班信使',
    dance: '画条小鱼',
    sing: '签上名字',
    rain: '投递路线',
    flavor: '信封背面有一行歪歪扭扭的小字。',
    taunt: '不许踮脚。\n帽子也得摘。',
  },
  en: {
    title: 'To Me, All Grown Up',
    guide: 'Iris',
    hero: 'Lan',
    friend: 'Ember',
    hello:
      'Lan? Another inch!\nI’ve still got that letter for “Me, all grown up.”\nLast year you said you weren’t quite there.\nHow about now?',
    yes: 'I’ll sign for it.',
    no: 'Measure me again.',
    safe: 'Sign here. Oh!\nWhen you were little, you drew a little fish under your name.\nYou still do.',
    quiet:
      'The mailbag is full of scraps.\nIt takes a long time to piece together one little blue fish.\nYou know that fish.',
    moth: 'Night Courier',
    dance: 'Draw a fish',
    sing: 'Sign your name',
    rain: 'Mail route',
    flavor: 'There’s a line of crooked handwriting on the back.',
    taunt: 'Heels down.\nHat off, too.',
  },
  ja: {
    title: 'おとなのぼくへ',
    guide: 'アイリス',
    hero: 'ラン',
    friend: 'エン',
    hello:
      'ラン？ また背が伸びたね。\n「おとなのぼくへ」ってお手紙、まだ預かってるよ。\n去年は「もうちょっと」だったけど。\n……今年は？',
    yes: '今年は受け取る',
    no: 'もう一度測って',
    safe: 'ここにサインを。 あれ？\n小さいころ、名前の下にお魚をかいてたよね。\n……今もなんだ。',
    quiet:
      'かばんに残ったのは紙くずだけ。\n時間をかけてつなぎあわせると、青い小魚が一匹。\n知っている魚だ。',
    moth: '夜便の配達員',
    dance: '魚をかく',
    sing: '名前を書く',
    rain: '配達ルート',
    flavor: '封筒の裏に、よれよれの字が一行。',
    taunt: 'つま先立ちはダメ。\n帽子もとって。',
  },
}
function line(zh: string, en: string, ja: string) {
  return { 'zh-CN': zh, en, ja }
}
export const postText = {
  station: line('夜间邮局', 'Night Post', '夜間郵便局'),
  courier: line('夜班信使', 'Night Courier', '夜便の配達員'),
  bike: line('旧自行车', 'Old bicycle', '古い自転車'),
  box: line('红邮筒', 'Red postbox', '赤いポスト'),
  clock: line('校时灯', 'Clock lamp', '時報のランプ'),
  read: line('读那封信', 'Read the letter', '手紙を読む'),
  sign: line('铅笔刻度', 'Pencil marks', '鉛筆の目盛り'),
  scale: line(
    '门柱上的铅笔线一年比一年高。\n最矮的那条边上画着一条鱼。\n「先选攻击，看见信封响一声，再取消。嘘，别真打。」',
    'Pencil marks climb the doorpost. A fish beside the lowest one.\n“Choose Attack. Wait for the bell on the target screen. Then back out! Don’t actually hit her.”',
    '柱の鉛筆の線は、年々高くなっている。いちばん下の線には魚の絵。\n「たたかうを選んで、封筒のベルが鳴ったらもどる。ほんとにたたいちゃダメだよ」',
  ),
  atBike: line(
    '脚尖够得着地了。\n左边的把手上还缠着创可贴。\n车摔疼的那次，是你给它贴的。',
    'Your feet reach the ground.\nThere’s still a bandage on the left handlebar.\nYou put it there the time the bike fell and hurt itself.',
    '両足が地面につく。\n左のハンドルには、まだばんそうこうが巻いてある。\n転んで自転車がけがした日に、きみが貼ってあげた。',
  ),
  empty: line(
    '里面有一阵很长的回声。\n投信口下方，贴着铅笔写的小字。\n「选攻击，等她举起信。听见铃响就取消。」',
    'A long echo.\nUnder the slot, in pencil.\n“Choose Attack. Wait for her to hold up the letter. Back out when the bell rings.”',
    '声がいつまでも響く。\n投入口の下に鉛筆で走り書き。\n「たたかうを選んで、手紙を見せてくれるまで待つ。ベルが鳴ったらもどる」',
  ),
  letter: line(
    '「长大后的我，你好。\n你学会骑车了吗？下坡的时候，风还是会把耳朵灌满吗？\n……如果你忘了声音，去按一下车铃。\n我在这头听着呢。」',
    '“Dear me, all grown up,\nCan you ride a bike yet? Does the wind still fill up your ears on the way downhill?\nIf you forgot what it sounds like, ring the bell.\nI’m listening at this end.”',
    '「おとなのぼくへ。\nもうじてんしゃにのれる？　さかをおりると、いまもみみがかぜでいっぱいになる？\nおとをわすれちゃったら、ベルをならして。\nこっちできいてるからね」',
  ),
  shield: line('咦？这条鱼……\n你是澜！', 'That fish…\nLan! It’s you!', 'この魚……\nランだ！'),
  torn: line('邮票！\n快，踩住它！', 'My stamp!\nStep on it!', '切手が！\n足で押さえて！'),
  bell: line('刚才那一声，\n我认得。', 'I know that\nbike bell.', 'さっきのベル、\n知ってる音だ。'),
  hint: line(
    '选攻击，等我举信。\n铃一响就取消！',
    'Choose Attack.\nWait for my bell,\nthen back out!',
    'たたかうを選んで。\nベルでもどって！',
  ),
  gift: line('车筐里的谢礼', 'In the basket', 'かごの中'),
}
