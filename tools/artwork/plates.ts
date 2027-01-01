/** @file 商店图片的输出规格。每张都按自己的画幅构图，截图和视频另由实机路线提供。 */
export type Edition = { locale: string; suffix: string }
export type Surface = 'store' | 'library' | 'icons' | 'itch'
export type Medium = 'opaque' | 'transparent' | 'cutout' | 'jpeg'
function size(
  surface: Surface,
  width: number,
  height: number,
  translated = true,
  medium: Medium = 'opaque',
) {
  return { surface, width, height, translated, medium }
}

export const plates = {
  header: size('store', 920, 430),
  small: size('store', 462, 174),
  main: size('store', 1232, 706),
  vertical: size('store', 748, 896),
  background: size('store', 1438, 810, false),
  capsule: size('library', 600, 900),
  banner: size('library', 920, 430),
  hero: size('library', 3840, 1240, false),
  logo: size('library', 1280, 720, true, 'transparent'),
  shortcut: size('icons', 256, 256, false, 'cutout'),
  app: size('icons', 184, 184, false, 'jpeg'),
  cover: size('itch', 630, 500),
}
export type Plate = keyof typeof plates
/** @brief 无文字的公共图片不带 locale。ctx 是本图独享的原尺寸透明画布。 */
export type Request = {
  id: Plate
  surface: Surface
  width: number
  height: number
  locale?: string
  ctx: CanvasRenderingContext2D
}
/** @brief 供作品自行编写的浏览器绘制模块使用。绘制前可在 prepare 注册字体或创建画笔。 */
export interface Artwork {
  languages: Edition[]
  prepare?(): void | Promise<void>
  draw(request: Request): void | Promise<void>
}

export type Job = (typeof plates)[Plate] & { id: Plate; locale?: string; file: string }
const names = Object.keys(plates) as Plate[]

/** @brief 只用检查过的短标记命名文件，拒绝重复或会被文件系统折叠的语言后缀。 */
export function jobs(input: unknown, only: string[] = names): Job[] {
  if (!Array.isArray(input) || !input.length || input.length > 48) throw Error('需要 1 至 48 种语言')
  const locales = new Set<string>()
  const suffixes = new Set<string>()
  for (const entry of input) {
    const locale = entry?.locale,
      suffix = entry?.suffix
    if (
      typeof locale !== 'string' ||
      locale.length > 48 ||
      !/^[a-z]{2,8}(?:-[a-z0-9]{1,8})*$/i.test(locale) ||
      typeof suffix !== 'string' ||
      !/^[a-z][a-z0-9_-]{0,31}$/.test(suffix)
    )
      throw Error('语言标签或文件后缀无效')
    if (locales.has(locale.toLowerCase()) || suffixes.has(suffix)) throw Error('语言标签或文件后缀重复')
    locales.add(locale.toLowerCase())
    suffixes.add(suffix)
  }
  if (!only.length || !only.every((id) => names.includes(id as Plate)))
    throw Error('未知画幅，可用 ' + names.join('、'))
  const list: Job[] = []
  for (const id of names.filter((id) => only.includes(id))) {
    const shape = plates[id]
    const base = shape.surface + '/' + id
    if (!shape.translated) {
      list.push({ id, ...shape, file: base + (shape.medium === 'jpeg' ? '.jpg' : '.png') })
    } else
      for (const { locale, suffix } of input)
        list.push({ id, ...shape, locale, file: base + '_' + suffix + '.png' })
  }
  return list
}
