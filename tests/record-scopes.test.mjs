/** @file 引擎和创作工具的材料边界与长行可读性。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { resolve, join } from 'node:path'
import { mkdtemp, rm, mkdir, writeFile, readFile, symlink } from 'node:fs/promises'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { gather } from '../tools/records/files.mjs'
import { recordOptions } from '../tools/records/scopes.mjs'
import { printSource } from '../tools/records/print.mjs'
import { sourcePages } from '../tools/records/pages.mjs'

test('明确选择审核对象，拒绝目录、重复开关、空白和控制字符', () => {
  assert.equal(recordOptions([]).name, 'ProjectUltra 游戏引擎')
  assert.equal(recordOptions([], true).name, 'ProjectUltra Game Engine')
  assert.equal(recordOptions(['--scope=editor']).name, 'ProjectUltra 一幕剧场')
  assert.equal(recordOptions(['--name=试验样稿', '--scope=editor']).name, '试验样稿')
  for (const bad of [
    ['--scope=../engine'],
    ['--scope=editor', '--scope=engine'],
    ['--name= '],
    ['--name=\t开头'],
    ['--from=v1.0.0'],
  ])
    assert.throws(() => recordOptions(bad))
})

test('编辑器材料按原始路径区分范例与工具，页面、样式仅计摘要', async () => {
  const { sheets, info } = await gather('editor')
  assert.equal(info.scope, 'editor')
  assert.equal(sheets[0].path, 'src/maker/main.ts')
  assert.ok(sheets.every((s) => s.path.startsWith('src/maker/') && s.path.endsWith('.ts')))
  const pages = sourcePages(sheets)
  const files = new Map(info.files.map((r) => [r.path, r]))
  assert.equal(files.get('src/maker/example.ts')?.area, 'examples')
  assert.equal(files.get('src/maker/art/library.ts')?.area, 'art')
  assert.equal(files.get('src/maker/defaults.ts')?.area, 'defaults')
  assert.equal(files.get('src/maker/editor/state.ts')?.area, 'editor')
  assert.equal(info.entries[0].files, sheets.length)
  for (const path of ['src/maker/page.html', 'src/maker/maker.css', 'tsconfig.json']) {
    assert.ok(files.get(path).sha256)
    assert.equal(files.get(path).first, undefined)
  }
  assert.ok(!files.has('tsconfig.lib.json'))
  for (const page of pages.entries) assert.ok(page.lines.filter((l) => l.text.trim()).length >= 50)
  await assert.rejects(() => gather('other'), /scope/)
})

test('长行按字素折行并保留原文。不能安全排版的极端页明确拒绝', () => {
  const body = 'x'.repeat(91) + 'a\u0301' + '齐'.repeat(90) + ' \t tail'
  const show = (text) => printSource('测试', sourcePages([{ path: 'a.ts', body: text }]))
  const html = show(body)
  const page = html.split('<main')[1].split('</main>')[0]
  assert.equal(page.match(/class="row"/g).length, 1)
  assert.match(page, /<span style=.*>a\u0301/)
  assert.ok(page.includes('padding-left:8pt'))
  assert.equal(page.slice(page.indexOf('>') + 1).replaceAll(/<[^>]+>/g, ''), body)
  assert.throws(() => show('x'.repeat(11000)), /排版/)
})

test('只按编辑器历史挑选变更，源树外的本地改动不改变核对基线', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'ultra-scopes-'))
  t.after(() => rm(cwd, { force: true, recursive: true }))
  const run = (file, ...args) =>
    execFileSync(file, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const git = (...args) =>
    run(
      'git',
      '-c',
      'user.name=Author',
      '-c',
      'user.email=owner@example.invalid',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'tag.gpgsign=false',
      ...args,
    )
  const put = (path, data) => writeFile(join(cwd, path), data)
  const review = (...args) =>
    run(process.execPath, resolve('tools/records/us.mjs'), '--scope=editor', ...args)
  const inspect = async (result) =>
    JSON.parse(await readFile(join(cwd, result.split('\n')[0], 'manifest.json'), 'utf8'))
  git('init', '-q')
  await mkdir(join(cwd, 'src', 'engine'), { recursive: true })
  await mkdir(join(cwd, 'src', 'maker'), { recursive: true })
  const main = 'src/maker/main.ts'
  await put(main, 'first')
  await put('src/engine/index.ts', 'engine')
  await put('tsconfig.json', '{}')
  await put('package.json', '{"version":"1.2.0"}')
  await put('LICENSE', 'terms')
  git('add', '.')
  git('commit', '-qm', 'first')
  git('tag', 'v1.0.0')
  await put('src/engine/index.ts', 'other\n'.repeat(52 * 90))
  git('commit', '-qam', 'engine')
  assert.deepEqual((await inspect(review('--from=v1.0.0'))).comparison.changedPages, [])
  await put(main, 'second\n'.repeat(52 * 56))
  git('commit', '-qam', 'tool')
  await put('src/engine/index.ts', 'in progress')
  const us = await inspect(review('--from=v1.0.0'))
  const cn = await inspect(run(process.execPath, resolve('tools/records.mjs'), '--scope=editor'))
  assert.equal(cn.pages.length, 56)
  assert.equal(us.pages.length, 50)
  assert.equal(us.comparison.changedPages.length, 56)
  assert.equal(us.comparison.selection.length, 50)
  assert.deepEqual(us.files, cn.files)
  assert.equal(us.revision.modified, false)
  await put('src/maker/theme.css', 'body{}')
  assert.throws(() => review('--from=v1.0.0'), /改动/)
  await put('.gitignore', '*.css\n')
  assert.throws(() => review('--from=v1.0.0'), /改动/)
  if (process.platform !== 'win32') {
    await symlink('../engine/index.ts', join(cwd, 'src/maker/symlink.ts'))
    assert.throws(() => review(), /符号链接/)
  }
})
