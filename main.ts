const fs = process.getBuiltinModule('fs');
const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = fs.readdirSync(inDir);
let name = names[0];
for (let k = 0; k < names.length; k++) if (names[k].endsWith('.in')) { name = names[k]; break; }
const outName = name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out';
const inPath = inDir + '/' + name;
const outPath = outDir + '/' + outName;

const HEAP = 16777216, IN_OFF = 524288, OUT_OFF = 8388608;
const heap = new ArrayBuffer(HEAP);
const U8 = new Uint8Array(heap);
U8.fill(99, 0, 256);
for (let d = 0; d < 10; d++) U8[48 + d] = d;
for (let c = 0; c < 26; c++) { U8[65 + c] = 10 + c; U8[97 + c] = 10 + c; }
U8[32] = 200; U8[10] = 201;
const I32 = new Int32Array(heap);
{
  const bytes = [32], mult = [1], val = [0], cnt = [0];
  for (let d = 0; d < 10; d++) { bytes.push(48 + d); mult.push(10); val.push(d); cnt.push(1); }
  for (let c = 0; c < 26; c++) {
    bytes.push(65 + c); mult.push(100); val.push(10 + c); cnt.push(1);
    bytes.push(97 + c); mult.push(100); val.push(10 + c); cnt.push(1);
  }
  for (let b0 = 0; b0 < 256; b0++) I32[65536 + ((b0 << 8) | 10)] = -2;
  for (let a = 0; a < bytes.length; a++) {
    for (let b = 0; b < bytes.length; b++) {
      const idx = (bytes[a] << 8) | bytes[b];
      I32[65536 + idx] = (mult[a] * mult[b]) | ((val[a] * mult[b] + val[b]) << 14) | ((cnt[a] + cnt[b]) << 26);
    }
    const idx = (bytes[a] << 8) | 10;
    const mIdx = mult[a] === 1 ? 0 : mult[a] === 10 ? 1 : 2;
    I32[65536 + idx] = -(16 | (val[a] << 5) | (cnt[a] << 11) | (mIdx << 13));
  }
  for (let b1 = 0; b1 < 256; b1++) I32[65536 + ((10 << 8) | b1)] = -1;
}

function makeScan(stdlib, foreign, buf) {
  'use asm';
  var H = new stdlib.Uint8Array(buf);
  var W = new stdlib.Int32Array(buf);
  var imul = stdlib.Math.imul;
  function scan(i0, i1, o0, o1) {
    i0 = i0 | 0; i1 = i1 | 0; o0 = o0 | 0; o1 = o1 | 0;
    var i = 0, o = 0, n = 0, b = 0, sig = 0, pair = 0, rem = 0, code = 0, mult = 0;
    var c0 = 0, c1 = 0, v0 = 0, v1 = 0, d2 = 0, d3 = 0, bad = 0, ccBad = 0, valid = 0;
    i = i0; o = o0;
    while ((i | 0) < (i1 | 0)) {
      if (((o + 11) | 0) > (o1 | 0)) return -1;
      n = 0; c0 = 88; c1 = 88; v0 = 0; v1 = 0; d2 = 0; d3 = 0;
      bad = 0; ccBad = 0; rem = 0; valid = 0;
      // Peeled head: first four stripped characters.
      while ((n | 0) < 4) {
        if ((i | 0) >= (i1 | 0)) break;
        b = H[i] | 0; i = (i + 1) | 0;
        if ((b | 0) == 10) { n = (n + 100) | 0; break; }
        if ((b | 0) == 32) continue;
        sig = H[b] | 0;
        if ((n | 0) == 0) {
          if ((((sig - 10) | 0) >>> 0) < 26) { c0 = b & 223; v0 = sig; }
          else { ccBad = 1; bad = 1; }
        } else if ((n | 0) == 1) {
          if ((((sig - 10) | 0) >>> 0) < 26) { c1 = b & 223; v1 = sig; }
          else { ccBad = 1; bad = 1; }
        } else if ((n | 0) == 2) {
          if ((sig | 0) < 10) d2 = sig; else bad = 1;
        } else {
          if ((sig | 0) < 10) d3 = sig; else bad = 1;
        }
        n = (n + 1) | 0;
      }
      if ((n | 0) > 50) {
        n = (n - 100) | 0;
        if ((n | 0) < 2) ccBad = 1;
        bad = 1;
      } else if ((bad | 0) != 0) {
        while ((i | 0) < (i1 | 0)) {
          b = H[i] | 0; i = (i + 1) | 0;
          if ((b | 0) == 10) break;
        }
      } else {
        // Body: every byte pair folds in one packed table step.
        while (1) {
          pair = ((H[i] | 0) << 8) | (H[(i + 1) | 0] | 0);
          code = W[((262144 + (pair << 2)) | 0) >> 2] | 0;
          if ((code | 0) > 0) {
            if ((rem | 0) > 200000) rem = ((rem | 0) % 97) | 0;
            rem = (imul(rem, code & 16383) + ((code >> 14) & 4095)) | 0;
            n = (n + (code >> 26)) | 0;
            i = (i + 2) | 0;
            continue;
          }
          if ((code | 0) == -1) { i = (i + 1) | 0; break; }
          if ((code | 0) <= -16) {
            code = (-code) | 0;
            mult = (code >> 13) | 0;
            if ((mult | 0) == 0) mult = 1;
            else if ((mult | 0) == 1) mult = 10;
            else mult = 100;
            if ((rem | 0) > 200000) rem = ((rem | 0) % 97) | 0;
            rem = (imul(rem, mult) + ((code >> 5) & 63)) | 0;
            n = (n + ((code >> 11) & 3)) | 0;
            i = (i + 2) | 0;
            break;
          }
          bad = 1;
          i = (i + 2) | 0;
          if ((code | 0) != -2) {
            while ((i | 0) < (i1 | 0)) {
              b = H[i] | 0; i = (i + 1) | 0;
              if ((b | 0) == 10) break;
            }
          }
          break;
        }
        if ((bad | 0) == 0 & (n | 0) >= 15 & (n | 0) <= 34) {
          rem = ((rem | 0) % 97) | 0;
          rem = (((rem * 100 + v0) | 0) % 97) | 0;
          rem = (((rem * 100 + v1) | 0) % 97) | 0;
          rem = (((rem * 10 + d2) | 0) % 97) | 0;
          rem = (((rem * 10 + d3) | 0) % 97) | 0;
          if ((rem | 0) == 1) valid = 1;
        }
      }
      if ((ccBad | 0) != 0) { c0 = 88; c1 = 88; }
      H[o] = c0; H[(o + 1) | 0] = c1; H[(o + 2) | 0] = 32;
      if ((valid | 0) != 0) {
        H[(o + 3) | 0] = 86; H[(o + 4) | 0] = 65; H[(o + 5) | 0] = 76;
        H[(o + 6) | 0] = 73; H[(o + 7) | 0] = 68; H[(o + 8) | 0] = 10;
        o = (o + 9) | 0;
      } else {
        H[(o + 3) | 0] = 73; H[(o + 4) | 0] = 78; H[(o + 5) | 0] = 86;
        H[(o + 6) | 0] = 65; H[(o + 7) | 0] = 76; H[(o + 8) | 0] = 73;
        H[(o + 9) | 0] = 68; H[(o + 10) | 0] = 10;
        o = (o + 11) | 0;
      }
    }
    return o | 0;
  }
  return scan;
}

