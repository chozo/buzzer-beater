// 告知動画のBGMを一から合成して tools/promo/bgm.wav に書き出す（外部の音源は使わない）。
// 軽快で疾走感のある曲。場面の切り替わり（cues.mjs）ごとに小節の頭をそろえる。
//   つかみ → タイトルから本編 → クライマックス前の溜め → ゴールと同時にサビ
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CUES } from './cues.mjs';

const SR = 44100;
const BPM = 152;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const LEN = Math.ceil((CUES.end + 0.3) * SR);
const L = new Float32Array(LEN);
const R = new Float32Array(LEN);

// 決まった乱数（毎回同じ音にする）
let seed = 20261108;
const rnd = () => ((seed = (seed * 1103515245 + 12345) >>> 0) / 4294967296) * 2 - 1;

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
const hz = (name) => {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  return 440 * Math.pow(2, (NOTE[m[1]] + (Number(m[2]) + 1) * 12 - 69) / 12);
};

/** 音を足す。wave(位相, 経過秒) は -1〜1、env(経過秒) は 0〜1。pan は -1（左）〜1（右） */
function add(t0, dur, vol, pan, sample) {
  const i0 = Math.floor(t0 * SR);
  const n = Math.floor(dur * SR);
  const gl = vol * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = vol * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let k = 0; k < n && i0 + k < LEN; k++) {
    const v = sample(k / SR);
    L[i0 + k] += v * gl;
    R[i0 + k] += v * gr;
  }
}
const env = (t, a, d, s, len, r) => {
  if (t < a) return t / a;
  if (t < a + d) return 1 - ((1 - s) * (t - a)) / d;
  if (t < len) return s;
  return Math.max(0, s * (1 - (t - len) / r));
};
// 帯域を制限した波形（倍音を足して作るので耳に痛くない）
const pulse = (ph, f) => {
  let v = 0;
  for (let n = 1; n * f < 9000 && n <= 12; n++) v += Math.sin(2 * Math.PI * n * ph) * (n % 2 ? 1 : 0.55) / n;
  return v * 0.7;
};
const tri = (ph, f) => {
  let v = 0;
  for (let n = 1; n * f < 6000 && n <= 9; n += 2) v += ((n % 4 === 1 ? 1 : -1) * Math.sin(2 * Math.PI * n * ph)) / (n * n);
  return v * 0.9;
};
const saw = (ph, f) => {
  let v = 0;
  for (let n = 1; n * f < 8000 && n <= 10; n++) v += Math.sin(2 * Math.PI * n * ph) / n;
  return v * 0.55;
};

// ---- 楽器 ----
function lead(t0, note, beats, vol = 0.16) {
  const f = hz(note);
  const len = beats * BEAT * 0.82;
  add(t0, len + 0.12, vol, 0.1, (t) => {
    const vib = 1 + 0.006 * Math.sin(2 * Math.PI * 6 * t) * Math.min(1, t / 0.12);
    return pulse(f * vib * t, f) * env(t, 0.005, 0.08, 0.7, len, 0.1);
  });
  // すぐ後ろに小さく同じ音（エコー）で広がりを出す
  add(t0 + BEAT * 0.75, len + 0.12, vol * 0.28, -0.5, (t) => pulse(f * t, f) * env(t, 0.005, 0.08, 0.6, len, 0.1));
}
function bass(t0, note, vol = 0.3) {
  const f = hz(note);
  const len = BEAT * 0.42;
  add(t0, len + 0.05, vol, 0, (t) => tri(f * t, f) * env(t, 0.003, 0.05, 0.75, len, 0.04));
}
function stab(t0, notes, vol = 0.07) {
  notes.forEach((n, i) => {
    const f = hz(n);
    add(t0, 0.2, vol, (i - 1) * 0.45, (t) => saw(f * t, f) * Math.exp(-t * 16));
  });
}
function glock(t0, note, vol = 0.07) {
  const f = hz(note);
  add(t0, 0.9, vol, 0.55, (t) => (Math.sin(2 * Math.PI * f * t) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * t) * Math.exp(-t * 9)) * Math.exp(-t * 4.5));
}
function kick(t0, vol = 0.42) {
  let ph = 0;
  add(t0, 0.16, vol, 0, (t) => {
    const f = 55 + 95 * Math.exp(-t * 32);
    ph += f / SR;
    return Math.sin(2 * Math.PI * ph) * Math.exp(-t * 22);
  });
}
function clap(t0, vol = 0.22) {
  let prev = 0;
  add(t0, 0.18, vol, 0, (t) => {
    const n = rnd();
    const hp = n - prev; // 低い音を削る
    prev = n;
    const bursts = t < 0.03 ? (Math.floor(t / 0.01) % 2 === 0 ? 1 : 0.35) : Math.exp(-(t - 0.03) * 28);
    return hp * 0.6 * bursts;
  });
}
function hat(t0, vol = 0.05, open = false) {
  let prev = 0;
  add(t0, open ? 0.12 : 0.035, vol, 0.35, (t) => {
    const n = rnd();
    const hp = n - prev;
    prev = n;
    return hp * Math.exp(-t * (open ? 30 : 110));
  });
}

