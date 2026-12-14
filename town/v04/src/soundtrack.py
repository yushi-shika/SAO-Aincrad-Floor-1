"""The square after the rain. Original stereo edit for the ten-shot film.

Run with numpy, scipy, ffmpeg and ffprobe installed. With the supplied manifest
and soundstage the mixer needs neither Blender nor an open project. Use --fetch
to fill missing CC0 source recordings, --audit to write review stems and metrics,
or --placements to rebuild the small spatial snapshot from the project export.
One frame is 2,000 samples. The final 3 s under the credits are included.
"""
from pathlib import Path
from functools import lru_cache
import argparse, hashlib, json, math, re, subprocess, wave
import numpy as np
from scipy import signal
import route

SRC = Path(__file__).resolve().parent
MOVIE = SRC.parent / "film"
WORK = SRC.parents[2] / "work/v4"
LAB = WORK / "soundlab"
PLACEMENTS = SRC / "soundstage.json"
LIBRARY = json.loads((SRC / "sound-sources.json").read_text())
RATE = 48000
FRAMES = route.sequence[-1]["end"]
PICTURE = FRAMES / route.fps
CREDITS = 3.0
DURATION = PICTURE + CREDITS
N = round(RATE * DURATION)
METRES_PER_SEC = 343.0
assert (route.fps, FRAMES, N) == (24, 1050, 2244000)
REGIONS = {q["id"]: ((q["start"]-1)/route.fps, q["end"]/route.fps) for q in route.sequence}
SOURCES = {}
EVENTS = []
USED = set()


def placements():
    data = json.loads((WORK/"raw/set.json").read_text())
    stage = dict(walkers=[], birds=[], basins=[], bell=None)
    for model in data["objects"]:
        kind = model["type"]
        if kind not in {"C01", "C02", "T03", "T14"}:
            continue
        for obj in model["places"]:
            props = obj["props"]
            if kind == "C01" and props.get("role") == "walk":
                stage["walkers"].append(dict(actor=model["props"]["actor"], gait=model["props"]["movement"],
                    origin=props["bind"][:3], height=obj["s"][2], speed=props["pace"],
                    road=props.get("roadwalk"), cycle=obj["cycle"]))
            if kind == "C02" and math.dist(obj["p"], route.find("birds")["keys"][1][:3]) < 6:
                # Linked meshes can share a pose curve. Use the baked clock for
                # each bird, including those without their own beat property.
                stage["birds"].append(dict(origin=obj["p"], cycle=obj["cycle"]))
            if kind == "T03":
                stage["basins"].append(dict(origin=obj["p"], rotation=obj["r"][2]))
            if kind == "T14":
                stage["bell"] = [*obj["p"][:2], obj["p"][2] - 1.608 * math.cos(.529)]
    stage["strikes"] = json.loads((SRC.parent/"check.json").read_text())["chimes"]
    assert len(stage["walkers"]) == 17 and len(stage["basins"]) == 4
    PLACEMENTS.write_text(json.dumps(stage, ensure_ascii=False, indent=2) + "\n")


def resolve(fetch=False):
    for ident, record in LIBRARY.items():
        paths = [d/f"{ident}.mp3" for d in (WORK/"sound", LAB)]
        path = next((p for p in paths if p.is_file()), None)
        if path is None and fetch:
            import fetch_sound
            fetch_sound.D = LAB
            fetch_sound.fetch(ident, record["url"])
            path = paths[-1]
        if path is None or not path.is_file():
            raise FileNotFoundError(f"Missing field recording {ident}. Run with --fetch.")
        info = json.loads(path.with_suffix(".json").read_text())
        page = path.with_suffix(".html").read_text()
        if not re.search(r'href="https?://creativecommons\.org/publicdomain/zero/1\.0/?"',page):
            raise ValueError(f"Missing CC0 declaration on {ident}.")
        if (info["license"] != "CC0" or info["url"] != record["url"] or
                hashlib.sha256(path.read_bytes()).hexdigest() != record["sha256"]):
            raise ValueError(f"Unexpected source version on {ident}.")
        SOURCES[int(ident)] = path


@lru_cache(maxsize=4)
def recording(key):
    samples = subprocess.check_output(["ffmpeg", "-nostdin", "-v", "error", "-i", str(SOURCES[key]),
        "-vn", "-ar", str(RATE), "-ac", "2", "-f", "f32le", "-"])
    return np.frombuffer(samples, "<f4").reshape(-1, 2)


def timebase(length):
    return np.arange(length) / RATE


def sec(t):
    return round(t * RATE)


def db(amplitude):
    return 20. * np.log10(np.maximum(amplitude, 1.e-11))


def amp(level):
    return 10. ** (level * .05)


def rms(x):
    return math.sqrt(float(np.mean(np.square(x), dtype="float64")))


def adjust(x, target, peak=False):
    # Use the strongest 32 ms for transient foley, whole-clip RMS for beds.
    if peak:
        width = min(len(x), sec(.032))
        sq = np.cumsum(np.r_[0., x**2 if x.ndim == 1 else np.mean(x*x, axis=1)], dtype="float64")
        reference = np.sqrt(np.max(sq[width:] - sq[:-width]) / width)
    else:
        reference = rms(x)
    assert reference > 1.e-9
    return x * np.float32(amp(target) / reference)


