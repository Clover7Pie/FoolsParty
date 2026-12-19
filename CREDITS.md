# 素材來源與授權

目前只有 `layout-preview.html`（畫面版面預覽）用到這些圖，正式遊戲還沒有用。

## 角色、怪物、店員：ジュエルセイバーFREE

**表記：ジュエルセイバーFREE（http://www.jewel-s.jp/）**

來自已結束的手機卡牌遊戲《星宝転生ジュエルセイバー》，由株式会社ブリリアントサービス在 2014 年免費開放（素材包 `jewel-s-free101j.zip`）。規約重點（全文在 `assets/preview/licenses/JewelSaberFREE-readme.txt`）：

- 商用、非商用都可以免費使用，可以複製、公開傳送、改編、二次創作。
- 作品裡一定要寫出標題「ジュエルセイバーFREE」和網址 http://www.jewel-s.jp/ （預覽頁下方已經寫了）。
- 作品公開後 4 週內要用官方表單回報一次（表單網址在規約全文裡）。
- 只能用素材包裡的檔案；不能用在違反日本法律或猥褻的內容。

官方網站在這個環境連不到，所以檔案是從 GitHub 上 makoto-unity/NewAssetBundleSample（commit `da38ade`）裡收錄的完整 `jewel-s-free101j` 資料夾取得，裡面附有官方說明書和規約。圖有縮小和裁切（頭像是從角色圖裁出臉部），轉成 WebP；名字和職業是我們自己配的。

| 檔案（assets/preview/） | 原始檔案 | 原本的角色 |
|---|---|---|
| portrait_p1.webp、hero_p1.webp | character/f244.png | 鳥谷 茜+ |
| portrait_p2.webp、hero_p2.webp | character/f285.png | 吾妻 晴子+ |
| portrait_p3.webp、hero_p3.webp | character/f160.png | 若草 友樹+ |
| portrait_p4.webp、hero_p4.webp | character/f167.png | 天草 水樹 |
| keeper.webp | character/f304.png | 柳 蒼天 |
| monster_blue_dragon.webp | character/f184.png | ストーングリフォン |
| monster_red_beast.webp | character/f187.png | フレイムファクス |
| monster_golem.webp | character/f202.png | 暴食の星喰い |
| monster_fish.webp | character/f275.png | レヴィアタン |
| monster_gold_dragon.webp | character/f181.png | 金龍 |

## 背景

| 檔案（assets/preview/） | 來源 | 作者 | 授權 |
|---|---|---|---|
| bg_park.jpg | Ren'Py 範例遊戲 The Question 的 `bg uni.jpg`（https://github.com/renpy/renpy ，commit `e54619c`） | Ren'Py 範例美術 | 跟 Ren'Py 相同的 MIT 授權（`licenses/RenPy-MIT.txt`） |
| bg_forest.jpg | Valyria Tear `forest_background.png`（https://github.com/ValyriaTear/ValyriaTear ，commit `1c882ef`） | Tamara Ramsay（vectorgurl.com，OpenGameArt：https://opengameart.org/content/forest-background-art ） | CC-BY-SA 3.0 |
| bg_village.jpg | Valyria Tear `mountain_village.png` | Hero of Allacrost 團隊 | GPLv2 或更新版 |
| bg_plains.jpg | Valyria Tear `plains_background.png` | JAP（OpenGameArt：https://opengameart.org/content/oil-painting-landscapes ） | CC0 |

背景從 PNG 轉成 JPG；彈窗裡的背景有加一點模糊。授權全文放在 `assets/preview/licenses/`。

## 其他

- 商店的室內、架子和櫃台是 CSS 畫的暫代品；道具用的是表情符號。
- GPL 和 CC-BY-SA 都是「相同方式分享」：這兩張背景（村莊、森林）如果要用在不公開的版本，最好換掉。
