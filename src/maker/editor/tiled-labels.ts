/** @file Tiled 地图交换提示。错误中的文件名与坐标只作为普通文本呈现。 */
export const tiledLabels = {
  'tmj.worldTitle': ['整本地图册', 'Map collection', 'マップ集'],
  'tmj.all': ['导出 WORLD', 'Export world', 'ワールド出力'],
  'tmj.multi': ['批量读入', 'Import maps', '一括読込'],
  'tmj.worldTip': [
    '解压后打开 atlas.world。可在 anchors 层移动物件和出生点，保留每个点的 key。回到这里多选改过的 TMJ，一次撤销即可还原全部。只包含已绘制地面的房间。',
    'Extract and open atlas.world. Move objects and spawn points in anchors. Keep each key. Select the edited TMJ files together. One undo restores all maps. Includes only rooms with painted ground.',
    '展開して atlas.world を開きます。anchors レイヤーで開始位置や物を動かせます。各点の key は残してください。変更した TMJ をまとめて選択。一度で元に戻せます。地形のある部屋だけが対象です。',
  ],
  'tmj.worldNote': [
    '房间由 room 字段匹配。地图排列只用于 Tiled 总览。不要添加或删除 anchors 点。物件交互、传送目标、挂件、剧情与人物贴图在创作页编辑。',
    'The room property identifies each room. Map arrangement only affects Tiled. Do not add or delete anchors. Edit interactions, links, attachments, dialogue and sprites in Pocket Stage.',
    'room で部屋を照合します。配置は Tiled 用。anchors の追加・削除は行わず、物の操作・移動先・飾り・セリフ・画像は創作ページで編集してください。',
  ],
  'tmj.pathNote': [
    'paths 层可平移整条路线，或用编辑多边形工具拖动顶点。保留 key、路点数量与顺序。到站动作和标记只在创作页编辑。',
    'In paths, move a whole route or drag its vertices with Edit Polygons. Keep each key and the number and order of stops. Edit arrival actions and cues in Pocket Stage.',
    'paths で経路を移動し、ポリゴン編集で頂点を動かせます。key と頂点の数や順序は変えないでください。到着時の動作や合図は創作ページで編集します。',
  ],
  'tmj.worldSize': [
    '地图册中的每份 TMJ 须小于 1 MiB。',
    'Each atlas TMJ must be under 1 MiB.',
    'マップ集の各 TMJ は1 MiB 未満にしてください。',
  ],
  'tmj.paths': [
    '检查 paths 的 key、顶点数和坐标。',
    'Check the keys, stop counts and coordinates in paths.',
    'paths の key、頂点数と座標を確認してください。',
  ],
  'tmj.batch': [
    '请从地图册选择不同房间的 TMJ。',
    'Choose a different atlas TMJ per room.',
    'マップ集から部屋ごとに一つの TMJ を選んでください。',
  ],
  'tmj.unknownMap': [
    '所选房间不存在或未启用地面。',
    'This room is missing or has no painted ground.',
    'この部屋がないか、地形がありません。',
  ],
  'tmj.anchors': [
    '检查 anchors 的坐标、个数和 key。',
    'Check the coordinates, count and keys in anchors.',
    'anchors の座標・数・key を確認してください。',
  ],
  'tmj.imported': [
    '已一起读入，可撤销',
    'Imported together. Undo to restore',
    'まとめて読み込みました。元に戻せます',
  ],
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
    '每格限一个点。名称填 A–P，保留 edge 和 write 属性。',
    'Use one point per cell named A–P. Keep edge and write.',
    '各マスに点を一つ、名前を A–P にし、edge と write を残してください。',
  ],
  'tmj.encoding': [
    '无法读取图层。请改用 CSV，或检查 Base64、zlib、gzip 设置。',
    'Cannot read the layer. Save as CSV or check Base64, zlib or gzip.',
    'レイヤーを読めません。CSV、Base64、zlib、gzip の設定を確認してください。',
  ],
  'tmj.locate': ['在原稿中定位', 'Locate in draft', '下書きで位置を確認'],
  'tmj.collision': [
    '位置越界或被挡住。整批未导入。',
    'Position blocked or out of bounds. No maps were imported.',
    '範囲外か通行不可です。どのマップも読み込んでいません。',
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
    'base 需填满。显示 A–P、done、safe、quiet 中要编辑的层。空格沿用下层。显示开关只影响 Tiled 预览。请保留原始层名、尺寸、内嵌图集和地图的 format 属性。',
    'Fill base. Show A–P, done, safe or quiet to edit an overlay. Empty cells inherit. Visibility only affects the Tiled preview. Keep names, dimensions, the embedded tileset and the map’s format property.',
    'base は全面を埋めます。A–P、done、safe、quiet を表示し、変更箇所だけを描きます。表示の切り替えは Tiled 内のみ有効です。元の名前、サイズ、内蔵タイルセット、マップの format を残してください。',
  ],
  'tmj.howPlates': [
    '在 plates 中每格最多放一个点，点名为 A–P，字符串属性 edge 填 enter 或 leave，write 填 on、off 或 toggle。推荐复制已有点。用 CSV 保存 TMJ，回到「地图 → 地面 → 用 Tiled 编辑」读入 ground.tmj。其他内容不变。',
    'Use up to one point per cell in plates. Name it A–P. Set the string edge to enter or leave, and write to on, off or toggle. Duplicate a point to keep the fields. Save as TMJ with CSV and import ground.tmj from Map → Ground → Edit in Tiled.',
    'plates に各マス一つまで点を置き、名前に A–P を指定します。文字列属性 edge は enter / leave、write は on / off / toggle です。既存の点を複製すると簡単です。CSV 形式で TMJ を保存し、「マップ → 地形 → Tiled で編集」で ground.tmj を読み込みます。',
  ],
} as const satisfies Record<string, readonly [string, string, string]>
