/** @file 小谱例只提供可编辑的数据。使用普通图形、触发和时间设置，实战不识别范例编号。 */
import {
  newCue,
  type Cue,
  type CueKind,
  type Chart,
  type Fire,
  type Source,
} from '../../project/chart/model.ts'
import { readChart } from '../../project/chart/read.ts'

export const sketches = ['fan', 'bloom', 'beam', 'orbit', 'answer'] as const
export type Sketch = (typeof sketches)[number]
export const cause = (
  from: string,
  on: Source['on'] = 'age',
  age = 520,
  limit = 8,
  consume = false,
): Source => ({ from, on, age, limit, consume })

export function sketch(name: Sketch): Chart {
  const rows: Cue[] = []
  function add<K extends CueKind>(kind: K, at: number, params: Partial<Extract<Cue, { kind: K }>> = {}) {
    const cue = Object.assign(newCue(kind, rows, at), params)
    rows.push(cue)
    return cue.id
  }
  function launch(at: number, spec: Partial<Fire>) {
    return add('fire', at, spec)
  }

  switch (name) {
    case 'fan':
      launch(400, {
        x: 0,
        y: 25,
        end: { x: 0, y: 75 },
        aim: 'soul',
        angle: -15,
        step: 10,
        spread: 65,
        repeat: 4,
        interval: 1080,
        count: 5,
        speed: 130,
        paint: 'ice',
      })
      launch(940, {
        x: 100,
        y: 75,
        end: { x: 100, y: 25 },
        aim: 'soul',
        angle: 15,
        step: -10,
        spread: 65,
        repeat: 4,
        interval: 1080,
        count: 4,
        speed: 130,
        paint: 'gold',
      })
      break
    case 'bloom': {
      const trunk = launch(200, {
        x: 18,
        y: 0,
        end: { x: 82, y: 0 },
        speed: 128,
        repeat: 5,
        count: 1,
        angle: 90,
        interval: 1040,
        size: 16,
        paint: 'gold',
        warning: 0,
      })
      launch(0, {
        when: cause(trunk, 'age', 520, 5, true),
        anchor: 'contact',
        x: 50,
        y: 50,
        angle: 0,
        spread: 360,
        count: 10,
        repeat: 1,
        speed: 85,
        turn: 32,
        shape: 'capsule',
        size: 5,
        length: 8,
        spin: 107,
        life: 2000,
        warning: 125,
      })
      add('mark', 0, { sound: 'bellLow', when: cause(trunk) })
      break
    }
    case 'beam': {
      add('frame', 100, { w: 184, h: 184, rotation: 45, sides: 8, duration: 900 })
      launch(600, {
        x: 50,
        y: 50,
        count: 1,
        repeat: 1,
        angle: 0,
        shape: 'capsule',
        speed: 0,
        length: 268,
        size: 8,
        spin: 35,
        persistent: true,
        warning: 900,
        life: 4050,
      })
      launch(1100, {
        x: 100,
        y: 15,
        end: { x: 100, y: 85 },
        angle: 180,
        speed: 94,
        repeat: 6,
        count: 2,
        spread: 12,
        interval: 630,
        paint: 'ice',
        warning: 0,
      })
      add('frame', 4400, { duration: 780 })
      break
    }
    case 'orbit': {
      add('heart', 0, { mode: 'gravity', pull: 'down' })
      launch(660, {
        x: 100,
        y: 94,
        angle: 180,
        shape: 'rect',
        size: 22,
        length: 10,
        count: 1,
        repeat: 2,
        speed: 129,
        interval: 1200,
        warning: 0,
      })
      add('heart', 3000, { mode: 'free' })
      add('frame', 3000, { sides: 12, w: 185, h: 185, rotation: 60, duration: 800 })
      launch(3500, {
        x: 50,
        y: 50,
        count: 7,
        repeat: 4,
        interval: 415,
        speed: 92,
        spread: 360,
        angle: 35,
        step: 13,
        turn: 18,
        warning: 320,
        life: 1400,
        paint: 'gold',
      })
      break
    }
    case 'answer': {
      const lamp = launch(200, {
        x: 100,
        y: 58,
        repeat: 5,
        count: 1,
        speed: 172,
        angle: 180,
        interval: 1020,
        warning: 0,
        paint: 'gold',
      })
      launch(220, {
        when: cause(lamp, 'graze', 0, 5),
        x: 50,
        y: 50,
        anchor: 'contact',
        aim: 'soul',
        rule: 'tp',
        count: 1,
        speed: 45,
        life: 1600,
        angle: 0,
        repeat: 1,
        warning: 0,
        damage: 3,
      })
      add('mark', 0, { sound: 'bellHigh', when: cause(lamp, 'graze') })
      break
    }
  }
  return readChart({ grid: false, duration: 6500, cues: rows })
}