// 息をのむ場面の、やわらかく持ち上がる和音と風のような音
function swell(t0, dur, notes, vol = 0.06) {
  notes.forEach((n, i) => {
    const f = hz(n);
    add(t0, dur, vol, (i % 3) * 0.6 - 0.6, (t) => tri(f * t, f) * Math.min(1, t / 0.3) * (0.45 + 0.55 * (t / dur)) * Math.min(1, (dur - t) / 0.05));
  });
  let low = 0;
  add(t0, dur, vol * 1.3, 0, (t) => {
    low += (rnd() - low) * (0.03 + 0.4 * (t / dur) ** 2);
    return low * (t / dur) ** 2 * Math.min(1, (dur - t) / 0.03);
  });
}
// 観客の歓声（帯域をしぼった雑音）
function cheer(t0, dur, vol = 0.22) {
  for (const pan of [-0.7, 0.7]) {
    let a = 0, b = 0;
    add(t0, dur, vol, pan, (t) => {
      const n = rnd();
      a += (n - a) * 0.22; b += (n - b) * 0.05;
      return (a - b) * Math.min(1, t / 0.12) * Math.exp(-t * 0.75) * (0.85 + 0.15 * Math.sin(t * 23 + pan * 3));
    });
  }
}

// ---- 曲 ----
const CHORDS = [
  { bass: ['F2', 'F3'], stab: ['A4', 'C5', 'E5'], arp: ['A5', 'C6', 'E6', 'C6'] },
  { bass: ['G2', 'G3'], stab: ['B4', 'D5', 'G5'], arp: ['B5', 'D6', 'G6', 'D6'] },
  { bass: ['A2', 'A3'], stab: ['A4', 'C5', 'E5'], arp: ['A5', 'C6', 'E6', 'C6'] },
  { bass: ['C3', 'C4'], stab: ['G4', 'C5', 'E5'], arp: ['G5', 'C6', 'E6', 'C6'] },
];
// メロディ（8分音符単位。null は休み、[音, 長さ(8分)]）
const A = [
  [['A5', 1], null, 'A5', 'C6', null, 'A5', ['G5', 2]],
  [['B5', 1], null, 'B5', 'D6', null, 'B5', ['G5', 2]],
  [['C6', 1], null, 'C6', 'E6', null, 'D6', ['C6', 2]],
  ['G5', 'A5', 'C6', null, 'D6', 'C6', ['A5', 2]],
];
const HOOK = [
  [['E6', 3], ['D6', 1], ['C6', 2], 'A5', 'C6'],
  [['D6', 3], ['C6', 1], ['B5', 2], 'G5', 'B5'],
  [['C6', 2], ['E6', 2], ['A6', 3], 'G6'],
  [['G6', 3], ['E6', 1], 'D6', 'E6', ['C6', 2]],
];
const drop = (t, until) => t < until - 0.02; // 次の場面にはみ出す音は鳴らさない

