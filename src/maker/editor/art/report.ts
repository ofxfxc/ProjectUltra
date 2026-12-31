/** @file 原画导入和图集校验错误共用文案。 */
import type { Label } from '../labels.ts'

export function report(e: unknown): Label {
  const name = e instanceof Error ? e.message : ''
  switch (name) {
    case 'art.grid':
    case 'art.order':
    case 'art.fps':
    case 'art.pair':
    case 'art.mismatch':
    case 'art.files':
    case 'art.tag':
    case 'art.routeLimit':
    case 'art.duration':
    case 'art.repeat':
    case 'art.backdrop':
    case 'art.shot':
    case 'art.reel':
    case 'art.clip':
      return ('art.err.' + name.slice(4)) as Label
    case 'png.animated':
    case 'png.depth':
      return 'art.err.depth'
    case 'sprite.name':
      return 'art.err.tag'
    case 'art.size':
    case 'art.area':
    case 'art.bindings':
    case 'art.sources':
    case 'sprite.pixels':
      return 'art.err.size'
  }
  return name.startsWith('png.') ? 'art.err.image' : 'art.error'
}
