/** @file ProjectUltra 独立引擎入口，导入时不启动浏览器或游戏。 */
export { Transform3, type Pose3 } from './view/transform.ts'
export {
  WorldCamera,
  worldCamera,
  type CameraInput,
  type SurfaceHit,
  type ViewOptions,
  type WorldPick,
} from './view/world-camera.ts'
export { CameraDirector, type CameraShot } from './view/director.ts'
export { CameraFollow, type FollowOptions } from './view/follow.ts'
export { CameraRig, type CameraOptions } from './view/rig.ts'
export type { CameraMove, CameraFrame, CameraEvents } from './view/events.ts'
export * from './arena.ts'
export {
  Projection,
  flatView,
  type CameraPose,
  type Point3,
  type Position3,
  type PickRay,
  type Projected,
} from './view/projection.ts'
export * from './animation.ts'
export { PoseTrack } from './motion/track.ts'
export type { Pose, PoseOptions, PoseView, Blend, PlayRequest, AnimationEvents } from './motion/model.ts'
export * from './logic/utility.ts'
export { crossedLevels } from './logic/levels.ts'
export * from './logic/triggers.ts'
export * from './logic/event-window.ts'
export type { TriggerTiming, TriggerState, TriggerEdge } from './logic/edge.ts'
export * from './logic/playlist.ts'
export { StateMachine } from './logic/machine.ts'
export type {
  StateChange,
  StateContext,
  StateEvents,
  StateView,
  StateOptions,
  StateNode,
  StateRule,
} from './logic/model.ts'
export * from './choreography.ts'
export * from './combat.ts'
export { describeEffect, describeItem } from './combat/description.ts'
export * from './campaign.ts'
export { Navigation } from './world/navigation.ts'
export { objectBody, interactionPoint, npcContactRadius } from './world/body.ts'
export { openGround, type GroundSearch } from './world/ground.ts'
export type { DropEntry, DropEvents, DropRequest, DropResult } from './world/drops.ts'
export type { Loot, LootEvents, PickupRequest, PickupResult } from './world/loot.ts'
export type { CampaignEvents, Quote, Transaction } from './transactions.ts'
export * from './encounter.ts'
export * from './game.ts'
export {
  readSaveFile,
  writeSaveFile,
  saveFileLimit,
  type SaveFileInfo,
  type SaveFileResult,
  type SaveFilePreview,
  type SaveFileOutput,
} from './portable.ts'
export type {
  Checkpoints,
  CheckpointStore,
  CheckpointResult,
  CheckpointInfo,
  CheckpointRequest,
  CheckpointEvents,
} from './archive.ts'
export type {
  PanelPage,
  PanelContext,
  PanelControls,
  PanelEntry,
  PanelTab,
  Panel,
  PanelSelection,
  StorageSelection,
  StoreSelection,
  PanelEvents,
} from './panels.ts'
export { PanelStack, type PanelView, type PanelResult, type CustomPage } from './panel-stack.ts'
export { recruits, type Recruit, type Recruits, type RecruitEntry } from './recruits.ts'
export * from './input.ts'
export { gamepadActions, MenuRepeat, padDirection, type PadSample } from './controls.ts'
export * from './i18n.ts'
export { engineMessages } from './locales/index.ts'
export {
  World,
  type WorldContext,
  type WorldSave,
  type AgentSave,
  type SignalSink,
  type FieldSignal,
  type Behaviour,
} from './world.ts'
export type {
  Actor,
  Footprint,
  FollowRules,
  Pursuit,
  Patrol,
  Direction,
  Rect,
  NPC,
  Interaction,
  Room,
  Choice,
  Line,
  Exit,
  Dialogue,
  Condition,
  Gate,
  Verdict,
  Presentation,
  Event,
} from './world/model.ts'
export {
  PlatformMotion,
  type PlatformOptions,
  type PlatformControl,
  type PlatformJump,
  type PlatformContact,
} from './physics/platform.ts'
export { PlatformParty, type CompanionOptions } from './physics/companions.ts'
export { SceneSnapshots, type SceneSnapshot, type SceneData } from './world/snapshots.ts'
export type {
  FollowerOrder,
  FollowerStatus,
  FollowerRequest,
  FollowerChange,
  FollowerMove,
  FollowerSave,
} from './world/orders.ts'
export type {
  NpcCommand,
  NpcPlan,
  NpcStop,
  NpcJourney,
  NpcFinish,
  NpcStatus,
  NpcRequest,
  NpcChange,
} from './world/itinerary.ts'
export type { NpcOrder, NpcDrive, NpcMotion, NpcOutcome } from './world/steering.ts'
export type { Pressure, Obstacle } from './world/pressure.ts'
export { advanceGait, restGait } from './world/gait.ts'
export { walking, type Drive, type Velocity, type Movement } from './world/drive.ts'
export { sightArea, canSee, type Observer } from './world/sight.ts'
export * from './pattern.ts'
export * from './typewriter.ts'
export * from './text-layout.ts'
export * from './tiled.ts'
export { tileWindow, pickTiles, type TileHit, type PickTilesOptions } from './tiles/view.ts'
export { TileChunks, type TileChunk } from './tiles/chunks.ts'
export type { TileCell, TileDelta, TileEdit, TilePlane } from './tiles/surface.ts'
export { bindTiles, type TileRule, type TileBinding } from './tiles/binding.ts'
export type { TileBoard, TileChange, TileRequest, TileCrossing } from './tiles/board.ts'
export * from './cutscene.ts'
export * from './sprite.ts'
export * from './replay.ts'

export * from './events/index.ts'
export { PluginHost, PluginContext, pluginAPI, type Plugin } from './plugins.ts'
export type {
  WorldEvents,
  RoomVisit,
  WorldInput,
  Travel,
  StoryAction,
  StoryFacts,
  DialogueDecision,
} from './world/events.ts'
export type { Entity, ObjectChange, Prefab, Prefabs } from './world/objects.ts'
export type { ObjectRequest } from './world/events.ts'
export type { ObjectLife } from './world/behaviour.ts'
export {
  watch,
  sceneSubjects,
  type Subject,
  type SubjectFilter,
  type Sensor,
  type Observation,
  type Detection,
} from './world/sensors.ts'
export {
  CommandTree,
  type NativeAction,
  type CommandContext,
  type CommandNode,
  type CommandEntry,
  type CommandSource,
  type CommandTransform,
} from './encounter/tree.ts'
export type {
  BattleEvents,
  BattleInput,
  MenuSelection,
  MenuContact,
  ActionCue,
  PlanRequest,
  Departure,
} from './encounter/events.ts'
export type { EnemyLife, MoveLife } from './encounter/events.ts'
export {
  Particles,
  type ParticleSeed,
  type Particle,
  type ParticleEvents,
  type ParticleOptions,
} from './particles.ts'
