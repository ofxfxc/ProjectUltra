/** @file 夜班信使。将角色表里的纸上动作拆成躯干、脚、表情、信件与翅膀的位置。 */
export const rows = [
  'idle',
  'cast',
  'hurt',
  'rest',
  'glad',
  'left',
  'down',
  'up',
  'talk',
  'sleep',
  'run',
  'guard',
  'stand',
] as const
export type Moment = (typeof rows)[number]

export function pose(row: Moment, frame: number) {
  const angle = (frame * Math.PI) / 4,
    wave = Math.sin(angle)
  const walk = ['left', 'down', 'up', 'run'].includes(row),
    run = row === 'run'
  const casting = row === 'cast',
    hit = row === 'hurt',
    sleep = row === 'sleep',
    guard = row === 'guard'
  const front = row === 'down' || (row === 'stand' && frame >= 3 && frame < 6),
    back = row === 'up' || (row === 'stand' && frame >= 6)
  const side = !front && !back
  const jump = row === 'glad' ? [0, 1, -1, -3, -4, -3, -1, 1][frame] : 0
  const lean = casting
    ? [0, 1, 2, 2, -2, -1, 0, 0][frame]
    : hit
      ? [2, 3, 3, 2, 2, 1, 0, 0][frame]
      : run
        ? -2
        : 0
  const sag = hit
    ? [0, 1, 4, 3, 2, 2, 1, 0][frame]
    : row === 'rest'
      ? 3
      : sleep
        ? Math.min(frame * 2, 6)
        : 0
  const y =
    jump +
    sag +
    (walk ? Math.round(-Math.abs(wave) * (run ? 4 : 2)) : Math.round(Math.sin(angle - 1))) +
    (guard ? 2 : 0)
  const x = 32 + lean
  const stride = walk ? Math.round(wave * (side ? (run ? 8 : 5) : 2)) : 0
  const pace = walk ? Math.cos(angle) : 0
  const lift = casting
    ? [0, 3, 5, 7, 8, 6, 3, 0][frame]
    : row === 'glad'
      ? Math.round(-jump * 1.5)
      : guard
        ? 4
        : 0
  const flutter = Math.round(Math.sin(angle + 1) * 2)
  const eyes =
    hit && frame < 5
      ? 'hurt'
      : sleep || row === 'rest'
        ? 'closed'
        : row === 'glad'
          ? 'happy'
          : frame === 6 && !casting && !walk && !guard
            ? 'closed'
            : casting || guard
              ? 'focus'
              : 'open'
  return {
    row,
    frame,
    angle,
    x,
    y,
    back,
    side,
    front,
    walk,
    run,
    hit,
    guard,
    casting,
    sleep,
    eyes,
    jump,
    mouth: row === 'talk' ? [0, 1, 3, 2, 0, 1, 2, 1][frame] : row === 'glad' ? 1 : 0,
    lift,
    flutter,
    stride,
    pace,
    wing: Math.round(wave * (walk ? 3 : 2)) + lift,
    hat: Math.round(-Math.cos(angle) * 1) + (run ? 2 : 0),
  }
}
export type Pose = ReturnType<typeof pose>
