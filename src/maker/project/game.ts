/** @file 把可编辑的一幕改编为普通的 Project，不依赖创作页 DOM。 */
import type { Project, Plugin } from '../../engine/index.ts'
import { inkForShots } from '../../chart/index.ts'
import { counterPlugin } from './supplies/front.ts'
import { compileSupplies, supplyLines } from './supplies/cast.ts'
import { roomLogic } from './logic/runtime.ts'
import { lensPlan } from './lens/binding.ts'
import { storyboards } from './storyboards.ts'
import { performances } from './performances.ts'
import { costumes } from './costumes.ts'
import type { LookPreview } from './move-look.ts'
import { appearance } from './appearance.ts'
import { messages } from '../../../starter/src/messages.ts'
import { languages, type Draft } from './draft.ts'
import { attachments } from './attachments.ts'
import { pinned } from './pin.ts'
import { weatherPlan } from './weather.ts'
import { groundStory } from './ground-story.ts'
import { geography } from './geography.ts'
import { districts, nameOfRoom, scenery } from './atlas.ts'
import { compileCrew, crewLines } from './crew/cast.ts'
import { battleSettings, spellName } from './tuning.ts'
import { lineups } from './lineups.ts'
import { settleBattles } from './settlement.ts'
import { ensemble } from './ensemble.ts'
import { fieldText, packageDrop } from './fixtures.ts'
import { prizePrefab, scenePieces } from './use-piece.ts'
import { speechPanels } from './speech-panel.ts'
import { stageBlocking } from './blocking.ts'
import { battleCircuit, usesMarkers } from './circuit.ts'
import { remarks } from './reactions.ts'

const effect = { plain: '', shake: '{shake:1}', wave: '{wave:2}', gold: '{color:#ffcd57}' }

/** @brief 作品、编辑预览、正式单页与独立工程共用的游戏入口。 */
export function makeGame(
  draft: Draft,
  options: { arrival?: boolean; lookPreview?: LookPreview } = {},
): Project {
  const { locale } = draft
  const places = districts(draft)
  const pieces = scenery(draft)
  const locales = Object.fromEntries(
    (draft.multilingual ? languages : [locale]).map((tag) => {
      const lines = draft.lines[tag]
      return [
        tag,
        {
          ...messages[tag],
          ...(draft.opening?.subtitle && !draft.opening.paused
            ? { 'opening.caption': draft.opening.subtitle[tag].trim() || ' ' }
            : {}),
          pierSoothe: spellName(tag),
          ...lines,
          ...Object.fromEntries(
            draft.waves.flatMap((w, i) =>
              w.names ? [['pattern.' + (i + 1), w.names[tag]?.trim() || lines.rain]] : [],
            ),
          ),
          ...remarks(draft, tag),
          ...crewLines(draft, tag),
          ...supplyLines(draft.supplies, tag),
          ...Object.fromEntries(
            (draft.lineups ?? [])
              .filter((g) => g.flavor)
              .map((g) => [g.id + '.flavor', g.flavor?.[tag].trim() || lines.flavor]),
          ),
          ...Object.fromEntries(places.map(([id]) => ['map.' + id, nameOfRoom(draft, id, tag)])),
          ...(pieces.length ? fieldText(draft, tag) : {}),
          hello: effect[draft.effect] + lines.hello,
        },
      ]
    }),
  )
  const plugins: Plugin[] = []
  const stores = counterPlugin(draft.supplies, draft.art)
  if (stores) plugins.push(stores)
  const blocking = stageBlocking(draft)
  if (blocking) plugins.push(blocking)
  if (draft.art) {
    plugins.push(costumes(draft.art))
    if (draft.waves.some((w) => w.chart)) plugins.push(inkForShots(draft.art))
  }
  const colors = appearance(draft, options.lookPreview)
  if (colors) plugins.push(colors)
  if (places.some(([, page]) => page.map.ground)) plugins.push(groundStory(draft))
  if (pieces.length) plugins.push(scenePieces(draft))
  if (places.some(([, page]) => page.lens)) plugins.push(lensPlan(draft))
  if (places.some(([, page]) => page.logic?.length)) plugins.push(roomLogic(draft))
  const panels = speechPanels(pieces)
  if (panels) plugins.push(panels)
  const scenes = storyboards(pieces, draft.art)
  if (scenes) plugins.push(scenes)
  if (pieces.some(pinned)) plugins.push(attachments(draft))
  if (places.some(([, page]) => page.climate)) plugins.push(weatherPlan(draft))
  const reels = draft.art && Object.values(draft.art.bindings).some((b) => b.routes?.length)
  if (
    draft.tactics ||
    draft.actSet?.actions.some((a) => a.tests?.length || a.send) ||
    draft.foes?.length ||
    reels ||
    usesMarkers(draft) ||
    draft.lineups?.some((g) => g.mix)
  )
    plugins.push(battleCircuit(draft))
  if (draft.lineups?.some((g) => g.settlement || g.payouts)) plugins.push(settleBattles(draft))
  if (reels && draft.art) plugins.push(performances(draft.art, options.arrival))
  return {
    id: draft.id,
    locale,
    locales,
    ...(plugins.length ? { plugins } : {}),
    ...(pieces.length ? { prefabs: { [prizePrefab]: packageDrop } } : {}),
    heroes: compileCrew(draft),
    ...compileSupplies(draft.supplies),
    battleRules: battleSettings(draft.tuning),
    encounters: Object.fromEntries(lineups(draft).map(({ id }) => [id, ensemble(draft, id)])),
    rooms: geography(draft),
  }
}