def contour(x):
    x = np.clip(x, 0, 1)
    return x*x*(3.-2.*x)


def fade(x, left, right):
    n = len(x)
    for value, dest in ((left, x), (right, x[::-1])):
        count = min(n, sec(value))
        if count > 0:
            envelope = contour(np.linspace(0., 1., count, dtype=np.float32))
            dest[:count] *= envelope[:, None] if x.ndim == 2 else envelope
    return x


def filt(x, low=0., high=0., order=2):
    if low and high:
        mode, f = "bandpass", [low, high]
    elif low:
        mode, f = "highpass", low
    elif high:
        mode, f = "lowpass", high
    else:
        return x
    return signal.sosfilt(signal.butter(order, f, btype=mode, output="sos", fs=RATE),
                         x, axis=0).astype(np.float32)


def take(key, at, duration, low=0, high=0, speed=1., width=None, order=2):
    USED.add(key)
    samples = recording(key)
    i = sec(at)
    n = sec(duration)
    assert i >= 0 and i + n <= len(samples), (key, at, duration, len(samples)/RATE)
    y = samples[i:i+n].copy()
    if width is None:
        y = y.mean(axis=1)
    elif width != 1.:
        centre = y.mean(axis=1, keepdims=True)
        y = centre + np.float32(width)*(y-centre)
    if speed != 1.:
        y = signal.resample_poly(y, 1000, round(speed*1000), axis=0).astype("f")
    return filt(y, low, high, order)


def stereo(x, pan=0.):
    """Equal-energy stereo image with interaural delay for close sources."""
    p = float(np.clip(pan, -.96, .96))
    gains = np.sqrt([1.-p, 1.+p]).astype("f")
    if x.ndim == 2:
        return x*gains
    result = x[:, None]*gains
    lag = round(abs(p)*.00051*RATE)
    if lag:
        quiet = 0 if p > 0 else 1
        side = result[:, quiet]
        # A head shades the far ear more strongly at high frequencies.
        damp = .35*abs(p)
        v = side*(1.-damp) + damp*filt(side, high=2450)
        side[:lag] = 0.
        side[lag:] = v[:-lag]
    return result


def relative(pose, point):
    delta = np.asarray(point) - np.asarray(pose[:3])
    phi = math.atan2(delta[0], delta[1]) - math.radians(pose[3])
    distance = float(np.linalg.norm(delta))
    return distance, math.sin(phi), math.cos(phi)


def camera(scene, t):
    start, end = REGIONS[scene]
    return route.from_frame(1. + max(start, min(t, end - 1/24.))*24.)[1]


def foot_position(person, t):
    x, y, z = person["origin"]
    d = t * person["speed"]
    if person["road"]:
        u, v = person["road"]
        return x + u*d, y + v*d, z
    r = math.hypot(x, y)
    a = math.atan2(y,x) + d/r
    return r*math.cos(a), r*math.sin(a), z


def curve(t, points):
    # Smooth in decibels, stable even where a camera is held still.
    points = np.array(points)
    i = np.clip(np.searchsorted(points[:,0], t) - 1, 0, len(points)-2)
    u = contour((t-points[i,0])/(points[i+1,0]-points[i,0]))
    return ((1.-u)*points[i,1]+u*points[i+1,1]).astype("f")


def automation(length, offset, keys):
    # Piecewise Hermite against the shot clock. Interpolate gain at 120 Hz.
    sub = np.arange(0, length+400, 400)
    values = curve(offset+sub/RATE, keys)
    return np.interp(np.arange(length), sub, amp(values)).astype("f")


def layer(dst, t, wave, level=0):
    begin = sec(t)
    lo, hi = max(0, begin), min(N, begin+len(wave))
    if hi > lo:
        dst[lo:hi] += np.float32(amp(level))*wave[lo-begin:hi-begin]


def room(direct, seed, onset, decay, taps, damp):
    """A stereo impulse for open pavement, stone vaults, or the bell gallery.

    The wall returns are explicit. The late field has shorter treble decay,
    a diffuse stereo image and a shared low-frequency component.
    """
    rng = np.random.default_rng(seed)
    t = timebase(sec(onset + decay*1.08))
    gate = contour((t - onset)/.043)
    envelope = lambda seconds: (gate*np.exp(-6.908*np.maximum(0, t-onset)/seconds)).astype("f")
    white = rng.standard_normal((len(t), 3), dtype="f")
    low = filt(white, 100, 1340)
    mid = filt(white, 1240, damp)
    late = low*envelope(decay)[:,None] + .42*mid*envelope(decay*.61)[:,None]
    ir = late[:,:2] + late[:,2:]*.37
    ir *= (.61 / np.sqrt(np.sum(ir*ir, axis=0)))
    for delay, gain, bearing in taps:
        ear = sec(delay)
        gap = sec(.00059*abs(bearing))
        ir[ear + int(bearing>0)*gap,0] += gain*math.sqrt(1.-bearing)
        ir[ear + int(bearing<0)*gap,1] += gain*math.sqrt(1.+bearing)
    ir = filt(ir, 71., damp)
    mono = direct.mean(axis=1)
    x = signal.oaconvolve(mono[:,None], ir, axes=0)[:N]
    # Preserve the relative loudness of each send regardless of its spectrum.
    if rms(x) > 1.e-10:
        x *= np.float32(rms(direct)/rms(x))
    return x.astype("f")


