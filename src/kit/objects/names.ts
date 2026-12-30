/** @file 物件的创作工具用名。游戏内文字由剧本提供。 */
import type { FixtureIcon } from '../fixtures.ts'

export const fixtureNames = {
  lamp: ['潮灯', 'Tide lamp', '潮灯'],
  chest: ['宝箱', 'Treasure chest', '宝箱'],
  coin: ['铜币', 'Coin', '銅貨'],
  tea: ['热茶', 'Hot tea', '温かいお茶'],
  heart: ['心形果', 'Heart fruit', 'ハートの実'],
  notice: ['告示牌', 'Signpost', '立て札'],
  lever: ['拉杆', 'Lever', 'レバー'],
  fence: ['防波栏', 'Barrier', '防波柵'],
  flower: ['灯盏花', 'Starflower', '星の花'],
} satisfies Record<FixtureIcon, [string, string, string]>
