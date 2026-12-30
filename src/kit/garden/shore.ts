/** @file 月池的水岸、树篱与错层石墙。edges 只描述露出的边，不依赖碰撞设置。 */
import { type Pixel, random } from '../art/pixel.ts'

export function shore(p: Pixel, seed: number, edges: number, deep: boolean, frame: number) {
  const r = random(3041 + seed * 8360)
  const c = deep
    ? ['#060b21', '#091531', '#0e1e40', '#162e53', '#25497a', '#68a1c7']
    : ['#0a1833', '#102d50', '#15385c', '#1e5072', '#4494aa', '#7dc7c7']
  p.rect(0, 0, 12, 12, c[1])
  for (let i = 0; i < (deep ? 2 : 3); i++) {
    const w = 2 + Math.floor(r() * 6),
      x = Math.floor((15 - w) * r() - 1)
    p.rect(x, Math.floor(r() * 12), w, 1, i === 1 ? c[0] : c[2])
  }
  const lap = Math.round(Math.sin(((frame + seed) * Math.PI) / 4))
  if (seed % 3 !== 0) p.rect(r() * 6 + lap, r() * 7 + 2, 3 + lap, 1, c[3])
  if (seed === 2) {
    const x = 5 + lap,
      y = 5
    p.rect(x, y, 2 + lap, 1, c[4])
    if (frame === 2 || frame === 3) p.star(x, y, 1, c[5])
  }
  if (edges & 1) {
    p.rect(0, 0, 12, 5, '#09132c')
    p.rect(0, 1, 12, 2, '#121f3b')
    p.rect(0, 4, 12, 1, c[2])
    p.rect(2 + lap, 5, 3 + (seed % 4), 1, c[4])
    p.rect(0, 0, 12, 1, '#06091e')
    p.rect(1 + seed, 2, 1, 2, '#0c142b')
  }
  if (edges & 8) {
    p.rect(0, 0, 2, 12, c[0])
    p.rect(2, 4 + lap, 1, 4, c[3])
  }
  if (edges & 2) {
    p.rect(10, 0, 2, 12, c[0])
    p.rect(9, 3 - lap, 1, 3, c[3])
  }
  if (edges & 4) {
    p.rect(0, 10, 12, 2, c[0])
    p.rect(0, 9, 12, 1, c[3])
    p.rect(3 + lap, 9, 4, 1, c[4])
    p.rect(0, 11, 12, 1, '#081223')
  }
}

const leaf = ['#0c2033', '#10333d', '#10494a', '#1b625a', '#247b67', '#399774', '#69ba8b']
export function garden(p: Pixel, seed: number, edges: number, flowers: boolean, high: boolean) {
  const r = random(2748 + seed * 1541)
  p.rect(0, 0, 12, 12, leaf[high ? 2 : 3])
  for (let i = 0; i < (high ? 18 : 14); i++) {
    const x = Math.floor(r() * 12),
      y = Math.floor(r() * 12)
    if (high) {
      p.rect(x, y, 4, 2, leaf[1])
      p.rect(x - 1, y - 1, 4, 2, leaf[2])
      p.rect(x, y - 1, 2, 1, leaf[3 + (i % 2)])
      if (r() > 0.6) p.rect(x, y - 2, 1, 1, leaf[5])
    } else {
      p.rect(x, y, i % 3 === 0 ? 2 : 1, 1, leaf[r() > 0.5 ? 2 : 4])
      if (i % 5 === 0) p.rect(x + 1, y - 1, 1, 1, leaf[5])
    }
  }
  if (edges & 4) {
    const h = high ? 5 : 1
    p.rect(0, 12 - h, 12, h, leaf[0])
    for (let x = 0; x < 12; x += 2) {
      const y = 11 - h + r() * 2
      p.rect(x, y, 2, 1 + Math.floor(r() * h), leaf[1])
      p.rect(x, y - 1, 2, 2, leaf[2])
      p.rect(x, y - 1, 1, 1, leaf[4])
    }
  }
  if (edges & 1) {
    for (let x = 0; x < 12; x += 2) {
      const y = r() * 2
      p.rect(x, 0, 2, y, leaf[2])
      p.rect(x, y, 2, 1, leaf[5])
      p.rect(x + 1, y, 1, 1, leaf[6])
    }
  }
  for (const x of [0, 11])
    if (edges & (x === 0 ? 8 : 2))
      for (let y = 0; y < 12; y += 2) p.rect(x, y, 1, 2, leaf[Math.floor(r() * 3)])
  if (flowers) {
    for (let i = 0; i < 2; i++) {
      const x = i * 5 + 2 + r() * 2,
        y = ((i + seed) % 2) * 4 + 3 + r()
      p.rect(x - 1, y + 1, 3, 2, leaf[1])
      p.rect(x - 1, y, 3, 1, '#eb8fc2')
      p.rect(x, y - 1, 1, 3, '#ffb7db')
      p.rect(x, y, 1, 1, '#ffeda3')
    }
  }
}

export function wall(p: Pixel, seed: number, edges: number) {
  const r = random(482 + seed * 7139)
  const ink = '#0a132d'
  p.rect(0, 0, 12, 12, '#23385e')
  for (let i = 0; i < 4; i++) {
    const y = i * 3,
      x = i % 2 ? 6 : 0
    p.rect(0, y, 12, 1, '#172346')
    p.rect(x, y, 1, 3, '#172346')
    p.rect(x + 1, y + 1, r() * 3 + 1, 1, '#344b75')
  }
  if (edges & 4) {
    p.rect(0, 4, 12, 8, ink)
    for (let i = 0; i < 3; i++) {
      const x = i * 4
      p.rect(x, 5, 3, 5, '#192749')
      p.rect(x, 5, 1, 5, '#2a395b')
      p.rect(x, 5, 4, 1, '#101b3c')
    }
    p.rect(0, 3, 12, 1, '#5a76a5')
    p.rect(0, 4, 12, 1, '#263452')
    p.rect(0, 10, 12, 1, '#26355b')
  }
  if (edges & 1) {
    p.rect(0, 0, 12, 2, '#4a679a')
    p.rect(0, 0, 12, 1, '#84a1c0')
    p.rect(0, 0, 1, 1, '#3e587b')
    p.rect(1, 1, 2, 1, '#667f9e')
  }
  if (edges & 8) p.rect(0, 0, 1, 12, ink)
  if (edges & 2) p.rect(11, 0, 1, 12, ink)
}
