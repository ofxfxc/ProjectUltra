/** @file 由本地文件显式加载受信任的独立 ES 模块。不要把存档、URL 或地图字段交给本接口。 */
import * as engine from '../engine/index.ts'
import * as paint from './paint.ts'
import { paintStrike } from './battle/timing.ts'
import { paintTargetBadge } from './battle/badges.ts'
import { paintPartyCard, partyCards } from './battle/hud.ts'
import { partyCardLayout } from './battle/cards.ts'
import { lifeText, paintPartyLife } from './battle/life.ts'
import { aimLayout, paintAim } from './battle/aim.ts'
import { targetLayout } from './battle/target-geometry.ts'
import { createStoryboard, scenePose, paintSceneTrack } from './storyboard.ts'
import { paintEntry, paintHelper } from './battle/entries.ts'
import { paintDescription } from './battle/description.ts'
import { paintTargetCaption, captionSpace } from './battle/target-caption.ts'
import { paintTarget, paintTargetStat } from './battle/targets.ts'
import { traceBoundary } from './arena/border.ts'
import { inventoryCards, paintInventoryCard } from './inventory-cards.ts'
import { enemyPlacement, enemySlots, partyAnchor, partyPlacement } from './battle/formation.ts'
import { paintHealthNumber } from './battle/numbers.ts'
import { tensionLevel, tensionLayout, tensionPoint, tensionRange } from './battle/gauge-geometry.ts'
import { tensionMarks, tensionMarkLayout, paintTensionMark } from './battle/gauge-marks.ts'
import { paintTensionLabel } from './battle/gauge-label.ts'
import { paintTension, paintTensionFill } from './battle/gauge.ts'
import { BattleLookStack } from './looks/stack.ts'
import { applyBattleLook } from './looks/bind.ts'
import { readBattleLook, lookFields } from './looks/model.ts'
import { visualEffects } from './visuals.ts'
import { styles } from './styles.ts'
import { savePoint } from './save/point.ts'
import { saveLayout, saveHit } from './save/layout.ts'
import { paintSavePoint } from './save/view.ts'
import { present, drawActivity } from './activity.ts'
import { drawArena } from './arena/view.ts'
import { practiceFrame } from './practice.ts'
import { soulHint } from './arena/abilities.ts'
import { controlEvents } from './controls/panels.ts'
import { buttonLabel, faceLabels, keyLabel } from './controls/legend.ts'
import { paintFaceButtons } from './controls/plate.ts'
import { titlePages } from './title/pages.ts'
import { titleLayout, titleHit } from './title/layout.ts'
import { titlePanel } from './title/screen.ts'
import { paintTitle } from './title/view.ts'
import { titleSky } from './title/sky.ts'
import { actorMarkBox, paintActorMark, actorIcons } from './effects/marks.ts'
import { localMatrix, actorBounds } from './effects/local-pose.ts'
import { PaintLayer, layers } from './layers.ts'
import { drawParticles } from './effects/particles.ts'
import { actionPose } from './effects/windup.ts'
import { sfx, playEffect, composeLoop, arrangeLoop, voiceBank, decodeAudio } from './audio.ts'
import { sceneLoop, tempo } from './sound/music.ts'
import { voicePCM, voices } from './sound/voice.ts'
import { drawTiles } from './tiles.ts'
import { readSpriteAsset, reviseSprite, createSpriteAsset, spritePixels } from '../author/art.ts'
import { readArtBook } from '../author/cast.ts'
import { spriteInkBounds } from './sprite-bounds.ts'
import {
  drawAsset,
  drawAssetRegion,
  prepareSprite,
  sampleSprite,
  sampleSpriteFrame,
  spriteBounds,
} from './sprite-art.ts'
import { costumeFrame } from './costume.ts'
import { artStyle, costumeBounds, applyArt, lookupArt, npcCostume } from './wardrobe.ts'
import { watchUnitCues } from './battle/unit-cues.ts'
import { battleSlots, fireBattleArt } from './battle/relations.ts'
import { SpriteDirector } from './director.ts'
import { bindSpriteTrack } from './sprite-track.ts'
import { drawSprite } from './sheet.ts'
import { fitLabel, label } from './typography.ts'
import { PixelFrames } from './space/frames.ts'
import { PixelModel } from './space/model.ts'
import { PixelStage } from './space/stage.ts'
import { pixelTexture, bakePixels } from './space/billboard.ts'
import { SpriteCache } from './cache.ts'

