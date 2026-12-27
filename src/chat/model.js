// WVY in the browser: reads config.json, tokenizer.json and model.safetensors, then runs the transformer in plain JavaScript.
(function (root) {
  const H2F = new Float32Array(65536)
  for (let h = 0; h < 65536; h++) {
    const s = h & 0x8000 ? -1 : 1, e = (h >> 10) & 31, m = h & 1023
    H2F[h] = e === 0 ? s * m * 2 ** -24 : e === 31 ? (m ? NaN : s * Infinity) : s * (1 + m / 1024) * 2 ** (e - 15)
  }

  function byteMaps() {
    const bs = []
    for (let i = 33; i <= 126; i++) bs.push(i)
    for (let i = 161; i <= 172; i++) bs.push(i)
    for (let i = 174; i <= 255; i++) bs.push(i)
    const cs = bs.slice()
    let n = 0
    for (let b = 0; b < 256; b++) if (!bs.includes(b)) { bs.push(b); cs.push(256 + n++) }
    const enc = {}, dec = {}
    bs.forEach((b, i) => { enc[b] = String.fromCharCode(cs[i]); dec[String.fromCharCode(cs[i])] = b })
    return [enc, dec]
  }

  class Tokenizer {
    constructor(json) {
      this.vocab = json.model.vocab
      this.inv = []
      for (const [k, v] of Object.entries(this.vocab)) this.inv[v] = k
      this.ranks = new Map(json.model.merges.map((m, i) => [Array.isArray(m) ? m.join(' ') : m, i]))
      this.special = Object.fromEntries(json.added_tokens.map(t => [t.content, t.id]))
      ;[this.b2u, this.u2b] = byteMaps()
      this.cache = new Map()
    }
    pieces(text) {
      // Same pre-tokenizer as tokenizer.json: isolate punctuation that ends a word, then split before every space.
      const out = []
      let last = 0
      const re = /[,.!?;:](?=\s|$)/gu
      for (const m of text.matchAll(re)) {
        if (m.index > last) out.push(text.slice(last, m.index))
        out.push(m[0]); last = m.index + m[0].length
      }
      if (last < text.length) out.push(text.slice(last))
      return out.flatMap(p => p.split(/(?= )/)).filter(p => p.length)
    }
    encode(text) {
      return this.pieces(text).flatMap(p => this.bpe(p))
    }
    bpe(text) {
      if (this.cache.has(text)) return this.cache.get(text)
      let w = Array.from(new TextEncoder().encode(text), b => this.b2u[b])
      while (w.length > 1) {
        let best = Infinity, a = null, b = null
        for (let i = 0; i < w.length - 1; i++) {
          const r = this.ranks.get(w[i] + ' ' + w[i + 1])
          if (r !== undefined && r < best) { best = r; a = w[i]; b = w[i + 1] }
        }
        if (a === null) break
        const out = []
        for (let i = 0; i < w.length; i++) {
          if (i < w.length - 1 && w[i] === a && w[i + 1] === b) { out.push(a + b); i++ } else out.push(w[i])
        }
        w = out
      }
      const ids = w.map(t => this.vocab[t])
      if (this.cache.size < 20000) this.cache.set(text, ids)
      return ids
    }
    decode(ids) {
      const bytes = []
      for (const id of ids) if (!Object.values(this.special).includes(id)) for (const ch of this.inv[id]) bytes.push(this.u2b[ch])
      return new TextDecoder().decode(new Uint8Array(bytes))
    }
  }

  function readSafetensors(buf) {
    const dv = new DataView(buf), n = Number(dv.getBigUint64(0, true))
    const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n, out = {}
    for (const [name, t] of Object.entries(header)) {
      if (name === '__metadata__') continue
      const [s, e] = t.data_offsets, count = (e - s) / 2
      if (t.dtype !== 'F16' && t.dtype !== 'BF16') throw new Error('expected F16 weights, got ' + t.dtype)
      const src = new Uint16Array(buf.slice(base + s, base + e)), dst = new Float32Array(count)
      if (t.dtype === 'F16') for (let i = 0; i < count; i++) dst[i] = H2F[src[i]]
      else { const u = new Uint32Array(dst.buffer); for (let i = 0; i < count; i++) u[i] = src[i] << 16 }
      out[name] = dst
    }
    return out
  }

  function matvec(W, x, out, rows, cols) {
    for (let r = 0; r < rows; r++) {
      let s = 0
      const o = r * cols
      for (let c = 0; c < cols; c++) s += W[o + c] * x[c]
      out[r] = s
    }
  }
  function rms(x, w, out, n, eps) {
    let s = 0
    for (let i = 0; i < n; i++) s += x[i] * x[i]
    const k = 1 / Math.sqrt(s / n + eps)
    for (let i = 0; i < n; i++) out[i] = x[i] * k * w[i]
  }

  class Model {
    constructor(config, tokenizerJson, weightsBuf) {
      this.cfg = config
      this.tok = new Tokenizer(tokenizerJson)
      this.w = readSafetensors(weightsBuf)
      const { d_model: d, n_heads: h, max_seq_len: L, rope_theta: th } = config, hd = d / h
      this.cos = new Float32Array(L * hd / 2); this.sin = new Float32Array(L * hd / 2)
      for (let p = 0; p < L; p++) for (let i = 0; i < hd / 2; i++) {
        const f = p / th ** (2 * i / hd)
        this.cos[p * hd / 2 + i] = Math.cos(f); this.sin[p * hd / 2 + i] = Math.sin(f)
      }
      this.params = Object.values(this.w).reduce((s, a) => s + a.length, 0)
    }
    reset() {
      const { n_layers, max_seq_len, d_model } = this.cfg
      this.K = Array.from({ length: n_layers }, () => new Float32Array(max_seq_len * d_model))
      this.V = Array.from({ length: n_layers }, () => new Float32Array(max_seq_len * d_model))
      this.n = 0
    }
    rope(v, p, hd, h) {
      const half = hd / 2
      for (let hh = 0; hh < h; hh++) {
        const o = hh * hd
        for (let i = 0; i < half; i++) {
          const c = this.cos[p * half + i], s = this.sin[p * half + i], a = v[o + 2 * i], b = v[o + 2 * i + 1]
          v[o + 2 * i] = a * c - b * s; v[o + 2 * i + 1] = a * s + b * c
        }
      }
    }
    step(id, wantLogits = true, temp = 0) {
      const { d_model: d, n_heads: h, n_layers, ffn_dim: f, vocab_size: V, norm_eps: eps } = this.cfg, w = this.w, p = this.n, hd = d / h
      const x = w['embed.weight'].slice(id * d, id * d + d), t = new Float32Array(d), q = new Float32Array(d), k = new Float32Array(d), v = new Float32Array(d)
      const att = new Float32Array(d), g = new Float32Array(f), u = new Float32Array(f), sc = new Float32Array(p + 1), scale = 1 / Math.sqrt(hd)
      for (let l = 0; l < n_layers; l++) {
        const P = `layers.${l}.`
        rms(x, w[P + 'input_norm.weight'], t, d, eps)
        matvec(w[P + 'attn.q_proj.weight'], t, q, d, d); matvec(w[P + 'attn.k_proj.weight'], t, k, d, d); matvec(w[P + 'attn.v_proj.weight'], t, v, d, d)
        this.rope(q, p, hd, h); this.rope(k, p, hd, h)
        const K = this.K[l], Vc = this.V[l]
        K.set(k, p * d); Vc.set(v, p * d)
        for (let hh = 0; hh < h; hh++) {
          const o = hh * hd
          let mx = -Infinity
          for (let j = 0; j <= p; j++) {
            let s = 0
            const jo = j * d + o
            for (let i = 0; i < hd; i++) s += q[o + i] * K[jo + i]
            sc[j] = s * scale
            if (sc[j] > mx) mx = sc[j]
          }
          let z = 0
          for (let j = 0; j <= p; j++) { sc[j] = Math.exp(sc[j] - mx); z += sc[j] }
          for (let i = 0; i < hd; i++) att[o + i] = 0
          for (let j = 0; j <= p; j++) {
            const a = sc[j] / z, jo = j * d + o
            for (let i = 0; i < hd; i++) att[o + i] += a * Vc[jo + i]
          }
        }
        matvec(w[P + 'attn.o_proj.weight'], att, t, d, d)
        for (let i = 0; i < d; i++) x[i] += t[i]
        rms(x, w[P + 'post_norm.weight'], t, d, eps)
        matvec(w[P + 'mlp.gate_proj.weight'], t, g, f, d); matvec(w[P + 'mlp.up_proj.weight'], t, u, f, d)
        for (let i = 0; i < f; i++) g[i] = g[i] / (1 + Math.exp(-g[i])) * u[i]
        matvec(w[P + 'mlp.down_proj.weight'], g, t, d, f)
        for (let i = 0; i < d; i++) x[i] += t[i]
      }
      this.n++
      if (!wantLogits) return -1
      rms(x, w['norm.weight'], t, d, eps)
      const E = w['embed.weight']
      let best = -Infinity, arg = 0
      const y = temp > 0 ? new Float32Array(V) : null
      for (let r = 0; r < V; r++) {
        let s = 0
        const o = r * d
        for (let i = 0; i < d; i++) s += E[o + i] * t[i]
        if (temp > 0) y[r] = s
        if (s > best) { best = s; arg = r }
      }
      return temp > 0 ? this.draw(y, best, temp) : arg
    }
    // temperature: 0 takes the best token, higher lets the next best ones in. Only the most likely 95% can be drawn, so code stays code
    draw(y, best, temp) {
      const c = []
      let z = 0
      for (let i = 0; i < y.length; i++) { const p = Math.exp((y[i] - best) / temp); if (p > 1e-5) { c.push([i, p]); z += p } }
      c.sort((a, b) => b[1] - a[1])
      let n = 0, sum = 0
      while (n < c.length && sum < z * 0.95) sum += c[n++][1]
      let r = Math.random() * sum
      for (let i = 0; i < n; i++) if ((r -= c[i][1]) <= 0) return c[i][0]
      return c[0][0]
    }
    async generate(ids, onToken, maxNew = 1000, temp = 0) {
      this.reset()
      let next = -1
      for (let i = 0; i < ids.length; i++) {
        next = this.step(ids[i], i === ids.length - 1, temp)
        if (i % 32 === 31) await new Promise(r => setTimeout(r, 0))
      }
      const out = [], end = this.tok.special['<|end|>']
      while (out.length < maxNew && next !== end && this.n < this.cfg.max_seq_len) {
        out.push(next)
        if (onToken && out.length % 4 === 0) { onToken(out); await new Promise(r => setTimeout(r, 0)) }
        next = this.step(next, true, temp)
      }
      return this.tok.decode(out)
    }
  }

  root.WVY = { Model, Tokenizer, readSafetensors }
})(typeof window !== 'undefined' ? window : globalThis)
