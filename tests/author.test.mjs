import { test } from 'node:test'
import assert from 'node:assert/strict'
import { validateProject, assertProject, checkCatalogs } from '../src/author/index.ts'
import { project } from '../src/example/project.ts'

const invalid = () => ({
  id: 'ink',
  locale: 'en',
  locales: { en: { guide: 'Sailor', point: 'Wind {n}' }, fr: { point: 'Vent {m}' } },
  rooms: [
    {
      id: 'ship',
      spawn: { x: 218, y: 149 },
      npcs: [
        {
          id: 'cat',
          x: 250,
          y: 149,
          name: '@guide',
          lines: [
            {
              text: '@bad',
              scene: 'splash',
              choices: [
                {
                  text: 'yes',
                  when: { variable: 'x', min: 3, max: 1 },
                  lines: [{ text: 'oops', encounter: 'missing' }],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
  heroes: [{ id: 'guide', name: 'A', hp: 10, attack: 1, skills: [] }],
  items: [],
  encounters: {
    fog: {
      enemies: [{ name: 'B', hp: 2, acts: [{ name: 'call', by: 'absent', helpers: [4], mercy: 50 }] }],
      waves: [
        () => ({
          box: { left: 0, right: 50, top: 0, bottom: 50 },
          duration: 3,
          pattern(a) {
            if (a.time > 0.5) throw new Error('late wave failure')
          },
        }),
      ],
      waveNames: [],
    },
  },
})

test('创作检查报告包含脚本路径、波次内部错误、队员、词条和场景引用', () => {
  const content = invalid()
  const verify = { languages: ['en', 'fr'], hasScene: () => false, simulate: 1 }
  const report = validateProject(content, verify)
  assert.equal(report.valid, false)
  assert.equal(report.lines, 2)
  assert.equal(report.simulated, 0)
  const errors = report.issues.join('\n')
  for (const token of [
    'encounters.fog.waveNames',
    'late wave failure',
    '.by 找不到队员 absent',
    '.helpers 找不到队友 4',
    '@bad',
    'fr point',
    'fr guide',
    'rooms.ship.npcs.cat.lines[0].choices[0].lines[0].encounter',
    'splash',
    '.when',
  ])
    assert.ok(errors.includes(token), errors)
  assert.throws(() => assertProject(content, verify), /late wave failure/)
  assert.ok(!validateProject(content).issues.join('\n').includes('late wave failure'))
  assert.throws(() => assertProject(content, { simulate: -1 }), RangeError)
})
test('默认允许自定义渲染器、无战斗项目和语言回退。可选播放器检查对作者报错', () => {
  const c = invalid()
  c.rooms[0].npcs[0].lines = [{ text: '@guide' }]
  c.encounters = {}
  assert.ok(assertProject(c).valid)
  assert.ok(!validateProject(c, { player: true }).valid)
  assert.ok(!validateProject(null).valid)
  const extra = c.rooms[0].npcs[0].lines[0]
  extra.choices = [{ text: 'recur', lines: [extra] }]
  assert.ok(validateProject(c).issues.some((v) => v.includes('循环引用')))
})
test('全项目试跑采用新的战斗实例，脚本不会给作者的目录带来奖励、损伤或覆盖', () => {
  const before = JSON.stringify(project)
  const result = assertProject(project, { player: true, simulate: 20 })
  assert.equal(result.encounters, Object.keys(project.encounters).length)
  assert.equal(result.simulated, result.waves)
  assert.ok(result.lines > 70)
  assert.equal(JSON.stringify(project), before)
  assert.deepEqual(checkCatalogs({ game: { fr: { ok: 'Oui' } } }, { a: '@ok' }, []), [])
})

test('练习情境单独报告错误。未配置情境不改变正式战斗轮换', () => {
  const bad = {
    ...project.encounters.twins,
    scenarios: [
      { name: '空列表', turns: [] },
      { name: '', turns: [{}] },
      { name: '下标越界', turns: [{ commands: [{ kind: 'attack', target: 8 }] }] },
      { name: '不足TP', turns: [{ commands: [{ kind: 'magic', target: 0, index: 1 }] }] },
      { name: '只发言' },
    ],
    strategy: () => ({ lines: [{ text: '歇一下' }] }),
  }
  const report = validateProject({ ...project, encounters: { ...project.encounters, twins: bad } })
  for (let index = 0; index < bad.scenarios.length; index++) {
    assert.ok(
      report.issues.some((s) => s.includes('encounters.twins.scenarios[' + index + ']')),
      report.issues.join('\n'),
    )
  }
  assert.equal(bad.waves.length, 2)
})

test('预检按独立训练角色应用控制插件并定位首个故障波次', () => {
  const chosen = project.encounters.warden
  const c = {
    ...project,
    encounters: { warden: { ...chosen, waves: chosen.waves.slice(0, 1), scenarios: [] } },
    plugins: [
      {
        id: 'test/wind',
        api: 1,
        setup(api) {
          if (api.game.role === 'practice')
            api.forArenas((a, scope) =>
              a.motion.patch(() => {
                throw Error('bad gust')
              }, scope),
            )
        },
      },
    ],
  }
  const report = validateProject(c, { simulate: 0.1 })
  assert.equal(report.simulated, 0)
  assert.match(report.issues.join('\n'), /encounters.warden.waves\[0\].*soul.motion.*bad gust/)
})

test('作者可提供自己的声库，预检未选分支、富文本和复数译文中的声线编号', () => {
  const g = invalid()
  g.locales.en.record = { one: '{voice:off}Hello', other: '{voice:33}Hi{voice:33}.' }
  g.rooms[0].npcs[0].lines = [
    {
      text: '{voice:42}Hello',
      voice: 0,
      choices: [
        {
          text: 'Next',
          lines: [
            { voice: 21, text: '{voice:-1}?' },
            { voice: 0.5, text: '...' },
          ],
        },
      ],
    },
  ]
  const plain = validateProject(g).issues.filter((x) => x.includes('声线'))
  assert.equal(plain.length, 1)
  const checks = validateProject(g, { hasVoice: (v) => v === 0 || v === 42 }).issues.filter((x) =>
    x.includes('声线'),
  )
  assert.equal(checks.length, 4, JSON.stringify(checks))
  assert.ok(checks.some((x) => x.includes('.lines[0].voice 未注册声线 21')))
  assert.ok(checks.some((x) => x.includes('project.en.record.other 未注册声线 33')))
  assert.ok(checks.some((x) => x.includes('无效声线 {voice:-1}')))
  assert.ok(checks.some((x) => x.includes('.lines[1].voice 无效声线')))
})

test('默认播放器的多列与分页可通过预检，候场敌人不计入过时的三人限制', () => {
  const { moth } = project.encounters
  const heroes = Array.from(
    { length: 8 },
    (_, i) => project.heroes[i] ?? { ...project.heroes[0], id: 'guest' + i },
  )
  const enemies = Array.from({ length: 7 }, (_, i) => ({
    ...moth.enemies[0],
    id: 'moth' + i,
    reserve: i === 6,
  }))
  const p = { ...project, heroes, encounters: { ...project.encounters, moth: { ...moth, enemies } } }
  assert.ok(assertProject(p, { player: true }).valid)
})
