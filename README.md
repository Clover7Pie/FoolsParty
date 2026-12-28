# 笨蛋冒險團

合作型派對冒險遊戲，用瀏覽器就能玩：https://clover7pie.github.io/FoolsParty/

四個笨蛋組成勇者團，一起擲骰、挑點數前進，踩到的事件會把骰到同點數的隊友拉進來。走過幾個地方，最後去打魔王，看看會走到哪個結局。

- 單人：自己一人，配 3 個電腦隊友。
- 多人：一個人開房間（房主），把 6 個字的邀請碼給朋友。最多 4 人，不滿可以用電腦隊友補。
- 連線：WebRTC（PeerJS），房主的瀏覽器負責計算，其他人連到房主。房主重新整理網頁，房間就會消失。

## 檔案

- `index.html`、`css/`、`js/`：遊戲本體，不用編譯。`js/engine.js` 是規則，`js/data.js` 是資料，`js/session.js`、`js/net.js` 是連線，`js/ui/` 是畫面上的介面，`js/world/` 是 3D 場景和小人。
- `assets/`：立繪、音樂、圖示、字型。出處寫在 `CREDITS-*.md`。
- `next/`：預覽版以前的網址，現在會轉到這裡。
- 改了程式：改 `js/version.js` 的版本號，再執行 `node tools/stamp.mjs`，瀏覽器才不會拿到新舊混在一起的檔案。

## 舊版

v0.32.0 起換成現在這一版。之前的正式版（v0.13.3）留在版本紀錄裡：[換版前的最後一次提交](https://github.com/Clover7Pie/FoolsParty/tree/7b44a969a979354b19f1255f022e50f756f8ad9f)，最外層的檔案就是。