/** from 秒を小節の頭にして until 秒まで演奏する */
function play(from, until, { melody = null, full = false, bassOn = true } = {}) {
  for (let bar = 0; from + bar * BAR < until; bar++) {
    const t = from + bar * BAR;
    const ch = CHORDS[bar % 4];
    for (let b = 0; b < 4; b++) {
      const tb = t + b * BEAT;
      if (!drop(tb, until)) break;
      if (full || b % 2 === 0) kick(tb, b % 2 === 0 ? 0.42 : 0.3);
      if (b % 2 === 1) clap(tb);
      for (let q = 0; q < 4; q++) if (drop(tb + (q * BEAT) / 4, until)) hat(tb + (q * BEAT) / 4, q === 2 ? 0.06 : 0.022, q === 2 && b === 3);
      if (bassOn) {
        // 16分で食い込む、跳ねるベース
        bass(tb, ch.bass[0]);
        if (drop(tb + BEAT / 2, until)) bass(tb + BEAT / 2, ch.bass[1], 0.24);
        if (b % 2 === 1 && drop(tb + BEAT * 0.75, until)) bass(tb + BEAT * 0.75, ch.bass[0], 0.2);
      }
      if (drop(tb + BEAT / 2, until)) stab(tb + BEAT / 2, ch.stab);
    }
    if (full) for (let i = 0; i < 8; i++) if (drop(t + (i * BEAT) / 2, until)) glock(t + (i * BEAT) / 2, ch.arp[i % 4], 0.04);
    if (melody) {
      let pos = 0;
      for (const n of melody[bar % 4]) {
        const [note, len] = n === null ? [null, 1] : Array.isArray(n) ? n : [n, 1];
        if (note && drop(t + (pos * BEAT) / 2, until)) lead(t + (pos * BEAT) / 2, note, len / 2, full ? 0.17 : 0.13);
        pos += len;
      }
    }
  }
}

// つかみ: 溜めの和音と刻み
swell(0, CUES.title, ['F4', 'A4', 'C5', 'E5']);
for (let t = 0; t < CUES.title - 0.05; t += BEAT) hat(t, 0.06), hat(t + BEAT / 2, 0.03);
// タイトルから本編
play(CUES.title, CUES.build, { melody: A });
// クライマックス前: ベースを抜き、最後の溜めは和音と秒針のような刻みだけにする
const hold = CUES.build + 2 * BAR;
play(CUES.build, hold, { bassOn: false });
swell(hold, CUES.net - hold, ['F4', 'A4', 'C5', 'E5', 'G5'], 0.075);
for (let t = hold; t < CUES.net - 0.05; t += BEAT) glock(t, 'E6', 0.05), hat(t, 0.06), hat(t + BEAT / 2, 0.03);
// ゴールと同時にサビと歓声
cheer(CUES.net, 4.5);
play(CUES.net, CUES.end - 1.2, { melody: HOOK, full: true });
// 最後の和音
const end = CUES.end - 1.2;
kick(end, 0.5); clap(end, 0.25); hat(end, 0.08, true);
['F4', 'A4', 'C5', 'E5', 'G5', 'C6'].forEach((n, i) => {
  const f = hz(n);
  add(end, 1.4, 0.07, (i % 3) * 0.5 - 0.5, (t) => saw(f * t, f) * Math.exp(-t * 2.2));
});
bass(end, 'F2', 0.35);
glock(end, 'C6', 0.08);

// ---- 書き出し（ピークを -1 dBFS にそろえる）----
let peak = 0;
for (let i = 0; i < LEN; i++) peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i]));
const g = 0.89 / peak;
const out = Buffer.alloc(44 + LEN * 4);
out.write('RIFF', 0); out.writeUInt32LE(36 + LEN * 4, 4); out.write('WAVE', 8);
out.write('fmt ', 12); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(2, 22);
out.writeUInt32LE(SR, 24); out.writeUInt32LE(SR * 4, 28); out.writeUInt16LE(4, 32); out.writeUInt16LE(16, 34);
out.write('data', 36); out.writeUInt32LE(LEN * 4, 40);
for (let i = 0; i < LEN; i++) {
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, L[i] * g)) * 32767), 44 + i * 4);
  out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, R[i] * g)) * 32767), 46 + i * 4);
}
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), 'bgm.wav');
fs.writeFileSync(file, out);
console.log(`${file}（${(LEN / SR).toFixed(1)} 秒、BPM ${BPM}）`);
