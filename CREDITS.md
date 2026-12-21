# 素材來源與授權

遊戲畫面（四角頭像、事件畫面、事件試玩場）用到的圖都放在 `assets/art/`，每張圖用在哪裡寫在 `js/art.js`。換圖只要把新圖放進 `assets/art/`、改 `js/art.js` 的檔名，再把這份檔案更新成新圖的來源。

## 角色、怪物、店員：ジュエルセイバーFREE

**表記：ジュエルセイバーFREE（http://www.jewel-s.jp/）**（遊戲右側欄最下面和事件試玩場都有顯示）

來自已結束的手機卡牌遊戲《星宝転生ジュエルセイバー》，由株式会社ブリリアントサービス在 2014 年免費開放（素材包 `jewel-s-free101j.zip`）。規約重點（全文在 `assets/art/licenses/JewelSaberFREE-readme.txt`）：

- 商用、非商用都可以免費使用，可以複製、公開傳送、改編、二次創作。
- 作品裡一定要寫出標題「ジュエルセイバーFREE」和網址 http://www.jewel-s.jp/ 。
- 作品公開後 4 週內要用官方表單回報一次（表單網址在規約全文裡）。
- 只能用素材包裡的檔案；不能用在違反日本法律或猥褻的內容。

官方網站在這個環境連不到，所以檔案是從 GitHub 上 makoto-unity/NewAssetBundleSample（commit `da38ade`）裡收錄的完整 `jewel-s-free101j` 資料夾取得，裡面附有官方說明書和規約。圖有縮小和裁切（頭像是從角色圖裁出臉部），轉成 WebP；遊戲裡的職業和怪物是我們自己配的。

| 檔案（assets/art/） | 用在 | 原始檔案（image/character/） | 原本的角色 |
|---|---|---|---|
| job_warrior.webp、job_warrior_face.webp | 戰士 | f244.png | 鳥谷 茜+ |
| job_knight.webp、job_knight_face.webp | 騎士 | f142.png | 子代 風信+ |
| job_mage.webp、job_mage_face.webp | 法師 | f285.png | 吾妻 晴子+ |
| job_monk.webp、job_monk_face.webp | 僧侶 | f167.png | 天草 水樹 |
| job_ranger.webp、job_ranger_face.webp | 遊俠 | f160.png | 若草 友樹+ |
| job_rogue.webp、job_rogue_face.webp | 盜賊 | f076.png | （f076） |
| job_warrior2.webp、job_warrior2_face.webp | 第二位戰士 | f104.png | ジャック バニッシュ+ |
| job_knight2.webp、job_knight2_face.webp | 第二位騎士 | f256.png | 九条 葵+ |
| job_mage2.webp、job_mage2_face.webp | 第二位法師 | f150.png | 夏野 向日葵+ |
| job_monk2.webp、job_monk2_face.webp | 第二位僧侶 | f235.png | 真宵 星加 |
| job_ranger2.webp、job_ranger2_face.webp | 第二位遊俠 | f264.png | 水陰 那月+ |
| job_rogue2.webp、job_rogue2_face.webp | 第二位盜賊 | f240.png | 風早 千歳+ |
| shop_keeper.webp | 商店店員 | f304.png | 柳 蒼天 |
| mon_scout.webp | 魔王軍斥候 | f053.png | （f053） |
| mon_wisp.webp | 精靈的幻影狼 | f039.png | （f039） |
| mon_slime.webp | 大史萊姆 | f202.png | 暴食の星喰い |
| mon_goblins.webp | 哥布林搶匪 | f325.png | （f325） |
| mon_salamander.webp | 火蜥蜴 | f184.png | ストーングリフォン |
| mon_thugs.webp | 巷子裡的流氓 | f096.png | （f096） |
| mon_pirates.webp | 海盜上岸 | f289.png | （f289） |
| mon_whelp.webp | 守寶的幼龍 | f269.png | （f269） |
| mon_boss.webp | 魔王 | f319.png | （f319） |
| mon_default.webp | 還沒配圖的戰鬥 | f275.png | レヴィアタン |

## 背景

| 檔案（assets/art/） | 用在 | 來源 | 作者 | 授權 |
|---|---|---|---|---|
| bg_park.jpg | 哥布林市集、預設 | Ren'Py 範例遊戲 The Question 的 `bg uni.jpg`（https://github.com/renpy/renpy ，commit `e54619c`） | Ren'Py 範例美術 | 跟 Ren'Py 相同的 MIT 授權（`licenses/RenPy-MIT.txt`） |
| bg_forest.jpg | 迷霧森林 | Valyria Tear `forest_background.png`（https://github.com/ValyriaTear/ValyriaTear ，commit `1c882ef`） | Tamara Ramsay（vectorgurl.com，OpenGameArt：https://opengameart.org/content/forest-background-art ） | CC-BY-SA 3.0 |
| bg_mountain.jpg | 龍之巢 | Valyria Tear `mountain_background.png` | Tamara Ramsay（OpenGameArt：https://opengameart.org/content/forest-background-art-2 ） | CC-BY-SA 3.0 |
| bg_village.jpg | 新手村 | Valyria Tear `mountain_village.png` | Hero of Allacrost 團隊 | GPLv2 或更新版 |
| bg_shrine.jpg | 王都、古代遺跡 | Valyria Tear `mountain_shrine.png` | Guido Bos（OpenGameArt），Bertram 改成戰鬥背景 | CC-BY-SA 3.0（也可用 GPLv3） |
| bg_cave.jpg | 火山礦坑、魔王城 | Valyria Tear `desert_cave/desert_cave.png` | Hero of Allacrost 團隊＋Bertram | GPLv2 或更新版 |
| bg_plains.jpg | 港口小鎮 | Valyria Tear `plains_background.png` | JAP（OpenGameArt：https://opengameart.org/content/oil-painting-landscapes ） | CC0 |

背景從 PNG 轉成 JPG；事件畫面裡會加一點模糊。授權全文放在 `assets/art/licenses/`。

## 其他

- 暴走野豬：素材包裡沒有野豬，所以用 🐗 表情符號（v0.8.0 以前用的 f187 是另一種怪物，已拿掉）。
- 同一個職業有兩個人時，第二個人用「第二位」那張圖；第三、四個同職業的人會再用回前兩張。

- 商店的室內、架子和櫃台是 CSS 畫的；道具用的是表情符號。
- GPL 和 CC-BY-SA 都是「相同方式分享」：這幾張背景如果要用在不公開的版本，最好換掉。

## HD-2D 棋盤（v0.11.0）

- 3D 引擎：three.js r160（https://github.com/mrdoob/three.js ），MIT 授權，全文在 `js/vendor/three/LICENSE.txt`。放在 `js/vendor/three/` 的是 `build/three.module.min.js` 和 `examples/jsm` 裡的後製檔（EffectComposer、RenderPass、ShaderPass、MaskPass、Pass、UnrealBloomPass、OutputPass，以及它們用到的 CopyShader、LuminosityHighPassShader、OutputShader），沒有修改。
- 棋盤的地形、房子、樹、格子和 6 個職業的像素小人，都是 `js/ui/pixelart.js` 用程式畫的，沒有用外部圖檔。
