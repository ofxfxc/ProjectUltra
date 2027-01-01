/** @file 弹幕时间轴公开入口。纯数据可离线校验并编译成标准 Pattern，导入时不会创建游戏、画布或音频。 */
export {
  createChart,
  newCue,
  controls,
  soundKeys,
  type Chart,
  type Cue,
  type CueKind,
  type Source,
  type Schedule,
  type Fire,
  type Frame,
  type Heart,
  type Mark,
} from './model.ts'
export { readBacking, waveNameLimit, brushes, backingBounds, type WaveBacking } from './backing.ts'
export { channels, writes, type Channel, type Write } from './signals.ts'
export { readChart, budget } from './read.ts'
export { chartPattern, type ChartOptions } from './runtime.ts'
export { type ChartEvent, type Played } from './events.ts'
export { type Impact } from './aim.ts'
export { pictureOf, type Picture } from './image.ts'
export { inkForShots } from './painter.ts'
export { onCue, type ChartStages } from './listen.ts'
export { shareChart, readChartFile, mergeCharts, type ChartFile } from './file.ts'
