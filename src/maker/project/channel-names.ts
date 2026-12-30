/** @file 通道别名只供人阅读。存档、动作信号和 Tiled 交换始终使用固定键。 */
import { object, pick, translated, valid, type Locale, type Translation } from './schema.ts'
import { channels, type Channel } from './signals.ts'

export const channelLimit = 26
export type ChannelNames = Partial<Record<Channel, Translation>>
export interface Legend {
  locale: Locale
  channelNames?: ChannelNames
}

/** @brief 别名可以留空。不跨语种回退，空白仅显示字母，避免把尚未发布的译文带入成品。 */
export function channelTitle(d: Legend, key: Channel) {
  const label = d.channelNames?.[key]?.[d.locale]?.trim()
  return label ? key + ' · ' + label : key
}
export function isChannel(key: string): key is Channel {
  return (channels as readonly string[]).includes(key)
}

/** @brief 只接受一行普通文本。空条目归一化为没有别名，释放被预留的通道。 */
export function readNames(input: unknown) {
  const src = object(input, 'channelNames')
  const names: ChannelNames = {}
  for (const [k, v] of Object.entries(src)) {
    const key = pick(channels, k, 'channelNames')
    const line = translated(v, channelLimit, 'channelNames.' + key)
    valid(!Object.values(line).some((s) => /[\x00-\x1f\x7f]/.test(s)), 'channelNames.' + key)
    if (Object.values(line).some((s) => s.trim())) names[key] = line
  }
  return Object.keys(names).length ? { channelNames: names } : {}
}
