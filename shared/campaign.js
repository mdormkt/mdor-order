/* 消費者行銷活動計價（前後端共用，由 tools/build.py 注入 Code.gs 與 index.html） */
function campCalc(lines, camps, coupon) {
  // lines: [{code,name,cat,price,q}]；camps: 進行中的活動；coupon: 已驗證的優惠碼活動或 null
  const R = Math.round, out = { lines: [], orig: 0, itemDisc: 0, order: null, gifts: [], tags: {}, applied: [] };
  const all = camps.slice(); if (coupon) all.push(coupon);
  const L = lines.filter(l => l.q > 0).map(l => ({ code: l.code, name: l.name, cat: l.cat, q: l.q, orig: l.price, unit: l.price, free: 0, tag: '' }));
  L.forEach(l => { out.orig += l.orig * l.q; });
  // A 單品特價：取最低價
  all.filter(c => c.type === 'A').forEach(c => L.forEach(l => {
    if (l.code === c.cfg.code && c.cfg.price >= 0 && c.cfg.price < l.unit) { l.unit = c.cfg.price; l.tag = c.name; }
  }));
  // E 買 N 送 M（同商品）
  all.filter(c => c.type === 'E' && c.cfg.mode === 'bogo').forEach(c => L.forEach(l => {
    const b = +c.cfg.buy || 1, g = +c.cfg.get || 1;
    if (l.code === c.cfg.code) { const f = Math.floor(l.q / (b + g)) * g; if (f > l.free) { l.free = f; l.tag = c.name; } }
  }));
  let sub = 0; L.forEach(l => { l.amt = l.unit * (l.q - l.free); sub += l.amt; });
  // E 組合價
  let bundle = 0, bundleName = '';
  all.filter(c => c.type === 'E' && c.cfg.mode === 'bundle').forEach(c => {
    const need = c.cfg.items || {}; const ks = Object.keys(need).filter(k => need[k] > 0); if (!ks.length) return;
    const n = Math.min(...ks.map(k => { const l = L.find(x => x.code === k); return l ? Math.floor((l.q - l.free) / need[k]) : 0; }));
    if (n <= 0) return;
    const per = ks.reduce((a, k) => a + L.find(x => x.code === k).unit * need[k], 0) - (+c.cfg.price || 0);
    if (per > 0 && per * n > bundle) { bundle = per * n; bundleName = c.name; }
  });
  if (bundle) { sub -= bundle; out.applied.push({ name: bundleName, amt: bundle }); }
  out.itemDisc = out.orig - sub;
  L.forEach(l => { const d = (l.orig - l.unit) * l.q + l.unit * l.free; if (d > 0) out.applied.push({ name: l.tag, amt: d }); });
  // 整筆訂單折扣（B 折扣、C 滿額折抵、F 優惠碼）：只取一個最划算的
  let best = null;
  const cand = (c, amt) => { amt = Math.max(0, Math.min(R(amt), sub)); if (amt > 0 && (!best || amt > best.amt)) best = { id: c.id, name: c.name, amt, coupon: c.type === 'F' }; };
  all.forEach(c => {
    if (c.type === 'B') { const base = c.cfg.scope === 'codes' ? L.filter(l => (c.cfg.codes || []).indexOf(l.code) >= 0).reduce((a, l) => a + l.amt, 0) : sub; cand(c, base * (100 - (+c.cfg.pct || 100)) / 100); }
    if (c.type === 'C' && sub >= (+c.cfg.min || 0)) cand(c, +c.cfg.off || 0);
    if (c.type === 'F') { const cs = c.cfg.codes && c.cfg.codes.length ? c.cfg.codes : null, base = cs ? L.filter(l => cs.indexOf(l.code) >= 0).reduce((a, l) => a + l.amt, 0) : sub;
      if (base > 0 && base >= (+c.cfg.min || 0)) cand(c, Math.min(base, c.cfg.kind === 'pct' ? base * (100 - (+c.cfg.val || 100)) / 100 : (+c.cfg.val || 0))); }
  });
  out.order = best;
  const pay = sub - (best ? best.amt : 0);
  // D 滿額贈（可與其他活動同時成立）
  all.filter(c => c.type === 'D' && pay >= (+c.cfg.min || 0) && c.cfg.gift).forEach(c => out.gifts.push({ code: c.cfg.gift, q: +c.cfg.qty || 1, name: c.name }));
  L.forEach(l => { if (l.tag) out.tags[l.code] = l.tag; });
  out.lines = L; out.sub = sub; out.pay = pay; out.disc = out.orig - pay;
  return out;
}
