# 角色、怪物、道具圖的來源（assets/sprites）

## 繪本風角色（v0.19.0 起畫面上看到的主角、村民、怪物、道具：js/world/story*.js）
外形、顏色、線條都由本遊戲用程式畫，沒有圖檔；12 位主角照為本作設計、以 AI 繪圖工具（ChatGPT）繪製的立繪描出來。下面的像素圖是備用的（網址加 ?fig=pixel）。

## LPC 角色圖層（heroes、villagers、scout、boss、goblins…：h_*.webp、n_*.webp）
從 Universal LPC Spritesheet Character Generator 的圖層組合，重新上色、重畫臉、改成打包圖（改作依 CC-BY-SA 3.0／OGA-BY 3.0／GPL 3.0 釋出）。
來源：https://github.com/LiberatedPixelCup/Universal-LPC-Spritesheet-Character-Generator

| 圖層 | 作者 | 授權 |
|---|---|---|
| arms/armour/plate | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn), Michael Whitlock (bigbeargames), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| arms/bracers/male | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| arms/bracers/thin | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| arms/hands/gloves | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn), Michael Whitlock (bigbeargames), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| backpack/backpack/male | Benjamin K. Smith (BenCreating), macmanmatty | CC-BY-SA 3.0, GPL 3.0 |
| beards/beard/5oclock_shadow | JaidynReiman, Thane Brimhall (pennomi), laetissima | CC-BY-SA 3.0, GPL 3.0 |
| beards/beard/basic | Carlo Enrico Victoria (Nemisys), JaidynReiman | CC-BY-SA 3.0, GPL 3.0 |
| beards/beard/medium | ElizaWy | OGA-BY 3.0 |
| beards/mustache/chevron | ElizaWy | OGA-BY 3.0 |
| beards/mustache/french | JaidynReiman, Thane Brimhall (pennomi), laetissima | CC-BY-SA 3.0, GPL 3.0 |
| beards/mustache/handlebar | ElizaWy | OGA-BY 3.0 |
| beards/mustache/horseshoe | ElizaWy | OGA-BY 3.0 |
| beards/mustache/walrus | ElizaWy | OGA-BY 3.0 |
| body/bodies/child | Benjamin K. Smith (BenCreating), Durrani, ElizaWy, MuffinElZangano, Nila122, Stephen Challener (Redshrike), bluecarrot16, kheftel | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| body/bodies/female | Benjamin K. Smith (BenCreating), Durrani, ElizaWy, Evert, Johannes Sjölund (wulax), Matthew Krohn (makrohn), MuffinElZangano, Pierre Vigier (pvigier), Stephen Challener (Redshrike), TheraHedwig, bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| body/bodies/male | Benjamin K. Smith (BenCreating), Durrani, Eliza Wyatt (ElizaWy), Evert, JaidynReiman, Johannes Sjölund (wulax), MuffinElZangano, Stephen Challener (Redshrike), TheraHedwig, bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| body/bodies/muscular | Benjamin K. Smith (BenCreating), Durrani, Eliza Wyatt (ElizaWy), Evert, JaidynReiman, MuffinElZangano, Sander Frenken (castelonia), Stephen Challener (Redshrike), TheraHedwig, bluecarrot16, dalonedrau | CC-BY-SA 3.0, GPL 3.0 |
| body/wings/bat | ElizaWy, JaidynReiman | OGA-BY 3.0 |
| cape/solid/bg | JaidynReiman, Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| cape/solid/fg | JaidynReiman, bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| cape/tattered/bg | JaidynReiman, Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| cape/tattered/fg | JaidynReiman, Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| dress/bodice/female | Lanea Zimmerman (Sharm), Matthew Krohn (makrohn), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| dress/kimono/normal | JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike) | CC-BY 3.0+, GPL 3.0, OGA-BY 3.0+ |
| dress/kimono/sleeves | JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike) | CC-BY 3.0+, GPL 3.0, OGA-BY 3.0+ |
| feet/armour/plate | Johannes Sjölund (wulax), Matthew Krohn (makrohn) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| feet/boots/basic | JaidynReiman, Nila122, bluecarrot16 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| feet/boots/fold | JaidynReiman | CC-BY 3.0+, GPL 3.0, OGA-BY 3.0+ |
| feet/shoes/basic | JaidynReiman, Joe White, Johannes Sjölund (wulax), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| feet/socks/high | ElizaWy, JaidynReiman | OGA-BY 3.0 |
| hair/balding/adult | ElizaWy | OGA-BY 3.0 |
| hair/bangs_bun/adult | ElizaWy, bluecarrot16 | CC0 |
| hair/bangslong2/adult | Barbara Riviera, JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/bedhead/adult | JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/bob/adult | ElizaWy, bluecarrot16 | CC0 |
| hair/bunches/adult | Barbara Riviera, JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/buzzcut/adult | ElizaWy | OGA-BY 3.0 |
| hair/curly_short/adult | ElizaWy | OGA-BY 3.0 |
| hair/curtains/adult | Mandi Paugh, bluecarrot16 | CC-BY 3.0, GPL 2.0, GPL 3.0 |
| hair/curtains_long/adult | Mandi Paugh, bluecarrot16 | CC-BY 3.0, GPL 2.0, GPL 3.0 |
| hair/high_ponytail/adult | ElizaWy, JaidynReiman, bluecarrot16 | OGA-BY 3.0 |
| hair/lob/adult | bluecarrot16 | CC0 |
| hair/long_messy/adult | Mandi Paugh, bluecarrot16 | CC-BY 3.0, GPL 2.0, GPL 3.0 |
| hair/long_messy2/adult | Yamilian, bluecarrot16 | CC-BY-SA 3.0, GPL 3.0 |
| hair/long_straight/adult | JaidynReiman, bluecarrot16, thecilekli | CC0 |
| hair/longhawk/adult | JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/messy1/adult | JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/messy2/adult | JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/page/adult | Johannes Sjölund (wulax), Page | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hair/parted3/adult | ElizaWy | OGA-BY 3.0 |
| hair/pixie/adult | JaidynReiman, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0 |
| hair/plain/adult | JaidynReiman, Joe White, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hair/ponytail2/adult | JaidynReiman, Joe White, Manuel Riecke (MrBeast) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hair/princess/adult | JaidynReiman, Lanea Zimmerman (Sharm) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hair/relm_short/child | JaidynReiman | CC-BY 3.0+, GPL 3.0, OGA-BY 3.0+ |
| hair/spiked/adult | kcilds/Rocetti/Eredah | CC-BY 4.0 |
| hair/spiked2/adult | Fabzy, bluecarrot16 | CC-BY-SA 3.0 |
| hair/wavy/child | Nila122 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| hair/xlong/adult | JaidynReiman, Nila122 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| hat/cloth/bandana | JaidynReiman, Marcel van de Steeg (MadMarcel), Matthew Krohn (makrohn) | CC-BY-SA 3.0, OGA-BY 3.0 |
| hat/cloth/bandana2 | JaidynReiman, Marcel van de Steeg (MadMarcel), Matthew Krohn (makrohn), Michael Whitlock (bigbeargames), Napsio (Vitruvian Studio) | CC-BY-SA 3.0, OGA-BY 3.0 |
| hat/cloth/hijab | thecilekli | CC0 |
| hat/cloth/hood | JaidynReiman, Johannes Sjölund (wulax) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hat/cloth/hood_sack | JaidynReiman, Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hat/cloth/leather_cap | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (Makrohn) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hat/formal/tiara | Luke Mehl | CC-BY-SA 3.0, GPL 3.0 |
| hat/formal/tophat | bluecarrot16 | CC-BY-SA 3.0, GPL 3.0 |
| hat/helmet/kettle | JaidynReiman, Johannes Sjölund (wulax), Napsio (Vitruvian Studio) | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| hat/magic/celestial | Michael Whitlock (bigbeargames), Napsio (Vitruvian Studio), Tracy | CC-BY 3.0 |
| hat/pirate/bandana | Fabzy, bluecarrot16 | CC-BY-SA 3.0 |
| hat/pirate/bicorne | JaidynReiman, bluecarrot16 | OGA-BY 3.0 |
| hat/pirate/tricorne | bluecarrot16 | OGA-BY 3.0 |
| head/ears/elven | JaidynReiman, Matthew Krohn (makrohn), Thane Brimhall (pennomi), bluecarrot16, laetissima | CC-BY-SA 3.0, GPL 3.0 |
| head/heads/goblin | Stephen Challener (Redshrike), William.Thomsponj, bluecarrot16 | CC-BY 4.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| head/heads/human | ??, Benjamin K. Smith (BenCreating), Eliza Wyatt (ElizaWy), Stephen Challener (Redshrike), bluecarrot16, kheftel | CC-BY 3.0, CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| head/horns/backwards | Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/armour/plate | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn), Michael Whitlock (bigbeargames), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/formal/male | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/leggings/thin | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Mandi Paugh, Stephen Challener (Redshrike), William.Thompsonj, bluecarrot16 | OGA-BY 3.0 |
| legs/pants/child | Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/pants/male | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn), Stephen Challener (Redshrike), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/pants/muscular | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike), dalonedrau | CC-BY-SA 3.0, GPL 3.0 |
| legs/shorts/shorts | Bluecarrot16, ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike) | GPL 3.0, OGA-BY 3.0 |
| legs/skirts/belle | Lanea Zimmerman (Sharm), Matthew Krohn (makrohn), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/skirts/legion | JaidynReiman, Nila122, bluecarrot16 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| legs/skirts/plain | Ahmad3366, JaidynReiman, Johannes Sjölund (wulax), Pierre Vigier (pvigier), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| legs/skirts/straight | ElizaWy, bluecarrot16 | GPL 3.0, OGA-BY 3.0 |
| neck/amulet/cross | bluecarrot16 | CC0 |
| neck/capetie/male | JaidynReiman, bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| neck/capetie/thin | JaidynReiman, bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| neck/jabot/male | bluecarrot16 | GPL 3.0, OGA-BY 3.0 |
| neck/necklace/beaded_small | JaidynReiman, bluecarrot16 | CC0 |
| neck/necklace/simple | bluecarrot16 | CC0 |
| neck/scarf/emote.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/hurt.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/idle.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/jump.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/run.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/shoot.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/sit.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/slash.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/spellcast.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/thrust.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/scarf/walk.png | JaidynReiman, Johannes Sjölund (wulax), Nila122, Stephen Challener (Redshrike) | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-SA 3.0 |
| neck/tie/necktie | JaidynReiman, Makrohn, Thane Brimhall (pennomi), bluecarrot16, laetissima | CC-BY-SA 3.0, GPL 3.0 |
| shoulders/epaulets/male | JaidynReiman, bluecarrot16 | CC-BY-SA 3.0, OGA-BY 3.0 |
| shoulders/mantal/thin | JaidynReiman, bluecarrot16 | GPL 3.0, OGA-BY 3.0 |
| shoulders/pauldrons/male | JaidynReiman, Johannes Sjölund (wulax), Matthew Krohn (makrohn), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/aprons/apron | Nila122 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| torso/aprons/apron_full | ElizaWy, bluecarrot16 | GPL 3.0, OGA-BY 3.0 |
| torso/aprons/overalls | ElizaWy, JaidynReiman, bluecarrot16 | GPL 3.0, OGA-BY 3.0 |
| torso/aprons/suspenders | ElizaWy, JaidynReiman | OGA-BY 3.0 |
| torso/armour/leather | JaidynReiman, Johannes Sjölund (wulax), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/armour/plate | JaidynReiman, Johannes Sjölund (wulax), Michael Whitlock (bigbeargames), Napsio (Vitruvian Studio), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/clothes/blouse | ElizaWy, Lanea Zimmerman (Sharm), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/clothes/blouse_longsleeve | ElizaWy, Lanea Zimmerman (Sharm), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/clothes/corset | ElizaWy, Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-SA 3.0 |
| torso/clothes/longsleeve | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike), Thane Brimhall (pennomi), bluecarrot16, laetissima | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/clothes/shirt | Nila122 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/clothes/shortsleeve | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike) | OGA-BY 3.0 |
| torso/clothes/sleeveless | ElizaWy, JaidynReiman, Johannes Sjölund (wulax), Stephen Challener (Redshrike), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/clothes/vest_open | Thane Brimhall (pennomi), bluecarrot16, laetissima | CC-BY-SA 3.0, GPL 3.0 |
| torso/jacket/collared | bluecarrot16 | CC-BY-SA 3.0, GPL 3.0 |
| torso/jacket/frock | bluecarrot16 | CC-BY-SA 3.0 |
| torso/jacket/iverness | bluecarrot16 | CC-BY-SA 3.0, GPL 3.0 |
| torso/waist/belt_leather | Johannes Sjölund (wulax), Matthew Krohn (makrohn), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| torso/waist/sash | Nila122, bluecarrot16 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| torso/waist/sash_narrow | Nila122, bluecarrot16 | CC-BY-SA 3.0, GPL 2.0, GPL 3.0, OGA-BY 3.0 |
| weapon/blunt/club | bluecarrot16 | CC-BY 4.0, GPL 3.0, OGA-BY 3.0+ |
| weapon/magic/simple | Dr. Jamgo, bluecarrot16 | CC0 |
| weapon/polearm/cane | bluecarrot16 | CC-BY-SA 3.0, GPL 3.0 |
| weapon/ranged/bow | Daniel Eddeland (daneeklu), Johannes Sjölund (wulax), Pierre Vigier (pvigier), gr3yh47 | CC-BY 4.0, CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0, OGA-BY 3.0+ |
| weapon/sword/arming | ElizaWy, walk and down by JaidynReiman | OGA-BY 3.0 |
| weapon/sword/dagger | Johannes Sjölund (wulax), Matthew Krohn (makrohn), bluecarrot16 | CC-BY-SA 3.0, GPL 3.0, OGA-BY 3.0 |
| weapon/sword/longsword | Johannes Sjölund (wulax), bluecarrot16 | CC-BY-SA 3.0, OGA-BY 3.0 |
| weapon/sword/rapier | Johannes Sjölund (wulax), bluecarrot16 | CC-BY-SA 3.0, OGA-BY 3.0 |
| weapon/sword/saber | Daniel Eddeland (daneeklu), Johannes Sjölund (wulax), bluecarrot16, gr3yh47 | CC-BY-SA 3.0 |

