/** @file 与游戏版本配套的无伤输入与译文。 */
import { project } from '../../src/example/project.ts'
import { playerMessages } from '../../src/player/locales/index.ts'
import { siteMessages } from '../../src/locales/index.ts'
import { I18n, practiceName } from '../../src/engine/index.ts'
import { exportTranslation, readTranslation } from '../../src/author/index.ts'
import demos from '../../src/example/demos.json' with { type: 'json' }
import { verifyDemos } from '../demos.mjs'

/** @brief 用真实词典和回放生成材料与目录，展示名称保留各语言译文。 */
export async function catalog(save) {
  const tr = new I18n('en', playerMessages, siteMessages, project.locales)
  const reference = exportTranslation(project.id, tr)
  const locales = []
  const cast = {}
  const names = {
    loy: 'hero.loy',
    fei: 'hero.fei',
    miru: 'hero.miru',
    guide: 'npc.guide',
    vendor: 'npc.vendor',
    sniplet: 'snip.solo',
    'sniplet-a': 'snip.a',
    'sniplet-b': 'snip.b',
    moth: 'moth.name',
    warden: 'warden.name',
    maestro: 'maestro.name',
    angler: 'angler.name',
    stamp: 'tide.stamper',
    tock: 'tide.keeper',
    paper: 'tide.gull',
    cloche: 'relay.bell',
    reel: 'relay.reel',
    courier: 'relay.misaki',
    record: 'relay.record',
    phone: 'relay.phone',
    ledger: 'relay.book',
    exchange: 'relay.desk',
    letter: 'tide.letter',
    star: 'tide.star',
    boat: 'tide.boat',
  }
  for (const tag of Object.keys(project.locales)) {
    const file = readTranslation(reference, exportTranslation(project.id, tr, tag))
    const src = 'locales/' + file.locale + '.json'
    await save(src, file)
    cast[tag] = Object.fromEntries(Object.entries(names).map(([id, key]) => [id, file.messages[key]]))
    locales.push({ name: file.locale, src, count: Object.keys(file.messages).length })
  }
  const waves = []
  for (const tape of verifyDemos(project, demos)) {
    const spec = project.encounters[tape.encounter]
    const slot = String(tape.wave + 1).padStart(2, '0')
    const src = 'waves/' + tape.encounter + '-' + slot + '.json'
    const names = {}
    for (const { name } of locales) {
      tr.use(name)
      const group = spec.enemies.map((e) => tr.resolve(e.name)).join(' / ')
      const title = practiceName(spec, tape.wave)
      names[name] = group + ' · ' + slot + (title ? ' ' + tr.resolve(title) : '')
    }
    await save(src, tape)
    waves.push({
      encounter: tape.encounter,
      wave: tape.wave,
      frames: tape.frames,
      grazes: tape.result.grazes,
      src,
      names,
    })
  }
  waves.sort((a, b) => (a.src < b.src ? -1 : a.src > b.src ? 1 : 0))
  return { project: project.id, locales, cast, waves }
}
