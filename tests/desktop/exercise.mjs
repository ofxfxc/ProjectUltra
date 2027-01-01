/** @file 仅使用仓库自带示例。先启动完整包，再独立测试同一宿主代码的读写档。 */
import { createRequire } from 'node:module'
import { randomUUID } from 'node:crypto'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { mkdir, mkdtemp, copyFile, cp, writeFile, readFile, rm, lstat } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { assemble } from '../../desktop/src/assemble.ts'
import { verifyFolder, fingerprint } from '../../desktop/src/files.ts'
import { createKit } from '../../tools/maker/kit.mjs'
import { choose, edition, options, saveEdition } from '../../tools/maker/edition.mjs'
import { launch } from './launch.mjs'
const require = createRequire(new URL('../../desktop/package.json', import.meta.url))
const { extractFile, uncache } = require('@electron/asar')
const windows = process.platform === 'win32'
const runner =
  process.env.RUNNER_ENVIRONMENT === 'github-hosted' && process.env.GITHUB_ACTIONS === 'true'
const target = process.platform + '-' + process.arch
const testRoot = await mkdtemp(join(tmpdir(), 'ultra-'))
const output = resolve('dist/desktop-proof')
const read = async (file) => JSON.parse(await readFile(file, 'utf8'))
const line = (s) => Buffer.from(JSON.stringify(s, null, 2) + '\n')
const env = { ...process.env, ULTRA_TEST_RESULT: testRoot }
if (!windows) {
  env.XDG_CONFIG_HOME = join(testRoot, 'settings')
  env.XDG_CACHE_HOME = join(testRoot, 'cache')
}
const appId = runner ? 'io.github.ofxfxc.stitch' : 'org.example.check-' + randomUUID().slice(0, 16)

/** @brief 可固定使用同一份公开网页包，单独比较不同宿主。仅接纳已核对的示例摘要。 */
async function demo() {
  const pinned = process.env.ULTRA_REFERENCE_WEB
  if (pinned) {
    const web = join(testRoot, 'reference.zip')
    await copyFile(resolve(pinned), web)
    const digest = '3a6afbb965fb4fc02525acf232e17a4e7c78f78480ff27002bc87af5610f966d'
    assert.equal(await fingerprint(web), digest, '需要 v0.19.0 的原始 AStitchShort-Web.zip')
    return { input: 'v0.19.0', web, digest, version: '1.1.0' }
  }
  const sel = await choose(options(['--example=AStitchShort']))
  const pack = await edition(sel, await createKit())
  const dir = await saveEdition(testRoot, pack)
  const web = join(dir, 'Upload', pack.receipt.web.path)
  assert.equal(await fingerprint(web), pack.receipt.web.sha256)
  return { input: 'source', web, digest: pack.receipt.web.sha256, version: sel.story.imprint.version }
}

/** @brief 只在独立测试目录中加入驱动。交付给用户的包既不读测试变量，也不包含测试代码。 */
async function rehearse(archive, mode) {
  const dir = join(testRoot, mode)
  await mkdir(dir)
  try {
    for (const name of [
      'game.json',
      'game.png',
      'main.cjs',
      'index.html',
      'package.json',
      'CREDITS.txt',
      'NOTICES.txt',
    ])
      await writeFile(join(dir, name), extractFile(archive, name))
  } finally {
    uncache(archive)
  }
  const pkg = await read(join(dir, 'package.json'))
  await writeFile(join(dir, 'package.json'), line({ ...pkg, main: 'observe.cjs' }))
  const identity = await read(join(dir, 'game.json'))
  assert.equal(identity.id, appId)
  // 测试进度放在临时目录，第二次改变目录、版本与作品名，保留应用 ID。
  if (mode === 'resume') {
    await writeFile(join(dir, 'game.json'), line({ ...identity, version: '2.0.0', name: 'Paper trail' }))
  }
  await copyFile(join(import.meta.dirname, 'observe.cjs'), join(dir, 'observe.cjs'))
  const exe = require('electron')
  const app = spawn(exe, [dir], {
    env: { ...env, ULTRA_TEST_CASE: mode },
    stdio: 'inherit',
    timeout: 85_000,
    killSignal: 'SIGKILL',
  })
  const [code, signal] = await once(app, 'exit')
  assert.equal(code, 0, '试运行失败 ' + mode + ' ' + (signal ?? code))
  const result = await read(join(testRoot, mode + '.json'))
  assert.equal(result.mode, mode)
  assert.equal(result.completed, true)
  return result
}

async function main() {
  const game = await demo()
  const runtime = process.env.ULTRA_TEST_RUNTIME ? resolve(process.env.ULTRA_TEST_RUNTIME) : undefined
  const icon = join(import.meta.dirname, 'icon.png')
  if (windows && runner) {
    // 托管机器按单次任务分配。若误配置为已有资料的环境，绝不碰玩家的实际存档。
    const personal = join(process.env.APPDATA, appId)
    await assert.rejects(lstat(personal), { code: 'ENOENT' })
  }
  const { folder, info } = await assemble({
    web: game.web,
    id: appId,
    target,
    version: game.version,
    publisher: 'ProjectUltra contributors',
    executable: 'AStitchShort',
    icon,
    out: join(testRoot, 'build'),
    runtime,
  })
  const verified = await verifyFolder(folder)
  assert.equal(info.source, game.digest)
  if (game.input === 'v0.19.0')
    assert.equal(info.player, 'fa44da91a6b1c3f62e3c9ecf32211e9d13a52cec3c337e28f39bb8b5c89d6390')
  const archive = join(folder, 'Game/resources/app.asar')
  assert.equal(info.archive, await fingerprint(archive))
  console.log('desktop', JSON.stringify(info), 'files', verified.count, 'manifest', verified.sha256)
  await launch(join(folder, info.entry), info.name, env)
  const hidden = await rehearse(archive, 'hidden')
  const early = await rehearse(archive, 'early')
  const first = await rehearse(archive, 'first')
  const resume = await rehearse(archive, 'resume')
  assert.deepEqual(
    await readFile(join(testRoot, 'backup.json')),
    await readFile(join(testRoot, 'progress.json')),
  )
  assert.deepEqual(verified, await verifyFolder(folder, verified.sha256))
  await mkdir(output, { recursive: true })
  const saved = await mkdtemp(join(output, 'check-'))
  for (const page of ['title', 'pixel', 'fit', 'dialogue', 'map', 'backup', 'resume'])
    await copyFile(join(testRoot, page + '.png'), join(saved, page + '.png'))
  await writeFile(
    join(saved, 'test.json'),
    line({
      input: game.input,
      info,
      verified,
      hidden,
      early,
      first,
      resume,
      save: await fingerprint(join(testRoot, 'progress.json')),
    }),
  )
  // 仅在明确要求时留存启动过的目录。禁止在打包后混入测试存档或调试脚本。
  if (process.env.ULTRA_KEEP_TEST_BUILD === 'true') {
    const copy = join(saved, 'package')
    await cp(folder, copy, { recursive: true, force: false, errorOnExist: true })
    assert.deepEqual(await verifyFolder(copy, verified.sha256), verified)
    console.log('Exact unsigned demo copy', verified.sha256)
  }
  console.log('PASS', target, ' · ', saved)
}
try {
  await main()
} finally {
  await rm(testRoot, { recursive: true, force: true, maxRetries: 6, retryDelay: 280 })
}
