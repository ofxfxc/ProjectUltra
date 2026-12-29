/** @file 验证发行模板。自定义游戏可直接导入 project-ultra/author。 */
import { checkReferences } from './messages.mjs'
import { assertProject, checkCatalogs } from '../src/author/index.ts'
import { playerMessages } from '../src/player/locales/index.ts'
import { siteMessages } from '../src/locales/index.ts'
import { Game, engineMessages } from '../src/engine/index.ts'
import { project } from '../src/example/project.ts'
import { scene } from '../src/example/scenes.ts'

const game = new Game(project)
const languages = ['zh-CN', 'en', 'ja']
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
console.log('已校验 ' + keys.size + ' 个词条和 ' + refs + ' 个静态引用，覆盖简体中文、英语和日语。')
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
