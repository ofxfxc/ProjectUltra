/** @file 独立目录的玩家说明。由游戏负责按键配置和剧情帮助。 */
import type { Identity } from './settings.ts'

/** @brief 保留作者选择的作品名、版本、可执行文件和存档目录，不推断公司名称或权利归属。 */
export function instructions(game: Identity, exe: string, hasCredits: boolean) {
  return [
    game.name + ' · ' + game.version,
    'Game/' + exe,
    '',
    '打开 Game 文件夹里的程序，请保留整个文件夹。进入游戏后按 F9 切换整数像素，F10 切换纯画面，F11 切换全屏。同一个键可恢复原来的界面。',
    '切换设备、版本或卸载前，请先在游戏里导出进度。请勿把个人存档发到公开讨论区。',
    '',
    'Run the program inside Game. Keep that folder intact. F9 toggles whole pixels, F10 fits the game to the window, F11 toggles fullscreen. Press the same key again to go back.',
    'Back up your saves in the game before updating, changing devices or uninstalling. Keep personal save files private.',
    '',
    'Game フォルダーの中のプログラムを起動します。フォルダーごと保存してください。F9 で整数倍、F10 で画面に合わせて表示、F11 で全画面に切り替えます。同じキーでもとに戻ります。',
    '更新・機種変更・アンインストールの前に、ゲーム内でセーブデータをバックアップしてください。個人のセーブデータを公開しないでください。',
    '',
    'ID  ' + game.id,
    ...(hasCredits ? ['Credits  Game/CREDITS.txt · Game/NOTICES.txt'] : []),
    'Licenses  Game/ProjectUltra-LICENSE.txt · Game/LICENSE · Game/LICENSES.chromium.html',
    '',
  ].join('\n')
}
