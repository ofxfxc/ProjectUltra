/** @file 双人剧场美术包。整本画册保留分配关系，每一份图集也可独立交接。 */
import { readFile } from 'node:fs/promises'
import { zipSync, unzipSync, strToU8 } from 'fflate'
import { readArtBook } from '../../src/author/index.ts'
import { theatreArt } from '../../src/maker/examples/duet-art.ts'
import { spriteArchive } from '../../src/maker/art/package.ts'

const instructions = `请把掌声分成两份
打开一幕剧场里的同名范例。角色与图集 → 导入图集 → Theatre.art.json 会替换整本画册，包括动作、事件连线与分配。请先另存已有作品。只想使用一个角色，选择对象后导入对应目录下的 Sprite.sprite.json。
day 昼先生   night 弦小姐   hall 舞台   chair 座位   box 检票匣

Applause for Two
Open the example in Pocket Stage. Characters & sprites → Import → Theatre.art.json replaces the entire collection including roles and event bindings. Save your work first. To use one sprite, select a role and import its Sprite.sprite.json.
day Mr. Day   night Miss Moon   hall Stage   chair Seats   box Ticket machine

ふたりぶんの拍手
同名の作例を開きます。キャラと画像で Theatre.art.json を読み込むと割り当てや合図も含め画集全体が置き換わります。先に作品を保存してください。1 点だけ使うには、対象を選び、それぞれのフォルダーから Sprite.sprite.json を読み込んでください。
day 昼の人形   night 夜の人形   hall 舞台   chair 椅子   box もぎり機

MIT · ProjectUltra contributors · See LICENSE
`
/** @brief 与创作页导出同格式。固定画册和单张图的来源，避免维护两套动画定义。 */
export async function theatreArchive() {
  const book = readArtBook(theatreArt('zh-CN'))
  const entries = Object.create(null)
  entries['README.txt'] = strToU8(instructions)
  entries['LICENSE'] = await readFile('LICENSE')
  entries['Theatre.art.json'] = strToU8(JSON.stringify(book) + '\n')
  for (const row of book.sources) {
    for (const [name, data] of Object.entries(unzipSync(await spriteArchive(row.asset))))
      entries[row.id + '/' + name] = data
  }
  return zipSync(entries, { level: 6, mtime: new Date(2000, 0, 1) })
}
