/** @file 美国非保密源程序的分页和版本差异定位。只在临时目录创建测试用的历史。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile, readFile, mkdir, rm } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { modules } from '../tools/modules.mjs'
import { sourcePages } from '../tools/records/pages.mjs'
import { changedLines, selectRevisions } from '../tools/records/revisions.mjs'

test('美国普通样稿取首尾各二十五页，五十页以内不重复，原有中国稿仍输出六十页', () => {
  for (const count of [1, 49, 50, 51, 60, 81]) {
    const sample = [{ path: 'code.ts', body: 'ok\n'.repeat(52 * count) }]
    const pages = sourcePages(sample, 25)
    assert.equal(pages.pages, count)
    assert.equal(pages.entries.length, Math.min(count, 50))
    assert.equal(pages.entries.at(-1).original, count)
    assert.equal(pages.entries[25]?.original, count > 50 ? count - 24 : count < 26 ? undefined : 26)
    assert.equal(sourcePages(sample).entries.length, Math.min(count, 60))
  }
  assert.throws(() => sourcePages([], 0), RangeError)
})
test('只纳入实际新增和替换的非空行。略过纯删除、未改内容的改名、伪头部和空行', () => {
  const patch = [
    'diff --git a/src/main.ts b/src/main.ts',
    '--- a/src/main.ts',
    '+++ b/src/main.ts',
    '@@ -1,2 +1 @@',
    '+++ b/src/fake.ts',
    '@@ -7,3 +7,0 @@',
    '@@ -80 +79,2 @@',
    'diff --git a/src/old.ts b/src/new.ts',
    'rename from src/old.ts',
    'rename to src/new.ts',
    'diff --git a/src/gone.ts b/src/gone.ts',
    '+++ /dev/null',
    '@@ -25 +0,0 @@',
  ].join('\n')
  const rows = changedLines(patch)
  assert.deepEqual(
    [...rows],
    [
      [
        'src/main.ts',
        [
          { from: 1, to: 1 },
          { from: 79, to: 80 },
        ],
      ],
    ],
  )
  const pages = sourcePages(
    [{ path: 'src/main.ts', body: 'x\n'.repeat(78) + '\n\n' + 'x\n'.repeat(40) }],
    Infinity,
  )
  const report = selectRevisions(pages.entries, rows)
  assert.equal(report.locations.length, 1)
  assert.equal(report.locations[0].changed, 1)
  assert.deepEqual(report.selection, [])
})
test('以本地标签定位中部变更，抽页和原文件逐行对齐。拒绝工作区改动与不明确的基线', async (t) => {
  const cwd = await mkdtemp(join(tmpdir(), 'ultra-records-'))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const run = (exe, ...args) =>
    execFileSync(exe, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
  const git = (...args) =>
    run(
      'git',
      '-c',
      'user.name=Fixture',
      '-c',
      'user.email=sample@example.invalid',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'tag.gpgsign=false',
      ...args,
    )
  const put = (file, text) => writeFile(join(cwd, file), text)
  const read = (file) => readFile(join(cwd, file), 'utf8')
  git('init', '-q')
  const body = (flag) =>
    Array.from(
      { length: 52 * 120 - (modules.length - 1) },
      (_, i) => '// ' + i + (flag && i >= 52 * 30 && i < 52 * 90 ? ' revised' : ''),
    ).join('\n')
  for (const key of modules) {
    await mkdir(join(cwd, 'src', key), { recursive: true })
    await put('src/' + key + '/index.ts', key === 'engine' ? body(false) : '// copyright example')
  }
  await put('package.json', '{"version":"2.0.0"}')
  await put('tsconfig.lib.json', '{}')
  await put('LICENSE', 'test')
  git('add', '.')
  git('commit', '-qm', 'first')
  git('tag', 'v1.0.0')
  const first = git('rev-parse', 'HEAD')
  await put('src/engine/index.ts', body(true))
  git('commit', '-qam', 'second')
  const command = (...args) => run(process.execPath, resolve('tools/records/us.mjs'), ...args)
  const folder = command('--name=Test & Sample', '--from=v1.0.0').split('\n')[0]
  const view = JSON.parse(await read(folder + '/manifest.json'))
  assert.equal(view.comparison.base, first)
  assert.equal(view.comparison.changedPages.length, 60)
  assert.equal(view.comparison.selection.length, 50)
  assert.equal(new Set(view.comparison.selection).size, 50)
  assert.ok(view.comparison.selection.every((n) => n > 30 && n < 91))
  assert.equal(view.noticeCandidates.length, modules.length - 1)
  const changes = await read(folder + '/revisions.html')
  assert.match(changes, /Test &amp; Sample V2.0.0/)
  assert.equal(changes.match(/<section>/g)?.length, 50)
  assert.ok(!changes.includes('// 3</div>'))
  assert.ok(!(await read(folder + '/source.html')).includes(' revised'))
  assert.equal(await read(folder + '/LICENSE.txt'), 'test')
  assert.throws(() => command('--from=HEAD'))
  await put('src/engine/index.ts', 'dirty')
  assert.throws(() => command('--from=' + first))
})
