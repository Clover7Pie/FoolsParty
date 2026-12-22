# 輸出：全部音樂、短曲、環境音、音效 → next/assets/audio/*.mp3 ＋ js/audio-data.js（循環點、音效位置、長度）
import sys, json, time; from tracks import *
OUT = os.environ.get('OUT', '/home/claude/foolsparty/next/assets/audio'); DATA = os.environ.get('DATA', '/home/claude/foolsparty/next/js/audio-data.js'); J = 'out/manifest.json'; os.makedirs('out', exist_ok=True)
UI_ = ['ui_move', 'ui_ok', 'ui_ok2', 'ui_cancel', 'page', 'page2', 'ui_open', 'ui_close', 'ui_err', 'dice1', 'dice2', 'dice3', 'dice4', 'dice5', 'dice6', 'dice_shake', 'dice_throw', 'dice_settle', 'turn', 'tick', 'go', 'good', 'great', 'bad', 'awful', 'pop', 'coin1', 'coin2', 'coin3', 'grass1', 'grass2', 'grass3', 'grass4', 'stone1', 'stone2', 'stone3', 'stone4', 'plank1', 'plank2']
_k = np.arange(200); MARK = round(.1 + float(np.argmax(np.abs(np.hanning(200) * np.sin(_k / 200 * np.pi * 8)))) / SR, 6)
def main(names):
    m = json.load(open(J)) if os.path.exists(J) else dict(music={}, sting={}, amb={}, sfx={})
    for n in names:
        t = time.time()
        if n == 'sfx':
            import sfx; rest = [k for k in sfx.S if k not in UI_]; m['sfx'] = dict(ui=sfx.write_sprite(UI_, f'{OUT}/sfx-ui.mp3'), act=sfx.write_sprite(rest, f'{OUT}/sfx-act.mp3'))
        elif n == 'amb':
            from amb import AMB
            for k, (f, d) in AMB.items():
                y = f(d); y = y * db(-24 - lufs(y)); e = int(.2 * SR); y = np.concatenate([y[-e:], y, y[:e]]); mp3(y.astype(np.float32), f'{OUT}/amb-{k}.mp3', 80); m['amb'][k] = [.2, round(.2 + d, 5)]; sf.write(f'out/amb-{k}.wav', y, SR)
        else:
            S, _ = T[n](); y = S.render(f'out/{n}.wav', verbose=False)
            if S.loop: m['music'][n] = [round(S.loopinfo[0], 5), round(S.loopinfo[1], 5)]; mp3(y, f'{OUT}/{n}.mp3', 128)
            else: m['sting'][n] = round(len(y) / SR, 2); mp3(y, f'{OUT}/st-{n}.mp3', 112)
        print(n, '%.0fs' % (time.time() - t), flush=True); json.dump(m, open(J, 'w'))
    f = lambda o: json.dumps(o, separators=(',', ':'), ensure_ascii=False)
    open(DATA, 'w').write('// 自動產生（tools/music/export.py），請勿手改。music／amb：[循環起點, 循環終點]；sting：長度；sfx：[起點, 長度]（秒）\n' + f'export const MUSIC = {f(m["music"])};\nexport const STING = {f(m["sting"])};\nexport const AMB = {f(m["amb"])};\nexport const SFX = {{\n  ui: {f(m["sfx"].get("ui", {}))},\n  act: {f(m["sfx"].get("act", {}))},\n  mark: {MARK}, // 定位尖刺的位置\n}};\n')
main(sys.argv[1:] or ['sfx', 'amb'] + list(T))
