/** @file 网页发行和本地核对包的界面与说明。 */
import { languages, type Locale } from '../project/draft.ts'
export const publishWords = {
  'release.profile': ['作品信息与署名', 'Game details & credits', '作品情報とクレジット'],
  'release.public': [
    '选填。下列文字会公开，含在游戏、工程和发行包内。请勿填写真实证件、私人联系方式或合同。',
    'Optional. These fields are public in the game, project and export files. Keep identity documents, private contacts and contracts out.',
    '任意。入力した内容はゲーム・プロジェクト・配布物に含まれます。身分証、個人の連絡先、契約内容は入力しないでください。',
  ],
  'release.slug': ['工程短名', 'Project slug', 'プロジェクト名（英数字）'],
  'release.badSlug': [
    '短名使用小写字母、数字，词间可加一个短横线。',
    'Use lowercase letters and digits with single hyphens between words.',
    '半角小文字と数字を使い、単語の間はハイフン一つでつなぎます。',
  ],
  'release.badVersion': [
    '请填写如 1.2.0 或 1.2.0-rc.1 的版本号。',
    'Enter a version such as 1.2.0 or 1.2.0-rc.1.',
    '1.2.0 または 1.2.0-rc.1 の形式で入力してください。',
  ],
  'release.byline': ['公开署名或团队', 'Public credit or team', '公開する名義・チーム名'],
  'release.notice': ['声明、许可与鸣谢', 'Notices, terms & thanks', '権利表記・利用条件・謝辞'],
  'release.badText': [
    '请移除控制字符，检查署名和声明的长度。',
    'Remove control characters and check the length of the credit and notice.',
    '制御文字や文字数を確認してください。',
  ],
  'release.scopeNote': [
    '短名和版本只改工程包的信息，存档编号保持不变。MIT 适用于 ProjectUltra 引擎和模板。请自行确认游戏内容的权利。',
    'The package name and version leave saved games intact. MIT covers ProjectUltra and its templates. Check rights for game content separately.',
    '名前とバージョンを変えてもセーブ ID は変わりません。MIT は ProjectUltra と雛形に適用されます。作品の権利は別途ご確認ください。',
  ],
  'release.version': ['游戏版本', 'Game version', 'ゲームのバージョン'],
  'release.more': ['网页发行与权属核对', 'Web distribution & rights', 'Web 公開と権利確認'],
  'release.web': ['网页上传包 ZIP', 'Web upload ZIP', 'Web 公開用 ZIP'],
  'release.webHelp': [
    '根目录含 index.html、署名和许可。',
    'Root index.html, credits and license notices.',
    '直下に index.html、クレジット、ライセンスを収録。',
  ],
  'release.check': ['内部核对包', 'Internal review', '内部確認用 ZIP'],
  'release.checkHelp': [
    '授权表、文件摘要和核对说明。仅内部留档。',
    'Rights worksheet, file digests and a guide. Keep private.',
    '許諾確認表・ファイルのハッシュ・説明書。非公開で保管。',
  ],
  'release.wait': ['正在核对文件…', 'Checking files…', 'ファイルを確認中…'],
  'release.warning': [
    '网页仍可提取数据，所选插件会随游戏运行。先审查代码、素材授权和目标地区要求。',
    'Page data can be extracted. Selected modules run in the game. Review code, permissions and local rules first.',
    'Web 版からデータは取り出せます。選んだプラグインはゲーム内で動作します。公開前にコード・利用許諾・地域の規定をご確認ください。',
  ],
  'release.credits': ['制作与署名', 'Credits', 'クレジット'],
  'release.library': ['引擎与播放器', 'Engine and player', 'エンジンとプレイヤー'],
  'release.font': ['字体', 'Font', 'フォント'],
  'release.game': ['作品内容', 'Game content', '作品データ'],
  'release.sound': ['内置合成声音', 'Built-in synthesized audio', '内蔵の合成音'],
  'release.art': ['图集', 'Art', '画像集'],
  'release.chart': ['弹幕时间轴', 'Wave chart', '弾幕のタイムライン'],
  'release.module': ['插件', 'Plugin', 'プラグイン'],
  'release.kind': ['类别', 'Type', '種類'],
  'release.id': ['编号', 'ID', 'ID'],
  'release.name': ['名称', 'Name', '名称'],
  'release.credit': ['当前署名', 'Recorded credit', '登録済みクレジット'],
  'release.owner': ['权利主体', 'Rights holder', '権利者'],
  'release.original': ['来源及版本', 'Source and revision', '出典と版'],
  'release.proof': ['授权文件与凭证位置', 'Agreement and evidence location', '契約・証明書の保管場所'],
  'release.region': ['允许的地区与平台', 'Territories and platforms', '地域と配信先'],
  'release.term': ['期限', 'Term', '期限'],
  'release.modify': ['改编与翻译', 'Adaptation and translation', '翻案と翻訳'],
  'release.paid': ['商用', 'Commercial use', '商用利用'],
  'release.copies': ['源码与原文件再分发', 'Source and raw redistribution', 'ソース・原本の再配布'],
  'release.human': [
    '人工创作与 AI 辅助范围',
    'Human work and AI assistance',
    '人による創作と AI 利用範囲',
  ],
  'release.reviewer': ['核对人及日期', 'Reviewer and date', '確認者と日付'],
  'release.status': ['审核结果', 'Decision', '確認結果'],
  'release.pending': ['待核实', 'Needs review', '要確認'],
  'release.note': ['备注', 'Notes', 'メモ'],
  'release.guide': ['发行前核对', 'Pre-release review', '配信前の確認'],
  'release.private': [
    '本包仅供内部核对。不要上传这份 ZIP 或在内放入身份证件、密钥。',
    'Keep this ZIP private. Do not upload it or store identity papers or keys here.',
    '内部確認専用です。この ZIP はアップロードせず、本人確認書類や鍵も入れないでください。',
  ],
  'release.compare': [
    '用同一稿件和插件生成网页上传包，对照 manifest.json 中的文件名、字节数和 SHA-256。改动后重新导出并核实。',
    'Generate the web upload from the same draft and plugins. Compare names, sizes and SHA-256 in manifest.json. Repeat after any changes.',
    '同じ原稿とプラグインから Web 公開用 ZIP を作り、manifest.json にある名前・サイズ・SHA-256 と照合します。変更後は再確認してください。',
  ],
  'release.ledger': [
    '在 rights.csv 逐行填写权利人、合同位置、期限、发行渠道和审查结果。署名和摘要只能帮助核对来源。它们不证明已获许可。',
    'In rights.csv, record owners, agreements, term, distribution rights and review decisions. Credits and digests help identify sources. Neither establishes permission.',
    'rights.csv に権利者・契約・期限・配信先・確認結果を記入してください。クレジットやハッシュだけで許諾を証明することはできません。',
  ],
  'release.supplement': [
    '另行拆分剧本、角色、翻译、授权素材、营销材料和插件依赖。记录人类贡献与 AI 辅助范围。必要时补齐许可全文、署名与源文件。',
    'Add rows for writing, characters, translations, licensed material, promotional art and plugin dependencies. Document human and AI contributions. Add any required full licenses, credits and source offers.',
    '脚本・キャラクター・翻訳・許諾素材・宣伝・プラグインの依存先は個別に追記します。人と AI の担当範囲を記録し、必要なライセンス全文や出典、ソース提供の案内を追加してください。',
  ],
  'release.scope': [
    '美术按 QOI 文件，字体按 WOFF2，脚本按 UTF-8，剧本和时间轴按网页中的数据计算。声音一行只核对选曲配置。插件不执行，无法自动检查内部素材、联网或动态加载。',
    'Digests cover QOI images, WOFF2 fonts, UTF-8 code and serialized game or chart data. Audio covers music selections only. Plugins are never run for this review. Check embedded files, networking and dynamic imports yourself.',
    '画像は QOI、フォントは WOFF2、コードは UTF-8、作品と弾幕は書き出しデータで集計します。音声は選曲設定のみです。確認中にプラグインを実行しないため、内部素材・通信・追加読み込みは別途点検してください。',
  ],
  'release.rules': [
    '公开前向目标地区和平台核实出版、分级、隐私、未成年人保护和 AI 披露。开源工程和网页成品的许可范围要分开核对。',
    'Before release, check publishing rules, rating, privacy, protections for children and AI disclosures for each market and store. Review source and web distribution separately.',
    '配信前に各地域とストアの出版手続き・年齢区分・プライバシー・未成年者保護・AI 表示を確認します。ソースと Web 版の再配布条件は別々に確認してください。',
  ],
  'release.noHash': [
    '当前环境无法使用 Web Crypto，已省略摘要。请在本机或 HTTPS 下重新生成并核对。',
    'Web Crypto unavailable. Digests omitted. Regenerate on localhost or HTTPS to compare.',
    'Web Crypto が使えないためハッシュは省略しました。localhost または HTTPS で作り直してください。',
  ],
  'release.disclosure': [
    '本包保留原有署名。第三方附加条款以对应许可为准。',
    'Credits as supplied. Additional terms may apply to third-party content.',
    '登録されたクレジットを掲載しています。外部素材の条件はそれぞれのライセンスに従います。',
  ],
  'release.missing': [
    '未填写署名的图集和时间轴',
    'Art and charts without a credit',
    'クレジット未記入の画像集・弾幕',
  ],
  'release.files': ['网页文件', 'Web files', 'Web ファイル'],
} as const satisfies Record<string, readonly [string, string, string]>
export function publishing(tag: Locale) {
  const at = languages.indexOf(tag)
  return (id: keyof typeof publishWords) => publishWords[id][at]
}