class Bus:
    def __init__(self):
        self.master = np.zeros((N,2), dtype="f")
        self.returns = {k: np.zeros_like(self.master) for k in ("square","vault","lane","tower","roofs")}
        self.stems = {k: np.zeros_like(self.master) for k in ("town","air","water","foley","bell")}

    def put(self, group, t, x, level, pan=0., left=.012, right=.028, hit=False, sends=None):
        wave = stereo(adjust(fade(x, left, right), level, peak=hit), pan)
        layer(self.stems[group], t, wave)
        for name, amount in (sends or {}).items():
            layer(self.returns[name], t, wave, amount)

    def reflected(self):
        # Each time is distance / 343. Wall and arcade arrivals are kept
        # distinct from the late decay, especially across the closing cut.
        settings = {
            "vault": (3,.032,1.24,[(.011,.43,.58),(.019,.32,-.29),(.032,.23,.63),(.052,.15,-.54),(.114,.11,.33)],6840),
            "lane": (6,.069,1.08,[(.027,.43,-.78),(.044,.39,.62),(.086,.20,-.28),(.14,.15,.22)],5760),
            "square": (11,.095,1.28,[(.029,.29,.48),(.061,.31,-.76),(.108,.26,.24),(.195,.18,.78),(.307,.12,-.62)],4860),
            "tower": (33,.087,2.73,[(.022,.21,.36),(.061,.22,-.34),(.138,.28,.68),(.225,.19,-.51),(.281,.29,.08),(.339,.19,.42),(.391,.17,-.88)],4360),
            "roofs": (54,.147,3.86,[(.087,.27,.19),(.149,.27,-.72),(.225,.21,.65),(.334,.12,-.19),(.476,.13,-.88),(.682,.08,.41)],2690),
        }
        wet = np.zeros_like(self.master)
        for name, args in settings.items():
            wet += room(self.returns.pop(name), *args)
        self.stems["reflections"] = wet
        for stem in self.stems.values():
            self.master += stem


def ambience(mix):
    # The same distant town can still be heard across a hard visual cut.
    # Perspective narrows inside the colonnade and opens over the roofline.
    field = mix.stems["town"]
    rim = [(0.,-38),(3.8,-35),(5.8,-37),(8.4,-35.7),(9.45,-39.),(13.46,-38.1),
           (14.13,-42.5),(16.68,-41),(17.4,-34),(20.43,-34),(20.94,-39),
           (24.61,-37),(25.,-42),(27.9,-43),(28.33,-37),(31.46,-36),
           (32.14,-40),(37.3,-41),(37.9,-43.7),(45.,-44.5)]
    # Independent conversations at different distances. The second one also
    # carries the city bed while the source for the first runs out.
    for start, src, duration, speed, level, pan, fade_in, fade_out in (
            (-1.0,.12,39.6,.984,-2.0,-.19,.25,5.5), (-2.64,9.,29.,1.017,-4.2,.23,.2,2.4),
            (21.,2.,26.,.962,-1.0,.24,4.8,.17)):
        people = take(861594,src,duration,163.,1480,speed,width=.94)
        v = stereo(adjust(people,0),pan)
        v *= automation(len(v),start,rim)[:,None]
        fade(v,fade_in,fade_out)
        layer(field,start,v)
        layer(mix.returns["square"],start,v,-10.)
    for start, duration, at, level, pan, speed, bandwidth, room, send in [
        (-.47,6.17,24.7,-32.7,.092,1.018,2710,"square",-10.3),
        (5.29,4.16,4.42,-35.7,.42,.953,2200,"square",-9.6),
        (8.94,4.81,33.02,-36.8,-.475,.974,2470,"vault",-4.9),
        (13.51,3.9,13.96,-41.5,.27,.995,1230,"square",-6.2),
        (16.62,4.07,34.58,-31.4,-.27,.979,3920,"vault",-8.9),
        (16.93,3.96,1.35,-34.8,.39,1.048,2470,"square",-9.9),
        (20.40,4.86,21.0,-36.1,.49,1.026,2110,"lane",-6.7),
        (27.91,4.35,30.23,-38.3,-.26,1.03,1830,"square",-8.9)
    ]:
        people = take(861594,at,duration,174.,bandwidth,speed,width=.90)
        mix.put("town",start,people,level,pan,.493,.57,sends={room:send})

    # A sustained quiet, low-frequency wind floor, recorded amongst trees.
    air = take(352436,4.4,47.3,49.,1290,width=.74)
    gain = automation(len(air),0.,[(.2,-38.6),(4.5,-36.3),(6.2,-38.1),(8.71,-39.2),
            (9.48,-39.8),(13.45,-38.),(14.39,-38.8),(16.8,-39.7),(18.,-40.),
            (20.31,-39.),(21.7,-35.3),(24.8,-37.4),(30.8,-39.),(32.46,-34.4),
            (34.6,-35.8),(37.4,-34.),(40.2,-35.8),(43.6,-38.2),(46.75,-38.1)])
    layer(mix.stems["air"],0.,adjust(air,0)*gain[:,None])
    # The gust in the garden and the gust over the rooftops have separate
    # trajectories. The high rustling is allowed to fall away between them.
    for start, src, length, level, pan, high, speed in [
        (-1.771,34.35,8.65,-39.7,-.284,6950,1.02),
        (4.13,8.74,6.23,-42.6,.176,5970,1.09),
        (8.78,94.7,6.25,-41.8,-.51,7420,.931),
        (12.97,61.26,5.09,-43.0,.06,8940,1.084),
        (19.92,54.96,5.91,-39.8,-.26,4390,.98),
        (30.23,84.9,9.37,-37.5,.19,3790,.914),
        (36.34,113.71,10.6,-41.6,-.13,3590,.945),
    ]:
        movement = take(523389,src,length,162.,high,speed,width=1.11)
        mix.put("air",start,movement,level,pan,.66,.84)
    leaves = take(443065,.41,4.38,590.,12400,.899,width=.88)
    mix.put("air",12.59,leaves,-48.3,-.22,1.62,1.23)
    # Small birds remain just off screen. Nothing loops to a visual beat.
    for start, src, length, peak, pan, speed in [
        (.26,2.96,1.54,-38.4,.61,.917),
        (2.66,21.3,1.43,-39.3,-.39,1.012),
        (9.62,14.43,1.46,-41.6,-.66,.973),
        (14.65,28.87,1.55,-40.5,-.33,.923),
        (23.35,26.47,.96,-40.7,.47,.872),
        (30.31,32.91,1.39,-42.3,-.55,.942),
        (39.39,19.09,2.23,-44.3,.51,.888),
    ]:
        song = take(404663,src,length,1780.,7580.,speed)
        mix.put("air",start,song,peak,pan,.15,.28,hit=True,
                sends={"square":-10.8} if start<31 else {"roofs":-8.8})


