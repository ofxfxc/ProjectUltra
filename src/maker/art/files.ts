/** @file 单次读入一份画册、角色包、PNG，或一对 PNG 与 Aseprite 标签。文件名仅作显示。 */
import {
  createSpriteAsset,
  decodePng,
  importAseprite,
  readArtBook,
  readSpriteAsset,
  spriteLimits,
  type SpriteAsset,
  type ArtBook,
} from '../../author/index.ts'
import { pngLimit } from '../../author/png/chunks.ts'
import { spriteGrid } from '../../engine/index.ts'

export type Imported = { book: ArtBook } | { asset: SpriteAsset; name: string; grid: boolean }

function name(file: File) {
  return (
    file.name
      .replace(/(?:\.sprite)?\.(?:json|png)$/i, '')
      .replace(/[\x00-\x1f]/g, '')
      .slice(0, 64)
      .trim() || 'Art'
  )
}
async function metadata(file: File) {
  if (file.size > 4 * 1024 * 1024) throw Error('art.size')
  return JSON.parse(await file.text()) as unknown
}

/** @brief 不访问标签元数据中的任何路径。校验声明的原图尺寸，防止误选另一张图。 */
export async function readArtwork(input: ArrayLike<File>): Promise<Imported> {
  const files = Array.from(input)
  const pic = files.find((file) => /\.png$/i.test(file.name))
  const json = files.find((file) => /\.json$/i.test(file.name))
  if (!files.length || files.length !== Number(!!pic) + Number(!!json)) throw Error('art.files')
  if (!pic) {
    const data = await metadata(json!)
    if (data && typeof data === 'object' && 'format' in data && data.format === 'ultra.art/1')
      return { book: readArtBook(data) }
    if (data && typeof data === 'object' && 'frames' in data) throw Error('art.pair')
    return { asset: readSpriteAsset(data), name: name(json!), grid: false }
  }
  if (pic.size > pngLimit) throw Error('png.size')
  const image = await decodePng(new Uint8Array(await pic.arrayBuffer()))
  const { width: w, height: h } = image
  if (!json)
    return {
      name: name(pic),
      grid: true,
      asset: createSpriteAsset(image, { idle: spriteGrid({ w, h, columns: 1 }, [0]) }),
    }
  const data = await metadata(json)
  const size = (data as { meta?: { size?: { w: number; h: number } } } | null)?.meta?.size
  if (size && (size.w !== w || size.h !== h)) throw Error('art.mismatch')
  const clips = importAseprite(data, {}, spriteLimits)
  return { asset: createSpriteAsset(image, clips), name: name(pic), grid: false }
}
