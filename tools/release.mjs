/** @file 组装已验证的 HTML、TypeScript 包、独立模板和对应 Git 提交的源码。 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'
import { tryResources } from './resources/upgrade.mjs'
import { withResources } from './resources.mjs'
import { packTo } from './npm.mjs'
import { spriteArchive } from '../src/maker/art/package.ts'
import { iris } from '../src/maker/art/iris/index.ts'
import { introPage } from './intro/build.mjs'
import { makerPage } from './maker.mjs'
import { createKit } from './maker/kit.mjs'
import { sewingArchive } from './maker/sewing.mjs'
import { stationArchive } from './maker/station.mjs'
import { marketArchive } from './maker/market.mjs'
import { theatreArchive, weatherArchive, cinemaArchive, rooftopArchive } from './maker/theatre.mjs'
import { archive } from './maker/archive.mjs'
import { packExamples } from './maker/examples.mjs'
import { starterScripts } from './scaffold.mjs'
import { checkStarter } from './check-starter.mjs'
import { packPlugin } from './pack-plugin.mjs'
import { packCreator } from './creator.mjs'
import { checkDownloads } from './creator/downloads.mjs'
import { companions } from './companion/pack.mjs'
import { attachments } from './tour/attachments.mjs'

const { version } = JSON.parse(await readFile('package.json', 'utf8'))
const tag = 'v' + version
if (!/^v\d+\.\d+\.\d+$/.test(tag)) throw Error('只可使用 v主版本.次版本.修订号')
if (process.env.GITHUB_REF_TYPE === 'tag' && process.env.GITHUB_REF_NAME !== tag)
  throw Error('包版本与 Git 标签不一致。预期 ' + tag)
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim()
if (git('status', '--porcelain', '--untracked-files=all'))
  throw Error('发行前请先提交源码与生成文件，确保源码包对应当前工作区。')
const commit = git('rev-parse', 'HEAD')
const name = 'ProjectUltra-' + tag
const target = resolve('artifacts')
await mkdir(target, { recursive: true })
const stage = await mkdtemp(join(target, '.prepare-'))
try {
  for (const [file, suffix] of [
    ['adventure', ''],
    ['tidefold', '-tidefold'],
    ['dist/web/tidefold', '-tidefold-compact'],
    ['nightline', '-nightline'],
    ['dist/web/nightline', '-nightline-compact'],
    ['dist/web/nightline-plugins', '-nightline-plugins'],
    ['index', '-workshop'],
    ['debug', '-debug'],
    ['maker', '-maker'],
  ]) {
    await copyFile(file + '.html', join(stage, name + suffix + '.html'))
  }
  for (const extension of ['afterglow', 'intercom', 'field-notes', 'salute', 'rehearsal']) {
    await copyFile('addons/' + extension + '.mjs', join(stage, name + '-' + extension + '.mjs'))
  }
  const tgz = await packTo(stage)
  // 已通过浏览器验收的页面必须恰好包含本次发行的库包，不能在上传前静默换包。
  const kit = await createKit(tgz)
  if ((await makerPage(kit)) !== (await readFile(join(stage, name + '-maker.html'), 'utf8')))
    throw Error('创作页和当前发行包不一致，请重新构建')
  await packExamples(stage, name, kit)
  const intro = await introPage(
    version,
    await readFile(join(stage, name + '-AStitchShort.html')),
    await readFile(join(stage, name + '-maker.html')),
  )
  await writeFile(join(stage, name + '-Intro.html'), intro)
  await writeFile(join(stage, name + '-Iris.zip'), await spriteArchive(iris(), 'Iris'))
  await packPlugin(stage, tgz)
  await writeFile(join(stage, name + '-Theatre.zip'), await theatreArchive())
  await writeFile(join(stage, name + '-Weather.zip'), await weatherArchive())
  await writeFile(join(stage, name + '-Duskwing.zip'), await stationArchive())
  await writeFile(join(stage, name + '-Needlework.zip'), await sewingArchive())
  await writeFile(join(stage, name + '-NightMarket.zip'), await marketArchive())
  await writeFile(join(stage, name + '-Rooftop.zip'), await rooftopArchive())
  await writeFile(join(stage, name + '-Cinema.zip'), await cinemaArchive())
  const starter = join(stage, name + '-starter.zip')
  await checkStarter(tgz, async (cwd) => {
    await writeFile(
      starter,
      await archive(cwd, [
        'README.md',
        '.gitignore',
        ...starterScripts,
        'index.html',
        'package.json',
        'package-lock.json',
        'src',
        'tsconfig.json',
        'vendor',
      ]),
    )
    await withResources(async (assets) => {
      await tryResources(cwd, assets)
      await writeFile(join(stage, name + '-resources.zip'), await archive(assets))
    })
  })
  git(
    'archive',
    '--format=zip',
    '--prefix=' + name + '/',
    '--output=' + join(stage, name + '-source.zip'),
    commit,
  )
  // 空白工具包不含示例。独立的教学版只读取已核对的发行样作与仓库内的五份路线。
  const tools = await companions(version)
  await writeFile(join(stage, name + '-Tools.zip'), tools.bytes)
  for (const page of ['Recorder.html', 'Planner.html'])
    await writeFile(join(stage, name + '-' + page), tools.files.get(page))
  const demo = await companions(
    version,
    await attachments({ html: join(stage, name + '-AStitchShort.html'), stitch: true }),
  )
  for (const page of ['Planner.html', 'Recorder.html']) {
    if (!Buffer.from(tools.files.get(page)).equals(demo.files.get(page)))
      throw Error('示范包与空白工具版本不一致')
  }
  await writeFile(join(stage, name + '-Tools-Demo.zip'), demo.bytes)
  await writeFile(join(stage, name + '-Recorder-Stitch.html'), demo.files.get('Demo.html'))
  await packCreator(stage, version, commit)
  const files = (await readdir(stage)).sort()
  await checkDownloads(tag, files)
  const sums = []
  for (const file of files) {
    const buf = await readFile(join(stage, file))
    const digest = createHash('sha256').update(buf).digest('hex')
    sums.push(digest + '  ' + file)
  }
  await writeFile(join(stage, 'SHA256SUMS'), sums.join('\n') + '\n')
  // 手册和历史版本使用仓库内相对路径。只有 GitHub 发布页需要带版本的图片地址。
  const notes = (await readFile('docs/releases/' + version + '.md', 'utf8')).replaceAll(
    '](../images/',
    '](https://raw.githubusercontent.com/ofxfxc/ProjectUltra/' + tag + '/docs/images/',
  )
  await writeFile(join(stage, 'ReleaseNotes.md'), notes.trim() + '\n\nGit commit `' + commit + '`\n')
  const out = join(target, tag)
  await mkdir(out, { recursive: true })
  const all = [...files, 'SHA256SUMS', 'ReleaseNotes.md']
  for (const file of await readdir(out))
    if (!all.includes(file)) throw Error('请先移走旧文件 ' + join(out, file))
  for (const file of all) await copyFile(join(stage, file), join(out, file))
  console.log('已验证并打包 ' + basename(tgz) + '，发行文件位于 ' + out)
} finally {
  await rm(stage, { force: true, recursive: true })
}
