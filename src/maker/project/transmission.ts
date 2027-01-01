/** @file 对白、行动与选招可写入同一批剧情标记。接收端分别决定即时或胜利后提交。 */
import { channels, writes, type Channel, type Write } from './signals.ts'
import { pick, object } from './schema.ts'
export interface Transmission {
  channel: Channel
  write: Write
}
/** @brief 保留字段路径，防止导入的错误通道静默落到默认值。 */
export function readTransmission(value: unknown, path: string): Transmission {
  const row = object(value, path)
  return {
    channel: pick(channels, row.channel, path + '.channel'),
    write: pick(writes, row.write, path + '.write'),
  }
}
