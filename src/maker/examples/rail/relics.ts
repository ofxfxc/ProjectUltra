/** @file 打乱出场顺序后仍然成立的余谈。 */
import { t } from './language.ts'
import { is, say } from './speech.ts'
export const umbrella = () => [
  say(
    'sign',
    t('长椅上躺着一把旧红伞。', 'An old red umbrella lies on the bench.', 'ベンチに古い赤い傘がある。'),
  ),
  say(
    'mole',
    t('哎呀，找了它七年。', 'Oh! Been looking for that for seven years.', 'おや、七年も探したよ。'),
    { tests: [is('F')], expression: 'shock' },
  ),
  say('pip', t('伞柄上贴着一张纸条。', 'There’s a note on the handle.', '柄に紙が結んである。')),
  say(
    'sign',
    t(
      '「谁赶不上末班车，谁就拿去。」',
      '“If you miss the last train, take it.”',
      '「終電を逃したひとへ。ご自由に。」',
    ),
  ),
  say('mole', t('……再借它一晚吧。', '…One more night, then.', '……もう一晩、貸しておこう。'), {
    tests: [is('F')],
    expression: 'smile',
  }),
]
export const train = () => [
  say(
    'sign',
    t(
      '行李牌上写着「九号站失物」。',
      'A luggage label reads “Lost property, Nine.”',
      '荷札に「九番、忘れ物」とある。',
    ),
  ),
  say(
    'awl',
    t(
      '忘了一整车东西。\n连车站也给忘了。',
      'A cart full of forgotten things.\nThey even forgot the station.',
      '台車いっぱいの忘れ物か。\n駅まで忘れるなんてな。',
    ),
    { tests: [is('P', true)] },
  ),
  say(
    'pip',
    t(
      '来还东西的客人，请往窗台上看。',
      'Collecting lost property? Look up at the sill.',
      '忘れ物を取りに来た方は窓辺をご覧ください。',
    ),
    { tests: [is('P')], expression: 'smile' },
  ),
]
