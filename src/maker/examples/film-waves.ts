/** @file 八组原创节拍。每个八字符列是一拍，组合站位只改变射入方向、起拍与循环移位。 */
import type { Score } from '../project/draft.ts'

function roll(
  mode: Score['mode'],
  speed: number,
  beat: number,
  damage: number,
  tilt: number,
  text: string,
): Score {
  return { mode, speed, beat, damage, tilt, columns: text.split(' ') }
}

/** @brief 检票孔、猫爪、唱针和放映灯都使用剧场里的普通谱面。 */
export function filmWaves(): Score[] {
  return [
    roll(
      'free',
      130,
      420,
      3,
      0,
      '.o...... ..o..... ...*.... ....o... .....o.. ....o... ...o.... ..o.....',
    ),
    roll(
      'free',
      112,
      473,
      3,
      0,
      '......o. ........ .....o.. ....*... .o...... ........ ..o..... ...+....',
    ),
    roll(
      'dash',
      158,
      458,
      4,
      6,
      'o..o.... .o....o. ..o..o.. .*...+.. ....o..o ...o..o. ..o..o.. .*..o...',
    ),
    roll(
      'rail',
      132,
      505,
      4,
      0,
      '.o...... ......o. ....*... ...o.... ..o..... .....o.. .*....+. ....o...',
    ),
    roll(
      'guard',
      109,
      643,
      4,
      0,
      'o....... ..o..... ....o... ......o. .......o .....o.. ...o.... .o......',
    ),
    roll(
      'shot',
      125,
      435,
      4,
      4,
      '..o..o.. ..o..o.. ...oo... o..*...o .o....o. ..o..o.. ...oo... ...++...',
    ),
    roll(
      'light',
      122,
      494,
      5,
      10,
      '..o....o ...o..o. ....oo.. ...**... ...oo... ..o..o.. .o....o. +..oo..+',
    ),
    roll(
      'gravity',
      108,
      585,
      4,
      2,
      '.......o .....*.. ......oo ..*..... ...bb... ........ ......o. .....+..',
    ),
    roll(
      'free',
      141,
      461,
      4,
      9,
      '..oo.... ....ao.. .o....o. *....*.. .b....b. ..o..o.. ...oo... ..+...+.',
    ),
  ]
}
