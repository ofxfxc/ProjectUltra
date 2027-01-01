# ProjectUltra のはじめ方

[简体中文](../README.md) · [English](QUICKSTART.en.md) · [紹介文と画像](ABOUT.md#日本語) · [ダウンロード](https://github.com/ofxfxc/ProjectUltra/releases) · [API 一覧](API.md)

**ProjectUltra は、ドット絵の RPG を作るためのオープンソースの TypeScript エンジンです。** ビジュアルエディターを使って、『DELTARUNE』風のファンゲームやオリジナル作品を作れます。街での会話によって、仲間のコマンドや敵の弾幕、戦いの後に出会う人を変えられます。画像やフォント、音声も含め、オフラインで遊べる HTML ファイルをひとつ書き出せます。

[体験版付きの紹介ページ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Intro.html) · [短編を遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.html) · [エディターを使う](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.zip) · [MIT ライセンス](../LICENSE)

**スマートフォンでは**、縦画面でも横画面でも初期設定は十字キーです。「せってい → タッチ移動」でスティックに切り替えられます。エディターの試遊中やタイトル画面のない作品では、C・X・Z ボタンの上で選べます。片手で移動しながら、もう片方の手で操作できます。

[オフライン制作キット](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-CreatorKit.zip)をすべて展開し、`index.html` を開いて右上で日本語を選びます。短編、マップ・キャラ・バトルの制作ツール、素材の一覧、編集できる短編10本の TypeScript プロジェクトが入っています。マニュアルでは `/` キーでイベント、API、ファイルを検索できます。目次で表示言語を選べます。`/` キーを押して「カメラ ３Ｄ」や「効用 AI」で検索してみてください。リンク先でも目次や検索欄は日本語で表示されます。技術資料の本文は主に中国語です。

ワークショップで F3 を押して「イベント索引」を開き、`menu:open` を選びます。「このイベントを記録」を押して戦闘中に攻撃を選ぶと、相手を選ぶ画面が開くまでの経緯を確認できます。「カウンターを書き出す」で作ったファイルはローカルプラグインから読み込めます。[TypeScript 拡張のサンプル](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-plugin-starter.zip)も利用できます。

![パッチン２体との戦闘。敵のセリフと攻撃対象が表示される](images/double.png)

## 『影をひと縫い』で仕立屋を訪ねる

[遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.html) · [ひと幕シアター](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort.zip) · [原画と弾幕譜](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Needlework.zip) · [Tiled マップ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort-Tiled.zip)

「はじめから」を選んで Z を押します。タイトル画面で言語と音楽、効果音、話し声の音量を設定できます。「つづきから → セーブファイル」で進行データを持ち運べます。作品とプラグインの構成が同じファイルを読み込み、移動先で改めてセーブしてください。

ひと幕シアターの書き出し画面で「タイトルとセーブ」を開き、背景やアニメーション、ファイル数を選びます。[弾幕練習室](../addons/rehearsal.mjs)を加えると、速度を変えて遊べます。終了後は X で再生、途中で Z を押して交代、C で選択画面に戻ります。追加前とはセーブ先が分かれます。[設定例](OPENING.md)

内部確認用 ZIP はチーム内で保管します。`Review.html` をオフラインで開き、日本語を選びます。配信用 ZIP と以前の一覧を照合し、作業表を JSON で保存してください。照合結果だけでは利用許諾の有無は判断できません。

影のイッスンが、自分ひとりで差す傘を注文しました。上の階に行く前に、右にいる彼女に話しかけましょう。左下の赤い糸を拾い、モコさんの「足りない一寸」を最後まで聞きます。「加工」で「留め具を作る」を選び、C でロアンに「ほどき留め」を装備してから橋へ。何も作らずに渡る方法もあります。

![回転する枠の中で針とボタンをかすめる](images/stitch-graze.png)

戦闘で相手を選ぶときに **C** を押すと、状態を詳しく調べられます。ロアンはマキさんの「糸を持つ」、リンはチョキに「チョキを出す」を選びます。ボタンをよけ、次のターンに「ほどける結び」と「糸を切る」を選ぶと、二人とも逃がせます。夜が明ける前に屋上へ行ってみましょう。

現在のソースで `npm run records:review -- --scope=engine` を実行すると、オフラインの寄与記録を作成できます。エディターには `--scope=editor` を使います。言語を日本語に切り替え、JSON で保存し、次の版では変更されたファイルを再確認してください。

現在のソースで `npm run export:game -- --draft=game.json` を実行します。保存した編集用 JSON を指定するか、作例なら `--draft` を `--example=AStitchShort` に置き換えます。`Play/index.html` で試遊し、`Internal/Review.html` で `Upload` の ZIP を照合します。内部資料は手元に保管し、権利と配信条件を確認した上で必要な ZIP だけを提出してください。動作と再配布条件を確認したモジュールは `--plugin=file.mjs` で個別に指定できます。プラグインはゲームと同じ権限で動作します。

Windows・Linux で試すには、現在のソースにある[デスクトップ用ツール](../desktop/README.md#日本語)に配布用の ZIP を渡します。ブラウザー版には不要です。

「持ち物と店」で話題を編集し、話を最後まで聞くと使えるレシピを作ってみましょう。途中で会話をやめたらどうなるでしょうか。[第11課](STITCH.md)で三つの結末を紹介しています。[配布用のウェブ版](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-AStitchShort-Web.zip)と権利確認用の資料は別々に書き出せます。下書きと確認資料は手元に保管してください。[公開の準備](PUBLISHING.md) · [地域別の手続き](MARKETS.md)

## 分岐から操作を引き継ぐ

[5 ルートの実演版を入手](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools-Demo.zip) · [作品を含まないツールを入手](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Tools.zip)

[テストプレイのツール](TOUR.md)を展開し、`index.html` から「実演版を開く」→「同梱の短編を試す」を選びます。同梱ルートの好きな目印まで再現し、F7 で操作を引き継ぎます。F8 で場面を保存します。ルートの JSON と元の HTML は一緒に保管してください。ツールの言語は作品とは別に変更できます。同梱の 5 ルートは記録時の簡体字中国語で再現します。

実演版を作る場合は現在のソースツリーで Node.js 24 と `npm ci` を使います。『影をひと縫い』の v0.21.0 のプレイヤー用 HTML を `../game.html` に保存し、`npm run tools:pack -- --html=../game.html --stitch` を実行します。ゲームを含めない場合は `npm run tools:pack` だけで作れます。同梱の公開準備リストは簡体字中国語です。記入した記録は手元に保管してください。

`npm run tour -- --html=../game.html --route=docs/tours/01-canopy.json --profile --peaks=8` を実行すると、各フレームの処理時間を測定し、測定後の再生で時間のかかった画面を撮影します。`timings.html` を日本語に切り替え、状態別の表でフレーム番号を選びます。`--profile` を `--pace` に替えると、ブラウザーの更新間隔も記録します。各場面の計測には `npm run bench:game` を使います。

動作や画面を比較するには、信頼できるファイルで `npm run tour:compare -- --before=../old.html --after=../new.html --route=../route.json` を実行します。元の記録と HTML はそのまま残ります。`compare-…/index.html` で最初に状態が変わった箇所を確認し、スライダーと差分表示でマークの画像を比較できます。違いがあれば終了コードは 2 です。音声、マーク以外の画像、セーブの内容は別途確認してください。

`--pace` でコールバックと更新間隔を測定できます。両版を交互に何度か測り、`--out=../old` と `--out=../new` で分けて保存します。`npm run tour:study -- --before=../old --after=../new` を実行し、出力の `index.html` を開くと、オフラインで各回の値、中央値、範囲を状態ごとに確認できます。ブラウザーの版、測定方法、入力と状態の経路、経路ごとの回数をそろえてください。更新間隔は直前の状態に分類され、入力や撮影の時間を含む場合があります。検証用に元の `timings.json` を残してください。

## 『もうひと駅』で臨時停車する

[遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther.html) · [TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther.zip) · [原画と弾幕](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Duskwing.zip) · [Tiled マップ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneStopFurther-Tiled.zip)

![夕暮れの八番ホーム。灯のおじさんはまだ右の端にいます。](images/rail-start.png)

左の扉まで行き、Z で「待つ」を選びます。リベットが信号機に向かい、ルメが灯のおじさんを案内します。矢印が戻ったら乗車し、最後尾の車両の真ん中でブレーキを調べてください。V で視点を切り替えられます。

最初のターンはリンが時報さんと「時計合わせ」、リベットが切符ツバメに「鋏を直す」、ルメは防御。次はリンがルメと一緒に「一分借りる」、リベットが「９を抜く」。三ターン目に二人を逃がして、扉から降りたら駅の時計の下を調べましょう。

ひと幕シアターで『もうひと駅』を開くと、[仲間と魔法](CREW.md)、[移動経路と合図](ACTORS.md)、[戦闘の背景](BACKDROP.md)を編集できます。どちらの敵が残るかで弾幕と演奏が変わります。[第10課](ONE_STOP.md)では三つの結末を紹介します。射撃の練習なら `07-void.chart.json` でウェーブ全体を置き換え、`07-void.route.json` を読み込んでください。

## 紙の魚を連れて帰る

[『鯨灯夜市』を遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Whalelight.html) · [ひと幕シアター](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [制作データ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Whalelight.zip) · [原画と弾幕譜とノーダメージルート](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-NightMarket.zip) · [第9課・画面つき](WHALELIGHT.md)

右の青い発券所で Z。まず「席を取っておく」を選び、左のだんご屋へ。アシはモチの「三つ受ける」、クリはカン吉の「一つ返す」を選びます。次は「分ける」と「合わせる」。二人とも見逃します。片方だけ先に帰すと曲はどう変わるでしょうか。

橋では下駄の跡に乗り、クリが肉球の跡に着くまで待ちます。舞台では「糸をたどる」「尾をほどく」「切符を渡す」の順に選び、クリは防御。最初の弾幕で紙の魚をかすめてから、終演後のクリの言葉に注目してください。「舟に折って流す」を選ぶと重力が変わり、次のターンでメニューの操作が逆になります。

ひと幕シアターで『鯨灯夜市』を開き、最初の編成の「編曲と試聴」で「応答」を選びます。「不成立時」を 18% にしてソロで試聴し、適用します。弾幕を使う場合はタイムラインで `Patterns/07-estuary.chart.json` を開き、ウェーブごと置換して適用。「記録を読込」で同名の `.route.json` を選びます。読み込み時はスイッチへの書き込みが外れるので、自分の物語に合わせて接続してください。

## 影に一日だけ休みをあげる

[『影の休日』を遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-DayOff.html) · [ひと幕シアター](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html) · [制作データ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-DayOff.zip) · [第8課・画面つき](DAY_OFF.md)

左のエレベーターの前で Z。トウは太陽の上で、スミが月に着くまで待ちます。次の屋上で V を一度押すと、カメラが真上に移り、橋が架かります。

- ふたりとも助けるなら、最初のターンはカゼノコイに「ほどく」、タイムくんに「カードをぬく」。次のターンで「糸をのばす」と「退勤の印」を選んだら、両方を逃がします。使えるコマンドの順番は途中で変わります。
- 最後の屋上で台帳に記入します。「今度はわたしがついていく」を選んだら、スミが改札を開けてから右へ。もう一つの返事を選ぶと、ひとり旅の場面になります。
- ひと幕シアターで同じ台本を開き、マップの「信号一覧」で D を選びます。書き込み元の「おふたり様」を開き、「開始まで」を 1500 ミリ秒に変えてみましょう。トウが途中で太陽を離れると扉は開きません。
- 画面下の「イベント記録」で D を選ぶと、扉が開いたフレームの最後で一時停止します。1 フレーム進めたり、記録から「終了して編集」で設定に戻ったりできます。記録は配布用ゲームに入りません。

![太陽の上に残るトウと月まで走っていくスミ](images/day-follow.png)

## 短編『潮折り岬』を遊ぶ

[単体版をダウンロード](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-tidefold.html)し、日本語を選びます。桟橋の上に浮かぶのは、明日の消印がある手紙です。ひし形の鈴を踏むと、桟橋が横向きになります。↑ と → を長押しして跳び、足場の真上で → を離します。あと２回跳んで手紙を取りましょう。↓ で足場をすり抜けられます。V キーか画面上の３つの札で、同じ部屋を斜め上、真横、奥行きのある視点に切り替えられます。

灯台の下のレイに話しかけて「明日へ出す」を選びます。返送スタンプが現れると、攻撃ゲージの１段目と３段目が逆向きに動きます。目印が白い線に重なったら Z を押します。スタンプをみのがせるようになると向きが戻ります。戦闘が終わったら、桟橋に何が残ったか見てみましょう。左側の星あかりでセーブできます。

![１段目と３段目が逆向きに動く『潮折り岬』の攻撃ゲージ](images/ja-tide-strike.png)

改造の手がかりは[カメラと足場](../src/example/tide/fold.ts)、[オリの行動](../src/example/tide/messenger.ts)、[攻撃の向きを変える処理](../src/example/tide/scene-post.ts)にあります。F3 のイベント索引で `timing:chart` を探してみてください。[章のガイド](TIDEFOLD.md)には各機能のソースへのリンクがあります。

## 短編『夜間回線』を遊ぶ

[短編の HTML をダウンロード](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-nightline.html)して開き、設定で日本語を選びます。当直日誌を読んでから交換台へ進み、最初に「みのがす」を開いてみてください。「にげる」を取り戻すには、行動の「つなぐ」を選び、ベルに合わせて Z を押すか画面をタップします。２回成功するとターンの終了後に再び選べます。戦闘後は郵便配達員の動きにも注目してください。

![味方の立ち位置を避けて表示される吹き出し](images/ja-speech3.png)

[ワークショップ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-workshop.html)で F3 を押すと、吹き出しの書体や大きさ、余白を調整してプラグインに書き出せます。プラグインはページと同じ権限で動く JavaScript です。信頼できるファイルだけを読み込んでください。[サンプル](../addons) · [イベント](EVENTS.md) · [戦闘の実装](../src/example/relay/encounter.ts) · [ビルド設定](BUILD.md)

## ブラウザーで短い物語を作る

[ひと幕シアター](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-maker.html)をダウンロードし、ブラウザーで開いて右上で「日本語」を選びます。書き出しまでオフラインで使えます。舞台は桟橋ひとつ。主人公と仲間が、案内人と敵一体に出会います。部屋や敵を増やすときは、ソースを書き出して TypeScript で続きを作れます。

0.17版では「仲間と魔法」で人数を3人にし、3人目に消費16 TPの回復魔法を覚えさせてみましょう。HPを50%にして再生すると、最初の2人が防御した後で回復します。[編成と状態の手引き](CREW.md)も参照してください。

[80 秒の動画と下書き 2 本](lesson/README.md)をダウンロードできます。3 言語の短編『灯り番の休暇届』は `NightShift.json`、動画の続きを作るなら `Lesson.json` を開き、右上で「日本語」に切り替えてください。短編の第 1 波で 232 コマ目から操作し、弾を 2 マスだけ塗り替えて避け方の違いを試せます。

1. 「台本」で最初のセリフを書き、「セリフ再生」で 16 種類の声を試します。「バトルの後」には敵を逃がしたときと倒したときのセリフを別々に書けます。
2. 「マップ」で「見つけたら追いかける」を選び、敵と折り返し地点をドラッグします。「経路テスト」で仲間の足跡と敵の視界を確認できます。初期配置のまま待っていると敵が追いかけてきます。戦いが終わったら、もう一度案内人に話しかけてみましょう。
3. 「バトル」で行動の名前や敵のセリフを書き換えます。平和に解決するには、最初のターンに行動 1 と防御、次のターンに 16 TP を使って行動 2 を選び、仲間に敵を逃がしてもらいます。
4. 「弾幕」で最初のウェーブを複製し、「ガード」を選んで「お手本を適用」を押します。「ノーダメージ例」を再生し、133 コマ目まで戻して「ここから操作」を試しましょう。左の列から順番に発射され、ガードでは各行が弾の来る方向を表します。マスを変えたら「弾幕テスト」で確認します。最大12ウェーブを順番に繰り返したり、条件で選んだりできます。
5. 「下書き保存」で全言語の JSON を保存します。「書き出し」から配布用の HTML や、ゲーム本体とエンジンを含む TypeScript の ZIP を作成できます。各言語の台本は自分で翻訳します。全言語を含める設定を選ばなければ、公開されるのは現在の言語だけです。

「開く」から下書きの JSON や、直接書き出した HTML を読み込めます。ZIP を展開して `npm ci`、`npm run build` を実行すると HTML は上書きされます。再編集には `src/draft.json` を使ってください。手書きのコードは別に保管してください。ブラウザーに一時保存されるのは最後の一作品だけです。端末を替える前に下書きを保存しましょう。

### 最後の上映を編集する

[映画館で遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneMoreFrame.html)。切符は2枚。家族を映したフィルムはたった7秒。明日には映画館が取り壊される。窓口で Z を押して、まずは二人分の席を探そう。

エディターで同じ物語を開き、最初のバトルで相手を一人だけ選んで、別れた後の出来事を変えてみよう。[第7課](FILM.md) · [TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-OneMoreFrame.zip) · [背景・立ち絵・アニメーション](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Cinema.zip)

### 4つの部屋を通って傘を届ける

[『海底気象台』](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow.html)に「五分だけ雨を降らせてほしい」と電話がかかってきます。電話に出て、右の観測回廊へ。赤い床スイッチで橋をかけ、東の扉から放球台に進みます。最初のターンは一つ目の行動と防御、次は二つ目の行動と見逃すコマンドです。その先の物干し場で電話の相手が待っています。

ひと幕シアターで作例を開き、古い物干し場の三番目の小道具を選びます。D と E をオンにして、傘を仲間に持たせたら、扉を通ってみましょう。「セリフと選択肢」で電話の返事を変えたり、E で切り替わる天気を変えたりできます。

[第6課](WEATHER.md) · [TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow.zip) · [Tiled ワールド](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-WeatherBelow-Tiled.zip) · [原画とアニメーション](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Weather.zip)

### 二人でおじぎをする人形劇

[『ふたりぶんの拍手』](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo.html)では、上のもぎり機に話しかけて開演します。一人目の人形に一つ目の行動を選び、仲間は防御します。次のターンは同じ人形に二つ目の行動と見逃しを選んでください。残った人形の立ち姿と攻撃が変わります。もう一人にも同じ手順を繰り返します。開演前に左のベルを鳴らすと、最初の弾幕が変わります。

![敵ごとに異なる体力、見逃しと疲労の表示](images/duet-tired.png)

作例のコピーで夜の人形を選び、「編成と発射位置」で発射の遅れを 0 にします。「行動順と TP」では見逃しを行動の後に移せます。外観の画面では人形をドラッグして、二人の時と一人の時の位置を比べてみましょう。

[第5課](APPLAUSE.md) · [TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo.zip) · [原画と合図](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Theatre.zip) · [Tiled 用マップ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ApplauseForTwo-Tiled.zip)

### メニューで待つと手紙が届く

[『おとなのぼくへ』](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ReturnPost.html)でアイリスに話しかけ、攻撃を選びます。相手を選ぶ画面でベルが鳴ったら X で戻ってください。「魚をかく」を選び、エンは防御。光の弾幕では Z を押し続けます。次のターンは「名前を書く」を選び、エンは相手を逃がします。右の赤いポストを調べてみましょう。

ひと幕シアターでこの作品のコピーを開き、「キャラと画像 → イベント → 攻撃対象を選ぶ」へ。動作 `guard` の 3 コマ目でベルが鳴り、信号 F がオンになります。2 コマ目を 750 ミリ秒に変えて、ベルが鳴る前と後で X を押してみてください。[第4課](RETURN_POST.md) · [キャラと画像](ART.md) · [画像 ZIP](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-Iris.zip) · [プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-ReturnPost.zip)

### 最初のターンで帰り道を変える

[『お月さまをひと椀』](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.html)では、小さなガが井戸の底の友だちに月を届けようとしています。橋を渡る前に、南岸の左右の床スイッチを踏んでください。ばあばに話しかけて「一緒に運ぶ」を選びます。最初のターンはランが「底を支える」、エンは防御。次のターンで「月を指さす」を選び、オワンガを逃がしましょう。帰りは川の真ん中を通って、お椀の底を調べてみてください。

「台本」で『お月さまをひと椀』の「作例を開く」を選びます。「マップ → 地形」で「逃がした時」に切り替え、「下の信号を重ねる」で A、B、C をオンにします。「経路確認」を有効にして C だけを切ると、木の橋を残して近道が消えます。次はバトルのルールの 2 番目から B の条件だけを外し、最初のターンと A の条件を残します。西の灯りだけをつけて、最初から遊んでみましょう。

[TypeScript プロジェクト](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl.zip) · [Tiled 用マップ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-MoonBowl-Tiled.zip)。地図のファイルを同じフォルダーに展開し、Tiled で `ground.tmj` を編集します。作例に読み戻すと、地形と床スイッチだけが入れ替わり、人物、配置物、バトルのルールはそのまま残ります。

### 桟橋の操作でバトルを変える

[『八つ目の鐘を待って』を遊ぶ](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.html) · [ソース一式](https://github.com/ofxfxc/ProjectUltra/releases/download/v0.21.0/ProjectUltra-v0.21.0-EighthBell.zip)

左へ歩いてレバーを引き、花が光ったら鐘の番人に話しかけます。１ターン目にカネシガミを選び「七つたたく」。仲間は防御します。２ターン目は「八つ目をまかせる」と「みのがす」を選び、桟橋の右側で船の切符を探しましょう。今度はレバーを引かずに始めて、２ターン目のコマンドを見比べてみてください。

ひと幕シアターの「台本 → 作例を開く」で、自分の作品や編集履歴、プラグインを残したまま作例を試せます。作例の変更はタブを閉じると消えます。残したい場合は下書きを保存してください。

1. 「マップ → オブジェクト」でレバーと切符を調べ、「バトル → 技の条件」で A を読み B を送る条件を探します。３番目の条件で送る信号を D から B に変更します。レバーを引かずに１ターン目は２人とも防御し、カネシガミを逃がしてから切符とコインを確認しましょう。[図解（中国語）](EIGHTH_BELL.md)
2. 「外観」で TP の消費量、対象の HP や疲れ具合を確認します。２人目の判定バーだけ向きを変えたり、敵の台詞に合わせて吹き出しを調整したりできます。
3. 「弾幕」で最初のウェーブの「ノーダメージ例」を再生します。一時停止して「弾幕の記録」から 138 フレーム目の取得を選びます。「移動」で接触した瞬間を、「発射元」で弾を出したマスを確認できます。「0.5 秒前 → ここから操作」で続きを遊べます。

## 遊んでみる

物語を遊ぶには `adventure.html`、戦闘や弾幕を試すには `index.html` をダウンロードし、ブラウザーで開きます。設定で「日本語」を選んでください。画像、フォント、音楽、効果音は HTML に含まれています。最初のキー入力やタップで音が出ます。

- 方向キーまたは WASD で移動、Z で決定、X でキャンセル、C で持ち物・装備・仲間の確認ができます。X を長押しすると、フィールドでは走り、弾幕ではゆっくり動きます。タッチ操作と標準的なゲームパッドにも対応しています。
- P で一時停止、M で消音、F で全画面表示を切り替えます。物語では 1 でセーブ、2 でロードします。設定で三つのセーブ先を選べます。戦闘中のセーブは、その戦闘の開始地点からやり直せます。
- 別のブラウザーや端末に移る前にデータを JSON で書き出してください。ローカルファイルからの保存が制限される場合は、下記の開発サーバーを使います。
- 練習画面では `[` と `]` でウェーブを切り替えられます。F3 を押すと当たり判定の表示、速度変更、コマ送り（N）、入力の記録と再生ができます。
- 全45種類の練習に「ノーダメージのお手本」があります。スライダーを動かすと一時停止します。N で1フレームずつ進め、「ここから操作」を選んで P を押すと、お手本の途中から自分で操作できます。それまでの入力も記録に残ります。
- 「翻訳プレビュー」で辞書を書き出し、JSON の `locale` と `messages` の訳文を編集してから「読み込む」を選びます。キー、変数、演出タグは残してください。「プレビュー終了」で元の辞書に戻ります。新しい言語を配布する場合はリポジトリのルートで `npm run locale -- check fr.json`、`npm run locale -- import fr.json`、`npm run build` の順に実行します。
- 弾がハートの中心をかすめるとハート形の光が浮かび、TP がたまります。F3 で当たり判定の範囲も確認できます。重力の向きが変わったら Z でジャンプ。盾は弾が来る方向に向けます。射撃やダッシュは、ウェーブによって長押しやボタンを離すタイミングが大切です。

<details>
<summary>敵を倒さずに進むヒント</summary>

1. 桟橋の案内人に話しかけます。ロイとヒイロが順番に「こうどう → プリズムチョウ → まねる」を選ぶと、同じターンにミルが「にがす」を選べます。
2. 市場を右に進み、塔に入ります。最初の柱は下側、次の柱は上側を通ります。夜番には「聴く、応える、応える」の順で行動し、次のターンに「応える、にがす、ぼうぎょ」を試してください。右側の星を調べると先へ進めます。
3. 駅では「ダブル改札」で二人分の行動を使い、ミルがパッチンを逃がします。「低い音」「高い音」の順にベルを鳴らします。二種類の仲間がそろっていれば、車内の座席を調べてみましょう。
4. 指揮者はコマンドの順番を変えたり、一時的に使えなくしたりします。最初は「合奏」、次に「二重奏」と「ぼうぎょ」、最後に「二重奏」と「にがす」を試してください。これまでの選択で結末は四つに分かれます。

</details>

別配布の `-resources.zip` にはアニメーション用の画像56枚、WAV ファイル138個、リプレイと翻訳用の辞書が入っています。すべて展開し、`index.html` で視聴できます。[組み込みの例](../tools/resources/starter/moth.ts)と[設定方法](../tools/resources/README.md)もご覧ください。

### スマートフォンで操作を確かめる

現在のソースから書き出したゲームでは、十字キーの角に向かって指を滑らせると斜めに移動できます。もう片方の指で X を押すと、マップでは走り、弾幕ではゆっくり動きます。中央に戻すと止まります。画面の広さに応じてボタンが左右に分かれたり、方向キーが一列になったりします。書き出したプロジェクトの `src/page.html` で配置を、`src/touch.ts` で入力の割り当てを調整できます。読み上げ用の `data-label` も合わせて変更してください。

## 自分のゲームを作る

配布版の `-starter.zip` には、すぐに遊べる小さなゲームとソースが入っています。解凍し、Node.js 24 を用意して `npm ci`、`npm run dev` の順に実行します。リポジトリから新しいプロジェクトを作る場合は、ルートディレクトリで次のコマンドを実行します。

```sh
npm ci
npm run create -- "../My World"
cd "../My World"
npm ci
npm run dev
```

[日本語で開く](http://127.0.0.1:5174/?lang=ja)。まず [messages.ts](../starter/src/messages.ts) の最初のセリフを書き換えてみましょう。マップや戦闘は [project.ts](../starter/src/project.ts)、マップの描画は [map.ts](../starter/src/map.ts) にあります。`headwind` の風の速さや隙間を変え、ページを再読み込みして確かめます。`npm run build` で配布用の `index.html` ができます。

## TypeScript でプラグインを作る

main ブランチで `npm ci` と `npm run plugin` を実行します。`dist/plugins` に単体モジュールと、別のフォルダーでビルドできる ZIP が生成されます。ワークショップの F3 からモジュールを読み込み、自由移動の弾幕で弾をかすめてから少し離れ、3 秒以内に Z を押すと印まで戻ります。戻る途中でも被弾します。[サンプルを改造する](../addons/recall/README.md)

## プラグインを同梱する

ワークショップで F3 を押し、`Plugins/` にある信頼できる再配布可能なファイルを選びます。ゲームの入口を選び、HTML を保存してください。セーブ枠はプラグイン ID の組み合わせごとに分かれます。`Play/Nightline-plugins.html` は４つの拡張を同梱した見本です。

ひと幕シアターでは出力時にファイルを選択します。HTML と ZIP にだけ含まれ、編集画面では実行しません。下書きを開き直したら再選択してください。スクリプトはページと同じ権限で実行されます。コードとライセンスを確認し、配布前にオフラインで試してください。

## 分岐の手前から別の結末を試す

現在のソース一式で Node.js 22.18 以降を使い、`npm ci` と `npm run recorder` を実行します。`dist/recorder.html` を開いて、自分で書き出したゲームの HTML を選びます。**F7** で記録を開始し、選択の直前に **F8** で画像に名前を付けます。もう一度 **F7** を押して結末まで進み、停止してルートとアルバムを保存します。画像の「ここから引き継ぐ」で分岐に戻り、別の答えを選べます。リセット、作品の変更、ページを閉じる前なら一つ前のルートも保存できます。

Chromium があれば `npm run tour -- --html=game.html --route=route.json` で再現できます。FFmpeg もあれば `--movie` で音声とチャプター付きの動画を出力できます。元の HTML と JSON は一緒に保管してください。スクリプトを実行するので信頼できる作品だけを開き、画像とメモは共有前に確認してください。録画ツールとプレイヤーは同じリリースから入手してください。[形式と使い方](TOUR.md)も参照できます。

複数のルートをまとめて確認するには、`npm run tour:verify -- --html=game.html --route=one.json --route=two.json` を実行します。新しい `verify-…` フォルダーの `index.html` を開き、部屋やチャプター名で画像を探せます。条件のないルートは `observed` と表示されます。途中で中断した場合はその時点の画像を残し、次のルートを初期状態から開始します。

### 同じ選択を別の言語で確かめる

`tour:translate` が入っているソースを使い、対応する『影をひと縫い』のプレイヤーを `shadow.html` として保存します。[日本語の対訳表](tours/translations/ja.json)を使うと、5 本のルートをまとめて試せます。出力先のレポートを開き、タイムラインから最初の弾幕を探してみてください。2 行目は同じルートを収録した録画ツールを作ります。

```sh
npm run tour:verify -- --html=shadow.html --stitch --translation=docs/tours/translations/ja.json --timeline --words
npm run recorder -- --html=shadow.html --stitch --translation=docs/tours/translations/ja.json
```

自作ルートなら `npm run tour:translate -- --route=one.json --route=two.json` を実行します。テンプレートのコピーに `captions` と `languages` の訳を記入してください。元のキーは残し、開始時の言語と設定で切り替えた先の言語をそれぞれ指定します。先ほどのコマンドに `--translation=japanese.json` を付けると、操作や判定を保ったままルートを別のファイルに書き出せます。ゲーム内の文章は作品側で翻訳します。せりふの長さが違う場合は、移動前に `{"until":{"stage":"wave"},"limit":520}` で弾幕の開始を待ちます。

開始言語の違うレポートを用意し、同じ順序でルートを収録します。実際のフォルダー名を使って `npm run tour:locales -- --report=dist/verify-AAA --report=dist/verify-BBB` を実行してください。新しい `locales-…/index.html` で、せりふの長さが異なる画面も同じ手順で比較できます。画面の言語、訳、文字の位置を確認し、閉じる前にメモを JSON で保存します。同じレポートで再開でき、絞り込んだ結果は CSV で渡せます。ゲームの再実行は不要です。

確認済みのアルバムから画像を書き出すには、実際のフォルダー名で `npm run tour -- --html=game.html --reference=dist/verify-AAA/01 --shot-scale=3` を実行します。ルートのコピーを `--route=selection.json` で指定すると、説明や撮影位置を変えたり、途中で終了したりできます。プレイヤー、開始言語、入力と条件は固定です。最後に残した手順までの時間、状態の変化、元の画像を照合します。対応は `reference.json` に記録され、新しく撮った箇所は `original: null` になります。画像はバイト単位で比べるため、ブラウザーやフォントでも違いが出ます。音声は比較しません。

## サンプルの仕組みを調べる

リポジトリのルートで `npm ci`、`npm run dev` を実行します。[ひと幕シアター](http://127.0.0.1:5173/maker.html?lang=ja)・[テスト画面](http://127.0.0.1:5173/?lang=ja)・[物語](http://127.0.0.1:5173/adventure.html?lang=ja)・[デバッグ版](http://127.0.0.1:5173/debug.html?lang=ja)を開けます。エディターや同梱のエンジンを変更した後は `npm run maker` を実行し、ひと幕シアターを再読み込みしてください。

| やりたいこと | 参考ファイル |
| --- | --- |
| キャラクターや道具を作る | [プロジェクト](../src/example/project.ts)・[日本語のセリフ](../src/example/locales/ja.json) |
| 追いかけてくる敵やイベントを置く | [駅のマップ](../src/example/railway/station.json)・[イベント](../src/example/railway/chapter.ts) |
| ボスの行動を変える | [戦略](../src/example/strategies.ts)・[弾幕](../src/example/studies.ts)・[隠し戦闘](../src/example/angler/encounter.ts) |
| 演出を作る | [カットシーン](../src/example/railway/scenes.ts)・[描画](../src/example/theme.ts) |
| 分岐を確かめる | [三言語・四つの結末の通しテスト](../tests/journey.test.mjs) |

弾幕のタイムラインは `project-ultra/chart` から読み込めます。エディターを開かずに Node で検証し、そのまま戦闘に組み込めます。

`npm run verify` でコンパイル、テスト、ブラウザーでの動作、独立したテンプレートを検証できます。Chrome または Chromium を用意し、必要に応じて `CHROME_PATH` を設定してください。

コードとオリジナルのサンプルは [MIT ライセンス](../LICENSE) で公開しています。再配布の際は[フォントのライセンス](../src/fonts/OFL.txt)と[権利表記](../src/fonts/LICENSES)も確認してください。
