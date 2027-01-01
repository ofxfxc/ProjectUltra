import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/engine/index.ts'
import { StoryProfile, playerMessages } from '../src/player/index.ts'
import { TitleMenu } from '../src/player/title/menu.ts'
import { project } from '../src/example/project.ts'

function make(t, mode = 'start') {
  const g = new Game(project)
  t.after(() => g.dispose())
  g.i18n.add(playerMessages)
  let calls = 0
  const actions = [],
    saved = new Map([
      [5, JSON.stringify(g.save())],
      [3, 'not json'],
    ])
  const profile = new StoryProfile(project.id, {
    storage: null,
    mix() {},
    files: {
      slots: 7,
      read: (i) => {
        calls++
        return saved.get(i) ?? null
      },
      write: (i, v) => saved.set(i, v),
    },
  })
  profile.select(5)
  g.checkpoints.connect(profile.files)
  const focus = []
  g.scope.on('panel:focus', (e) => focus.push(e.target))
  const host = {
    mode,
    profile,
    languages: [
      { id: 'en', label: 'EN' },
      { id: 'ja', label: '日本語' },
    ],
    language: (k) => g.i18n.use(k),
    credits: () => actions.push('credits'),
    load: (n) => actions.push(n),
    restart: () => actions.push('restart'),
  }
  const menu = new TitleMenu(g, host, g.scope)
  return { g, actions, saved, profile, menu, focus, list: menu.stack, calls: () => calls }
}
test('继续旅程记住实际档位和所在页。仅显示时不读磁盘，损坏和空档无法载入', (t) => {
  const { menu, list, calls, focus, actions } = make(t)
  assert.deepEqual(focus, ['continue'])
  menu.choose('continue')
  assert.deepEqual(focus, ['continue', 'file/5'])
  assert.equal(list.view().index, 2)
  const n = calls()
  for (let i = 0; i < 90; i++) assert.equal(menu.preview(list.view().items[2].key).state, 'ready')
  assert.equal(calls(), n)
  assert.equal(menu.choose('file/3'), 'disabled')
  menu.turn(1)
  assert.equal(list.view().items.length, 1)
  assert.equal(list.view().items[0].key, 'file/6')
  assert.equal(menu.choose('file/6'), 'disabled')
  menu.turn(-1)
  menu.choose('file/5')
  assert.deepEqual(actions, [5])
})
test('游戏中切换文件和重新开局都要明确确认。返回不会修改当前游戏', (t) => {
  const { menu, list, actions } = make(t, 'menu')
  menu.choose('new')
  assert.equal(list.view().items[list.view().index].key, 'keep')
  list.choose()
  assert.deepEqual(actions, [])
  menu.choose('continue')
  menu.choose('file/5')
  menu.back()
  assert.deepEqual(actions, [])
  menu.choose('file/5')
  menu.choose('discard')
  assert.deepEqual(actions, [5])
  menu.back()
  menu.back()
  menu.choose('new')
  menu.choose('discard')
  assert.deepEqual(actions, [5, 'restart'])
})
test('语言和混音也经过可取消的 panel:before。自定义入口可替换、嵌套和撤销', (t) => {
  const { menu, list, g, profile } = make(t)
  g.i18n.use('en')
  menu.choose('options')
  g.scope.on('panel:before', (e) => e.cancel(), { once: true })
  assert.equal(menu.choose('voice', -1), 'cancelled')
  assert.equal(profile.levels.voice, 0.8)
  menu.choose('voice', -1)
  assert.equal(profile.levels.voice, 0.7)
  menu.choose('language', 1)
  assert.equal(g.i18n.locale, 'ja')
  menu.back()
  menu.back()
  assert.equal(list.page, 'user:title')
  const detach = g.panels.patch((base, { page }) =>
    page === 'user:title'
      ? { ...base, items: [{ key: 'gallery', label: 'Gallery', accept: (n) => n.open('user:gallery') }] }
      : page === 'user:gallery'
        ? { title: 'Gallery', items: [] }
        : base,
  )
  assert.equal(menu.choose('new'), 'stale')
  menu.choose('gallery')
  assert.equal(list.view().title, 'Gallery')
  menu.back()
  detach()
  menu.choose('new')
  assert.equal(list.page, undefined)
})
