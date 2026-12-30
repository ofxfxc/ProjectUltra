/** @file 原画包。整本画册保留分配关系，每一份图集也可独立交接。 */
import { readFile } from 'node:fs/promises'
import { zipSync, unzipSync, strToU8 } from 'fflate'
import { readArtBook } from '../../src/author/index.ts'
import { holidayArt } from '../../src/maker/examples/holiday-art.ts'
import { filmArt } from '../../src/maker/examples/film-art.ts'
import { depthArt } from '../../src/maker/examples/depth-art.ts'
import { theatreArt } from '../../src/maker/examples/duet-art.ts'
import { spriteArchive } from '../../src/maker/art/package.ts'

const roofNotes = `影子放假那天
请先另存自己的剧本。打开同名范例，在「原画」中导入 Rooftop.art.json 可以替换全套图集和分配。要借用一张图，在对应角色或物件处导入子目录里的 Sprite.sprite.json。
tang、mica 是地图角色，umbrella、scarf 是战斗动作。风向鱼和打卡钟各有独立的出招、受击和同伴反应。天光、云、远楼、近楼和缆车分开滚动。结尾车厢的透明窗在 tram 中。

A Day Off
Save a copy first. Import Rooftop.art.json under Art to replace all sprites and assignments in this story. To use a single actor, import Sprite.sprite.json from its folder.
Use tang and mica for walking, umbrella and scarf for combat. Windfin and Punchclock react to each other. Sky, clouds, city, rooftops and cable cars move on separate layers. The tram has transparent windows.

影の休日
先に台本を保存してください。作例の「原画」で Rooftop.art.json を開くと、画像と割り当てがすべて置き換わります。単体の画像なら、対象を選んで各フォルダーの Sprite.sprite.json を開きます。
歩行は tang と mica、戦闘は umbrella と scarf です。敵のふたりは相方に反応します。空、雲、遠景、ビル、ゴンドラは別レイヤーです。最後のゴンドラ（tram）の窓は透けています。

MIT · ProjectUltra contributors · See LICENSE
`

const filmNotes = `散场以后
先另存自己的剧本。在「一幕剧场」的同名副本中选择「原画」，导入 Cinema.art.json 可替换整套绑定。单个图集在各自目录的 Sprite.sprite.json 中。
facade、audience、booth、silver 是四个房间的远景。pavement、carpet 是地面，departure 和 reflection 在分镜里叠放。名字以 Face 结尾的是独立的表情和说话口型。

One More Frame
Save your draft first. Open the example in Pocket Stage, then import Cinema.art.json in Art to replace its collection and bindings. Each folder includes a standalone Sprite.sprite.json.
The four backgrounds are facade, audience, booth and silver. Layer pavement or carpet underneath the actors. The film overlays reflection on departure. Portraits ending in Face include separate poses for speaking.

エンドロールのあとで
先に自作の台本を保存してください。同名の作例を開き「原画」で Cinema.art.json を読み込むと、画集と割り当てをまとめて置き換えます。単体なら各フォルダーの Sprite.sprite.json を使います。
背景は facade、audience、booth、silver、床は pavement と carpet です。絵コンテでは departure に reflection を重ねます。末尾が Face の画像には表情と口パクがあります。
`
const weatherNotes = `海底气象台
打开同名范例，在「角色与图集」读入 Weather.art.json，替换整本画册、分配和动作事件。请先另存原作。单张图只需选中对象，再读入对应目录下的 Sprite.sprite.json。
station 夜间值班室   gallery 观测廊   balloons 放球台   laundry 旧晒衣场
phone 值班蟹   swift 纸雨燕   umbrella 小红伞   ocean 水压表   tea 保温桶   cup 热茶   cord 电话线和插头   fold 背面的雨   clip 孤单的衣夹

The Weather Below
Open the example in Pocket Stage and import Weather.art.json under Characters & sprites. Save a copy of your project first. This replaces the collection, assignments and animation hooks. For one sprite, select a role and import its Sprite.sprite.json.
station, gallery, balloons and laundry are room backgrounds. The phone, swift and umbrella have multiple poses. The other folders hold individual props.

海底気象台
同名の作例を開き、先に作品を保存してください。「キャラと画像」で Weather.art.json を読み込むと割り当てや合図を含む画集全体を置き換えます。単体なら対象を選び、各フォルダーの Sprite.sprite.json を読み込んでください。
station・gallery・balloons・laundry が背景、phone・swift・umbrella が動きのある役、残りは小道具です。

MIT · ProjectUltra contributors · See LICENSE
`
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
export const theatreArchive = () => artArchive('Theatre', theatreArt('zh-CN'), instructions)
export const rooftopArchive = () => artArchive('Rooftop', holidayArt('zh-CN'), roofNotes)
export const cinemaArchive = () => artArchive('Cinema', filmArt('zh-CN'), filmNotes)
export const weatherArchive = () => artArchive('Weather', depthArt('zh-CN'), weatherNotes)

export async function artArchive(name, data, notes, extra = {}) {
  const book = readArtBook(data)
  const entries = Object.create(null)
  entries['README.txt'] = strToU8(notes)
  entries['LICENSE'] = await readFile('LICENSE')
  entries[name + '.art.json'] = strToU8(JSON.stringify(book) + '\n')
  for (const row of book.sources) {
    for (const [name, data] of Object.entries(unzipSync(await spriteArchive(row.asset))))
      entries[row.id + '/' + name] = data
  }
  for (const [key, data] of Object.entries(extra)) {
    if (Object.hasOwn(entries, key)) throw new Error('Duplicate entry ' + key)
    entries[key] = data
  }
  return zipSync(entries, { level: 6, mtime: new Date(2000, 0, 1) })
}
