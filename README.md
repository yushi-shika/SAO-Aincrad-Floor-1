# 第一層を歩く　雨上がりの広場

**[時計塔の広場から散策を始める](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#clock)**

雨の上がった街から、森や草原、湖へ。パソコンやスマホのブラウザで、好きな時間に好きな道を歩ける3D散策です。インストールは不要です。

[![雨上がりの広場の風景。クリックすると時計塔の広場から始まります](public/walk/cover.webp)](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#clock)

## 初めてなら、時計塔の足元から

少し下を向いて、濡れた石畳を見ながら左右に歩いてみてください。空や建物の映り込みが、足を運ぶたびに変わります。右上の時刻を夕暮れに合わせると、同じ広場で街灯がともる様子も楽しめます。

**景色を眺めながら自動で歩く**には、左上の方位磁針から地図を開き、「小径」で好きな道を選んで「自動で散策」を押します。途中で見回すと立ち止まります。画面のボタンか `T` キーで続きを歩けます。

## 気になる場所へ直接行く

| 出発地点 | こんな散策に |
| --- | --- |
| [三街道の市](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#fork) | 露店をひと巡りしてから、西の森、中央の平原、東の湖へ続く道を選ぶ。 |
| [ホルンカ](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#horunka) | 木立の間を抜けて、森に囲まれた村の家並みを歩く。 |
| [メダイの桟橋](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#lake) | 桟橋から島を眺め、岸に沿って浅瀬を歩く。深いところでは自然に泳ぎ始めます。 |
| [南の城壁](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#wall) | 城壁の上から、街の外に広がる雲海を見渡す。 |

## 操作方法

| やりたいこと | パソコン | スマホ |
| --- | --- | --- |
| 歩く | `W` `A` `S` `D` | 画面の左側をなぞる |
| 見回す | ドラッグ | 画面の右側をなぞる |
| 地図を開く | `M` | 左上の方位磁針 |
| 時刻を変える | `J` | 右上の時刻 |
| ジャンプ | `Space` | 右下の矢印 |
| 飛ぶ・着地する | 屋外で `G` | 設定の「空を飛ぶ」／画面下の「着地」 |
| 飛行中に上昇・下降 | `Space` ／ `C` | 上下の矢印を長押し |

右上のスピーカーで音を入れると、鐘の音や噴水の水音、足元の石畳に残った水を踏む音が聞こえます。

動きが重いときは、設定の描画品質で「動き優先」を選んでください。移動中の負荷を抑え、立ち止まると細部まで描き直します。起動には JavaScript と WebGL 2 が使えるブラウザが必要です。

[第一層の資料地図](https://aincrad-field-atlas.vercel.app/) · [素材とライセンス](public/walk/credits.txt)

---

<details>
<summary>開発者向け　手元で動かす・ビルドする</summary>

リポジトリのルートで次のコマンドを実行し、[ローカルの散策版](http://127.0.0.1:8000/walk/) を開きます。配布用ファイルは同梱済みです。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory public
```

公開ルートは public です。静的ホスティングで /walk/ を開きます。単体 HTML の生成は任意です。

### 開発用ビルド

macOS、Python 3、Node.js、npm、zstd、cwebp を使用。加工済みの地形、人物、音声、照明、表紙を同梱しています。Blender 原本、制作動画、Mac 専用の Metal 試作は別保管です。

```sh
npm ci --prefix work
npm ci --prefix work/v4/pwa
npm ci --prefix worldgen/transport
python3 town/v04/src/assemble.py --fast
python3 web.py
python3 verify.py rebuilt
```

ソースは town/v04/src、ステージは work/v4/district、組み直した配布候補は rebuilt にあります。公開ファイルは自動で置き換わりません。ツールのバージョンによって圧縮結果が異なる場合があります。公開済みの版は python3 verify.py で照合できます。

オフライン版を作る場合は python3 town/v04/src/assemble.py --offline を実行します。

</details>