def fountains(mix, stage):
    # The four basins are heard from different angles across the square.
    # The very close basin in the last pair of ground shots is treated below.
    rng = np.random.default_rng(4621)
    for key, trim in zip(REGIONS, (2.6,.85,-1.8,-3.,.5,-2.,-2.,.24,-1.6,-4.8)):
        a,b = REGIONS[key]
        before, after = .32,.46
        if key == "city":
            b += CREDITS
        eye = camera(key,(a+b)/2.)
        for j, wall in enumerate(stage["basins"]):
            x,y,z = wall["origin"]
            dist, pan, _ = relative(eye,(x,y,z+.719))
            if dist > 84.:
                continue
            level = -42.7 - 15.76*math.log10(max(1.,dist/15.)) + trim
            if dist < 8.:
                # Far splash under the individual streams, below the lip.
                level = -33.0 if key == "water" else -33.6
            bandwidth = 1290.+7580.*math.exp(-dist/17.)
            n = b-a+before+after
            file = (275593,663691,275593,663691)[j]
            start = rng.uniform(.3,18.6 if file==275593 else 46.)
            spray = take(file,start,n,179. if dist<8 else 441.,bandwidth,1.,width=.48)
            mix.put("water",a-before,spray,level,.61*pan,.56,.81,
                   sends={("vault" if key == "gallery" else "square"):-9.6})

    # One continuous water sound across the two close shots, seen first
    # inside the lip, then as a whole. Each of the ten streams has its own
    # recording offset and its own path to the moving microphone.
    start, cut = REGIONS["water"]
    end = REGIONS["glint"][1]
    eye = camera("water",start)
    basin = min(stage["basins"], key=lambda b: math.dist(eye[:3],b["origin"]))
    begin, finish = start-.446, end+.486
    for k in range(10):
        angle = basin["rotation"] + math.tau*k/10.
        x,y,_ = basin["origin"]
        emitter = (x+1.124*math.cos(angle),y+1.124*math.sin(angle),.719)
        file = [863058,275593,663691,863058,275593][k%5]
        span = finish-begin
        offset = rng.uniform(.1,18.4 if file == 275593 else 30.4)
        v = take(file,offset,span+.7,164.,13800.,rng.uniform(.934,1.048))
        v = adjust(v[:sec(span)],0.)
        u = timebase(len(v))
        # Move the virtual microphone to the second lens over a short audio
        # crossfade. Smooth levels and interaural direction, never jump phase.
        g = np.linspace(0.,span,138)
        distances, azimuth = [],[]
        for q in g+begin:
            f = contour((q-cut+.176)/.412)
            near = relative(camera("water",q),emitter)
            far = relative(camera("glint",q),emitter)
            distances.append((1.-f)*near[0]+f*far[0])
            azimuth.append((1.-f)*near[1]+f*far[1])
        r = np.interp(u,g,distances).astype("f")
        p = np.float32(.82)*np.interp(u,g,azimuth).astype("f")
        # Normalised around one metre. The drop in high-frequency content
        # follows apparent distance rather than a filter switch at the cut.
        highloss = np.clip((r-.72)*.144, .02,.77)
        v = v * (1.-highloss) + highloss*filt(v,high=4620.)
        v *= (amp(-33.23)*np.maximum(.74,r)**(-.879)).astype("f")
        wave = np.column_stack((v*np.sqrt(1.-p),v*np.sqrt(1.+p)))
        fade(wave,.747,.735)
        layer(mix.stems["water"],begin,wave)
        layer(mix.returns["square"],begin,wave,-13.4)
    # Some body in the water beneath the bright splashes.
    low = take(863058,20.04,span,115.,720.,width=.92)
    coeff = automation(len(low),begin,[(start,-35.),(cut-.08,-35.5),(cut+.3,-40.2),(end,-41.5)])
    layer(mix.stems["water"],begin,fade(low,.58,.72)*coeff[:,None]/rms(low))


