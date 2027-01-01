/** @file 只读开场预览。没有键盘、正常档位、外部脚本或游戏主循环。 */
import { Game, I18n } from '../../engine/index.ts'
import { playerMessages, StoryProfile, titlePreview } from '../../player/index.ts'
import { fresh } from '../defaults.ts'
import { makeGame } from '../project/game.ts'
import type { Draft, Locale } from '../project/draft.ts'
import { openingFor } from '../project/opening.ts'

/** @brief 预览语言和游戏里的默认语言分开选择。所有档位虚拟且为空。 */
export function previewOpening(canvas: HTMLCanvasElement, d: Draft, locale: Locale) {
  const setup = openingFor(d)
  const c = canvas.getContext('2d')
  if (!setup || !c) return () => {}
  // 只借用作品名和副标题。允许在战斗、地图或任务仍在编辑时预览，不必编译其他玩法。
  const model = fresh(locale)
  model.id = d.id
  model.lines[locale].title = d.lines[locale].title
  if (d.opening?.subtitle) model.opening = { ...d.opening, art: undefined }
  const p = makeGame(model)
  const game = new Game({ ...p, plugins: [] }, undefined, new I18n(locale, playerMessages, p.locales))
  const profile = new StoryProfile(d.id, {
    storage: null,
    files: {
      slots: setup.slots,
      read: () => null,
      write() {
        throw Error('只读预览')
      },
    },
  })
  game.checkpoints.connect(profile.files)
  try {
    const player = titlePreview(game, { ...setup, profile, credits: () => {} })
    const start = performance.now()
    let raf = 0,
      previous = -Infinity
    const tick = (now: number) => {
      if (game.scope.disposed) return
      if (now - previous >= 1000 / 24) {
        c.imageSmoothingEnabled = false
        player.draw(c, (now - start) / 1000)
        previous = now
      }
      if (!setup.still) raf = requestAnimationFrame(tick)
    }
    tick(start)
    return () => {
      if (raf) cancelAnimationFrame(raf)
      player.dispose()
      game.dispose()
    }
  } catch (error) {
    game.dispose()
    throw error
  }
}
