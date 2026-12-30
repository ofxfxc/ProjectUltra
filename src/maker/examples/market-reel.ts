/** @file 第三张票的去向。镜头用普通图集、字幕、遮幅、音效和空提示组成。 */
import type { Reel, Strip } from '../project/reel.ts'
import { label, t } from './market-lines.ts'

export type Route = 'seat' | 'boat' | 'dark'
const ink = '#080821'
const ending = {
  seat: t('第一排的客人', 'A guest in the front row', '最前列のお客さま'),
  boat: t('流动席', 'A seat that sails', '流れる指定席'),
  dark: t('没有署名的票', 'An unsigned ticket', '名前のない切符'),
}

export function curtain(route: Route): Reel {
  const lost = route === 'dark'
  const sails = route === 'boat'
  const burst = (x: number, y: number, clip: string, at: number, zoom: number): Strip => ({
    kind: 'sprite',
    source: 'fireworks',
    clip,
    zoom,
    x,
    y,
    at,
    duration: 1900,
    fadeOut: 320,
  })
  const mark = (at: number, cue: string): Strip => ({
    kind: 'cue',
    at,
    cue,
    sound: 'bellLow',
    duration: 1,
  })
  const duration = 8350
  const view = (source: string, clip: string, y: number): Strip => ({
    kind: 'sprite',
    source,
    clip,
    zoom: 200,
    at: 0,
    duration,
    y,
  })
  const passenger: Strip = sails
    ? {
        kind: 'sprite',
        source: 'boat',
        clip: 'passenger',
        at: 2100,
        duration: 6250,
        zoom: 145,
        endZoom: 233,
        x: 549,
        y: 182,
        toX: 323,
        toY: 258,
        ease: 'out',
        fadeIn: 200,
        cue: 'sail',
        sound: 'magic',
      }
    : {
        kind: 'sprite',
        source: 'pocket',
        clip: lost ? 'dim' : 'ready',
        at: 2100,
        duration: 6250,
        x: 373,
        y: 188,
        toX: 378,
        toY: 240,
        zoom: 154,
        endZoom: 237,
        ease: 'out',
        fadeIn: 210,
        cue: 'seat',
        sound: lost ? 'step' : 'magic',
      }
  return {
    background: ink,
    tracks: [
      view('evening', 'night', 216),
      view('ripples', 'idle', 300),
      burst(189, 131, 'gold', 2240, 236),
      burst(575, 107, 'tide', 2920, 202),
      burst(384, 123, 'gold', 4870, 307),
      burst(93, 138, 'tide', 5590, 155),
      burst(677, 143, 'gold', 5790, 165),
      mark(2660, 'west'),
      mark(3340, 'east'),
      mark(5290, 'sky'),
      { ...view('wharves', 'idle', 113), alpha: 82 },
      ...(sails
        ? []
        : [
            {
              kind: 'sprite',
              source: 'steps',
              clip: 'seat',
              x: 378,
              y: 286,
              at: 1780,
              zoom: 290,
              duration: 6570,
              fadeIn: 480,
            } as Strip,
          ]),
      {
        kind: 'sprite',
        source: 'whale',
        clip: lost ? 'alone' : 'idle',
        zoom: 262,
        endZoom: 87,
        angle: 0,
        endAngle: sails ? 14 : -14,
        at: 0,
        duration: 2410,
        x: 397,
        y: 147,
        toX: sails ? 549 : 373,
        toY: 185,
        ease: 'in',
        fadeOut: 360,
        cue: 'lower',
        sound: 'railway',
      },
      passenger,
      { ...view('reed', 'idle.up', 314), x: 217, toX: 240, zoom: 255 },
      { ...view('kit', 'idle.up', 312), x: 543, toX: 520, zoom: 255 },
      { kind: 'plate', color: ink, at: 0, duration, h: 59, y: 0 },
      { kind: 'plate', color: ink, at: 0, duration, h: 178, y: 432 },
      {
        kind: 'caption',
        at: 410,
        duration: 2550,
        y: 377,
        size: 22,
        width: 718,
        fadeIn: 180,
        fadeOut: 240,
        color: '#fcf5dc',
        text: lost
          ? t('今晚，戏台上没有灯。', 'Tonight the stage is dark.', '今夜、舞台に明かりはない。')
          : t(
              '灯架上，少了一盏灯。',
              'One light is missing from the rigging.',
              '櫓の灯りが一つ、消えた。',
            ),
      },
      {
        kind: 'caption',
        at: 3600,
        duration: 3530,
        y: 377,
        width: 710,
        size: 22,
        fadeIn: 210,
        fadeOut: 260,
        color: lost ? '#d2dff9' : '#ffde8d',
        text: lost
          ? t(
              '五朵。我们替它数了。',
              'Five bursts. We counted for it.',
              '五つ。代わりに、数えておいた。',
            )
          : sails
            ? t(
                '「下一朵，能不能开在海里？」',
                '“Can we put the next one in the sea?”',
                '「次の一つ、海に咲かせてくれる？」',
              )
            : t(
                '「原来，大家都会一起抬头啊。」',
                '“Oh. Everyone looks up together.”',
                '「みんな、一緒に上を向くんだね。」',
              ),
      },
      { kind: 'plate', color: ink, at: 0, duration: 430, fadeOut: 430 },
      { kind: 'plate', color: ink, at: 7570, duration: 3050, fadeIn: 755 },
      {
        kind: 'caption',
        text: label.title,
        y: 190,
        at: 8270,
        duration: 2410,
        size: 39,
        fadeIn: 310,
        fadeOut: 300,
        color: '#fff3bc',
        cue: 'house',
        sound: 'bellHigh',
      },
      {
        kind: 'caption',
        text: ending[route],
        y: 253,
        at: 8620,
        duration: 2030,
        size: 21,
        fadeIn: 330,
        fadeOut: 270,
        color: '#92ffe4',
      },
    ],
  }
}