function plain(buf) {
  const out = [];
  let n = 0, c0 = 88, c1 = 88, v0 = 0, v1 = 0, d2 = 0, d3 = 0;
  let bad = 0, ccBad = 0, rem = 0, inLine = 0;
  const flush = () => {
    let valid = 0;
    if (!bad && n >= 15 && n <= 34) {
      let r = rem;
      r = (r * 100 + v0) % 97; r = (r * 100 + v1) % 97;
      r = (r * 10 + d2) % 97; r = (r * 10 + d3) % 97;
      valid = r === 1 ? 1 : 0;
    }
    if (ccBad || n < 2) { c0 = 88; c1 = 88; }
    out.push(String.fromCharCode(c0, c1) + (valid ? ' VALID\n' : ' INVALID\n'));
    n = 0; c0 = 88; c1 = 88; v0 = 0; v1 = 0; d2 = 0; d3 = 0;
    bad = 0; ccBad = 0; rem = 0; inLine = 0;
  };
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b === 10) { flush(); continue; }
    inLine = 1;
    if (b === 32) continue;
    const sig = U8[b];
    if (n === 0) { if (sig >= 10 && sig <= 35) { c0 = b & 223; v0 = sig; } else { ccBad = 1; bad = 1; } }
    else if (n === 1) { if (sig >= 10 && sig <= 35) { c1 = b & 223; v1 = sig; } else { ccBad = 1; bad = 1; } }
    else if (n === 2) { if (sig < 10) d2 = sig; else bad = 1; }
    else if (n === 3) { if (sig < 10) d3 = sig; else bad = 1; }
    else if (!bad) {
      if (sig < 10) rem = (rem * 10 + sig) % 97;
      else if (sig <= 35) rem = (rem * 100 + sig) % 97;
      else bad = 1;
    }
    n++;
  }
  if (inLine) flush();
  return Buffer.from(out.join(''));
}

const fd = fs.openSync(inPath, 'r');
let done = 0;
{
  let got = 0;
  const cap = OUT_OFF - IN_OFF - 1;
  while (got < cap) {
    const r = fs.readSync(fd, U8, IN_OFF + got, cap - got, got);
    if (r <= 0) break;
    got += r;
  }
  let overflow = 0;
  if (got === cap) {
    const probe = new Uint8Array(1);
    if (fs.readSync(fd, probe, 0, 1, got) > 0) overflow = 1;
  }
  fs.closeSync(fd);
  if (!overflow) {
    let end = IN_OFF + got;
    if (got > 0 && U8[end - 1] !== 10) U8[end++] = 10;
    const scan = makeScan({ Uint8Array, Int32Array, Math }, null, heap);
    const oEnd = scan(IN_OFF, end, OUT_OFF, HEAP);
    if (oEnd >= 0) {
      let ofd;
      try { ofd = fs.openSync(outPath, 'w'); }
      catch (e) { fs.mkdirSync(outDir, { recursive: true }); ofd = fs.openSync(outPath, 'w'); }
      let sent = 0;
      const total = oEnd - OUT_OFF;
      while (sent < total) sent += fs.writeSync(ofd, U8, OUT_OFF + sent, total - sent, sent);
      fs.closeSync(ofd);
      done = 1;
    }
  }
}
if (!done) {
  try { fs.writeFileSync(outPath, plain(fs.readFileSync(inPath))); }
  catch (e) { fs.mkdirSync(outDir, { recursive: true }); fs.writeFileSync(outPath, plain(fs.readFileSync(inPath))); }
}