def footfalls(mix, stage):
    rng = np.random.default_rng(142)
    # These are sample onsets measured on three pairs of shoes. Heights and
    # actor-specific pitch offsets keep a given person's timbre consistent.
    banks = {
        129785:[.882,1.317,1.756,2.184,2.625,3.043,3.492,3.902],
        151209:[.346,.872,1.544,2.017,2.684,3.144,3.774,4.293,4.871,5.349],
        462179:[.195,.768,1.284,1.809,2.314,3.316,4.386,4.940,5.905,6.373,6.868]
    }
    for index, actor in enumerate(stage["walkers"]):
        bank = 151209 if actor["gait"]=="skirt" else (129785 if index%2==0 else 462179)
        phase, offset = actor["cycle"]
        span = phase / 2
        for step in range(math.floor(offset/span),math.ceil((PICTURE+offset)/span)):
            when = step*span - offset
            if not 0 <= when < PICTURE:
                continue
            key = route.from_frame(1+math.floor(24.*when))[0]["id"]
            a,b = REGIONS[key]
            pose = camera(key,when)
            leg = 1 if step%2 else -1
            # The heel plants ahead of the pelvis at phase 0 or 0.5.
            at = foot_position(actor,when+.245*phase)
            d,side,front = relative(pose,at)
            if d > 15.5 or key not in ("birds","fruit","street","water","glint"):
                continue
            level = (-23.17 - 15.6*math.log10(d/3.55)
                + .6*leg + rng.uniform(-1.23,1.10) - 2.4*(1.-front))
            if key in ("water","glint"):
                level -= 6.1
            elif key=="birds":
                level -= 2.15
            if key == "fruit":
                level -= 2.1
            if when < a+.072 or when > b-.09:
                level -= 3.9
            samples = banks[bank]
            transient = samples[(step+index*5)%len(samples)]
            speed = np.clip((1.73/actor["height"])**.56,.91,1.09)*rng.uniform(.971,1.033)
            high = 9400./(1.+.084*d)
            foot = take(bank,transient-.068,.358,72.,high,speed)
            before = .068/speed
            landing = when + d/METRES_PER_SEC
            pan = np.clip(side*.91 + leg*.031,-.87,.87)
            if bank==151209:
                # Real leather scuff over a lower heel sound on the wet stone.
                index2 = (step+index*3)%len(banks[129785])
                drag = take(129785,banks[129785][index2]-.055,.261,513.,high,speed*.962)
                drag = adjust(fade(drag,.016,.052),level-6.84,True)
                foot = adjust(foot,level,True)
                shift = sec(before-.055/(speed*.962)+.008)
                foot[shift:shift+len(drag)] += drag
            spatial = {"lane":-6.93} if key=="street" else {"square":-9.3}
            mix.put("foley",landing-before,foot,level,pan,.031,.095,hit=True,sends=spatial)
            EVENTS.append(dict(kind="heel",shot=key,actor=actor["actor"],source=when,arrival=landing,
                distance=d,pan=float(pan),level=level))
            if actor["actor"] == "linen" and key == "street":
                # The woven basket and the skirt move as the weight settles.
                flex = take(682990,.24+(.263*step)%3.9,.33,515.,5860.,rng.uniform(.86,1.12))
                mix.put("foley",landing-.026,flex,level-11.3,pan,.077,.151,hit=True,sends={"lane":-12.1})
                if step%4 == 1:
                    trug = take(202965,10.8+(step%7)*.719,.416,994.,7060.,.864)
                    mix.put("foley",landing+.115,trug,level-13.3,pan,.106,.165,hit=True)


