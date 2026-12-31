"""Graba las voces de los héroes sin salir del computador.

Usa Kokoro, un modelo de voz abierto (Apache 2.0), con `kokoro-onnx` (MIT). Solo vuelve a grabar las
frases que cambiaron: `public/voces/frases.json` guarda el texto de cada grabación.

  pip install kokoro-onnx soundfile      # y ffmpeg con rubberband
  # kokoro.onnx y voices.bin: https://github.com/thewh1teagle/kokoro-onnx/releases
  python3 scripts/voces/grabar.py <carpeta con kokoro.onnx y voices.bin> [--todo] [heroe ...]
"""
import json, os, re, subprocess, sys, tempfile
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
OUT = os.path.join(ROOT, 'public', 'voces')

# Mezcla de voces, velocidad, tono en semitonos, cuánto cambia el cuerpo de la voz (1 = nada) y efecto
VOICES = {
    'foton':    ({'ef_dora': .8, 'af_heart': .2}, .98, 2.6, 1.10, ''),
    'hydro':    ({'ef_dora': 1}, .96, 1.0, 1.05, 'chorus=0.75:0.9:26|34:0.16|0.12:0.35|0.5:1.6|1.2'),
    'aero':     ({'ef_dora': .75, 'af_bella': .25}, 1.02, 3.6, 1.13, 'aecho=0.95:0.5:46:0.1'),
    'termo':    ({'em_alex': 1}, .96, 2.0, 1.08, 'bass=g=2.5:f=170'),
    'magne':    ({'em_alex': .55, 'ef_dora': .45}, .98, 2.4, 1.08, 'chorus=0.8:0.9:18:0.2:1.1:1.5'),
    'aton':     ({'em_santa': .6, 'em_alex': .4}, 1.02, 3.0, 1.10, ''),
    'kinetrix': ({'em_alex': .85, 'am_puck': .15}, 1.06, 4.4, 1.16, ''),
    'h2nova':   ({'ef_dora': .65, 'em_alex': .35}, .98, 4.0, 1.14, 'chorus=0.8:0.9:22:0.14:0.6:1.2'),
    'quantum':  ({'em_santa': .5, 'ef_dora': .5}, .98, 3.4, 1.10, 'aecho=0.92:0.6:70|125:0.16|0.08'),
    'gaia':     ({'ef_dora': 1}, .92, 0.0, 1.02, 'bass=g=1.5:f=190'),
    'vecinos':  ({'ef_dora': .6, 'af_nova': .15, 'em_alex': .25}, 1.02, 4.6, 1.14, ''),
    'city':     ({'em_alex': .6, 'ef_dora': .4}, 1.0, 5.0, 1.17, 'chorus=0.85:0.9:12:0.22:2.4:1.2'),
}
VOICES['guia'] = VOICES['city']  # ENERGY es la misma cuando enseña
# Cómo se dicen los nombres
SAID = [('H2NOVA', 'Hache dos Nova'), ('FOTON', 'Fotón'), ('HYDRO', 'Hidro'), ('AERO', 'Aero'), ('TERMO', 'Termo'), ('MAGNE', 'Magne'), ('ATON', 'Atón'),
        ('KINETRIX', 'Kinétrix'), ('QUANTUM', 'Cuántum'), ('GAIA', 'Gaya'), ('ENERGY', 'Énerlli'), ('LED', 'led')]


def said(text):
    for name, sound in SAID: text = re.sub(rf'\b{name}\b', sound, text)
    return text


def record(kokoro, hero, text, path):
    mix, speed, tone, body, effect = VOICES[hero]
    style = sum(kokoro.get_voice_style(name) * share for name, share in mix.items()).astype(np.float32)
    # Frase por frase, con un respiro entre una y otra: a los cuatro años se escucha despacio
    parts = []
    sentences = []
    for sentence in re.findall(r'[¡¿]?[^.!?]+[.!?]+', said(text)):
        # Una frase de una o dos palabras suena rara sola: va junto con la siguiente
        if sentences and len(sentences[-1].split()) < 3: sentences[-1] += ' ' + sentence.strip()
        else: sentences.append(sentence.strip())
    for sentence in sentences:
        audio, rate = kokoro.create(sentence, voice=style, speed=speed * .94, lang='es-419')
        loud = np.flatnonzero(np.abs(audio) > .012)
        if len(loud): audio = audio[max(0, loud[0] - 1500):loud[-1] + 1400]
        parts += [audio, np.zeros(int(rate * .26), np.float32)]
    audio = np.concatenate([np.zeros(int(rate * .04), np.float32), *parts[:-1], np.zeros(int(rate * .12), np.float32)])
    with tempfile.NamedTemporaryFile(suffix='.wav') as raw:
        sf.write(raw.name, audio, rate)
        # Se sube el tono sin apurar la voz; `body` achica un poco la garganta, como la de un personaje
        chain = [f'asetrate={rate * body:.0f}', f'aresample={rate}', f'rubberband=tempo={1 / body:.4f}:pitch={2 ** (tone / 12) / body:.4f}:formant=preserved:pitchq=quality']
        if effect: chain.append(effect)
        chain += ['highpass=f=85', 'treble=g=1.5:f=5200', 'loudnorm=I=-17:TP=-2:LRA=9', 'aresample=32000']
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw.name, '-af', ','.join(chain), '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', path], check=True)


def keep(done, book):
    with open(book, 'w') as file: json.dump(done, file, ensure_ascii=False, indent=1, sort_keys=True)


def main():
    args = sys.argv[1:]
    every = '--todo' in args
    args = [a for a in args if a != '--todo']
    folder, only = args[0], set(args[1:])
    bundle = subprocess.run(['npx', 'esbuild', 'scripts/voces/frases.ts', '--bundle', '--platform=node', '--log-level=error', '--loader:.glb=empty'], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    wanted = json.loads(subprocess.run(['node', '-'], input=bundle, capture_output=True, text=True, check=True).stdout)
    os.makedirs(OUT, exist_ok=True)
    book = os.path.join(OUT, 'frases.json')
    done = json.load(open(book)) if os.path.exists(book) else {}
    kokoro = Kokoro(os.path.join(folder, 'kokoro.onnx'), os.path.join(folder, 'voices.bin'))
    for hero, lines in wanted.items():
        if only and hero not in only: continue
        os.makedirs(os.path.join(OUT, hero), exist_ok=True)
        for key, text in lines.items():
            path = os.path.join(OUT, hero, f'{key}.mp3')
            if not every and done.get(hero, {}).get(key) == text and os.path.exists(path): continue
            record(kokoro, hero, text, path)
            done.setdefault(hero, {})[key] = text
            keep(done, book)
        for extra in set(done.get(hero, {})) - set(lines):
            del done[hero][extra]
            if os.path.exists(os.path.join(OUT, hero, f'{extra}.mp3')): os.remove(os.path.join(OUT, hero, f'{extra}.mp3'))
        keep(done, book)
        print(hero, len(lines), flush=True)


if __name__ == '__main__':
    main()
