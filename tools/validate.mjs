/** @file 验证发行模板。自定义游戏可直接导入 project-ultra/author。 */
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
import { scene } from '../src/example/scenes.ts'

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
})
const keys = new Set(
  [engineMessages, project.locales, ...Object.values(catalogs)].flatMap((pack) =>
    Object.keys(pack[languages[0]]),
  ),
)
const refs = await checkReferences(keys)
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
