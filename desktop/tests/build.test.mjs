/** @file 独立二进制检查、无损图标、运行时校验和目录清单。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, writeFile, mkdtemp, mkdir, rm, symlink, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { crc32, deflateSync } from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'
import { iconFile, readIcon } from '../src/icon.ts'
import { elf, checkBinary } from '../src/binary.ts'
import { inventory, verifyFolder, fingerprint } from '../src/files.ts'
import { runtime } from '../src/runtime.ts'

const sandbox = async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'desktop-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}
const chunk = (name, data = Buffer.alloc(0)) => {
  const buf = Buffer.alloc(12 + data.length)
  buf.writeUInt32BE(data.length)
  buf.write(name, 4)
  data.copy(buf, 8)
  buf.writeUInt32BE(crc32(buf.subarray(4, -4)), buf.length - 4)
  return buf
}
const fixture = (length = 1025 * 256) =>
  Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.from('00000100000001000806000000', 'hex')),
    chunk('IDAT', deflateSync(Buffer.alloc(length))),
    chunk('IEND'),
  ])
test('icon is byte-preserving, rejects corrupted PNGs and validates the decoded size', async (t) => {
  const png = fixture()
  const ico = iconFile(png)
  assert.deepEqual(ico.subarray(22), png)
  assert.equal(ico.readUInt32LE(14), png.length)
  assert.equal(ico.readUInt32LE(18), 22)
  for (const offset of [0, 16, 25, 28, 35, 44, png.length - 2]) {
    const damaged = Buffer.from(png)
    damaged[offset] ^= 1
    assert.throws(() => iconFile(damaged))
  }
  for (const size of [1, 1025 * 256 + 1]) assert.throws(() => iconFile(fixture(size)))
  const dir = await sandbox(t)
  const file = join(dir, 'app.png')
  await writeFile(file, png)
  assert.deepEqual(await readIcon(file), { png, ico })
  await assert.rejects(readIcon(dir))
})

test('checks Linux architecture as well as the declared target name', async (t) => {
  const dir = await sandbox(t),
    file = join(dir, 'elf')
  const header = Buffer.alloc(20)
  assert.throws(() => elf(header, false))
  header.write('7f454c460201', 0, 'hex')
  header.writeUInt16LE(62, 18)
  elf(header, false)
  await writeFile(file, header)
  await checkBinary(file, '', 'linux-x64', {})
  await assert.rejects(checkBinary(file, '', 'linux-arm64', {}))
  header.writeUInt16LE(183, 18)
  elf(header, true)
})

test('an offline runtime must match the pinned checksum before packaging', async (t) => {
  const dir = await sandbox(t)
  const { version } = JSON.parse(
    await readFile(new URL('../node_modules/electron/package.json', import.meta.url)),
  )
  await writeFile(join(dir, 'electron-v' + version + '-linux-x64.zip'), 'fixture')
  await assert.rejects(runtime('linux-x64', dir, dir), /固定版本/)
})

test('verify a local copy against a separate digest and report additions and changes', async (t) => {
  const dir = await sandbox(t)
  const game = join(dir, 'Game')
  await mkdir(game)
  const file = join(game, 'demo')
  await writeFile(file, 'A')
  const list = join(dir, 'SHA256SUMS')
  const ready = await inventory(dir, true)
  assert.match(ready, /^[a-f0-9]{64}  Game\/demo\n$/)
  await writeFile(list, ready)
  const sha256 = await fingerprint(list)
  assert.deepEqual(await verifyFolder(dir, sha256), { sha256, count: 1 })
  await assert.rejects(verifyFolder(dir, '0'.repeat(64)), /SHA-256/)
  const extra = join(dir, 'debug.zip')
  await writeFile(extra, 'draft')
  await assert.rejects(verifyFolder(dir), /debug.zip/)
  await unlink(extra)
  await writeFile(file, 'B')
  await assert.rejects(verifyFolder(dir), /Game\/demo/)
  await unlink(file)
  await assert.rejects(verifyFolder(dir), /Game\/demo/)
  if (process.platform !== 'win32') {
    await symlink(list, file)
    await assert.rejects(verifyFolder(dir), /异常文件/)
  }
})

test('CLI lists the supported targets and rejects typoed or mixed inputs before download', () => {
  const run = (...args) =>
    spawnSync(process.execPath, [fileURLToPath(new URL('../build.ts', import.meta.url)), ...args], {
      encoding: 'utf8',
    })
  const help = run('--help')
  assert.equal(help.status, 0)
  assert.match(help.stdout, /linux-arm64/)
  for (const args of [
    [],
    ['--typo=1'],
    ['--web=file.zip', '--html=file.html', '--id=org.app', '--target=linux-x64', '--version=1.0.0'],
  ]) {
    const result = run(...args)
    assert.equal(result.status, 1)
    assert.doesNotMatch(result.stderr, /node_modules|ENOENT/)
  }
})

test('host bytes stay identical when invoked from another working directory', async (t) => {
  const dir = await sandbox(t)
  const compile = (cwd) => {
    const source = new URL('../src/assemble.ts', import.meta.url).href
    const script =
      'import {bundleHost} from ' + JSON.stringify(source) + '\nprocess.stdout.write(await bundleHost())'
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd })
    assert.equal(result.status, 0, result.stderr?.toString())
    return result.stdout
  }
  const local = compile(fileURLToPath(new URL('..', import.meta.url)))
  assert.match(local.toString(), /^\/\/ host\/main\.ts$/m)
  assert.deepEqual(compile(dir), local)
})
