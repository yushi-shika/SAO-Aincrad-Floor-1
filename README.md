# 第一層を歩く　雨上がりの広場

[完成版 v13b](https://aincrad-field-atlas.vercel.app/walk/?v=86b91f6e2#clock)　・　[資料地図](https://aincrad-field-atlas.vercel.app/)

時計塔の広場から、森、草原、東の湖を経て北の塔へ。WASD で移動、ドラッグで視点変更、M で地図、J で時刻変更。屋外では G で飛行と着地を切り替えられます。

## 配布

公開ルートは public です。静的ホスティングで /walk/ を開きます。単体 HTML の生成は任意です。素材とライセンスは [credits.txt](public/walk/credits.txt) に収録しています。

## 開発用ビルド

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
