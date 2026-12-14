"""Build the optional Web Audio library for the walk, using the film's CC0 sources.

Run with the same Python/ffmpeg environment as soundtrack.py. The web version
uses a small bank of isolated contacts. None of the film mix plays on a loop.
"""
from pathlib import Path
import argparse
import json
import math
import subprocess

import numpy as np
import soundtrack as m


DEST = m.WORK / "district/world/audio"
PAD = .24  # room on both sides of a loop for MP3 delay and decoder resampling
ASSETS = {}
CUES = {}
ORIGINS = []


def buffer_seconds(samples):
    return round(samples / m.RATE, 7)


def save(name, signal, bitrate, loop=False):
    """Encode with the padding tag and verify true decoded length and headroom."""
    channels = 2 if signal.ndim == 2 else 1
    path = DEST / (name + ".mp3")
    n = len(signal)
    headroom = .788 / np.abs(signal).max()
    if headroom < 1:
        signal = signal * np.float32(headroom)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-nostdin", "-f", "f32le",
        "-ar", str(m.RATE), "-ac", str(channels), "-i", "-", "-map_metadata", "-1",
        "-codec:a", "libmp3lame", "-b:a", f"{bitrate}k", "-compression_level", "1",
        "-write_xing", "1", str(path)], input=signal.astype("<f4").tobytes(), check=True)
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-nostdin", "-i", str(path),
        "-ar", str(m.RATE), "-ac", str(channels), "-f", "f32le", "-"])
    decoded = np.frombuffer(raw, "<f4").reshape(-1, channels)
    assert len(decoded) == n, (path, n, len(decoded))
    assert np.isfinite(decoded).all() and np.abs(decoded).max() < .975
    clip_peak = m.db(np.abs(decoded).max())
    rms = m.db(m.rms(decoded))
    num = path.stat().st_size
    print(f"{name:<9} {num:>7} B   {buffer_seconds(n):6.3f} s   {channels} ch   "
          f"RMS {rms:5.1f}   peak {clip_peak:5.1f} dBFS")
    ASSETS[name] = {"duration": buffer_seconds(n)}
    if loop:
        periods = n - 2*m.sec(PAD)
        # Align the encoded cycle to a whole number of MPEG frames.
        assert periods % 1152 == 0
        ASSETS[name]["period"] = buffer_seconds(periods)
        a = m.sec(PAD)
        junction = abs(decoded[a] - decoded[a+periods-1]).max()
        assert junction < np.percentile(abs(np.diff(decoded, axis=0)), 99.995)
    return num


def loop(name, x, seconds, rate, target=-21.):
    """Join the last phrase to the first with a smooth equal-power overlap.

    The boundary that Web Audio reads remains inside the same take. Padding is
    cyclic, so decoder padding and resampling never leak a gap into the loop.
    """
    n = m.sec(seconds)
    cross = len(x) - n
    assert m.sec(.7) < cross < n
    w = m.contour(np.linspace(0., 1., cross, dtype="f")) * (math.pi/2)
    if x.ndim == 2:
        w = w[:, None]
    core = x[:n].copy()
    core[:cross] = x[:cross]*np.sin(w) + x[n:]*np.cos(w)
    core = m.adjust(core, target)
    g = m.sec(PAD)
    return save(name, np.concatenate((core[-g:],core,core[:g])), rate, True)


def garden():
    base = m.take(352436, 12.08, 35.6, 47., 1590., width=.86)
    wind = m.adjust(base, -25.)
    # Separately recorded gusts move at different speeds. Leave a lull.
    for t,at,n,db,pan,rate,cut in [
        (0.,91.58,10.21,-29.6,.29,1.,6930), (5.47,54.86,8.18,-28.2,-.19,.951,7440),
        (12.,36.,9.36,-30.2,.23,1.07,6310), (22.87,114.,8.83,-30.5,-.26,.976,8330),
        (27.6,8.91,7.97,-32.,.17,1.076,5980)
    ]:
        f = m.take(523389, at,n, 171.,cut, rate, width=1.14)
        part = m.stereo(m.adjust(m.fade(f,1.92,1.72),db),pan)
        i = m.sec(t)
        wind[i:i+len(part)] += part
    for t,at,rate,pan in [(5.76,.23,.86,-.41),(23.4,1.097,1.03,.38)]:
        f = m.take(443065,at,4.44,535,10320,rate,width=1.2)
        part = m.stereo(m.adjust(m.fade(f,1.6,1.7), -38.1),pan)
        wind[m.sec(t):m.sec(t)+len(part)] += part
    return loop("garden",wind,31.92,112)