def birds(mix, stage):
    a,b = REGIONS["birds"]
    # One soft coo well behind the nearest bird and two nearer calls. Cut each
    # from a different phrase and roll off the traffic below the coo.
    calls = [
        (4.61,826345,3.918,1.14,-36.8,.336,.945),
        (5.82,795558,6.942,.991,-26.3,-.289,1.011),
        (7.56,795558,9.97,1.282,-29.6,.176,.968)
    ]
    for at, source, start, span, peak, pan, speed in calls:
        v = take(source,start,span,214.,1690.,speed,order=4)
        mix.put("foley",at,v,peak,pan,.183,.203,hit=True,sends={"square":-11.87})
    # The flock in the picture remains on the ground. A clipped brush of
    # feathers in the periphery avoids announcing an on-screen takeoff.
    brush = take(616623,1.322,.746,317.,7870.,.81,width=.49)
    mix.put("foley",8.219,brush,-38.7,-.657,.149,.29,hit=True,sends={"square":-9.6})

    # Downstrokes of the bill follow the same two peaks as motion.idle().
    # Keep only the nearest bird in each shared phase group.
    rng = np.random.default_rng(3208)
    touched = set()
    for bird in sorted(stage["birds"],key=lambda it:math.dist(it["origin"],camera("birds",6.56)[:3])):
        period, offset = bird["cycle"]
        for turn in range(1,5):
            for angle in (.35,1.384):
                when = (turn+angle/math.tau)*period - offset
                if when < a or when > b or round(when,2) in touched:
                    continue
                d,side,front = relative(camera("birds",when),bird["origin"])
                if d > 4.58 or front < 0:
                    continue
                touched.add(round(when,2))
                length = sec(.068)
                u = timebase(length)
                tap = filt(rng.standard_normal(length).astype("f"),1320,5260)
                tap += .196*np.sin(2.*math.pi*rng.uniform(1120.,1490.)*u)
                tap *= np.exp(-u*rng.uniform(132.,209.)).astype("f")
                arrival = when + d/METRES_PER_SEC
                volume = -40.1-17.*math.log10(d/2.3)+rng.uniform(-2.,1.4)
                mix.put("foley",arrival,tap,volume,.89*side,.00087,.022,hit=True,sends={"square":-11.8})
                EVENTS.append(dict(kind="peck",shot="birds",source=when,arrival=arrival,distance=d,pan=side))


def foley(mix):
    # Sparse runoff, not a continuous rainstorm. The same weather is audible
    # in the portico, the flower bed and the passage leading into the square.
    for at, clip, pan, peak, speed, name in [
        (.837,41.140,.533,-38.4,.906,"vault"),
        (2.728,94.270,-.67,-36.6,1.01,"vault"),
        (4.383,112.455,.33,-42.1,.838,"square"),
        (5.702,32.040,-.611,-39.1,1.064,"square"),
        (9.492,133.810,-.74,-33.6,.81,"vault"),
        (9.828,193.320,-.706,-40.9,1.024,"vault"),
        (11.148,179.08,-.371,-36.8,.94,"vault"),
        (12.961,171.945,-.168,-35.3,.773,"vault"),
        (14.472,222.015,.226,-33.2,.863,"square"),
        (15.736,164.345,-.119,-35.3,1.158,"square"),
        (16.109,223.515,-.273,-40.3,1.134,"square"),
        (21.241,81.425,-.637,-42.8,1.118,"lane"),
    ]:
        x = take(670303,clip-.056,.243,488.,12240.,speed)
        mix.put("foley",at-.056/speed,x,peak,pan,.036,.133,hit=True,
            sends={name:-5.3 if name=="vault" else -10.6})
    for at, clip, pan, peak in [(1.227,4.315,.415,-43.2),(10.582,7.42,-.52,-40.5),
                                (14.825,3.635,.436,-38.9),(15.253,4.965,.017,-37.8)]:
        drop = take(851873,clip-.071,.304,371.,11700.,.784)
        mix.put("foley",at,drop,peak,pan,.047,.127,hit=True,sends={"square":-13.4})
    # A short scrape of the counter and the wicker's release are separated by
    # the focus pull. The shopkeeper remains behind the fruit.
    basket = take(202965,17.847,1.185,690.,8160.,.863,width=.39)
    mix.put("foley",17.33,basket,-37.9,.265,.157,.382,hit=True,sends={"vault":-9.4})
    wood = take(502511,.386,.45,131.,4150.,.92)
    mix.put("foley",18.857,wood,-36.48,.41,.093,.187,hit=True,sends={"vault":-7.7})
    canvas = take(682990,24.14,.762,286.,4480.,.704)
    mix.put("foley",19.217,canvas,-40.51,-.48,.258,.352,hit=True,sends={"vault":-10.1})


