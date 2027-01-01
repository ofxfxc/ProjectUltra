/** @file 验证发行模板。自定义游戏可直接导入 project-ultra/author。 */
import { sep } from 'node:path'
import { words as ledgerWords } from '../src/maker/ledger/language.ts'
import { defaultOpening } from '../src/maker/project/opening.ts'
import { labels } from '../src/maker/editor/labels.ts'
import { acts, newPiece } from '../src/maker/project/pieces.ts'
import { shelf } from '../src/maker/examples/shelf.ts'
import { fresh } from '../src/maker/defaults.ts'
import { makeGame } from '../src/maker/project/game.ts'
import { languages as makerLanguages } from '../src/maker/project/draft.ts'
import { verifyLanguages } from './locale.mjs'
import imports from '../src/example/locales/imports.json' with { type: 'json' }
import { exampleMessages } from '../src/example/locales/index.ts'
import { verifyDemos } from './demos.mjs'
import demos from '../src/example/demos.json' with { type: 'json' }
import { checkReferences } from './messages.mjs'
import { assertProject, checkCatalogs } from '../src/author/index.ts'
import { playerMessages } from '../src/player/locales/index.ts'
import { siteMessages } from '../src/locales/index.ts'
import { Game, engineMessages } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { VoiceBank } from '../src/player/sound/voice.ts'
import { scene } from '../src/example/scenes.ts'

const bank = new VoiceBank()
const game = new Game(project)
const languages = Object.keys(exampleMessages)
const extra = verifyLanguages(imports)
if (!languages.length) throw Error('示例项目缺少语言包')
const catalogs = { player: playerMessages, site: siteMessages }
const issues = checkCatalogs({ engine: engineMessages }, undefined, languages)
if (issues.length) throw new Error(issues.join('\n'))
const report = assertProject(project, {
  languages,
  catalogs,
  player: true,
  simulate: 30,
  hasScene: (id) => !!scene(id, game),
  hasVoice: (id) => bank.has(id),
})
const keys = new Set(
  [engineMessages, project.locales, ...Object.values(catalogs)].flatMap((pack) =>
    Object.keys(pack[languages[0]]),
  ),
)
// 剧情示例与一幕剧场互不依赖，不能用另一份游戏恰好同名的词条补全缺失的翻译。
const clean = { ...fresh(), multilingual: true }
const pieces = acts.map((act, n) => newPiece('prop-' + n, { x: 100 + 64 * n, y: 289 }, act))
// 让条件词条也走真实编译器。副标题只有在作者启用开场并填写文字时才会生成。
const subtitle = Object.fromEntries(makerLanguages.map((tag) => [tag, clean.lines[tag].title]))
const short = makeGame({ ...clean, pieces, opening: { ...defaultOpening(), subtitle } })
for (const script of [makeGame(clean), short, ...shelf.map((example) => makeGame(example.create()))])
  assertProject(script, {
    languages: makerLanguages,
    catalogs: { player: playerMessages },
    player: true,
    simulate: 16,
    hasVoice: (id) => bank.has(id),
  })
// 运行时 I18n 总是加载核心词典。创作页的战斗预览和正式播放器还会注册 playerMessages。
const makerKeys = new Set([
  ...Object.keys(engineMessages['zh-CN']),
  ...Object.keys(playerMessages['zh-CN']),
  ...Object.keys(short.locales['zh-CN']),
  ...Object.keys(labels).map((name) => 'maker.' + name),
  ...[...keys].filter((key) => key.startsWith('pad.')),
])
// 核对页与创作页都用 data-t，但各自打包词典，同名词条不能互相补齐。
const reviewKeys = new Set(Object.keys(ledgerWords).map((name) => 'maker.' + name))
const refs = await checkReferences((file) => {
  if (file.startsWith('maker' + sep + 'ledger' + sep)) return reviewKeys
  return file.startsWith('maker' + sep) ? makerKeys : keys
})
console.log(
  '创作页校验通过，共 ' +
    Object.keys(labels).length +
    ' 个三语界面词条，' +
    shelf.length +
    ' 部可编辑示例。',
)
console.log(
  '已校验 ' +
    keys.size +
    ' 个词条和 ' +
    refs +
    ' 个静态引用，覆盖 ' +
    [...languages, ...extra].join('、') +
    '。',
)
console.log(
  '项目校验通过，共 ' +
    report.rooms +
    ' 个房间、' +
    report.lines +
    ' 条剧情台词、' +
    report.encounters +
    ' 个遭遇，试跑 ' +
    report.simulated +
    '/' +
    report.waves +
    ' 个波次。',
)
const recordings = verifyDemos(project, demos)
const frames = recordings.reduce((sum, t) => sum + t.frames, 0)
console.log('无伤示范校验通过，共 ' + recordings.length + ' 波、' + frames + ' 帧。')