def market():
    # Layer three perspectives of the same Italian square. Avoid the nearby
    # children's calls at 22–29 s and blur intelligible conversations.
    voices = np.zeros((m.sec(30.76), 2), "f")
    for t,at,n,target,pan,rate,hz in [
        (0.,.13,17.6,-26.,-.29,.982,1810), (15.,29.72,10.01,-25.4,-.13,.944,2290),
        (22.4,9.56,8.32,-25.8,-.21,1.032,1950), (0.,30.96,8.89,-26.1,.24,.977,1540),
        (6.1,2.92,17.66,-26.3,.23,1.052,1620), (19.4,28.72,11.06,-26.8,.39,1.023,1770),
        (0.,8.31,12.9,-30.9,.16,1.015,1490), (9.6,29.73,9.98,-28.8,-.07,.983,1350),
        (17.44,.12,12.81,-29.2,-.22,.972,1240),
    ]:
        x = m.take(861594, at,n,154,hz,rate,width=1.03)
        head = .003 if t == 0 else 1.77
        part = m.stereo(m.adjust(m.fade(x,head,1.65),target),pan)
        i = m.sec(t)
        voices[i:i+len(part)] += part
    reflections = m.room(voices, 771, .072, 1.45,
        [(.027,.33,.61),(.079,.36,-.59),(.152,.26,.28),(.254,.27,-.74)], 3180)
    voices += .673*reflections[:len(voices)]
    return loop("market",voices,27.36,112)


def basins():
    # Blend a sheet of water on stone with some close, higher droplets.
    water = m.adjust(m.take(275593,4.16,18.95,168,11980),-25.)
    water += m.adjust(m.take(663691,17.68,18.95,108,3600),-25.1)
    water += m.adjust(m.take(863058,19.96,18.95,572,12320),-31.4)
    return loop("basin",water,16.56,112)


def chime():
    # Keep the attack sample-accurate. Roof returns keep the tower broad at
    # its base, while dynamic listener-relative panning follows the walk.
    bell = m.stereo(m.toll(0))
    near = m.room(bell,33,.087,2.73,[(.022,.21,.36),(.061,.22,-.34),
        (.138,.28,.68),(.225,.19,-.51),(.281,.29,.08),(.339,.19,.42),(.391,.17,-.88)],4360)
    far = m.room(bell,54,.147,3.86,[(.087,.27,.19),(.149,.27,-.72),
        (.225,.21,.65),(.334,.12,-.19),(.476,.13,-.88),(.682,.08,.41)],2690)
    tower = .495*near[:m.sec(9.15)] + .326*far[:m.sec(9.15)]
    tower[:len(bell)] += bell
    return save("chime", m.adjust(m.fade(tower,.0002,.78),-15.4,True), 160)


