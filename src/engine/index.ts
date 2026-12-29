/** @file ProjectUltra 独立引擎入口，导入时不启动浏览器或游戏。 */
export * from './arena.ts'
export * from './combat.ts'
export * from './encounter.ts'
export * from './game.ts'
export * from './input.ts'
export { World, type WorldSave } from './world.ts'
export type { Actor, Direction, Rect, NPC, Room, Choice, Line, Exit, Dialogue } from './world/model.ts'
