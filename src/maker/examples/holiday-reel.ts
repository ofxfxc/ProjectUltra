/** @file 假日线最后一班。用两组楼群、独立的窗外光和三根行车索组成一次横移。 */
import type { Reel, Strip } from '../project/reel.ts'
import { t } from './holiday-lines.ts'

/** @brief 相邻两张画片共用位移，整段运动没有接缝。前景掠过速度快于远楼。 */
function course(source: string, clip: string, travel: number, y: number): Strip[] {
  return [0, 1].map((i) => ({
    kind: 'sprite',
    source,
    clip,
    zoom: 200,
    x: 384 + i * 768,
    y,
    toX: 384 + i * 768 - travel,
    at: 0,
    duration: 6200,
  }))
}
export function holidayRail(pair: boolean): Reel {
  const ink = '#08091f'
  return {
    background: ink,
    tracks: [
      {
        kind: 'sprite',
        source: 'horizon',
        clip: 'night',
        at: 0,
        duration: 6200,
        zoom: 200,
        sound: 'door',
        cue: 'doors',
      },
      ...course('cirrus', 'night', 62, 90),
      ...course('skyline', 'night', 150, 216),
      ...course('blocks', 'idle', 410, 216),
      ...[73, 94, 102].map(
        (y, n): Strip => ({
          kind: 'plate',
          y,
          h: n ? 4 : 2,
          color: n ? '#171838' : '#504981',
          at: 0,
          duration: 6200,
        }),
      ),
      {
        kind: 'sprite',
        source: 'tram',
        clip: pair ? 'together' : 'idle',
        zoom: 200,
        x: 232,
        toX: pair ? 548 : 390,
        y: 196,
        at: 0,
        duration: pair ? 6200 : 3100,
        sound: 'railway',
        cue: pair ? 'pair' : 'single',
      },
      ...(pair
        ? []
        : [
            {
              kind: 'sprite' as const,
              source: 'tram',
              clip: 'wave',
              zoom: 200,
              x: 390,
              toX: 548,
              y: 196,
              at: 3100,
              duration: 3100,
              cue: 'wave',
            },
          ]),
      // 两侧等宽遮幅，片名在列车驶过后出现。
      ...[0, 432].map(
        (y): Strip => ({ kind: 'plate', y, h: y ? 172 : 80, color: ink, at: 0, duration: 6200 }),
      ),
      {
        kind: 'caption',
        text: pair
          ? t(
              '「小棠，你看。玻璃上有两个我。」',
              '“Tang, look. There are two of me in the window.”',
              '「トウ、見て。窓にぼくがふたりいる。」',
            )
          : t(
              '车开了。你抬起手。',
              'The car pulls away. You raise your hand.',
              'ゴンドラが動き出す。手を上げた。',
            ),
        at: 550,
        duration: 2450,
        x: 384,
        y: 370,
        width: 698,
        size: 22,
        color: '#fff5dd',
        fadeIn: 180,
        fadeOut: 200,
      },
      {
        kind: 'caption',
        text: pair
          ? t(
              '「嗯，你也有影子了。」',
              '“Yeah. Now you have a shadow, too.”',
              '「うん。スミにも影ができたね。」',
            )
          : t(
              '隔了三秒，小墨才抬起它的手。',
              'Three seconds later, Mica raises a hand too.',
              '三秒たって、スミも手を上げた。',
            ),
        at: 3300,
        duration: 2410,
        y: 370,
        width: 698,
        size: 22,
        color: pair ? '#ffd67a' : '#adffe8',
        fadeIn: 190,
        fadeOut: 200,
      },
      { kind: 'plate', color: ink, at: 0, duration: 450, fadeOut: 450 },
      { kind: 'plate', color: ink, at: 5650, duration: 2190, fadeIn: 520 },
      {
        kind: 'caption',
        text: t('影子放假那天', 'A Day Off', '影の休日'),
        at: 6090,
        duration: 2630,
        y: 191,
        size: 39,
        fadeIn: 250,
        fadeOut: 270,
        color: '#fff2c9',
        sound: 'bellHigh',
        cue: 'holiday',
      },
      {
        kind: 'caption',
        text: pair
          ? t('同行票　两张', 'TWO ON ONE TICKET', 'ペア乗車券')
          : t('环线票　一张', 'ONE ROUND TRIP', '周遊券　一枚'),
        at: 6440,
        duration: 2160,
        y: 257,
        size: 20,
        color: '#8ff1e2',
        fadeIn: 240,
        fadeOut: 250,
      },
    ],
  }
}
