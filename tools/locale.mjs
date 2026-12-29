/** @file 导出当前项目的完整语言，或登记整包翻译供三个单页共用。 */
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { I18n } from '../src/engine/index.ts'
import { exportTranslation, readTranslation } from '../src/author/translation.ts'
import { project } from '../src/example/project.ts'
import { exampleMessages } from '../src/example/locales/index.ts'
import { playerMessages } from '../src/player/locales/index.ts'
import { siteMessages } from '../src/locales/index.ts'
import { inputJSON, replaceJSON } from './json.mjs'

const destination = 'src/example/locales/imports.json'
const tr = new I18n('en', playerMessages, siteMessages, exampleMessages)
const reference = exportTranslation(project.id, tr)

/** @brief 对内置译本执行单独的分组验收。额外语言包的键应与全部分组合并后的基准一致。 */
export function verifyLanguages(extra) {
  if (!extra || typeof extra !== 'object' || Array.isArray(extra))
    throw TypeError('导入语言登记表应为对象')
  for (const [locale, messages] of Object.entries(extra)) {
    if (Object.hasOwn(exampleMessages, locale)) throw Error(locale + ' 是内置语种，请直接编辑分组词典')
    const file = readTranslation(reference, { ...reference, locale, messages })
    if (file.locale !== locale) throw Error('需要规范语言标记 ' + file.locale)
  }
  return Object.keys(extra)
}

/** @brief 一次更换一种额外语种。不会覆盖内置词典或其他合作译本。 */
export async function installLanguage(path, target = destination) {
  const file = readTranslation(reference, await inputJSON(path))
  const prior = JSON.parse(await readFile(target, 'utf8'))
  const next = { ...prior, [file.locale]: file.messages }
  verifyLanguages(next)
  await replaceJSON(target, next)
  console.log('已登记 ' + file.locale + '，共 ' + Object.keys(file.messages).length + ' 条。')
}

async function main([operation, tagOrFile, path]) {
  if (operation === 'export' && tagOrFile && path) {
    const table = new I18n('en', playerMessages, siteMessages, project.locales)
    const file = exportTranslation(project.id, table, tagOrFile)
    await writeFile(path, JSON.stringify(file, null, 2) + '\n', { flag: 'wx' })
    console.log('已导出 ' + file.locale + ' 到 ' + path)
  } else if (operation === 'import' && tagOrFile && !path) {
    await installLanguage(tagOrFile)
  } else if (operation === 'check' && tagOrFile && !path) {
    const file = readTranslation(reference, await inputJSON(tagOrFile))
    console.log('词条校验通过 ' + file.locale + ' · ' + Object.keys(file.messages).length)
  } else
    throw Error(
      '用法 npm run locale -- export en base.json 或 npm run locale -- check / import 译文.json',
    )
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url)
  await main(process.argv.slice(2))
