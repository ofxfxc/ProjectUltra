/** @file 三语译文与休息席的发布边界。 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { unzipSync, strFromU8 } from 'fflate'
import { issue, gamePage, gameArchive, importFile, draftText } from '../src/maker/files.ts'
import { fresh } from '../src/maker/defaults.ts'
import { newCrew, newMember } from '../src/maker/project/crew/model.ts'
const kit = { files: { 'src/page.html': '<!-- SCRIPT -->' }, library: 'game.tgz', tgz: '', font: '' }
function story() {
  const d = fresh()
  d.multilingual = true
  const crew = (d.crew = newCrew())
  crew.count = 3
  crew.members.push(newMember(2), newMember(3))
  const text = (v) => ({ 'zh-CN': v, en: v, ja: v })
  crew.members[3].name = text('PRIVATE')
  crew.members[3].spells = [42]
  crew.members[2].spells = [75]
  crew.statuses = [
    { id: 8, name: text('PRIVATE'), turns: 2 },
    { id: 13, name: text('Sun'), turns: 1 },
  ]
  crew.spells = [
    { id: 42, name: text('PRIVATE'), cost: 8, side: 'party', apply: 8 },
    { id: 75, name: text('Dawn'), hint: text(''), cost: 12, side: 'enemy', dispel: 13 },
  ]
  return d
}
test('发行只选用上场成员的魔法和关联状态，支持发布时定位译文与稳定编号', () => {
  const d = story(),
    c = d.crew
  c.spells[0].name.en = ''
  c.statuses[0].name.ja = '{secret}'
  assert.equal(issue(d), undefined)
  for (const [i, key, words] of [
    [2, 'crew.memberName', c.members[2].name],
    [74, 'crew.spellName', c.spells[1].name],
    [12, 'crew.statusName', c.statuses[1].name],
  ]) {
    const original = words.ja
    words.ja = ' '
    assert.deepEqual(issue(d), { locale: 'ja', key, reason: 'empty', actIndex: i })
    assert.throws(() => gamePage(d, kit), /text/)
    words.ja = original
  }
  c.spells[1].hint.en = '{PRIVATE}'
  assert.deepEqual(issue(d), { locale: 'en', key: 'crew.spellHint', actIndex: 74, reason: 'braces' })
  d.multilingual = false
  c.statuses[1].name.ja = 'PRIVATE'
  c.members[2].name.en = 'PRIVATE'
  c.spells[1].name.ja = 'PRIVATE'
  const before = structuredClone(d)
  const html = gamePage(d, kit)
  assert.doesNotMatch(html, /PRIVATE|secret/)
  const out = importFile(html)
  assert.deepEqual(
    out.crew.spells.map((a) => a.id),
    [75],
  )
  assert.deepEqual(
    out.crew.statuses.map((a) => a.id),
    [13],
  )
  assert.equal(out.crew.members.length, 3)
  const copy = strFromU8(unzipSync(gameArchive(d, kit))['src/draft.json'])
  assert.doesNotMatch(copy, /PRIVATE|secret/)
  assert.deepEqual(importFile(copy), out)
  assert.deepEqual(d, before)
  assert.deepEqual(importFile(draftText(d)), d)
})
test('独行作品不需要同伴译文。重新启用成员时会恢复检查', () => {
  const d = story()
  d.crew.count = 1
  d.lines.en.friend = '{PRIVATE}'
  assert.equal(issue(d), undefined)
  assert.doesNotMatch(gamePage(d, kit), /PRIVATE/)
  d.crew.count = 2
  assert.equal(issue(d).key, 'friend')
})
