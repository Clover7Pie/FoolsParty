# 配樂和音效怎麼重做
樂譜是程式：`tracks.py`（音樂、短曲）、`sfx.py`（音效）、`amb.py`（環境音）。`engine.py` 取樣器、`mix.py` 樂譜語法／混音／循環、`orch.py` 樂器表。

1. 取樣（CC0，約 4 GB，不放進 repo）：`git clone --filter=blob:none https://github.com/sgossner/VSCO-2-CE` 和 `https://github.com/sgossner/VCSL`，放在同一個資料夾，設 `SMP=那個資料夾`。
2. SoundFont：`npm i @librescore/sf3`，設 `SFD=node_modules 資料夾`。
3. `pip install numpy scipy soundfile numba matplotlib`、`pip install --no-deps tinysoundfont`，要有 ffmpeg（libmp3lame）。
4. `SMPCACHE=/tmp/cache OUT=../../assets/audio DATA=../../js/audio-data.js python3 export.py [title battle sfx …]`（不給名字就全部重做，約 6 分鐘），再跑 `node ../stamp.mjs`。

檢查：`python3 -c "from tracks import *; [lint(*T[n]()) for n in T]"` 看樂理和音域；`balance.py 曲名` 看主旋律有沒有被蓋住；`verify.py 樂器` 看音準；`qa.py` 看響度、接縫。
循環：檔案是「第一遍＋下一遍的開頭幾秒」，循環點在尾音散掉之後，所以第一次從安靜開始、之後接縫聽不出來，也不怕 MP3 解碼器多塞的延遲。