/** @brief 与播放器共享的引擎类和画笔。离线插件无需重复打包底层实现。 */
export function pluginKit() {
  return Object.freeze({
    engine,
    paint,
    layers,
    styles,
    visualEffects,
    applyBattleLook,
    BattleLookStack,
    readBattleLook,
    lookFields,
    traceBoundary,
    partyCards,
    inventoryCards,
    paintInventoryCard,
    enemyPlacement,
    enemySlots,
    partyAnchor,
    partyPlacement,
    paintHealthNumber,
    paintTension,
    paintTensionFill,
    paintTensionLabel,
    tensionMarks,
    tensionMarkLayout,
    paintTensionMark,
    tensionLayout,
    tensionLevel,
    tensionPoint,
    tensionRange,
    paintStrike,
    paintTarget,
    paintTargetStat,
    createStoryboard,
    scenePose,
    paintSceneTrack,
    paintEntry,
    paintHelper,
    paintDescription,
    paintTargetCaption,
    captionSpace,
    partyCardLayout,
    lifeText,
    paintPartyLife,
    paintPartyCard,
    aimLayout,
    paintAim,
    targetLayout,
    paintTargetBadge,
    PaintLayer,
    actorMarkBox,
    paintActorMark,
    actorIcons,
    localMatrix,
    actorBounds,
    present,
    drawActivity,
    drawArena,
    soulHint,
    practiceFrame,
    titlePages,
    controlEvents,
    buttonLabel,
    keyLabel,
    faceLabels,
    paintFaceButtons,
    titleLayout,
    titleHit,
    titlePanel,
    paintTitle,
    titleSky,
    savePoint,
    saveLayout,
    saveHit,
    paintSavePoint,
    drawParticles,
    actionPose,
    sfx,
    playEffect,
    composeLoop,
    arrangeLoop,
    sceneLoop,
    tempo,
    voiceBank,
    voicePCM,
    voices,
    decodeAudio,
    readSpriteAsset,
    reviseSprite,
    createSpriteAsset,
    spritePixels,
    readArtBook,
    drawAsset,
    drawAssetRegion,
    prepareSprite,
    sampleSprite,
    sampleSpriteFrame,
    spriteBounds,
    spriteInkBounds,
    costumeFrame,
    artStyle,
    applyArt,
    costumeBounds,
    lookupArt,
    npcCostume,
    bindSpriteTrack,
    watchUnitCues,
    battleSlots,
    fireBattleArt,
    SpriteDirector,
    drawSprite,
    drawTiles,
    fitLabel,
    label,
    SpriteCache,
    PixelFrames,
    PixelStage,
    PixelModel,
    pixelTexture,
    bakePixels,
  })
}

/** @brief 传给 ES 模块默认工厂的参数。 */
export type PluginKit = ReturnType<typeof pluginKit>
/** @brief 单文件 ESM 可默认导出插件、插件数组或工厂。工厂可以在安装前异步准备资源。 */
export type PluginModule =
  | engine.Plugin
  | readonly engine.Plugin[]
  | ((
      kit: PluginKit,
    ) => engine.Plugin | readonly engine.Plugin[] | Promise<engine.Plugin | readonly engine.Plugin[]>)

/**
 * @brief 加载用户选择并信任的本地模块。模块在当前页面执行，拥有页面的脚本权限。
 * @details 必须将依赖预打包为一个 ESM 文件。Blob URL 只在求值时存活，不自动存储或重新执行插件。
 */
export async function readPlugin(file: Blob): Promise<readonly engine.Plugin[]> {
  if (!(file instanceof Blob) || !file.size) throw new TypeError('需要非空的本地插件文件')
  const url = URL.createObjectURL(file.slice(0, file.size, 'text/javascript'))
  try {
    const entry: PluginModule = (await import(url)).default
    const value = typeof entry === 'function' ? await entry(pluginKit()) : entry
    const plugins: readonly engine.Plugin[] = Array.isArray(value) ? value : [value as engine.Plugin]
    if (!plugins.length || plugins.some((p) => !p || typeof p.setup !== 'function'))
      throw new TypeError('ESM default 缺少插件 setup')
    return plugins
  } finally {
    URL.revokeObjectURL(url)
  }
}
