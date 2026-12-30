/** @file 可供美术协作的单角色包。PNG 与标签便于在其他工具检查，sprite.json 保存完整动画与署名。 */
import { strToU8, zipSync } from 'fflate'
import { encodePng, readSpriteAsset, spritePixels, type SpriteAsset } from '../../author/index.ts'

/** @brief 生成与 Aseprite JSON Array 相同结构的单页标签。每次引用可有自己的时长，位置仍共享原像素。 */
export function frameTags(asset: SpriteAsset, image: string) {
  const { width: w, height: h, clips } = readSpriteAsset(asset)
  const frames = [],
    frameTags = []
  for (const [name, clip] of Object.entries(clips)) {
    const from = frames.length
    for (const { value, duration } of clip.frames) {
      const { trim, ...frame } = value
      frames.push({
        filename: String(frames.length).padStart(4, '0'),
        frame,
        rotated: false,
        trimmed: !!trim,
        ...(trim
          ? {
              spriteSourceSize: { x: trim.x, y: trim.y, w: frame.w, h: frame.h },
              sourceSize: { w: trim.w, h: trim.h },
            }
          : {}),
        duration: Math.max(1, Math.round(duration * 1000)),
      })
    }
    frameTags.push({
      name,
      from,
      to: frames.length - 1,
      direction: clip.pingPong ? 'pingpong' : 'forward',
      repeat: String(clip.repeat === 'loop' ? 0 : (clip.repeat ?? 1)),
    })
  }
  return { frames, meta: { app: 'ProjectUltra', format: 'RGBA8888', size: { w, h }, image, frameTags } }
}

const readme = `在创作页打开「角色与图集」，选择对象后导入 .sprite.json。修改图像后，请同时选中 PNG 和同名的 .json。不要把两份 JSON 一起导入。
.sprite.json 保留原始时长、事件点、衔接与署名。配图用的标签 JSON 以毫秒计时，不含这些扩展信息。

Open Characters & sprites, select a role and import .sprite.json. After editing the artwork, select PNG and the matching .json together. Use only one JSON file at a time.
.sprite.json preserves exact timing, cues, transitions and credit. The PNG sidecar rounds to milliseconds and omits engine extensions.

「キャラと画像」で対象を選び、.sprite.json を読み込みます。画像を描き替えたら PNG と同名の .json を一緒に選んでください。JSON はどちらか一方だけ選びます。
.sprite.json は正確な時間、合図、遷移、作者情報を保持します。PNG 用の JSON はミリ秒単位で、独自の拡張情報を含みません。
`

/** @brief 压缩包内部只使用固定、安全的文件名，不采纳素材中的路径。 */
export async function spriteArchive(input: SpriteAsset, base: 'Sprite' | 'Iris' = 'Sprite') {
  const asset = readSpriteAsset(input)
  if (base !== 'Iris' && base !== 'Sprite') throw Error('art.name')
  const image = base + '.png'
  const json = (v: unknown) => strToU8(JSON.stringify(v) + '\n')
  return zipSync(
    {
      [image]: await encodePng(spritePixels(asset)),
      [base + '.json']: json(frameTags(asset, image)),
      [base + '.sprite.json']: json(asset),
      'README.txt': strToU8(readme + '\n' + (asset.credit ?? '') + '\n'),
    },
    { level: 6, mtime: new Date(2000, 0, 1) },
  )
}