def details():
    # Silent guards isolate playback regions even after decoding at 44.1 kHz.
    pieces = [np.zeros(m.sec(.11), "f")]
    def add(key, x, target=-16.):
        assert x.ndim == 1
        x = m.adjust(x,target,True)
        if np.max(abs(x)) > .78:
            # Tame only very short peaks on isolated raindrops.
            x = np.tanh(1.22*x)*.818
        start = buffer_seconds(sum(map(len,pieces)))
        CUES.setdefault(key,[]).append([start, buffer_seconds(len(x))])
        pieces.extend([x, np.zeros(m.sec(.048),"f")])

    leather = [.882,1.317,1.756,2.184,2.625,3.043,3.492,3.902]
    sole = [.195,.768,1.284,1.809,2.314,3.316,4.386,4.94,5.905,6.373,6.868]
    heel = [.346,.872,1.544,2.017,2.684,3.144,3.774,4.293,4.871,5.349]
    # Each player contact contains a weight transfer and a different edge
    # sound. The walking pace, wetness and left/right leg are mixed live.
    for i,at in enumerate(leather):
        weight = m.take(129785,at-.052,.357,66,5360)
        grit = m.take(462179,sole[[2,3,0,4,5,7,1,8][i]]-.034,.357,293,7680)
        x = m.adjust(m.fade(weight,.02,.107), -19.,True)
        x += m.adjust(m.fade(grit,.016,.124), -23.-(i%3),True)
        add("step",x,-15.6)
    for i,at in enumerate(heel[:7]):
        weight = m.take(151209,at-.047,.361,71,5610)
        tap = m.take(129785,leather[(i*3+1)%8]-.041,.361,441,6740)
        x = m.adjust(m.fade(weight,.021,.102),-19.,True)
        x += m.adjust(m.fade(tap,.02,.118),-25.1,True)
        add("heel",x)
    for at in [sole[i] for i in (0,2,3,4,6,7,9)]:
        add("sole",m.fade(m.take(462179,at-.051,.352,66,7420),.026,.103))
    for at in [41.140,94.270,112.455,32.04,133.81,193.32,179.08,171.945,222.015,164.345]:
        add("drop",m.fade(m.take(670303,at-.056,.243,488.,12240.),.036,.133),-18.)
    for at in [4.315,7.42,3.635,4.965]:
        add("leaf",m.fade(m.take(851873,at-.071,.304,371.,11700.,.82),.047,.127),-18.)
    for at,n in [(2.96,1.54),(21.3,1.43),(14.43,1.46),(28.87,1.55),
                 (26.47,.96),(32.91,1.39),(19.09,2.23)]:
        add("song",m.fade(m.take(404663,at,n,1780,7580,.94),.15,.28),-18.)
    for ident,at,n in [(826345,3.918,1.14),(795558,6.942,.991),(795558,9.97,1.282)]:
        add("coo",m.fade(m.take(ident,at,n,214.,1690.,order=4),.183,.203))
    add("wings",m.fade(m.take(616623,1.322,.746,317.,7870.,.852),.149,.29),-18.)
    add("basket",m.fade(m.take(202965,17.847,1.185,690.,8160.,.91),.157,.382))
    add("wood",m.fade(m.take(502511,.386,.45,131.,4150.,.92),.093,.187))
    add("linen",m.fade(m.take(682990,24.14,.762,286.,4480.,.742),.258,.352))
    return save("detail",np.concatenate(pieces),112)


def describe_sources():
    lines = ["雨上がりの広場　Après la pluie", "音響素材と出典　街歩き版", "",
        "水盤、時計塔と通行人の音は、街に置かれた位置から聞こえます。",
        "足音には歩く速さ、石畳に残った水、回廊の反響を反映しました。",
        "録音はいずれも Freesound で公開された CC0 1.0 の素材です。",
        "https://creativecommons.org/publicdomain/zero/1.0/"]
    for title, identifiers in ORIGINS:
        lines.extend(["", title])
        for k in identifiers:
            entry = m.LIBRARY[str(k)]
            lines.extend([entry["name"], entry["url"]])
    (m.SRC/"soundscape-credits.txt").write_text("\n".join(lines)+"\n")


def write_table():
    positions = json.loads(m.PLACEMENTS.read_text())
    basins = [[round(x,5),round(y,5),round(z+.719,4)]
              for b in positions["basins"] for x,y,z in [b["origin"]]]
    tower = [round(a,5) for a in positions["bell"]]
    lines = ["// Generated by spatial_audio.py. Offsets and lengths in seconds."]
    for k,v in [("files",ASSETS),("slices",CUES),("basins",basins),
                ("tower",tower),("strikes",positions["strikes"])]:
        entries = [f"export const {k} = "]
        if isinstance(v,dict):
            entries.append("{\n")
            for sub,val in v.items():
                entries.append(f"  {sub}: {json.dumps(val,separators=(',',':'))},\n")
            entries.append("}")
        else:
            entries.append(json.dumps(v))
        lines.append("".join(entries) + ";")
    (m.SRC/"soundbank.js").write_text("\n".join(lines) + "\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch",action="store_true",help="retrieve missing CC0 recordings")
    args = parser.parse_args()
    m.resolve(args.fetch)
    DEST.mkdir(parents=True,exist_ok=True)
    total = 0
    for title,build in [("garden.mp3　木立と風",garden), ("market.mp3　広場の声",market),
                        ("basin.mp3　水盤の流れ",basins), ("chime.mp3　時計塔の鐘",chime),
                        ("detail.mp3　足音、雨粒、小鳥、鳩と露店",details)]:
        m.USED.clear()
        total += build()
        ORIGINS.append((title,sorted(m.USED)))
    assert total <= 2_000_000
    assert set.union(*(set(items) for _,items in ORIGINS)) == set(map(int,m.LIBRARY))
    print(f"{total} bytes, {sum(map(len,CUES.values()))} isolated cues")
    describe_sources()
    write_table()


if __name__ == "__main__":
    main()