def toll(index):
    """Two field recordings share the clock's main partials.

    The Italian bell's 438.9 Hz and 913.5 Hz partials, slowed together,
    meet the American bell's 174.4 Hz and 363.0 Hz modes. Preserve each
    tiny frequency split and let the slow beating develop during the tail.
    """
    duration = (8.26,8.34,8.94)[index]
    seconds = timebase(sec(duration))
    total = np.zeros(len(seconds), "f")
    def add(part):
        n = min(len(part), len(total))
        total[:n] += part[:n]

    # Sound bow, with long wavelengths irradiating at the open end. The first
    # half second carries all natural sidebands. Narrow it as the off-site
    # bird calls become audible behind the original Sorana recording.
    edge = take(57070,1.077,3.87,71.,5900.,.397)
    envelope = contour((timebase(len(edge))-.29)/.953).astype("f")
    edge *= np.float32([1.,.962,.982][index])
    edge = edge*(1.-envelope) + envelope*filt(edge,high=996.,order=4)
    add(fade(edge,.003,.6))

    # Close bottom bell with the rope noise excluded from the sustain.
    metal = take(554655,.489,duration,119.,4410.)
    release = contour((seconds-.574)/.942).astype("f")
    modes = np.zeros_like(total)
    for frequency, width, strength in [
        (174.4,11.,.83),(363.05,12.,1.0),(269.6,9.,.25),
        (624.8,13.,.36),(946.7,19.,.43),(1312.4,31.,.11)
    ]:
        # Offline zero-phase bands keep the observed modal phases aligned.
        sos = signal.butter(3,[frequency-width,frequency+width],btype="bandpass",fs=RATE,output="sos")
        modes += np.float32(strength)*signal.sosfiltfilt(sos,metal).astype("f")
    natural = metal*(1.-release) + modes*release
    tail = np.exp(-seconds*.15).astype("f")
    add(fade(natural*tail*np.float32([.603,.587,.604][index]),.004,.73))

    # Keep a short bright hammer edge, at the native sample rate.
    brass = take(57070,1.077,.503,1720.,7390.,[1.,.995,1.009][index],order=3)
    add(fade(brass,.0018,.296)*np.float32([.451,.476,.353][index]))
    # A much quieter twin of the hum continues inside the stone belfry.
    twin = np.sin(math.tau*95.82*seconds + [.562,.618,.72][index])
    add((.0272*twin*np.exp(-seconds*.327)*contour(seconds/.104)).astype("f"))
    return fade(total,.0013,.992)


def bells(mix, stage):
    change = REGIONS["city"][0]
    for j, impact in enumerate(stage["strikes"]):
        scene = "clock" if impact<change else "city"
        position = stage["bell"]
        d, side, _ = relative(camera(scene,impact),position)
        pan = 1.33*side
        point = np.asarray(position)
        v = toll(j)
        t = timebase(len(v))+impact
        # Keep the direct attack on the exact sample of the clapper impact.
        # The angle is mapped into a stereo speaker pair, the wall returns
        # follow the impulse response above.
        p = adjust(v,[-20.43,-20.97,-26.68][j],peak=True)
        close = stereo(p,pan)
        _, long_pan, _ = relative(camera("city",max(impact,change)),point)
        dark = stereo(filt(p,high=2780.),long_pan*.607)
        shift = contour((t-change+.237)/.468).astype("f")[:,None]
        old = close*(1.-shift)
        distant = dark*shift*np.float32(amp(-8.48 if j<2 else 0))
        layer(mix.stems["bell"],impact,old+distant)
        layer(mix.returns["tower"],impact,old,-7.4)
        layer(mix.returns["roofs"],impact,old,-15.)
        layer(mix.returns["roofs"],impact,distant,-3.2)
        EVENTS.append(dict(kind="bell",shot=scene,source=impact,arrival=impact,
                           sample=sec(impact),distance=d,pan=pan))
        # Subdued timber strain as the mechanism takes the slack.
        if j<2:
            pre = take(502511,.046,.573,122.,1920.,.608+j*.009)
            mix.put("foley",impact-.697,pre,-41.5-j,pan*.78,.224,.299,hit=True,sends={"tower":-6.7})


def meter(x):
    # Use only the EBU measurement fields from the first pass. The actual
    # master is a constant-gain mix, without dynamic loudness normalization.
    z = subprocess.run(["ffmpeg","-nostdin","-hide_banner","-nostats","-f","f32le","-ar",str(RATE),
        "-ac","2","-i","-","-af","loudnorm=I=-18:LRA=14:TP=-2:print_format=json",
        "-f","null","-"],input=np.asarray(x,dtype="<f4").tobytes(),capture_output=True,check=True)
    log = z.stderr.decode()
    values = json.loads(log[log.rindex("{"):log.rindex("}")+1])
    return {key[6:]:float(v) for key,v in values.items() if key.startswith("input_")}


def protect(x, ceiling=-2.38):
    # Linked true-peak guard. Read the fourfold oversampled waveform in
    # blocks, then ramp gain only around isolated over-threshold events.
    from scipy.ndimage import minimum_filter1d, uniform_filter1d
    env = np.zeros(len(x),"f")
    for i in range(0,len(x),RATE):
        a,b = max(0,i-144), min(i+RATE+144,len(x))
        first,last = i-a,min(i+RATE,len(x))-a
        up = signal.resample_poly(x[a:b],4,1,axis=0)
        y = abs(up.reshape((b-a,8))[first:last]).max(axis=1)
        env[i:i+len(y)] = y
    gain = np.minimum(1.,np.float32(amp(ceiling))/np.maximum(1.e-6,env))
    gain = minimum_filter1d(gain, size=sec(.011)+1)
    for i in range(3):
        gain = uniform_filter1d(gain,size=sec(.003)+1)
    x *= gain[:,None]
    return dict(attenuation_db=round(float(-db(gain.min())),3),
                seconds_affected=round(float(np.count_nonzero(gain<.9999)/RATE),5))


def master(x):
    x = filt(x,low=37.,order=2)
    # On the title card the church tail remains present under the air
    # until the last half second. A smooth end leaves no clipped ambience.
    fade(x,.284,2.988)
    dry = meter(x)
    gain = float(-18.-dry["i"])
    x *= np.float32(amp(gain))
    guard = protect(x)
    return x, dict(original=dry,gain_db=round(gain,3),**guard)