原始頁面：
- http://opengameart.org/content/lpc-clothing-updates
- http://opengameart.org/content/lpc-revised-character-basics
- http://opengameart.org/content/sara-wizard
- https://github.com/ElizaWy/LPC/blob/main/Characters/Hair
- https://github.com/ElizaWy/LPC/tree/main/Characters/Clothing
- https://github.com/ElizaWy/LPC/tree/main/Characters/Hair
- https://github.com/ElizaWy/LPC/tree/main/Characters/Props/Sword%2001%20-%20Arming%20Sword
- https://github.com/makrohn/Universal-LPC-spritesheet/commit/f50007cb47c235d8896cafae7a613f0b6a9a09a8?short_path=02b86d4#diff-02b86d45789a3e3e8e79519c7d17d15c9e6ecc9b4ddecb1bcd8dfbbaef430b75
- https://gitlab.com/vagabondgame/lpc-characters
- https://opengameart.org/content/
- https://opengameart.org/content/3-hairs-for-lpc
- https://opengameart.org/content/concept-art-for-lpc-entry
- https://opengameart.org/content/eredah-rpg-character-base-48x64-ongoing
- https://opengameart.org/content/female-mage-clothing-set
- https://opengameart.org/content/liberated-pixel-cup-lpc-base-assets-sprites-map-tiles
- https://opengameart.org/content/lpc-2-characters
- https://opengameart.org/content/lpc-7-womens-shirts
- https://opengameart.org/content/lpc-aprons
- https://opengameart.org/content/lpc-backpacks
- https://opengameart.org/content/lpc-barbarian-sprite-base
- https://opengameart.org/content/lpc-base-character-expressions
- https://opengameart.org/content/lpc-be-seated
- https://opengameart.org/content/lpc-celestial-wizard-hats
- https://opengameart.org/content/lpc-character-bases
- https://opengameart.org/content/lpc-child-standing-template
- https://opengameart.org/content/lpc-children-walk-animation
- https://opengameart.org/content/lpc-clothes-and-hair
- https://opengameart.org/content/lpc-clothes-for-children
- https://opengameart.org/content/lpc-clothing-updates
- https://opengameart.org/content/lpc-combat-armor-for-women
- https://opengameart.org/content/lpc-curly-hair-elven-ears-white-cape-with-blue-trim-and-more
- https://opengameart.org/content/lpc-dress-in-combat-poses
- https://opengameart.org/content/lpc-expanded-armor
- https://opengameart.org/content/lpc-expanded-armour
- https://opengameart.org/content/lpc-expanded-hair
- https://opengameart.org/content/lpc-expanded-hats-facial-helmets
- https://opengameart.org/content/lpc-expanded-pants
- https://opengameart.org/content/lpc-expanded-simple-shirts
- https://opengameart.org/content/lpc-expanded-sit-run-jump-more
- https://opengameart.org/content/lpc-expanded-socks-shoes
- https://opengameart.org/content/lpc-expanded-xlong-hair
- https://opengameart.org/content/lpc-extended-weapon-animations
- https://opengameart.org/content/lpc-female-orcogregoblintroll-base-walkcycle
- https://opengameart.org/content/lpc-folk
- https://opengameart.org/content/lpc-gentleman
- https://opengameart.org/content/lpc-goblin
- https://opengameart.org/content/lpc-hair
- https://opengameart.org/content/lpc-heroine-2
- https://opengameart.org/content/lpc-hijab
- https://opengameart.org/content/lpc-jewelry
- https://opengameart.org/content/lpc-jump-expanded
- https://opengameart.org/content/lpc-kimono-relm
- https://opengameart.org/content/lpc-ladies
- https://opengameart.org/content/lpc-lizard-headgear
- https://opengameart.org/content/lpc-long-straight-hair-with-12-colors
- https://opengameart.org/content/lpc-male-jumping-animation-by-durrani
- https://opengameart.org/content/lpc-medieval-fantasy-character-sprites
- https://opengameart.org/content/lpc-more-weapons
- https://opengameart.org/content/lpc-muscular-hurt-animation
- https://opengameart.org/content/lpc-muscular-pants
- https://opengameart.org/content/lpc-muscular-swing-animation
- https://opengameart.org/content/lpc-pirates
- https://opengameart.org/content/lpc-relm-hair-xlong-ponytail
- https://opengameart.org/content/lpc-revised-character-basics
- https://opengameart.org/content/lpc-revised-elders
- https://opengameart.org/content/lpc-roman-armor
- https://opengameart.org/content/lpc-runcycle-and-diagonal-walkcycle
- https://opengameart.org/content/lpc-runcycle-for-male-muscular-and-pregnant-character-bases-with-modular-heads
- https://opengameart.org/content/lpc-sara
- https://opengameart.org/content/lpc-simple-staff
- https://opengameart.org/content/lpc-walk-animations-for-bows
- https://opengameart.org/content/lpc-weapons-two-bows-a-spear-and-a-trident
- https://opengameart.org/content/lpc-white-beard
- https://opengameart.org/content/lpc-wings-new-animations
- https://opengameart.org/content/more-lpc-clothes-and-hair
- https://opengameart.org/content/ponytail-and-plain-hairstyles
- https://opengameart.org/content/puck-overland
- https://opengameart.org/content/star-overland
- https://opengameart.org/content/the-revolution-hair
- https://opengameart.org/content/trevor-overland

## 動物與怪物（c_village.webp 的 boar、piglet；c_wild.webp 的 wisp、salamander、whelp、babydragon；c_dragon.webp）
The Battle for Wesnoth 專案的單位圖，去掉影子並重新上色。作者：Battle for Wesnoth 美術貢獻者（見該專案 copyrights.csv）。授權：GPL v2+／CC BY-SA 4.0。來源：https://github.com/wesnoth/wesnoth （data/core/images/units）

## 道具（props.webp）
- 乾草、木桶、木箱、寶箱、金幣堆、部分藥水、石碑、旗子、石頭、鎚子、法杖：The Battle for Wesnoth，同上（data/core/images/items）
- 其他藥水、書、護符、戒指、單枚金幣、麵包等：Dungeon Crawl Stone Soup tiles，CC0，https://github.com/crawl/tiles （作者見該專案 ARTISTS.md）

## 自己畫的（程式產生）
兔子、貓、鬼、靈魂、史萊姆、喜宴桌、紅蘿蔔、錢包、信、報告、餅乾、雞蛋籃、水桶、蛋糕、捧花、頭上的符號、所有特效（js/world/vfx.js）。
