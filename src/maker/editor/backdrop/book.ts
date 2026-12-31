/** @file 战斗布景在独立草稿中编辑。快照不复制图集像素，层号在换位时保持稳定。 */
import { Journal } from '../journal.ts'
import { stageLimit, nextLayer, type BattleScene, type SceneLayer } from '../../project/backdrop.ts'
import type { Lineup } from '../../project/lineups.ts'
import type { ArtSource } from '../../../author/index.ts'

type Snapshot = { scene: BattleScene; at: number }
export class BackdropBook extends Journal<Snapshot> {
  constructor(source?: BattleScene, focus?: string) {
    const scene = source ? structuredClone(source) : { grid: 'off' as const, layers: [] }
    super({
      scene,
      at: Math.max(
        0,
        scene.layers.findIndex((l) => l.id === focus),
      ),
    })
  }
  get scene() {
    return this.state.scene
  }
  get index() {
    return this.state.at
  }
  get row() {
    return this.scene.layers[this.index] as SceneLayer | undefined
  }
  select(index: number) {
    if (this.scene.layers[index]) this.state = { ...this.state, at: index }
    this.split()
  }
  private write(scene: BattleScene, at: number, group?: string) {
    return (
      (this.index !== at || JSON.stringify(this.scene) !== JSON.stringify(scene)) &&
      this.commit({ scene, at }, group)
    )
  }
  edit(fn: (row: SceneLayer) => void, group?: string) {
    if (!this.row) return false
    const scene = structuredClone(this.scene)
    fn(scene.layers[this.index])
    return this.write(scene, this.index, group)
  }
  setGrid(grid: BattleScene['grid']) {
    return this.write({ ...this.scene, grid }, this.index)
  }
  add(source: ArtSource, copy = false) {
    if (this.scene.layers.length >= stageLimit) return false
    const scene = structuredClone(this.scene)
    const row = nextLayer(scene.layers, source)
    const next = copy && this.row ? { ...structuredClone(this.row), id: row.id } : row
    const i = this.row ? this.index + 1 : 0
    scene.layers.splice(i, 0, next)
    return this.write(scene, i)
  }
  remove() {
    if (!this.row) return false
    const scene = structuredClone(this.scene)
    scene.layers.splice(this.index, 1)
    return this.write(scene, Math.max(0, Math.min(this.index, scene.layers.length - 1)))
  }
  shift(n: -1 | 1) {
    const dest = this.index + n
    if (!this.row || !this.scene.layers[dest]) return false
    const scene = structuredClone(this.scene)
    const [row] = scene.layers.splice(this.index, 1)
    scene.layers.splice(dest, 0, row)
    return this.write(scene, dest)
  }
  save(group: Lineup) {
    if (this.scene.layers.length) group.backdrop = structuredClone(this.scene)
    else delete group.backdrop
  }
}