def encode_pcm24(x, path):
    rng = np.random.default_rng(1960)
    # One LSB of triangular dither on each channel at the last quantization.
    dither = rng.random(x.shape,dtype="f")-rng.random(x.shape,dtype="f")
    values = np.rint(x.astype("d")*(2**23) + dither).astype("<i4")
    assert abs(values).max()<2**23
    values[:40] = 0
    values[-50:] = 0
    raw = np.ascontiguousarray(values).view(np.uint8).reshape(-1,4)[:,:3]
    with wave.open(str(path),"wb") as f:
        f.setnchannels(2)
        f.setsampwidth(3)
        f.setframerate(RATE)
        f.writeframes(raw.tobytes())
    with wave.open(str(path),"rb") as f:
        assert (f.getnchannels(),f.getsampwidth(),f.getframerate(),f.getnframes())==(2,3,RATE,N)
    # Decode through a different implementation and validate every stored bit.
    decoded = subprocess.check_output(["ffmpeg","-nostdin","-v","error","-i",str(path),
                                      "-f","s32le","-"])
    check = np.frombuffer(decoded,"<i4").reshape(-1,2)>>8
    assert np.array_equal(values,check)
    return check.astype("f")*(1./2**23)


def verify(x):
    frames = [(name,sec(a),sec(b)) for name,(a,b) in REGIONS.items()] + [("credit",sec(PICTURE),N)]
    levels = {}
    for key,i,j in frames:
        v = x[i:j]
        levels[key] = dict(rms_db=round(float(db(rms(v))),2),
            peak_db=round(float(db(np.max(np.abs(v)))),2),
            correlation=round(float(np.corrcoef(v.T)[0,1]),3),
            balance_db=round(float(db(rms(v[:,0])/rms(v[:,1]))),2))
    info = meter(x)
    assert -18.37<=info["i"]<=-17.67 and info["tp"]<=-2.
    assert np.max(np.abs(x.mean(axis=0)))<.0001
    assert [e["sample"] for e in EVENTS if e["kind"]=="bell"] == [1584000,1696800,1809600]
    return dict(ebu=info,shots=levels,events=sorted(EVENTS,key=lambda e:e["arrival"]))


def credits():
    assert set(map(int,LIBRARY)) == USED
    sections = [
        ("広場と人の声", [861594]),
        ("風と葉先、雨どい", [523389,352436,443065,670303,851873]),
        ("水盤と流れ", [275593,663691,863058]),
        ("小鳥、鳩、羽音", [404663,795558,826345,616623]),
        ("石畳の足音、衣擦れ、籠と木", [129785,151209,462179,682990,202965,502511]),
        ("時計塔の鐘", [57070,554655])
    ]
    assert set(k for name,items in sections for k in items)==USED
    lines = ["雨上がりの広場　Après la pluie", "音響素材と出典　4K本編",
        "", "広場の形とカメラの位置に合わせて、各地の実録音を組み合わせました。",
        "歩行と水の音は3Dシーンの位置から左右に振り分け、街路や回廊の反響を加えています。",
        "時計塔では、二つの鐘の高さを合わせ、打音と余韻を重ねました。", "",
        "以下の録音はいずれも Freesound で公開された CC0 1.0 の素材です。",
        "https://creativecommons.org/publicdomain/zero/1.0/"]
    for name,items in sections:
        lines.extend(["",name])
        for k in items:
            entry = LIBRARY[str(k)]
            lines.extend([entry["name"],entry["url"]])
    return "\n".join(lines) + "\n"


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--fetch",action="store_true",help="Fetch any missing CC0 recordings")
    p.add_argument("--placements",action="store_true",help="Rebuild geometry snapshot")
    p.add_argument("--audit",action="store_true",help="Save scratch stems and mix diagnostics")
    p.add_argument("--draft",action="store_true",help="Write a study only, leaving the master alone")
    args = p.parse_args()
    LAB.mkdir(parents=True,exist_ok=True)
    if args.placements:
        placements()
    stage = json.loads(PLACEMENTS.read_text())
    resolve(args.fetch)
    mix = Bus()
    ambience(mix)
    fountains(mix,stage)
    footfalls(mix,stage)
    birds(mix,stage)
    foley(mix)
    bells(mix,stage)
    recording.cache_clear()
    mix.reflected()
    if args.audit:
        from scipy.io import wavfile
        for label,stem in mix.stems.items():
            wavfile.write(LAB/(label+".wav"),RATE,stem)
    mix.stems.clear()
    x,report = master(mix.master)
    filename = LAB/"draft.wav" if args.draft else MOVIE/"soundtrack.wav"
    tmp = filename.with_suffix(".new.wav")
    check = encode_pcm24(x,tmp)
    report.update(verify(check))
    report["sha256"] = hashlib.sha256(tmp.read_bytes()).hexdigest()
    report["frames"] = len(check)
    report["duration"] = len(check)/RATE
    notes = credits()
    if not args.draft:
        (SRC/"sound-credits.txt").write_text(notes)
    if args.audit:
        (LAB/"report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n")
    tmp.replace(filename)
    print(filename,len(x),filename.stat().st_size,report["ebu"],report["sha256"])


if __name__=="__main__":
    main()
