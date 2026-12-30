/** @file 弹幕标记与剧情开关共用的十六路信号格式。标记不自动写入存档。 */
/** @brief 标记轨与一幕剧场共用的可选通道名。自定义信号也可直接按轨道标识分派。 */
export const channels = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
] as const
/** @brief 标记携带的三种开关操作。 */
export const writes = ['on', 'off', 'toggle'] as const
/** @brief 标记传出的通道标识。 */
export type Channel = (typeof channels)[number]
/** @brief 打开、关闭或反转。读取标记本身没有副作用。 */
export type Write = (typeof writes)[number]
