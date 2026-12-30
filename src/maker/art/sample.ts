/** @file 创作页与范例共用同一张原始图集。离线页首次使用才解压，命令行直接生成。 */
import { inflateSync, strFromU8 } from 'fflate'
import { readSpriteAsset, type SpriteAsset } from '../../author/index.ts'
import { iris } from './iris/index.ts'

declare const __IRIS__: string
let courier: SpriteAsset | undefined
/** @brief 获取未修改的信使。署名和动画变化使用 reviseSprite 返回新版本。 */
export function sample() {
  if (typeof __IRIS__ !== 'string') return iris()
  if (!courier) {
    const compressed = Uint8Array.from(atob(__IRIS__), (c) => c.charCodeAt(0))
    courier = readSpriteAsset(JSON.parse(strFromU8(inflateSync(compressed))))
  }
  return courier
}
