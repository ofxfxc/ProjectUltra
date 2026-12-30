/** @file 《请把掌声分成两份》剧团的木偶。只在创建示例时绘制一次，发行后使用普通图集。 */
import { spriteGrid, type Clip, type SpriteFrame } from '../../../engine/index.ts'
import { createSpriteAsset, type SpriteAsset } from '../../../author/index.ts'
import { Stamp } from '../stamp.ts'
import { body, arm } from './costume.ts'
import { mask } from './masks.ts'
import { Pixel, white, lemon, blush, lunar, glacier, sun } from './palette.ts'
import { acts, pose, type Act, type Puppet } from './score.ts'

function draw(p: Pixel, kind: Puppet, act: Act, i: number) {
  const s = pose(kind, act, i)
  const [x, y] = s.head
  const day = kind === 'day'
  const glow = day ? lemon : lunar
  body(p, s, kind)
  arm(p, s, kind, 1)
  arm(p, s, kind, -1)
  mask(p, s, kind)
  if (s.flash || act === 'smile' || act === 'ready') {
    p.star(x + 22, y - 8 + i, 2 + (i % 2), glow)
    p.star(21 - i, 54 - (i % 4) * 3, 1, white)
    if (i >= 3) p.star(63, 46 - i, 2, day ? sun : blush)
  }
  if (act === 'hurt' && i < 3) {
    p.star(18 - i, 22 - i, 4 - i, white)
    p.star(12 - i, 25, 2, glow)
  }
  if (act === 'startle' && i < 6) {
    p.line(20, 14 - i, 20, 19 - i, white)
    p.rect(19, 14 - i, 2, 4, glow)
    p.rect(19, 21 - i, 2, 2, white)
  }
  if (act === 'freeze') {
    p.star(24, 48, 4, glacier)
    p.star(52, 51, 3, lunar)
    p.star(55, 24, 2, glacier)
  }
}

const size = 76
const order = [0, 1, 2, 3, 4, 5, 6, 7]
function actions() {
  const out: Record<string, Clip<SpriteFrame>> = Object.create(null)
  function add(
    name: string,
    act: Act,
    hz: number,
    keys = order,
    repeat = false,
    cue?: [number, string],
  ) {
    const row = acts.indexOf(act)
    const base = spriteGrid(
      { columns: 8, w: size, h: size },
      keys.map((i) => row * 8 + i),
      hz,
    )
    const frames = base.frames.map((v, i) => (cue && cue[0] === i ? { ...v, cue: cue[1] } : v))
    out[name] = { frames, repeat: repeat ? 'loop' : 1 }
  }
  add('idle', 'idle', 6, order, true)
  add('talk', 'talk', 11, order, true)
  add('speak', 'talk', 6, [0, 3, 7, 3], true)
  add('cast', 'cast', 15)
  add('cast.prepare', 'cast', 12, [0, 1, 2, 3])
  add('cast.hold', 'cast', 8, [3])
  add('cast.release', 'cast', 12, [4, 5])
  add('cast.recover', 'cast', 10, [6, 7])
  add('volley', 'cast', 17, [2, 3, 4, 5, 6, 7])
  add('ready', 'ready', 7, order, true)
  add('hurt', 'hurt', 17)
  add('defeated', 'hurt', 8, [0, 1, 2, 3])
  add('tired', 'alone', 5, order, true)
  add('alone', 'alone', 5, order, true)
  add('alone.talk', 'startle', 7, [4, 5, 6, 7], true)
  add('alone.speak', 'alone', 7, [1, 2, 3, 4], true)
  add('bow', 'bow', 10, order, false, [3, 'bend'])
  add('smile', 'smile', 9, order, false, [2, 'glint'])
  add('wait', 'ready', 6, [0, 1, 2, 3, 6, 7], true)
  add('startle', 'startle', 9, order, false, [1, 'snap'])
  add('reach', 'reach', 12, order, false, [3, 'hand'])
  add('spared', 'exit', 12)
  add('pacified', 'alone', 6)
  add('frozen', 'freeze', 5, [0])
  return out
}
const cache = new Map<Puppet, SpriteAsset>()
/** @brief 同一张图可供舞台木偶、说话头像和战斗演员共享。 */
export function puppet(kind: Puppet) {
  const saved = cache.get(kind)
  if (saved) return saved
  const width = size * 8,
    height = size * acts.length
  const raster = { width, height, data: new Uint8Array(width * height * 4) }
  const p = new Pixel(new Stamp(size))
  for (const [row, act] of acts.entries())
    for (let i = 0; i < 8; i++) {
      draw(p, kind, act, i)
      p.c.print(raster, i * size, row * size, true)
    }
  const sheet = createSpriteAsset(raster, actions(), 'Applause for Two · ProjectUltra / MIT')
  cache.set(kind, sheet)
  return sheet
}
