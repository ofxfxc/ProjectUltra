/** @file 电影里的电影。所有分镜都只使用剧场的字幕、色块、图集与提示音轨。 */
import type { Reel, Strip } from '../project/reel.ts'
import type { Translation } from '../project/schema.ts'
import { t } from './film-lines.ts'

const ink = '#080712'
const black = (at: number, duration: number): Strip => ({ kind: 'plate', at, duration, color: ink })
function card(text: Translation, at: number, duration: number, y: number, size = 24): Strip {
  return {
    kind: 'caption',
    text,
    at,
    duration,
    y,
    size,
    width: 698,
    fadeIn: 190,
    fadeOut: 210,
    color: '#fff0ce',
  }
}
function frame(at: number, duration: number): Strip[] {
  return [0, 432].map((y) => ({ kind: 'plate', y, at, duration, color: ink, h: 100 }))
}
export function opening(): Reel {
  return {
    background: ink,
    tracks: [
      {
        kind: 'sprite',
        source: 'silver',
        clip: 'idle',
        at: 0,
        duration: 1040,
        zoom: 390,
        endZoom: 455,
        fadeIn: 60,
        sound: 'projector',
        cue: 'leader',
      },
      { kind: 'plate', at: 940, duration: 210, color: '#ffe4b8', fadeIn: 90, fadeOut: 120 },
      {
        kind: 'plate',
        at: 1270,
        duration: 2370,
        color: '#ffd376',
        w: 38,
        h: 2,
        y: 233,
        zoom: 30,
        endZoom: 610,
        ease: 'out',
        fadeOut: 270,
      },
      {
        ...card(t('散场以后', 'One More Frame', 'エンドロールのあとで'), 1170, 2520, 184, 48),
        sound: 'bellLow',
        cue: 'title',
      },
      card(
        t('星星电影院    最后一场', 'THE ASTER    LAST SHOW', '星座キネマ    最終上映'),
        1510,
        2070,
        273,
        20,
      ),
    ],
  }
}
export function firstPrint(): Reel {
  return {
    background: ink,
    tracks: [
      {
        kind: 'sprite',
        source: 'departure',
        clip: 'idle',
        at: 0,
        duration: 3760,
        zoom: 330,
        endZoom: 430,
        ease: 'smooth',
        fadeIn: 230,
        fadeOut: 75,
        sound: 'projector',
        cue: 'film',
      },
      ...frame(0, 3810),
      card(
        t(
          '这段片子，妈妈每年都要看一次。',
          'Mum watched this once a year.',
          '母は毎年、一度だけこの映像を見た。',
        ),
        560,
        2890,
        394,
        22,
      ),
      { kind: 'plate', at: 3370, duration: 240, alpha: 48, color: '#fff9dc', w: 2, x: 580, toX: 571 },
      {
        kind: 'plate',
        at: 3730,
        duration: 460,
        fadeIn: 20,
        fadeOut: 430,
        color: '#fffcd6',
        sound: 'filmBreak',
        cue: 'break',
      },
      { ...black(4200, 1060), alpha: 95 },
      card(t('片尾断了。', 'The end tore off.', '最後が切れている。'), 4130, 1110, 216),
    ],
  }
}

/** @brief 近处的座位把母亲留在正中，靠窗的座位能看见另一扇窗。相机的影子与底片使用同一倍率。 */
export function print(recovered: boolean, window: boolean): Reel {
  const picture: Strip = {
    kind: 'sprite',
    source: 'departure',
    clip: 'idle',
    at: 0,
    duration: 7370,
    zoom: 300,
    endZoom: window ? 470 : 406,
    toX: window ? 184 : 393,
    y: 216,
    ease: 'smooth',
    fadeIn: 620,
    sound: 'railway',
    cue: 'station',
  }
  const tracks: Strip[] = [picture, ...frame(0, 8210)]
  if (recovered) {
    tracks.push(
      card(
        t(
          '“别拍了。火车要开啦。”',
          '“Put that down. We’re leaving.”',
          '「撮るのはもういいよ。発車するよ」',
        ),
        1140,
        2370,
        405,
        24,
      ),
    )
    tracks.push(
      card(
        t(
          '“把它搁在窗台上，你也进来呀。”',
          '“Set it on the sill. Come be in the picture.”',
          '「窓に置いて、あなたも写ってよ」',
        ),
        3610,
        2950,
        405,
        24,
      ),
    )
  } else {
    tracks.push(
      card(t('她的嘴唇动了两下。', 'Her lips move twice.', '唇が二度、動いた。'), 1270, 2050, 405, 24),
    )
  }
  if (window) {
    // 胶片原图 256 × 144，倒影中心在 (216, 58)。窗框与人共用插值曲线。
    tracks.splice(1, 0, {
      ...picture,
      source: 'reflection',
      x: 648,
      y: 174,
      toX: 598,
      toY: 150,
      clip: 'idle',
      fadeIn: 2920,
      sound: undefined,
      cue: undefined,
    })
  }
  tracks.push({ kind: 'plate', at: 6970, duration: 700, color: ink, fadeIn: 390 })
  if (recovered) {
    tracks.push(
      { kind: 'cue', cue: 'click', sound: 'shutter', at: 7020, duration: 120 },
      { kind: 'cue', cue: 'laughter', sound: 'chuckle', at: 7340, duration: 120 },
    )
    tracks.push(
      card(
        t('（快门响了。有人在笑。）', '(A click. Someone laughs.)', '（シャッターの音。笑い声。）'),
        7360,
        1660,
        216,
        23,
      ),
    )
  } else tracks.push({ ...black(7300, 1120), cue: 'silence' })
  return { background: ink, tracks }
}
export function burned(): Reel {
  return {
    background: ink,
    tracks: [
      {
        kind: 'sprite',
        source: 'departure',
        clip: 'still',
        at: 0,
        duration: 1950,
        zoom: 336,
        fadeIn: 90,
        cue: 'jam',
        sound: 'step',
      },
      {
        kind: 'plate',
        color: '#fff1c9',
        at: 1030,
        duration: 2360,
        w: 64,
        h: 64,
        zoom: 1,
        endZoom: 1600,
        angle: 12,
        endAngle: 40,
        ease: 'in',
        fadeOut: 710,
      },
      {
        kind: 'plate',
        color: '#ff9841',
        at: 1610,
        duration: 720,
        alpha: 71,
        fadeIn: 320,
        fadeOut: 400,
        sound: 'filmBreak',
        cue: 'burn',
      },
      { ...black(2300, 1800), fadeIn: 400 },
      card(t('这一格放了太久。', 'One frame held too long.', '一コマが、長すぎた。'), 2720, 1590, 216),
    ],
  }
}
export function endCard(privateShow: boolean): Reel {
  return {
    background: ink,
    tracks: [
      {
        kind: 'sprite',
        source: privateShow ? 'audience' : 'facade',
        clip: 'idle',
        at: 0,
        duration: 4300,
        zoom: 210,
        endZoom: 200,
        y: 202,
        fadeIn: 540,
        fadeOut: 1040,
        cue: 'lights',
        sound: privateShow ? 'bellLow' : 'bellHigh',
      },
      card(
        privateShow
          ? t('本场观众    两位', 'ADMISSION    TWO', '入場者    二名')
          : t('本场观众    整条街', 'ADMISSION    THE WHOLE STREET', '入場者    通りのみんな'),
        520,
        2620,
        365,
        23,
      ),
      card(t('散场', 'THE END', '終映'), 4250, 1740, 216, 35),
    ],
  }
}
