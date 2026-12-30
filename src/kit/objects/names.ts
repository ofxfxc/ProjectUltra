/** @file 物件的创作工具用名。游戏内文字由剧本提供。 */
import type { FixtureIcon } from '../fixtures.ts'

export const fixtureNames = {
  arch: ['星锁门', 'Starlit door', '星の扉'],
  lamp: ['潮灯', 'Tide lamp', '潮灯'],
  chest: ['宝箱', 'Treasure chest', '宝箱'],
  coin: ['铜币', 'Coin', '銅貨'],
  tea: ['热茶', 'Hot tea', '温かいお茶'],
  heart: ['心形果', 'Heart fruit', 'ハートの実'],
  notice: ['告示牌', 'Signpost', '立て札'],
  lever: ['拉杆', 'Lever', 'レバー'],
  fence: ['防波栏', 'Barrier', '防波柵'],
  lantern: ['纸灯笼', 'Paper lantern', 'ちょうちん'],
  well: ['石井', 'Stone well', '石の井戸'],
  bowl: ['青瓷碗', 'Porcelain bowl', '青磁の椀'],
  frog: ['小青蛙', 'Tree frog', 'アマガエル'],
  flower: ['灯盏花', 'Starflower', '星の花'],
} satisfies Record<FixtureIcon, [string, string, string]>

/** @brief 同一图案有两套稳定姿势时，图集和地图检查器同时提供状态切换。 */
export function hasActivePose(icon: FixtureIcon) {
  return [
    'lamp',
    'chest',
    'lever',
    'fence',
    'flower',
    'lantern',
    'well',
    'bowl',
    'frog',
    'arch',
  ].includes(icon)
}
