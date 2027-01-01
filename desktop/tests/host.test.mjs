/** @file 宿主策略、独立存档 ID 与窗口显示。 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { setImmediate as turn } from 'node:timers/promises'
import { identity, label, target, targets } from '../src/settings.ts'
import { allowed, backup, entry, origin, policy } from '../host/policy.ts'
import { present } from '../host/present.ts'
import { display, styles } from '../host/display.ts'
import { instructions } from '../src/help.ts'
import { assemble } from '../src/assemble.ts'

const game = {
  id: 'org.example.sea-bird',
  name: '波止場の夜',
  executable: 'Harbour_1',
  version: '1.2.65535',
}

test('store identity is distinct from the title and executable', async () => {
  assert.deepEqual(identity({ ...game, private: 'never forwarded' }), game)
  for (const tag of targets) assert.equal(target(tag), tag)
  assert.throws(() => target('all'))
  for (const [key, values] of Object.entries({
    id: [
      '../profile',
      'org..bird',
      'org.hi/sea',
      'org.prn',
      'io.-sea',
      'harbour',
      'org.end-',
      'ORG.SEA',
      'a'.repeat(46) + '.game',
    ],
    name: ['', 'night\n', 'foo\u202Etxt', '  harbour', '\tGame', 'a'.repeat(91), null],
    executable: [
      'PRN',
      'aux',
      'CON',
      'com9',
      'LPT6',
      './setup',
      'electron',
      'resources',
      'chrome-sandbox',
      'a.exe',
      'a:b',
    ],
    version: ['01.5.1', '1.2', '1.-1.3', '65536.0.0', '1.0.0-beta', '1.0.2\0'],
  }))
    for (const v of values) assert.throws(() => identity({ ...game, [key]: v }))
  assert.throws(() => label('A\nB', '发布者'))
  await assert.rejects(assemble({ ...game, target: 'win32-x64', html: 'not-read' }), /--publisher/)
  assert.doesNotMatch(instructions(game, 'test', false), /CREDITS\.txt/)
  assert.match(instructions(game, 'test', true), /CREDITS\.txt/)
})

test('only the top-level game page and local assets pass the offline request gate', () => {
  const local = 'blob:' + origin + '/uuid'
  assert.ok(allowed(entry, 'GET', 'mainFrame'))
  assert.ok(allowed(local, 'GET', 'script'))
  assert.ok(allowed('data:image/png,1', 'GET', 'image'))
  for (const test of [
    [entry, 'POST', 'mainFrame'],
    [entry + '?x=1', 'GET', 'mainFrame'],
    [entry, 'GET', 'subFrame'],
    ['file:///home/local', 'GET', 'image'],
    ['https://example.invalid/', 'GET', 'script'],
    ['blob:' + origin + '.invalid/key', 'GET', 'script'],
    ['data:text/html,abc', 'GET', 'mainFrame'],
    ['data:text/javascript,alert(1)', 'GET', 'script'],
    [local, 'GET', 'mainFrame'],
    [local, 'GET', 'subFrame'],
  ])
    assert.equal(allowed(...test), false)
})

test('download gate accepts local JSON slot backups with the player naming convention only', () => {
  const blob = 'blob:' + origin + '/uuid'
  const ok = 'Save-Pier_3-01.json'
  assert.ok(backup(blob, 'application/json', ok))
  assert.ok(backup(blob, 'application/json', 'Save-' + 'x'.repeat(58) + '-current.json'))
  for (const name of [
    'Save-../test-03.json',
    'backup.json',
    'Save-a-03.json.exe',
    'Save-a-03.json/other',
    'Save-a-03.json\n',
    'Save-' + 'x'.repeat(59) + '-current.json',
  ])
    assert.equal(backup(blob, 'application/json', name), false)
  assert.equal(backup('blob:null/id', 'application/json', ok), false)
  assert.equal(backup(blob, 'text/html', ok), false)
})

test('inline hashes cannot inject other policies and network, frames and workers remain closed', () => {
  const token = 'B'.repeat(43) + '='
  const csp = policy([token])
  assert.match(csp, /script-src blob: 'sha256-/)
  assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline/)
  for (const name of [
    'default-src',
    'connect-src',
    'worker-src',
    'frame-ancestors',
    'base-uri',
    'form-action',
  ])
    assert.ok(csp.includes(name + " 'none'"))
  for (const bad of [[], Array(65).fill(token), ["'; script-src *"], [null], [token + '!']])
    assert.throws(() => policy(bad))
})

test('layout respects display density, concurrent key changes and window close', async () => {
  const window = new EventEmitter(),
    screen = new EventEmitter(),
    active = new Set()
  let scaleFactor = 1,
    id = 0
  screen.getDisplayMatching = () => ({ scaleFactor })
  window.isDestroyed = () => false
  window.getBounds = () => ({})
  window.webContents = {
    isDestroyed: () => false,
    getZoomFactor: () => 1,
    insertCSS: async (css) => {
      active.add(css)
      id++
      return css
    },
    removeInsertedCSS: async (key) => {
      assert.ok(active.delete(key))
    },
  }
  const change = display(window, screen)
  change('pixel')
  await turn()
  assert.deepEqual([...active], [styles('pixel', 1)])
  assert.match([...active][0], /768px/)
  scaleFactor = 2
  screen.emit('display-metrics-changed')
  await turn()
  assert.match([...active][0], /384px/)
  change('fit')
  change('pixel')
  change('fit')
  await turn()
  assert.deepEqual([...active], [styles('fit', 2)])
  window.emit('move')
  change('fit')
  await turn()
  assert.equal(active.size, 0)
  assert.equal(id, 4)
  window.emit('closed')
  assert.equal(screen.listenerCount('display-metrics-changed'), 0)
})

test('the native window stays hidden until document load and first paint in either order', async () => {
  for (const earlyPaint of [false, true]) {
    const stage = new EventEmitter()
    const calls = []
    stage.isDestroyed = () => false
    stage.show = () => calls.push('show')
    stage.loadURL = async (url) => {
      calls.push(url)
      if (earlyPaint) stage.emit('ready-to-show')
      assert.deepEqual(calls, [entry])
      await turn()
      calls.push('loaded')
    }
    await present(stage, entry)
    if (!earlyPaint) assert.deepEqual(calls, [entry, 'loaded'])
    stage.emit('ready-to-show')
    stage.emit('ready-to-show')
    assert.deepEqual(calls, [entry, 'loaded', 'show'])
    assert.equal(stage.listenerCount('ready-to-show'), 0)
  }
})

test('a failed load on an open window reports errors and never presents a failed page', async () => {
  const stage = new EventEmitter()
  let gone = false
  stage.isDestroyed = () => gone
  stage.show = () => assert.fail('Unexpected reveal')
  stage.loadURL = async () => {
    throw Error('did-fail-load')
  }
  await assert.rejects(present(stage, entry), /did-fail-load/)
  assert.equal(stage.listenerCount('ready-to-show'), 0)
  gone = true
  await present(stage, entry)
  gone = false
  stage.loadURL = async () => {}
  await present(stage, entry)
  gone = true
  stage.emit('ready-to-show')
  assert.equal(stage.listenerCount('ready-to-show'), 0)
})

test('closing a hidden window can cancel navigation before Electron destroys the window', async () => {
  for (const place of ['before paint', 'after paint', 'after load', 'prevented']) {
    const stage = new EventEmitter()
    const close = () => stage.emit('close', { defaultPrevented: place === 'prevented' })
    stage.isDestroyed = () => false
    stage.show = () => assert.fail('unexpected reveal')
    stage.loadURL = async () => {
      if (place === 'after load') return
      if (place === 'after paint') stage.emit('ready-to-show')
      close()
      throw Error('ERR_ABORTED')
    }
    if (place === 'prevented') await assert.rejects(present(stage, entry), /ERR_ABORTED/)
    else await present(stage, entry)
    if (place === 'after load') close()
    assert.equal(stage.listenerCount('ready-to-show'), 0)
    assert.equal(stage.listenerCount('close'), 0)
    stage.emit('ready-to-show')
  }
})
