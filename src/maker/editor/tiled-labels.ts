/** @file Tiled 地图交换提示。错误中的文件名与坐标只作为普通文本呈现。 */
export const tiledLabels = {
  'tmj.title': ['用 Tiled 编辑', 'Edit in Tiled', 'Tiled で編集'],
  'tmj.about': [
    '导出后解压，在 Tiled 里编辑 ground.tmj，再将它读回。只替换地面与踏板，其他内容保留。',
    'Extract the ZIP, edit ground.tmj in Tiled and import that file. Only the ground and plates are replaced.',
    'ZIP を展開し、Tiled で ground.tmj を編集して読み込みます。地形と床スイッチだけを置き換えます。',
  ],
  'tmj.export': ['导出 ZIP', 'Export ZIP', 'ZIP 書き出し'],
  'tmj.import': ['读入 TMJ', 'Import TMJ', 'TMJ 読み込み'],
  'tmj.done': [
    '地面已读入。按撤销可恢复。',
    'Ground imported. Undo to restore.',
    '地形を読み込みました。元に戻せます。',
  ],
  'tmj.size': [
    '请选择小于 512 KiB 的 TMJ 文件。',
    'Choose a TMJ under 512 KiB.',
    '512 KiB 未満の TMJ を選んでください。',
  ],
  'tmj.format': [
    '请选择一幕剧场导出的 32 × 18 地图，保留内嵌的 UltraGarden 图集。',
    'Use a 32 × 18 map from this editor. Keep the embedded UltraGarden tileset.',
    'このエディターの 32 × 18 マップと内蔵の UltraGarden タイルセットを使ってください。',
  ],
  'tmj.layers': [
    '保留 base 和 plates。仅支持原有层名、尺寸和零偏移。',
    'Keep base and plates. Use original layer names and sizes without offsets.',
    'base と plates を残し、元のレイヤー名とサイズを使います。オフセットは 0 にしてください。',
  ],
  'tmj.tile': [
    '基础层不能留空。请使用原图集且不翻转图块。',
    'Fill the base. Only unflipped tiles from the original tileset are supported.',
    '下地を埋め、元のタイルセットのタイルを反転せずに使ってください。',
  ],
  'tmj.plates': [
    '每格限一个点。名称填 A–H，保留 edge 和 write 属性。',
    'Use one point per cell named A–H. Keep edge and write.',
    '各マスに点を一つ、名前を A–H にし、edge と write を残してください。',
  ],
  'tmj.encoding': [
    '无法读取图层。请改用 CSV，或检查 Base64、zlib、gzip 设置。',
    'Cannot read the layer. Save as CSV or check Base64, zlib or gzip.',
    'レイヤーを読めません。CSV、Base64、zlib、gzip の設定を確認してください。',
  ],
  'tmj.conflict': [
    '地面压住了队长或向导。请先移动角色或修改阻挡。',
    'The map blocks the leader or guide. Move them or change the collision.',
    '隊長か案内人の足元が塞がります。位置か通行を変更してください。',
  ],
  'tmj.busy': [
    '草稿已变化。文件未导入。',
    'Draft changed. File was not imported.',
    '下書きが変更されたので読み込みませんでした。',
  ],
  'tmj.failed': [
    '导出失败，当前草稿已保留。',
    'Could not export. Your draft is unchanged.',
    '書き出せませんでした。下書きはそのままです。',
  ],
  'tmj.saving': ['正在打包地图…', 'Packing map…', 'マップを準備中…'],
  'tmj.loading': ['正在检查地面…', 'Checking ground…', '地形を確認中…'],
  'tmj.howTiles': [
    '在 Tiled 中打开 ground.tmj，让 garden.png 与它同目录。上两排图块可通行，下两排带红色短线的图块阻挡通行。图像只供 Tiled 取景，游戏按编号重新绘制水岸、草木和灯光。',
    'Open ground.tmj in Tiled with garden.png beside it. Top two rows are walkable. Tiles with a red dash in the bottom rows are solid. The image is for editing. The game draws water, plants and lights by ID.',
    'ground.tmj と garden.png を同じ場所に置き、Tiled で開きます。上の 2 段は通行可、下の赤い線付きは通行不可です。画像は編集用です。ゲームでは番号から水辺、草木、灯りを描きます。',
  ],
  'tmj.howLayers': [
    'base 需填满。显示 A–H、done、safe、quiet 中要编辑的层。空格沿用下层。显示开关只影响 Tiled 预览。请保留原始层名、尺寸、内嵌图集和地图的 format 属性。',
    'Fill base. Show A–H, done, safe or quiet to edit an overlay. Empty cells inherit. Visibility only affects the Tiled preview. Keep names, dimensions, the embedded tileset and the map’s format property.',
    'base は全面を埋めます。A–H、done、safe、quiet を表示し、変更箇所だけを描きます。表示の切り替えは Tiled 内のみ有効です。元の名前、サイズ、内蔵タイルセット、マップの format を残してください。',
  ],
  'tmj.howPlates': [
    '在 plates 中每格最多放一个点，点名为 A–H，字符串属性 edge 填 enter 或 leave，write 填 on、off 或 toggle。推荐复制已有点。用 CSV 保存 TMJ，回到「地图 → 地面 → 用 Tiled 编辑」读入 ground.tmj。其他内容不变。',
    'Use up to one point per cell in plates. Name it A–H. Set the string edge to enter or leave, and write to on, off or toggle. Duplicate a point to keep the fields. Save as TMJ with CSV and import ground.tmj from Map → Ground → Edit in Tiled.',
    'plates に各マス一つまで点を置き、名前に A–H を指定します。文字列属性 edge は enter / leave、write は on / off / toggle です。既存の点を複製すると簡単です。CSV 形式で TMJ を保存し、「マップ → 地形 → Tiled で編集」で ground.tmj を読み込みます。',
  ],
} as const satisfies Record<string, readonly [string, string, string]>
