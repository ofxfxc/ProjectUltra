/** @file 纸鸥根据投递进度、队伍距离和机关状态改变路线与展翅节奏。 */
import { PoseTrack, UtilityAI, type ObjectLife, type World } from '../../engine/index.ts'

type Senses = {
  carried: boolean
  active: boolean
  waiting: boolean
  folded: boolean
  dist: number
  lit: boolean
}
const flock = new WeakMap<World, PoseTrack<'wing' | 'lift'>>()
export const posture = (w: World) => flock.get(w)?.pose

/** @brief 取信后纸鸥飞到队伍上方，绘制与交互标记使用同一高度。 */
export const flightLevel = (w: World, fold: number) =>
  38 + (posture(w)?.lift ?? 0) + (w.has('tide.mail') ? 46 * (1 - fold) : 0)

export function guide({ world: w, scope, id }: ObjectLife) {
  const brain = new UtilityAI<Senses>(scope, {
    id,
    margin: 6,
    snapshots: w.snapshots,
    actions: {
      bell: { score: (s) => (!s.active ? 66 : false) },
      guide: { score: (s) => (s.active && !s.carried ? 80 : false) },
      lighthouse: { score: (s) => (s.carried && !s.lit ? 76 : false) },
      greet: { score: (s) => (s.dist < 60 && s.waiting && !s.carried ? 98 : false), hold: 0.4 },
      home: { score: (s) => (s.lit ? 65 : false) },
      circle: { score: (s) => (!s.folded && s.dist > 212 ? 88 : false), hold: 0.43, cooldown: 1.6 },
    },
  })
  const wing = new PoseTrack<'wing' | 'lift'>(scope, {
    id: 'wings',
    initial: 'flap',
    snapshots: w.snapshots,
    phases: ['world'],
    clips: {
      flap: {
        repeat: 'loop',
        frames: [
          { value: { wing: 1, lift: 9 }, duration: 0.22, ease: 'smooth' },
          { value: { wing: -0.62, lift: 2 }, duration: 0.28, ease: 'smooth' },
          { value: { wing: 0.47, lift: 7 }, duration: 0.17 },
        ],
      },
      coast: {
        repeat: 'loop',
        frames: [
          { value: { wing: 0.2, lift: 5 }, duration: 0.88, ease: 'smooth' },
          { value: { wing: 0.38, lift: 2 }, duration: 0.9, ease: 'smooth' },
        ],
      },
      bow: {
        repeat: 'loop',
        frames: [
          { value: { wing: -0.35, lift: 3 }, duration: 0.4, ease: 'smooth' },
          { value: { wing: -0.45, lift: 0 }, duration: 0.68, ease: 'smooth' },
        ],
      },
    },
  })
  flock.set(w, wing)
  scope.own(() => {
    flock.delete(w)
  })
  scope.on(
    'npc:drive',
    ({ data }) => {
      const h = w.hero,
        n = data.npc
      const folded = w.has('tide.side')
      const action = brain.decide(
        {
          carried: w.has('tide.mail'),
          active: w.has('tide.rung'),
          waiting: h.walk < 0,
          folded,
          dist: Math.hypot(h.x - n.x, h.y - n.y),
          lit: w.has('tide.done'),
        },
        data.dt,
      )
      const goal =
        action === 'bell'
          ? { x: 322, y: 234 }
          : action === 'guide'
            ? { x: 410, y: folded ? 141 : 232 }
            : action === 'lighthouse'
              ? { x: 603, y: folded ? 240 : 225 }
              : action === 'home'
                ? { x: 487, y: 265 }
                : action === 'circle'
                  ? { x: h.x + (n.x > h.x ? 60 : -60), y: Math.max(209, h.y - 38) }
                  : undefined
      data.order = goal
        ? { goal, speed: action === 'circle' ? 164 : 104, contact: false }
        : { facing: h.x < n.x ? 'left' : 'right' }
      const flying = goal && Math.hypot(n.x - goal.x, n.y - goal.y) > 7
      const name = flying ? 'flap' : action === 'greet' ? 'bow' : 'coast'
      if (name !== wing.name) wing.play(name, { duration: 0.14 })
    },
    { target: id },
  )
}
