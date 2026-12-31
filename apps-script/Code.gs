/**
 * MDOR 夥伴訂貨系統 — Google Apps Script 後端
 * 放在 mdor.mkt@gmail.com 的 Google 試算表「Mdor 訂貨系統資料庫」裡執行。
 *
 * 第一次使用：
 *   1. 在選單「擴充功能 > Apps Script」貼上這整份程式，儲存
 *   2. 上方函式選單選 setup，按「執行」，依畫面授權
 *   3. 「專案設定 > 指令碼屬性」新增 OA_CHANNEL_SECRET（官方帳號 Messaging API 的 Channel secret）
 *   4. 「部署 > 新增部署作業 > 網頁應用程式」：執行身分＝我，存取權＝所有人
 *
 * 試算表的「欄位名稱」不要改；可以調整欄位順序，也可以直接在表上修改內容。
 */

const CONF = {
  LOGIN_CHANNEL_ID: '2013059452',          // LINE Login 頻道（MDOR美迪兒-夥伴訂貨系統）
  OA_CHANNEL_ID: '2007322780',             // 官方帳號 Messaging API 頻道（MDOR 美迪兒）
  LIFF_URL: 'https://liff.line.me/2013059452-sBNBHDTw',
  TZ: 'Asia/Taipei',
  SESSION_DAYS: 60,
  INVITE_DAYS: 7
};

const SCHEMA = {
  Settings: [['key', '項目'], ['value', '值'], ['note', '說明']],
  Sales: [['id', '業務ID'], ['name', '姓名'], ['active', '啟用'], ['created', '建立時間']],
  Events: [['id', '活動ID'], ['name', '活動標籤'], ['date', '活動日期'], ['active', '啟用'], ['created', '建立時間']],
  Campaigns: [['id', '活動ID'], ['name', '活動名稱'], ['type', '類型'], ['on', '啟用'], ['start', '開始日'], ['end', '結束日'], ['cfg', '設定'], ['desc', '顯示說明'], ['updated', '更新時間']],
  Influencers: [['id', '網紅ID'], ['name', '名稱'], ['code', '代號'], ['rate', '分潤比例%'], ['kind', '優惠方式'], ['val', '優惠數值'], ['min', '最低消費'], ['codes', '可賣商品'], ['on', '啟用'], ['lineId', 'LINE_USER_ID'], ['lineName', 'LINE名稱'], ['invite', '邀請碼'], ['note', '備註'], ['created', '建立時間']],
  Payouts: [['id', '撥款ID'], ['infId', '網紅ID'], ['amt', '金額'], ['date', '撥款日'], ['note', '備註'], ['by', '登錄人'], ['created', '建立時間']],
  Customers: [['id', '顧客ID'], ['lineId', 'LINE_USER_ID'], ['lineName', 'LINE名稱'], ['name', '姓名'], ['phone', '手機'], ['addr', '收件地址'], ['cvs', '超商門市'], ['cvsId', '超商門市代號'], ['cvsSub', '超商類型'], ['created', '加入時間'], ['ref', '來源代碼']],
  History: [['id', 'ID'], ['storeId', '分店ID'], ['storeName', '分店名稱'], ['month', '月份'], ['amt', '業績'], ['note', '備註'], ['by', '登錄人'], ['updated', '更新時間']],
  Stores: [['id', '分店ID'], ['name', '分店名稱'], ['tier', '身分'], ['tel', '分店電話'], ['addr', '收件地址'], ['cvs', '超商門市'], ['active', '啟用'], ['cvsId', '超商門市代號'], ['cvsSub', '超商類型'], ['pcId', '鬆餅顧客ID']],
  Members: [['id', '人員ID'], ['name', '姓名'], ['phone', '手機'], ['stores', '分店ID'], ['lineName', 'LINE名稱'], ['lineId', 'LINE_USER_ID'], ['invite', '邀請碼'], ['inviteExp', '邀請到期'], ['active', '啟用']],
  Admins: [['id', '管理員ID'], ['name', '姓名'], ['lineName', 'LINE名稱'], ['lineId', 'LINE_USER_ID'], ['invite', '邀請碼'], ['inviteExp', '邀請到期'], ['active', '啟用'], ['role', '權限']],
  Products: [['code', '貨號'], ['name', '品名'], ['cat', '類別'], ['price', '原價'], ['unit', '單位'], ['out', '缺貨'], ['img', '圖片'], ['sort', '排序'], ['on', '上架'], ['pcStock', 'Pancake庫存'], ['pcAt', 'Pancake同步時間']],
  Promos: [['id', '特惠ID'], ['code', '特惠代碼'], ['name', '活動名稱'], ['base', '商品貨號'], ['price', '特惠價'], ['disc', '套用身分折扣'], ['start', '開始日'], ['end', '結束日'], ['limit', '每家限購'], ['total', '總數量'], ['sold', '已售'], ['on', '啟用'], ['offline', '線下活動專屬']],
  Orders: [['id', '單號'], ['storeId', '分店ID'], ['storeName', '分店名稱'], ['tier', '下單身分'], ['by', '下單人'], ['byId', '下單人ID'], ['created', '下單時間'], ['ts', '時間戳'], ['method', '出貨方式'], ['cvs', '取貨門市'], ['itemsText', '品項'], ['items', '明細JSON'], ['A', '原價合計'], ['D', '身分折扣'], ['Sp', '特惠金額'], ['ship', '運費'], ['total', '應付金額'], ['merge', '合併出貨'], ['status', '狀態'], ['last5', '末五碼'], ['payAmt', '回報金額'], ['payDate', '匯款日期'], ['shot', '截圖檔案ID'], ['track', '物流單號'], ['note', '內部備註'], ['edited', '已修改'], ['updated', '更新時間'], ['src', '來源'], ['tag', '活動標籤'], ['paid', '已收金額'], ['rName', '收件人'], ['rPhone', '收件電話'], ['rAddr', '收件地址'], ['cvsId', '門市代號'], ['cvsSub', '超商類型'], ['lgId', '綠界物流編號'], ['lgNo', '寄件代碼'], ['lgVal', '寄件驗證碼'], ['lgMsg', '物流狀態'], ['camp', '套用活動'], ['coupon', '優惠碼'], ['gifts', '贈品'], ['cust', '自訂價格與品項'], ['X', '自訂品項金額（不計業績）'], ['ref', '網紅代號'], ['refRate', '分潤比例%'], ['refBase', '分潤計算金額'], ['sales', '業務人員'], ['remind', '匯款提醒']],
  Logs: [['time', '時間'], ['orderId', '單號'], ['who', '人員'], ['what', '動作']],
  Sessions: [['token', 'token'], ['lineId', 'LINE_USER_ID'], ['exp', '到期']]
};

const RATE = { '加盟': 0.6, '經銷': 0.7, '特約經銷': 0.65, '員工': 0.65 };
const NO_BONUS = { '員工': 1 }; // 這些身分不計達標獎金
const PERSONAL = { '員工': 1 }; // 這些身分共用一筆分店，但每人只看得到自己下的單
let ACTOR = null;
function mine_(o, store) {
  if (!store || !PERSONAL[store.tier] || !ACTOR || !ACTOR.member) return true;
  return o.byId ? o.byId === ACTOR.member.id : o.by === ACTOR.member.name;
}
const CONSUMER = '消費者';
function consumerHidden_(cat) { return /^SPA/i.test(String(cat || '').trim()); }
const M = { HOME: '大榮宅配', CVS: '超商純取貨', COD: '超商取貨付款', PICK: '自取' };
const S = { PAY: '待付款', VERIFY: '待對帳', CONFIRM: '待確認', SHIP: '待出貨', SHIPPED: '已出貨', READY: '可取貨', DONE: '已完成', CANCEL: '已取消' };
const PREPAY = m => m === M.HOME || m === M.CVS;
const NOT_SHIPPED = [S.PAY, S.VERIFY, S.CONFIRM, S.SHIP];

/* ================= 基礎工具 ================= */
function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function now_() { return Utilities.formatDate(new Date(), CONF.TZ, 'yyyy-MM-dd HH:mm'); }
function today_() { return Utilities.formatDate(new Date(), CONF.TZ, 'yyyy-MM-dd'); }
function dayAdd_(n) { return Utilities.formatDate(new Date(Date.now() + n * 864e5), CONF.TZ, 'yyyy-MM-dd'); }
function yes_(v) { return v === true || v === '是' || v === 'TRUE' || v === 'Y' || v === 'y' || v === 1 || v === '1'; }
function num_(v) { const n = Number(String(v).replace(/[^\d.-]/g, '')); return isFinite(n) ? n : 0; }
function str_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, CONF.TZ, (v.getHours() || v.getMinutes()) ? 'yyyy-MM-dd HH:mm' : 'yyyy-MM-dd');
  return v === null || v === undefined ? '' : String(v).trim();
}
function rid_(n) { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < n; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
function fail_(msg) { throw new Error('USER:' + msg); }

let TC = {};
function dirty_() { TC = {}; }
const ZFIX = { phone: 1, rPhone: 1, tel: 1, cvsId: 1 };
function zfix_(k, v) {
  if (!v || !ZFIX[k] || !/^\d+$/.test(v)) return v;
  if (k === 'cvsId') return v.length < 6 ? ('000000' + v).slice(-6) : v;
  return /^9\d{8}$/.test(v) ? '0' + v : /^[2-8]\d{7,8}$/.test(v) ? '0' + v : v;
}
function table_(name) {
  if (TC[name]) return TC[name];
  let sh = ss_().getSheetByName(name);
  if (!sh && (name === 'History' || name === 'Customers' || name === 'Campaigns' || name === 'Influencers' || name === 'Payouts' || name === 'Sales' || name === 'Events')) {
    sh = ss_().insertSheet(name);
    const h = SCHEMA[name].map(x => x[1]);
    sh.getRange(1, 1, sh.getMaxRows(), h.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#d9f0f2');
    sh.setFrozenRows(1);
    if (name === 'Campaigns') { SpreadsheetApp.flush(); seedCamps_(sh); }
  }
  if (!sh) throw new Error('找不到工作表 ' + name + '，請先執行 setup');
  const vals = sh.getDataRange().getValues();
  let head = vals[0].map(h => str_(h));
  const map = SCHEMA[name];
  const miss = map.filter(([, h]) => head.indexOf(h) < 0).map(([, h]) => h);
  if (miss.length && head.some(Boolean)) {
    const c = head.length + 1;
    if (sh.getMaxColumns() < c + miss.length - 1) sh.insertColumnsAfter(sh.getMaxColumns(), c + miss.length - 1 - sh.getMaxColumns());
    sh.getRange(1, c, 1, miss.length).setValues([miss]).setFontWeight('bold').setBackground('#d9f0f2');
    sh.getRange(1, c, sh.getMaxRows(), miss.length).setNumberFormat('@');
    head = head.concat(miss);
    vals.forEach((r, i) => { if (i) miss.forEach(() => r.push('')); });
  }
  const idx = map.map(([, h]) => head.indexOf(h));
  const rows = vals.slice(1).map((r, i) => {
    const o = { _row: i + 2 };
    map.forEach(([k], j) => { o[k] = idx[j] >= 0 ? zfix_(k, str_(r[idx[j]])) : ''; });
    return o;
  }).filter(o => map.some(([k]) => o[k] !== ''));
  return (TC[name] = { sh, head, map, rows });
}
function insert_(name, obj) {
  const t = table_(name);
  const row = t.head.map(h => { const m = t.map.find(x => x[1] === h); return m && obj[m[0]] !== undefined ? String(obj[m[0]]) : ''; });
  const n = t.sh.getLastRow() + 1;
  if (t.sh.getMaxRows() < n) t.sh.insertRowsAfter(t.sh.getMaxRows(), 50);
  t.sh.getRange(n, 1, 1, row.length).setNumberFormat('@').setValues([row]);
  dirty_();
}
function patch_(name, rowNo, patch) {
  const t = table_(name);
  Object.keys(patch).forEach(k => {
    const m = t.map.find(x => x[0] === k); if (!m) return;
    const c = t.head.indexOf(m[1]); if (c < 0) return;
    t.sh.getRange(rowNo, c + 1).setNumberFormat('@').setValue(String(patch[k]));
  });
  dirty_();
}
function setting_(key) { const r = table_('Settings').rows.find(x => x.key === key); return r ? r.value : ''; }
function log_(orderId, who, what) { insert_('Logs', { time: now_(), orderId, who, what }); }

/* ================= 初始化 ================= */
function setup() {
  const ss = ss_();
  ss.setSpreadsheetTimeZone(CONF.TZ);
  Object.keys(SCHEMA).forEach(name => {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) {
      const head = SCHEMA[name].map(x => x[1]);
      sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#d9f0f2');
      sh.setFrozenRows(1);
      if (name === 'Campaigns') { sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@'); seedCamps_(sh); }
    }
    sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).setNumberFormat('@');
  });
  const first = ss.getSheetByName('Sheet1') || ss.getSheetByName('工作表1');
  if (first && first.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(first);

  const sets = table_('Settings').rows;
  const ensure = (k, v, n) => { if (!sets.find(r => r.key === k)) insert_('Settings', { key: k, value: v, note: n }); };
  ensure('免運門檻', '2000', '實付金額（打折後）達到此金額免運');
  ensure('運費', '100', '未達免運門檻的運費');
  ensure('未匯款自動取消天數', '3', '需匯款的訂單，下單後超過幾天未回報匯款就自動取消');
  ensure('未匯款提醒時數', '24', '下單後幾小時還沒回報匯款，就用 LINE 提醒一次（0＝不提醒）');
  ensure('匯款戶名', '美迪兒肌膚生技有限公司', '');
  ensure('匯款銀行', '台北富邦銀行 012（土城分行）', '');
  ensure('匯款帳號', '82120000006631', '');
  ensure('通知Email', 'mdor.mkt@gmail.com', '有新訂單、回報匯款、店家修改或取消時寄信通知；多個用逗號分隔');
  ensure('網站網址', 'https://mdormkt.github.io/mdor-order/', '');
  ensure('獎金級距', BONUS_DEFAULT, BONUS_NOTE);
  ensure('寄件人姓名', '黃雅琪', '綠界超商寄件人：2～5 個中文字的真實姓名（退件要憑證件領取，請勿填公司名稱）');
  ensure('寄件人手機', '0961355159', '綠界超商寄件人手機：09 開頭 10 碼');
  ensure('消費者匯款戶名', '美迪兒肌膚生技有限公司', '一般消費者（線上購物）的匯款帳戶');
  ensure('消費者匯款銀行', '台北富邦銀行 012（土城分行）', '');
  ensure('消費者匯款帳號', '82120000006631', '');
  ensure('宅配查件網址', 'https://www.kerrytj.com/', '大榮宅配出貨通知附上的查件網址');
  const root = DriveApp.getFileById(ss.getId()).getParents().hasNext() ? DriveApp.getFileById(ss.getId()).getParents().next() : DriveApp.getRootFolder();
  if (!setting_('截圖資料夾ID')) insert_('Settings', { key: '截圖資料夾ID', value: root.createFolder('訂貨系統－轉帳截圖').getId(), note: '自動建立，請勿刪除' });
  if (!setting_('產品照資料夾ID')) insert_('Settings', { key: '產品照資料夾ID', value: root.createFolder('訂貨系統－產品照').getId(), note: '自動建立，請勿刪除' });

  if (!table_('Products').rows.length) {
    const P = [['保養品', 'MASK25', '極光保濕修護面膜', 680, '盒'], ['保養品', 'HCC100', '光潤潔面霜', 1080, '條'], ['保養品', 'DEEP150', '溫和極淨卸妝液', 1380, '瓶'], ['保養品', 'BHA15', '水楊酸精華', 1480, '瓶'], ['保養品', 'AHA15', '杏仁酸調理精華', 1480, '瓶'], ['保養品', 'UVB30', '高防護輕透隔離霜', 1680, '條'], ['保養品', 'RET10', 'A醇源液', 1680, '瓶'], ['保養品', 'OIL30', '胜肽逆時精華油', 2380, '瓶'], ['保養品', 'ME60', 'HA.極光精華水', 2480, '瓶'], ['保養品', 'B3-50', '活顏保濕霜', 2580, '罐'], ['保養品', 'VTC30', '亮白精華液', 2600, '瓶'], ['保養品', 'ERE50', '泌妍煥活精華', 2980, '瓶'], ['保養品', 'ERE35', '玫瑰泌妍賦活霜', 2980, '罐'], ['SPA品項', 'MASK VC5', '左旋C亮顏面膜', 1080, '盒'], ['SPA品項', 'SP300', '咖啡因豐盈健髮洗髮精', 1080, '瓶'], ['SPA品項', 'HT500', '化妝水', 1080, '瓶'], ['SPA品項', 'PRO500', '海藻保濕軟膜粉', 1680, '罐'], ['SPA品項', 'SMASK 500', '舒靜柔敏凍膜', 1700, '罐'], ['SPA品項', 'EO500', '嫩白纖體按摩精華油', 2600, '瓶'], ['SPA品項', 'MAS500', '舒敏按摩滋養霜', 2600, '瓶'], ['SPA品項', 'MPEEL', 'M-PEEL 皮秒嫩膚源液', 3400, '瓶']];
    P.forEach((p, i) => insert_('Products', { cat: p[0], code: p[1], name: p[2], price: p[3], unit: p[4], out: '否', img: 'img/' + p[1].replace(' ', '-') + '.webp', sort: i + 1, on: '是' }));
  }

  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'autoCancel').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoCancel').timeBased().everyHours(1).create();

  let admin = table_('Admins').rows.find(a => a.name === 'Carol');
  const code = rid_(8);
  if (!admin) insert_('Admins', { id: 'A' + rid_(6), name: 'Carol', invite: code, inviteExp: dayAdd_(CONF.INVITE_DAYS), active: '是' });
  else if (!admin.lineId) patch_('Admins', admin._row, { invite: code, inviteExp: dayAdd_(CONF.INVITE_DAYS) });
  const link = CONF.LIFF_URL + '?admin=' + code;
  Logger.log('設定完成。Carol 的管理員開通連結（7 天內有效）：' + link);
  try { SpreadsheetApp.getUi().alert('設定完成！\n\nCarol 的管理員開通連結（請用手機 LINE 打開）：\n' + link); } catch (e) { }
  return link;
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu('訂貨系統')
    .addItem('重新產生 Carol 的管理員開通連結', 'setup')
    .addItem('測試寄送通知 Email', 'testEmail')
    .addItem('測試 LINE 推播設定', 'testLine')
    .addToUi();
}
function testEmail() { sendMail_('測試通知', '<p>這是一封測試信，代表 Email 通知設定正常。</p>'); SpreadsheetApp.getUi().alert('已寄出測試信到：' + setting_('通知Email')); }
function testLine() {
  const tok = oaToken_();
  SpreadsheetApp.getUi().alert(tok ? 'LINE 推播設定正常（已取得發訊權限）。' : '無法取得 LINE 發訊權限，請確認指令碼屬性 OA_CHANNEL_SECRET 是否正確。');
}

/* ================= HTTP 進入點 ================= */
function doGet() { return ContentService.createTextOutput('MDOR 夥伴訂貨系統 API 運作中'); }

function doPost(e) {
  const fp = (e && e.parameter) || {};
  if (fp.CVSStoreID !== undefined && fp.LogisticsSubType) return mapBack_(fp);
  if (fp.RtnCode !== undefined && fp.AllPayLogisticsID) {
    let r = '1|OK';
    try { r = ecNotify_(fp); } catch (err) { console.error(err && err.stack || err); r = '0|' + (err && err.message || err); }
    return ContentService.createTextOutput(r);
  }
  let res; dirty_();
  try {
    const req = JSON.parse(e.postData.contents || '{}');
    const fn = API[req.action];
    if (!fn) fail_('未知的操作');
    const ctx = (req.action === 'login' || req.action === 'clogin') ? {} : auth_(req.token); ACTOR = /^admin/.test(req.action) ? null : ctx; roleGuard_(req.action, req, ctx);
    res = { ok: true, data: fn(req, ctx) };
  } catch (err) {
    const m = String(err && err.message || err);
    res = { ok: false, error: m.indexOf('USER:') === 0 ? m.slice(5) : '系統錯誤：' + m, code: m === 'USER:AUTH' ? 'AUTH' : undefined };
    if (m === 'USER:AUTH') res.error = '登入已過期，請重新登入';
    if (m.indexOf('USER:') !== 0) console.error(err && err.stack || err);
  }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}

/* ================= 登入與身分 ================= */
function verifyIdToken_(idToken) {
  const r = UrlFetchApp.fetch('https://api.line.me/oauth2/v2.1/verify', { method: 'post', payload: { id_token: idToken, client_id: CONF.LOGIN_CHANNEL_ID }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) fail_('LINE 登入驗證失敗，請重新開啟頁面');
  const j = JSON.parse(r.getContentText());
  return { lineId: j.sub, lineName: j.name || '' };
}

function auth_(token) {
  if (!token) fail_('AUTH');
  const cache = CacheService.getScriptCache();
  let lineId = cache.get('s_' + token);
  if (!lineId) {
    const s = table_('Sessions').rows.find(x => x.token === token);
    if (!s || s.exp < today_()) fail_('AUTH');
    lineId = s.lineId; cache.put('s_' + token, lineId, 21600);
  }
  const members = table_('Members').rows.filter(m => m.lineId === lineId && yes_(m.active));
  const admin = table_('Admins').rows.find(a => a.lineId === lineId && yes_(a.active));
  const customer = table_('Customers').rows.find(c => c.lineId === lineId) || null;
  return { lineId, member: members[0] || null, admin: admin || null, customer };
}

const API = {};

API.login = function (req) {
  const who = verifyIdToken_(req.idToken);
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    let bound = '';
    if (req.invite) {
      const t = table_('Members');
      const m = t.rows.find(x => x.invite && x.invite === String(req.invite).trim());
      if (!m) fail_('邀請連結無效或已使用過，請聯絡總部重新產生');
      if (m.inviteExp && m.inviteExp < today_()) fail_('邀請連結已過期，請聯絡總部重新產生');
      if (m.lineId && m.lineId !== who.lineId) fail_('這個帳號已綁定其他 LINE，請聯絡總部');
      patch_('Members', m._row, { lineId: who.lineId, lineName: who.lineName, invite: '', inviteExp: '' });
      bound = 'store';
    }
    if (req.adminInvite) {
      const t = table_('Admins');
      const a = t.rows.find(x => x.invite && x.invite === String(req.adminInvite).trim());
      if (!a) fail_('管理員開通連結無效或已使用過');
      if (a.inviteExp && a.inviteExp < today_()) fail_('管理員開通連結已過期');
      patch_('Admins', a._row, { lineId: who.lineId, lineName: who.lineName, invite: '', inviteExp: '' });
      bound = 'admin';
    }
    const token = Utilities.getUuid().replace(/-/g, '') + rid_(8);
    insert_('Sessions', { token, lineId: who.lineId, exp: dayAdd_(CONF.SESSION_DAYS) });
    const ctx = auth_(token);
    return { token, bound, isMember: !!ctx.member, isAdmin: !!ctx.admin, lineName: who.lineName };
  } finally { lock.releaseLock(); }
};

API.clogin = function (req) {
  const who = verifyIdToken_(req.idToken);
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const t = table_('Customers');
    if (!t.rows.find(c => c.lineId === who.lineId)) insert_('Customers', { id: 'C' + rid_(7), lineId: who.lineId, lineName: who.lineName, name: '', created: now_(), ref: str_(req.ref).slice(0, 20) });
    const token = Utilities.getUuid().replace(/-/g, '') + rid_(8);
    insert_('Sessions', { token, lineId: who.lineId, exp: dayAdd_(CONF.SESSION_DAYS) });
    return { token, lineName: who.lineName };
  } finally { lock.releaseLock(); }
};
function custStore_(c) { return { id: c.id, name: c.name || c.lineName || '顧客', tier: CONSUMER, addr: c.addr, tel: c.phone, cvs: c.cvs, cvsId: c.cvsId, cvsSub: c.cvsSub, consumer: true, _row: c._row }; }
API.cme = function (req, ctx) {
  if (!ctx.customer) return null;
  const c = ctx.customer;
  const inf = table_('Influencers').rows.find(x => x.lineId && x.lineId === c.lineId);
  return { id: c.id, name: c.name || '', lineName: c.lineName, phone: c.phone, addr: c.addr, cvs: c.cvs, cvsId: c.cvsId, cvsSub: c.cvsSub, inf: !!inf };
};
function actor_(ctx) { return ctx.member ? ctx.member.name + '（店家）' : ctx.customer ? (ctx.customer.name || ctx.customer.lineName) + '（消費者）' : '?'; }

/* ================= 店家：資料 ================= */
function storesOf_(ctx) {
  if (!ctx.member) fail_('此 LINE 帳號尚未開通訂貨權限，請聯絡總部');
  const all = table_('Members').rows.filter(m => m.lineId === ctx.lineId && yes_(m.active));
  const ids = {}; all.forEach(m => m.stores.split(/[,，、\s]+/).filter(Boolean).forEach(id => ids[id] = 1));
  return table_('Stores').rows.filter(s => ids[s.id] && yes_(s.active));
}
function myStore_(ctx, storeId) {
  if (String(storeId || '').charAt(0) === 'C') { if (ctx.customer && ctx.customer.id === storeId) return custStore_(ctx.customer); fail_('AUTH'); }
  const s = storesOf_(ctx).find(x => x.id === storeId);
  if (!s) fail_('沒有這家分店的訂貨權限');
  return s;
}
const BONUS_DEFAULT = '36000:1440, 60000:2400, 90000:3200, 120000:4800, 240000:9600';
const BONUS_NOTE = '加盟經銷月業績達標獎金。格式「月業績:獎金」，用逗號分隔。業績＝折扣後實付金額（不含運費），依下單日期計入，總部確認後才列入';
function setSetting_(key, value, note) {
  const r = table_('Settings').rows.find(x => x.key === key);
  if (r) patch_('Settings', r._row, { value }); else insert_('Settings', { key, value, note: note || '' });
}
function settingOr_(key, def, note) {
  let v = setting_(key);
  if (v === '' || v === undefined || v === null) { try { if (!table_('Settings').rows.some(r => r.key === key)) insert_('Settings', { key, value: def, note: note || '' }); } catch (e) {} v = def; }
  return str_(v);
}
function bonusTiers_() {
  let v = setting_('獎金級距');
  if (!v) { try { insert_('Settings', { key: '獎金級距', value: BONUS_DEFAULT, note: BONUS_NOTE }); } catch (e) {} v = BONUS_DEFAULT; }
  return String(v).split(/[,，\n]+/).map(x => x.split(/[:：]/).map(n => num_(String(n).replace(/[^\d.]/g, '')))).filter(x => x.length === 2 && x[0] > 0).sort((a, b) => a[0] - b[0]).map(x => ({ amt: x[0], bonus: x[1] }));
}
function bonusAt_(tiers, amt) { let b = 0; tiers.forEach(t => { if (amt >= t.amt) b = t.bonus; }); return b; }
function COUNTED(st) { return [S.SHIP, S.SHIPPED, S.READY, S.DONE].indexOf(st) >= 0; }
function PENDING(st) { return [S.PAY, S.VERIFY, S.CONFIRM].indexOf(st) >= 0; }
function orderAmt_(o) { return num_(o.A) - num_(o.D) + num_(o.Sp); }
function monthStats_(orders, hist) {
  const m = {};
  (hist || []).forEach(h => { const k = String(h.month).slice(0, 7); if (!m[k]) m[k] = { amt: 0, pending: 0, n: 0, hist: 0 }; m[k].amt += num_(h.amt); m[k].hist = (m[k].hist || 0) + num_(h.amt); });
  orders.forEach(o => {
    const k = String(o.created).slice(0, 7); if (!m[k]) m[k] = { amt: 0, pending: 0, n: 0 };
    if (COUNTED(o.status)) { m[k].amt += orderAmt_(o); m[k].n++; } else if (PENDING(o.status)) m[k].pending += orderAmt_(o);
  });
  return m;
}
function storeBonus_(storeId) {
  const tiers = bonusTiers_();
  const m = monthStats_(table_('Orders').rows.filter(o => o.storeId === storeId), table_('History').rows.filter(h => h.storeId === storeId));
  const cur = today_().slice(0, 7), y = cur.slice(0, 4);
  const c = m[cur] || { amt: 0, pending: 0, n: 0 };
  const bonus = bonusAt_(tiers, c.amt);
  const next = tiers.find(t => t.amt > c.amt) || null;
  let yearAmt = 0, yearBonus = 0, allBonus = 0;
  const months = Object.keys(m).sort().reverse().map(k => {
    const b = bonusAt_(tiers, m[k].amt);
    allBonus += b; if (k.slice(0, 4) === y) { yearAmt += m[k].amt; yearBonus += b; }
    return { month: k, amt: m[k].amt, pending: m[k].pending, bonus: b };
  });
  return { month: cur, amt: c.amt, pending: c.pending, bonus, next: next ? { amt: next.amt, bonus: next.bonus, gap: next.amt - c.amt } : null, tiers, yearAmt, yearBonus, allBonus, months: months.slice(0, 12) };
}
API.myBonus = function (req, ctx) { const store = myStore_(ctx, req.storeId); return NO_BONUS[store.tier] ? null : storeBonus_(store.id); };
API.adminBonus = function (req, ctx) {
  needAdmin_(ctx);
  const tiers = bonusTiers_();
  const month = /^\d{4}-\d{2}$/.test(req.month || '') ? req.month : today_().slice(0, 7);
  const orders = table_('Orders').rows, hist = table_('History').rows;
  const rows = table_('Stores').rows.filter(s => !NO_BONUS[s.tier]).filter(s => yes_(s.active) || orders.some(o => o.storeId === s.id && String(o.created).slice(0, 7) === month)).map(s => {
    const all = monthStats_(orders.filter(o => o.storeId === s.id), hist.filter(h => h.storeId === s.id));
    const c = all[month] || { amt: 0, pending: 0, n: 0 };
    let yearAmt = 0, yearBonus = 0;
    Object.keys(all).forEach(k => { if (k.slice(0, 4) === month.slice(0, 4) && k <= month) { yearAmt += all[k].amt; yearBonus += bonusAt_(tiers, all[k].amt); } });
    const b = bonusAt_(tiers, c.amt); const tier = tiers.filter(t => c.amt >= t.amt).pop();
    return { id: s.id, name: s.name, tier: s.tier, amt: c.amt, hist: c.hist || 0, pending: c.pending, n: c.n, level: tier ? tier.amt : 0, bonus: b, yearAmt, yearBonus };
  }).sort((a, b) => b.amt - a.amt);
  return { month, tiers, rows };
};

function ym_(v) {
  const t = str_(v).replace(/\s/g, '');
  let m = t.match(/^(\d{4})[-\/年.](\d{1,2})月?$/) || t.match(/^(\d{4})(\d{2})$/);
  if (!m) return '';
  const mo = +m[2]; if (mo < 1 || mo > 12) return '';
  return m[1] + '-' + ('0' + mo).slice(-2);
}
API.adminHistory = function (req, ctx) {
  needAdmin_(ctx);
  return table_('History').rows.map(h => ({ id: h.id, storeId: h.storeId, storeName: h.storeName, month: h.month, amt: num_(h.amt), note: h.note, by: h.by, updated: h.updated })).sort((a, b) => a.month < b.month ? 1 : a.month > b.month ? -1 : a.storeName.localeCompare(b.storeName));
};
function saveHist_(store, month, amt, note, who) {
  const t = table_('History'); const h = t.rows.find(x => x.storeId === store.id && x.month === month);
  const rec = { storeId: store.id, storeName: store.name, month, amt: Math.round(amt), note: note || '', by: who, updated: now_() };
  if (h) patch_('History', h._row, rec); else insert_('History', Object.assign({ id: 'H' + rid_(6) }, rec));
  return !!h;
}
API.adminSaveHistory = function (req, ctx) {
  const a = needAdmin_(ctx);
  const store = table_('Stores').rows.find(x => x.id === req.storeId); if (!store) fail_('請選擇分店');
  const month = ym_(req.month); if (!month) fail_('月份格式不正確');
  if (month >= today_().slice(0, 7)) fail_('歷史業績只能登錄過去的月份；本月起請用系統下單');
  const amt = num_(String(req.amt).replace(/[^\d.]/g, '')); if (!(amt >= 0)) fail_('請輸入業績金額');
  saveHist_(store, month, amt, str_(req.note), a.name);
  return API.adminHistory(req, ctx);
};
API.adminDeleteHistory = function (req, ctx) {
  needAdmin_(ctx);
  const t = table_('History'); const h = t.rows.find(x => x.id === req.id); if (!h) fail_('找不到這筆資料');
  t.sh.deleteRow(h._row); dirty_();
  return API.adminHistory(req, ctx);
};
API.adminImportHistory = function (req, ctx) {
  const a = needAdmin_(ctx);
  const lock = LockService.getScriptLock(); lock.waitLock(30000); dirty_();
  try {
    const stores = table_('Stores').rows, cur = today_().slice(0, 7);
    let add = 0, upd = 0; const bad = [];
    (req.rows || []).forEach((r, i) => {
      const name = str_(r[0]), month = ym_(r[1]), amt = num_(String(r[2] || '').replace(/[^\d.]/g, ''));
      if (!name && !r[1]) return;
      const st = stores.find(x => x.name === name);
      if (!st) { bad.push('第 ' + (i + 1) + ' 行：找不到分店「' + name + '」'); return; }
      if (!month) { bad.push('第 ' + (i + 1) + ' 行：月份格式不正確「' + str_(r[1]) + '」'); return; }
      if (month >= cur) { bad.push('第 ' + (i + 1) + ' 行：' + month + ' 不是過去的月份'); return; }
      if (saveHist_(st, month, amt, '批次匯入', a.name)) upd++; else add++;
    });
    return { add, upd, bad, list: API.adminHistory(req, ctx) };
  } finally { lock.releaseLock(); }
};

function cbank_() {
  return { name: settingOr_('消費者匯款戶名', '美迪兒肌膚生技有限公司', '一般消費者（線上購物）的匯款帳戶'), bank: settingOr_('消費者匯款銀行', '台北富邦銀行 012（土城分行）', ''), acct: settingOr_('消費者匯款帳號', '82120000006631', '') };
}
/* <campaign> */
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
/* </campaign> */
const CAMP_TYPE = { A: '單品特價', B: '全館／指定折扣', C: '滿額折抵', D: '滿額贈品', E: '買送／組合價', F: '優惠碼' };
function seedCamps_(sh) {
  const d = today_(), e = dayAdd_(30), mk = (name, type, cfg, desc) => [ 'K' + rid_(6), name, type, '否', d, e, JSON.stringify(cfg), desc, now_() ];
  const rows = [
    mk('泌妍煥活精華 限時特價', 'A', { code: 'ERE50', price: 2380 }, '泌妍煥活精華限時特價 NT$2,380'),
    mk('全館 9 折', 'B', { scope: 'all', pct: 90 }, '全館商品 9 折'),
    mk('滿 3,000 折 300', 'C', { min: 3000, off: 300 }, '購物滿 NT$3,000 現折 NT$300'),
    mk('滿 2,000 送面膜', 'D', { min: 2000, gift: 'MASK25', qty: 1 }, '購物滿 NT$2,000 送極光保濕修護面膜 1 盒'),
    mk('面膜買一送一', 'E', { mode: 'bogo', code: 'MASK25', buy: 1, get: 1 }, '極光保濕修護面膜買一送一'),
    mk('精華＋面霜組合價', 'E', { mode: 'bundle', items: { ERE50: 1, HCC100: 1 }, price: 3500 }, '泌妍煥活精華＋光潤潔面霜 組合價 NT$3,500'),
    mk('優惠碼 XMAS2026', 'F', { code: 'XMAS2026', kind: 'pct', val: 90, min: 0, total: 0, once: true }, '輸入 XMAS2026 享 9 折（每人限用一次）')
  ];
  sh.getRange(2, 1, rows.length, rows[0].length).setValues(rows);
}
function campOut_(c) { let cfg = {}; try { cfg = JSON.parse(c.cfg || '{}'); } catch (e) {} return { id: c.id, name: c.name, type: c.type, on: yes_(c.on), start: c.start, end: c.end, cfg, desc: c.desc }; }
function activeCamps_(withCoupon) {
  const d = today_();
  return table_('Campaigns').rows.filter(c => yes_(c.on) && c.start <= d && d <= c.end && (withCoupon || c.type !== 'F')).map(campOut_);
}
function couponUses_(code, exceptId) { return table_('Orders').rows.filter(o => o.coupon === code && o.status !== S.CANCEL && o.id !== exceptId); }
function couponCamp_(code, store, editId, admin) {
  code = String(code || '').trim().toUpperCase(); if (!code) return null;
  const c = activeCamps_(true).find(x => x.type === 'F' && String(x.cfg.code || '').toUpperCase() === code);
  if (!c) { if (admin) return null; fail_('優惠碼「' + code + '」無效或已過期'); }
  if (!admin) {
    const used = couponUses_(code, editId);
    if (+c.cfg.total && used.length >= +c.cfg.total) fail_('優惠碼「' + code + '」已被使用完畢');
    if (c.cfg.once && store && used.some(o => o.storeId === store.id)) fail_('優惠碼「' + code + '」每人限用一次，您已經使用過了');
  }
  return c;
}
API.ccoupon = function (req, ctx) {
  const store = myStore_(ctx, req.storeId); if (!store.consumer) fail_('AUTH');
  const inf = infByCode_(req.code);
  if (inf) return Object.assign({ ref: true }, infOut_(inf));
  const c = couponCamp_(req.code, store, req.editId || '', false);
  return { id: c.id, name: c.name, type: 'F', cfg: { kind: c.cfg.kind, val: c.cfg.val, min: c.cfg.min }, desc: c.desc, code: String(req.code).trim().toUpperCase() };
};
API.adminCamps = function (req, ctx) {
  needAdmin_(ctx);
  const orders = table_('Orders').rows.filter(o => o.status !== S.CANCEL && o.camp);
  return table_('Campaigns').rows.map(c => { const o = campOut_(c); o.used = orders.filter(x => String(x.camp).indexOf(c.name) >= 0 || (c.type === 'F' && x.coupon === String(o.cfg.code || '').toUpperCase())).length; return o; }).reverse();
};
API.adminSaveCamp = function (req, ctx) {
  needAdmin_(ctx);
  const d = req.camp || {};
  if (!CAMP_TYPE[d.type]) fail_('請選擇活動類型');
  if (!str_(d.name)) fail_('請填寫活動名稱');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.start || '') || !/^\d{4}-\d{2}-\d{2}$/.test(d.end || '') || d.end < d.start) fail_('請確認活動日期');
  const cfg = d.cfg || {}, pm = productMap_(), P = code => { if (!pm[code]) fail_('找不到商品 ' + code); };
  if (d.type === 'A') { P(cfg.code); if (!(num_(cfg.price) >= 0)) fail_('請填寫特價'); }
  if (d.type === 'B') { if (!(cfg.pct > 0 && cfg.pct < 100)) fail_('折數請填 1～99，例如 9 折填 90、85 折填 85'); if (cfg.scope === 'codes' && !(cfg.codes || []).length) fail_('請勾選適用商品'); }
  if (d.type === 'C') { if (!(num_(cfg.off) > 0)) fail_('請填寫折抵金額'); }
  if (d.type === 'D') { P(cfg.gift); }
  if (d.type === 'E') { if (cfg.mode === 'bogo') { P(cfg.code); if (!(cfg.buy >= 1 && cfg.get >= 1)) fail_('請填寫買幾送幾'); } else { const ks = Object.keys(cfg.items || {}).filter(k => cfg.items[k] > 0); if (ks.length < 2) fail_('組合價至少要選 2 樣商品'); ks.forEach(P); if (!(num_(cfg.price) > 0)) fail_('請填寫組合價'); } }
  if (d.type === 'F') { cfg.code = str_(cfg.code).toUpperCase(); if (!/^[A-Z0-9]{3,20}$/.test(cfg.code)) fail_('優惠碼請用 3～20 個英文或數字'); if (table_('Campaigns').rows.some(c => c.id !== d.id && c.type === 'F' && String(campOut_(c).cfg.code || '').toUpperCase() === cfg.code)) fail_('這個優惠碼已經存在'); if (table_('Influencers').rows.some(x => String(x.code).toUpperCase() === cfg.code)) fail_('這個代碼已經是網紅代號，請換一個'); }
  const rec = { name: str_(d.name), type: d.type, on: d.on ? '是' : '否', start: d.start, end: d.end, cfg: JSON.stringify(cfg), desc: str_(d.desc), updated: now_() };
  const t = table_('Campaigns'); const ex = d.id && t.rows.find(c => c.id === d.id);
  if (ex) patch_('Campaigns', ex._row, rec); else insert_('Campaigns', Object.assign({ id: 'K' + rid_(6) }, rec));
  return API.adminCamps(req, ctx);
};
API.adminToggleCamp = function (req, ctx) {
  needAdmin_(ctx);
  const c = table_('Campaigns').rows.find(x => x.id === req.id); if (!c) fail_('找不到活動');
  patch_('Campaigns', c._row, { on: req.on ? '是' : '否', updated: now_() });
  return API.adminCamps(req, ctx);
};
API.adminDeleteCamp = function (req, ctx) {
  needAdmin_(ctx);
  const t = table_('Campaigns'); const c = t.rows.find(x => x.id === req.id); if (!c) fail_('找不到活動');
  t.sh.deleteRow(c._row); dirty_();
  return API.adminCamps(req, ctx);
};

function bank_() { return { name: setting_('匯款戶名'), bank: setting_('匯款銀行'), acct: setting_('匯款帳號') }; }
function shipRule_() { return { threshold: num_(setting_('免運門檻')) || 2000, fee: num_(setting_('運費')), days: num_(setting_('未匯款自動取消天數')) || 3 }; }

API.me = function (req, ctx) {
  const stores = storesOf_(ctx).map(s => ({ id: s.id, name: s.name, tier: s.tier, cvs: s.cvs, cvsId: s.cvsId, cvsSub: s.cvsSub, addr: s.addr, tel: s.tel }));
  return { name: ctx.member.name, phone: ctx.member.phone, stores, isAdmin: !!ctx.admin };
};

function activePromos_() {
  const d = today_();
  return table_('Promos').rows.filter(p => yes_(p.on) && !yes_(p.offline) && p.start <= d && d <= p.end);
}
function productMap_() { const o = {}; table_('Products').rows.forEach(p => o[p.code] = p); return o; }

API.cboot = function (req, ctx) {
  // 消費者開啟頁面一次拿齊：會員、商品、訂單、網紅推薦
  const me = API.cme(req, ctx); if (!me) return { me: null };
  const inf = req.ref ? infByCode_(req.ref) : null;
  return { me, cat: API.catalog({ storeId: me.id }, ctx), orders: API.myOrders({ storeId: me.id }, ctx), ref: inf ? infOut_(inf) : null };
};
API.catalog = function (req, ctx) {
  const store = myStore_(ctx, req.storeId);
  if (store.consumer) {
    const prods = table_('Products').rows.filter(p => yes_(p.on) && !consumerHidden_(p.cat)).sort((a, b) => num_(a.sort) - num_(b.sort))
      .map(p => ({ code: p.code, name: p.name, cat: p.cat, price: num_(p.price), unit: p.unit, out: yes_(p.out), img: p.img }));
    const orders = table_('Orders').rows.filter(o => o.storeId === store.id && o.status !== S.CANCEL);
    const pending = orders.filter(o => NOT_SHIPPED.indexOf(o.status) >= 0).map(o => ({ id: o.id, base: num_(o.total) - num_(o.ship), ship: num_(o.ship), method: o.method }));
    return { consumer: true, camps: activeCamps_(false), ecpay: ecPublic_(), cvsMax: CVS_MAX, store: { id: store.id, name: store.name, tier: CONSUMER, cvs: store.cvs, cvsId: store.cvsId, cvsSub: store.cvsSub, addr: store.addr, tel: store.tel }, rate: 1, products: prods, promos: [], pending, rule: shipRule_(), bank: cbank_() };
  }
  const prods = table_('Products').rows.filter(p => yes_(p.on)).sort((a, b) => num_(a.sort) - num_(b.sort))
    .map(p => ({ code: p.code, name: p.name, cat: p.cat, price: num_(p.price), unit: p.unit, out: yes_(p.out), img: p.img }));
  const pm = productMap_();
  const orders = table_('Orders').rows.filter(o => o.storeId === store.id && o.status !== S.CANCEL && mine_(o, store));
  const promos = activePromos_().map(p => {
    const mine = orders.reduce((a, o) => a + (JSON.parse(o.items || '{}')[p.code] || 0), 0);
    const total = num_(p.total);
    return { code: p.code, name: p.name, base: p.base, img: pm[p.base] ? pm[p.base].img : '', orig: pm[p.base] ? num_(pm[p.base].price) : 0, price: num_(p.price), disc: yes_(p.disc), end: p.end, limit: num_(p.limit), left: total ? Math.max(0, total - num_(p.sold)) : null, mine, items: {} };
  });
  const pending = orders.filter(o => NOT_SHIPPED.indexOf(o.status) >= 0).map(o => ({ id: o.id, base: num_(o.total) - num_(o.ship), ship: num_(o.ship), method: o.method }));
  return { ecpay: ecPublic_(), cvsMax: CVS_MAX, bonus: NO_BONUS[store.tier] ? null : storeBonus_(store.id), store: { id: store.id, name: store.name, tier: store.tier, cvs: store.cvs, cvsId: store.cvsId, cvsSub: store.cvsSub, addr: store.addr, tel: store.tel }, rate: RATE[store.tier] || 0.6, products: prods, promos, pending, rule: shipRule_(), bank: bank_() };
};

/* ================= 計價（以伺服器為準） ================= */
function custIn_(req) {
  const px = {}, extra = [];
  Object.keys(req.px || {}).forEach(k => { const v = String(req.px[k]).replace(/[^\d]/g, ''); if (v !== '') px[k] = Math.min(9999999, parseInt(v, 10)); });
  (Array.isArray(req.extra) ? req.extra : []).slice(0, 30).forEach(x => {
    const name = str_(x && x.name).slice(0, 40), q = Math.floor(num_(x && x.q)), price = Math.floor(num_(x && x.price));
    if (!name && !q && !price) return;
    if (!name) fail_('自訂品項請填寫品名');
    if (q <= 0 || q > 999) fail_('自訂品項「' + name + '」的數量不正確');
    if (price < 0) fail_('自訂品項「' + name + '」的金額不正確');
    extra.push({ name, q, price, bonus: !!(x && x.bonus) });
  });
  return { px, extra };
}
function custOf_(o) { try { const c = JSON.parse(o.cust || '{}'); return { px: c.px || {}, extra: c.extra || [] }; } catch (e) { return { px: {}, extra: [] }; } }
function price_(store, items, method, editId, admin, couponCode, cust, refCode) {
  const PX = cust && cust.px || {};
  const rate = store.consumer ? 1 : (RATE[store.tier] || 0.6);
  const pm = productMap_();
  const promos = {}; (admin ? table_('Promos').rows : activePromos_()).forEach(p => promos[p.code] = p);
  const orders = table_('Orders').rows.filter(o => o.storeId === store.id && o.status !== S.CANCEL && o.id !== editId && (admin || mine_(o, store)));
  const editOrder = editId ? table_('Orders').rows.find(o => o.id === editId) : null;
  const editItems = editOrder ? JSON.parse(editOrder.items || '{}') : {};
  let A = 0, D = 0, Sp = 0; const lines = [];
  Object.keys(items || {}).forEach(code => {
    const q = Math.floor(num_(items[code])); if (q <= 0) return;
    if (q > 999) fail_('數量太大');
    if (promos[code] && store.consumer) fail_('商品 ' + code + ' 不提供線上購買');
    if (promos[code]) {
      const p = promos[code];
      const lim = num_(p.limit), tot = num_(p.total);
      const mine = orders.reduce((a, o) => a + (JSON.parse(o.items || '{}')[code] || 0), 0);
      if (!admin && lim && mine + q > lim) fail_(p.name + ' 每家限購 ' + lim + '，已超過');
      if (!admin && tot && num_(p.sold) - (editItems[code] || 0) + q > tot) fail_(p.name + ' 剩餘數量不足');
      const u = PX[code] != null ? PX[code] : (yes_(p.disc) ? Math.round(num_(p.price) * rate) : num_(p.price));
      Sp += u * q; lines.push({ code, name: p.name, price: num_(p.price), q, promo: true, amt: u * q, img: pm[p.base] ? pm[p.base].img : '', manual: PX[code] != null ? u : undefined });
    } else {
      const p = pm[code];
      if (!p || (!admin && !yes_(p.on))) fail_('商品 ' + code + ' 已下架');
      if (!admin && yes_(p.out)) fail_(p.name + ' 暫時缺貨');
      if (store.consumer && consumerHidden_(p.cat)) fail_(p.name + ' 不提供線上購買');
      const price = num_(p.price), u = PX[code] != null ? PX[code] : Math.round(price * rate);
      A += price * q; D += (price - u) * q; lines.push({ code, name: p.name, price, q, amt: price * q, img: p.img, manual: PX[code] != null ? u : undefined });
    }
  });
  let X = 0;
  (cust && cust.extra || []).forEach(x => { const amt = x.price * x.q; if (x.bonus) Sp += amt; else X += amt; lines.push({ code: '', name: x.name, price: x.price, q: x.q, amt, custom: true, bonus: x.bonus }); });
  if (!lines.length) fail_('購物車是空的');
  let camp = null;
  if (store.consumer) {
    const coupon = couponCode ? couponCamp_(couponCode, store, editId, admin) : null;
    const inf = refCode ? infByCode_(refCode) : null, ic = inf ? infCamp_(inf) : null;
    const r = campCalc(lines.map(l => ({ code: l.code, name: l.name, cat: (pm[l.code] || {}).cat, price: l.price, q: l.q })), activeCamps_(false).concat(ic ? [ic] : []), coupon);
    A = r.orig; D = r.disc; Sp = 0;
    const gifts = r.gifts.filter(g => pm[g.code]).map(g => ({ code: g.code, name: pm[g.code].name, q: g.q, camp: g.name }));
    camp = { text: r.applied.concat(r.order ? [{ name: r.order.name, amt: r.order.amt }] : []).map(x => x.name + ' −' + x.amt).join('；'), coupon: coupon && r.order && r.order.id === coupon.id ? String(couponCode).toUpperCase() : '', inf, refBase: inf ? (function () { const cs = infCodes_(inf); if (!cs.length) return r.pay; const el = r.lines.filter(l => cs.indexOf(l.code) >= 0).reduce((a, l) => a + l.amt, 0); if (r.order && ic && r.order.id === ic.id) return Math.max(0, el - r.order.amt); return r.sub ? Math.round(el * r.pay / r.sub) : 0; })() : '', gifts, r };
    lines.forEach(l => { const x = r.lines.find(y => y.code === l.code); if (x) { l.unit = x.unit; l.free = x.free; l.tag = x.tag; } });
  }
  const rule = shipRule_();
  const base = A - D + Sp + X;
  let ship = (method === M.PICK || base >= rule.threshold) ? 0 : rule.fee, merge = '';
  if (ship) {
    const pend = orders.filter(o => NOT_SHIPPED.indexOf(o.status) >= 0 && o.method !== M.PICK);
    if (pend.length && (pend.some(o => num_(o.ship) === 0) || pend.reduce((a, o) => a + num_(o.total) - num_(o.ship), 0) + base >= rule.threshold)) {
      ship = 0; merge = pend.map(o => o.id).sort().pop();
    }
  }
  return { lines, A, D, Sp, X, base, ship, merge, total: base + ship, rate, camp };
}

function nextOrderId_(pre) {
  pre = pre || 'MD';
  const d = Utilities.formatDate(new Date(), CONF.TZ, 'yyyyMMdd');
  const n = table_('Orders').rows.filter(o => o.id.indexOf(pre + d) === 0).length + 1;
  return pre + d + '-' + String(n).padStart(3, '0');
}
function adjustSold_(items, sign) {
  const t = table_('Promos');
  Object.keys(items).forEach(code => {
    const p = t.rows.find(x => x.code === code);
    if (p) patch_('Promos', p._row, { sold: Math.max(0, num_(p.sold) + sign * num_(items[code])) });
  });
}
function itemsText_(lines, camp) { return lines.map(l => (l.custom ? l.name : l.code) + '×' + l.q + (l.manual != null ? '@' + l.manual : l.custom ? '@' + l.price : '')).join('、') + (camp && camp.gifts && camp.gifts.length ? '＋贈 ' + camp.gifts.map(g => g.code + '×' + g.q).join('、') : ''); }

/* ================= 店家：下單、修改、取消、回報 ================= */
const CVS_MAX = 20000;
function cvsPick_(req, method) {
  if (method !== M.CVS && method !== M.COD) return { cvsId: '', cvsSub: '' };
  const sub = ['UNIMARTC2C', 'FAMIC2C'].indexOf(req.cvsSub) >= 0 ? req.cvsSub : '';
  const id = /^[0-9A-Za-z]{3,10}$/.test(str_(req.cvsId)) ? str_(req.cvsId) : '';
  return sub && id ? { cvsId: id, cvsSub: sub } : { cvsId: '', cvsSub: '' };
}
function nameOk_(n) { if (/[0-9\^'`!@#%&*+\\"<>|_~$\[\]{}()=;:,.?\/]/.test(n)) return false; n = n.trim(); const w = [...n].reduce((a, ch) => a + (ch.charCodeAt(0) > 255 ? 2 : 1), 0); return w >= 4 && w <= 10; }
function rcv_(req, method, def, lenient) {
  const r = req.rcv || {};
  const out = { rName: str_(r.name) || def.name || '', rPhone: str_(r.phone) || def.phone || '', rAddr: str_(r.addr) || def.addr || '' };
  if (lenient) return out;
  if (!out.rName) fail_('請填寫收件人姓名');
  if (!out.rPhone) fail_('請填寫收件人電話');
  if (method === M.HOME && !out.rAddr) fail_('請填寫收件地址');
  if (method === M.HOME && ISLAND_RE.test(out.rAddr)) fail_('離島地區不提供配送，請填寫台灣本島地址');
  if (method === M.CVS || method === M.COD) {
    if (!nameOk_(out.rName)) fail_('超商取件人姓名請填 2～5 個中文字（或 4～10 個英文字），不能有數字或符號，並與證件相同');
    if (!/^09\d{8}$/.test(out.rPhone)) fail_('超商取件人手機請填 09 開頭的 10 碼數字');
  }
  return out;
}
function storeDefRcv_(store) {
  const m = table_('Members').rows.find(x => yes_(x.active) && x.stores.split(/[,，、\s]+/).indexOf(store.id) >= 0) || {};
  return { name: m.name || store.name, phone: m.phone || store.tel, addr: store.addr };
}
API.placeOrder = function (req, ctx) {
  const store = myStore_(ctx, req.storeId);
  const method = [M.HOME, M.CVS, M.COD, M.PICK].indexOf(req.method) >= 0 ? req.method : fail_('請選擇出貨方式');
  const cvs = (method === M.CVS || method === M.COD) ? str_(req.cvs) : '';
  if ((method === M.CVS || method === M.COD) && !cvs) fail_('請填寫取貨門市');
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    let old = null;
    if (req.editId) {
      old = table_('Orders').rows.find(o => o.id === req.editId);
      if (!old || old.storeId !== store.id || !mine_(old, store)) fail_('找不到這張訂單');
      if (old.src === '活動' || old.src === '代訂') fail_('這張是總部登錄的訂單，無法自行修改，如需調整請聯絡總部');
      if (old.cust) fail_('這張訂單有總部設定的特殊價格，如需調整請聯絡總部');
      if ([S.PAY, S.CONFIRM].indexOf(old.status) < 0) fail_('這張訂單已匯款或已確認，無法修改，請聯絡總部');
    }
    const r = rcv_(req, method, store.consumer ? { name: store.name, phone: store.tel, addr: store.addr } : { name: ctx.member.name, phone: ctx.member.phone || store.tel, addr: store.addr });
    if (store.consumer) store.name = r.rName;
    const cv = cvsPick_(req, method);
    const refIn = store.consumer ? (old ? old.ref : str_(req.ref).toUpperCase()) : '';
    const c = price_(store, req.items, method, req.editId || '', false, store.consumer ? req.coupon : '', null, refIn);
    if ((method === M.CVS || method === M.COD) && c.total > CVS_MAX) fail_('訂單金額超過 NT$' + CVS_MAX.toLocaleString('en-US') + '，超商無法寄送，請改選大榮宅配或自取');
    const items = {}; c.lines.forEach(l => items[l.code] = l.q);
    const status = PREPAY(method) ? S.PAY : S.CONFIRM;
    const who = store.consumer ? store.name : ctx.member.name, role = store.consumer ? '（消費者）' : '（店家）';
    const cmp = c.camp || { text: '', coupon: '', gifts: [] };
    const inf = cmp.inf && !(ctx.customer && cmp.inf.lineId && cmp.inf.lineId === ctx.customer.lineId) ? cmp.inf : null;
    const rec = { ref: inf ? inf.code : (old ? old.ref : ''), refRate: inf ? num_(inf.rate) : (old ? old.refRate : ''), refBase: inf ? cmp.refBase : (old ? old.refBase : ''), camp: cmp.text, coupon: cmp.coupon, gifts: cmp.gifts.length ? JSON.stringify(cmp.gifts) : '', src: store.consumer ? CONSUMER : '', cvsId: cv.cvsId, cvsSub: cv.cvsSub, rName: r.rName, rPhone: r.rPhone, rAddr: r.rAddr, storeId: store.id, storeName: store.name, tier: store.tier, method, cvs, itemsText: itemsText_(c.lines, c.camp), items: JSON.stringify(items), A: c.A, D: c.D, Sp: c.Sp, ship: c.ship, total: c.total, merge: c.merge, status, updated: now_() };
    let id;
    if (old) {
      adjustSold_(JSON.parse(old.items || '{}'), -1);
      id = old.id; patch_('Orders', old._row, Object.assign(rec, { edited: '是' }));
      log_(id, who + role, '修改訂單：' + rec.itemsText + '，應付 NT$' + c.total);
      notifyMail_((store.consumer ? '消費者' : '店家') + '修改訂單 ' + id + '｜' + store.name, mailBody_(id, store, rec, (store.consumer ? '消費者' : '店家') + '修改了訂單'));
    } else {
      id = nextOrderId_(store.consumer ? 'MC' : 'MD');
      insert_('Orders', Object.assign(rec, { id, by: who, byId: ctx.member ? ctx.member.id : '', created: now_(), ts: Date.now() }));
      log_(id, who + role, '下單：' + rec.itemsText + '，' + method + '，應付 NT$' + c.total);
      notifyMail_((store.consumer ? '消費者新訂單 ' : '新訂單 ') + id + '｜' + store.name + '｜NT$' + c.total, mailBody_(id, store, rec, store.consumer ? '有一張消費者線上訂單' : '有一張新訂單'));
    }
    adjustSold_(items, 1);
    if (store.consumer) {
      const p = { name: r.rName, phone: r.rPhone };
      if (method === M.HOME) p.addr = r.rAddr;
      if (cvs) Object.assign(p, { cvs, cvsId: cv.cvsId, cvsSub: cv.cvsSub });
      patch_('Customers', store._row, p);
      mergeOffline_(store.id, r.rPhone);
    } else if (cvs && (cvs !== store.cvs || cv.cvsId !== store.cvsId)) { const st = table_('Stores').rows.find(s => s.id === store.id); patch_('Stores', st._row, { cvs, cvsId: cv.cvsId, cvsSub: cv.cvsSub }); }
    let order = null; try { const o = table_('Orders').rows.find(x => x.id === id); if (o) order = orderOut_(o, true); } catch (e) {}
    return { id, order };
  } finally { lock.releaseLock(); }
};

function linesOf_(items) {
  const pm = productMap_(); const promos = {}; table_('Promos').rows.forEach(p => promos[p.code] = p);
  return Object.keys(items).map(code => {
    const p = pm[code], pr = promos[code];
    return pr ? { code, name: pr.name, price: num_(pr.price), q: items[code], promo: true, img: pm[pr.base] ? pm[pr.base].img : '' } : { code, name: p ? p.name : code, price: p ? num_(p.price) : 0, q: items[code], img: p ? p.img : '' };
  });
}
function orderOut_(o, withLines) {
  const items = JSON.parse(o.items || '{}');
  const out = { id: o.id, storeId: o.storeId, storeName: o.storeName, tier: o.tier, by: o.by, created: o.created, method: o.method, cvs: o.cvs, items, A: num_(o.A), D: num_(o.D), Sp: num_(o.Sp), ship: num_(o.ship), total: num_(o.total), merge: o.merge, status: o.status, last5: o.last5, payAmt: o.payAmt ? num_(o.payAmt) : '', payDate: o.payDate, hasShot: !!o.shot, track: o.track, edited: yes_(o.edited), ts: num_(o.ts), src: o.src, tag: o.tag, paid: o.paid === '' ? '' : num_(o.paid), rName: o.rName, rPhone: o.rPhone, rAddr: o.rAddr, cvsId: o.cvsId, cvsSub: o.cvsSub, lgId: o.lgId, lgNo: o.lgNo, lgVal: o.lgVal, lgMsg: o.lgMsg, camp: o.camp, coupon: o.coupon, gifts: o.gifts ? JSON.parse(o.gifts) : [] };
  const cu = custOf_(o); out.X = num_(o.X); out.cust = cu; out.ref = o.ref || ''; out.sales = o.sales || '';
  if (withLines) {
    out.lines = linesOf_(items);
    out.lines.forEach(l => { if (cu.px[l.code] != null) { l.unit = cu.px[l.code]; l.amt = l.unit * l.q; l.manual = l.unit; } });
    cu.extra.forEach(x => out.lines.push({ code: '', name: x.name, price: x.price, q: x.q, unit: x.price, amt: x.price * x.q, custom: true, bonus: x.bonus, img: '' }));
  }
  return out;
}

API.myOrders = function (req, ctx) {
  const store = myStore_(ctx, req.storeId);
  return table_('Orders').rows.filter(o => o.storeId === store.id && mine_(o, store)).map(o => orderOut_(o, true)).sort((a, b) => b.ts - a.ts);
};

API.cancelOrder = function (req, ctx) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const o = table_('Orders').rows.find(x => x.id === req.orderId);
    if (!o) fail_('找不到這張訂單');
    if (!mine_(o, myStore_(ctx, o.storeId))) fail_('找不到這張訂單');
    if (o.src === '活動' || o.src === '代訂') fail_('這張是總部登錄的訂單，無法自行取消，如需調整請聯絡總部');
    if ([S.PAY, S.CONFIRM].indexOf(o.status) < 0) fail_('這張訂單已匯款或已確認，無法取消，請聯絡總部');
    patch_('Orders', o._row, { status: S.CANCEL, updated: now_() });
    adjustSold_(JSON.parse(o.items || '{}'), -1);
    log_(o.id, actor_(ctx), '取消訂單');
    notifyMail_('店家取消訂單 ' + o.id + '｜' + o.storeName, '<p>' + o.storeName + ' 取消了訂單 ' + o.id + '（NT$' + o.total + '）。</p>');
    return { ok: true };
  } finally { lock.releaseLock(); }
};

API.reportPayment = function (req, ctx) {
  const o = table_('Orders').rows.find(x => x.id === req.orderId);
  if (!o) fail_('找不到這張訂單');
  if (!mine_(o, myStore_(ctx, o.storeId))) fail_('找不到這張訂單');
  if (o.status !== S.PAY) fail_('這張訂單目前不需要回報匯款');
  const last5 = str_(req.last5);
  if (!/^\d{5}$/.test(last5)) fail_('請輸入帳號末五碼（5 位數字）');
  if (!req.image) fail_('請上傳轉帳截圖');
  const m = String(req.image).match(/^data:(image\/[\w+.-]+);base64,(.+)$/);
  if (!m) fail_('截圖格式不正確，請重新上傳');
  const blob = Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], o.id + '_' + last5 + '.jpg');
  if (blob.getBytes().length > 4 * 1024 * 1024) fail_('截圖太大，請重新截圖');
  const file = DriveApp.getFolderById(setting_('截圖資料夾ID')).createFile(blob);
  const amt = num_(req.amount) || num_(o.total);
  patch_('Orders', o._row, { last5, payAmt: amt, payDate: str_(req.date) || today_(), shot: file.getId(), status: S.VERIFY, updated: now_() });
  log_(o.id, actor_(ctx), '回報匯款：末五碼 ' + last5 + '，NT$' + amt);
  notifyMail_('回報匯款 ' + o.id + '｜' + o.storeName + '｜NT$' + amt, '<p>' + o.storeName + ' 已回報匯款，請到後台對帳。</p><p>單號：' + o.id + '<br>應付：NT$' + o.total + '<br>回報金額：NT$' + amt + (amt !== num_(o.total) ? '（<b style="color:#c0392b">金額不符</b>）' : '') + '<br>末五碼：' + last5 + '</p>');
  return { ok: true };
};

/* ================= 自動取消（每小時執行） ================= */
function autoCancel() {
  const days = shipRule_().days;
  const limit = Date.now() - days * 864e5;
  const lock = LockService.getScriptLock(); lock.waitLock(30000); dirty_();
  try {
    table_('Orders').rows.filter(o => o.status === S.PAY && num_(o.ts) && num_(o.ts) < limit).forEach(o => {
      patch_('Orders', o._row, { status: S.CANCEL, updated: now_() });
      adjustSold_(JSON.parse(o.items || '{}'), -1);
      log_(o.id, '系統', days + ' 天未匯款，自動取消');
    });
    remindUnpaid_(days);
    const t = table_('Sessions'); const d = today_();
    t.rows.filter(s => s.exp < d).reverse().forEach(s => t.sh.deleteRow(s._row)); dirty_();
  } finally { lock.releaseLock(); }
  try { ecPoll_(); } catch (e) { console.warn(e); }
  try { const c = pc_(); if (c && (c.opt.name || c.opt.price || c.opt.stock)) pcSync_('系統（每小時）'); } catch (e) { console.warn('pancake', e); }
}

/* ================= Pancake POS（第 1 階段：商品、售價、庫存） ================= */
const PC_HOST = 'https://pos.pages.fm/api/v1';
function pcProps_() { const all = PropertiesService.getScriptProperties().getProperties(), P = {}; Object.keys(all).forEach(k => { P[k.trim().toUpperCase()] = String(all[k] || '').trim(); }); return P; }
function pc_() { const P = pcProps_(); if (!P.PANCAKE_API_KEY) return null; return { key: P.PANCAKE_API_KEY, shop: P.PANCAKE_SHOP_ID || '', wh: setting_('Pancake倉庫ID') || P.PANCAKE_WAREHOUSE_ID || '', sku: (P.PANCAKE_SKU_FIELD || 'display_id'), opt: pcOpt_() }; }
function pcOpt_() { const v = String(setting_('Pancake同步項目') || ''); return { name: /品名/.test(v), price: /價格/.test(v), stock: /庫存/.test(v) }; }
function pcFetch_(path, q, method, body) {
  const c = pc_(); if (!c) fail_('還沒設定 PANCAKE_API_KEY');
  const qs = Object.keys(q || {}).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(q[k])).join('&');
  const url = PC_HOST + path + (path.indexOf('?') >= 0 ? '&' : '?') + 'api_key=' + encodeURIComponent(c.key) + (qs ? '&' + qs : '');
  const opt = { method: method || 'get', muteHttpExceptions: true }; if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  const r = UrlFetchApp.fetch(url, opt), code = r.getResponseCode(); let j = null; try { j = JSON.parse(r.getContentText()); } catch (e) { }
  if (code >= 300 || !j) fail_('Pancake 回應錯誤（' + code + '）' + (j && (j.message || j.error) ? '：' + (j.message || j.error) : ''));
  if (j.success === false) fail_('Pancake：' + (j.message || '操作失敗'));
  return j;
}
function pcShop_() {
  const c = pc_(); if (c.shop) return c.shop;
  const j = pcFetch_('/shops'), sh = (j.shops || j.data || [])[0]; if (!sh) fail_('這把 API Key 找不到任何商店');
  PropertiesService.getScriptProperties().setProperty('PANCAKE_SHOP_ID', String(sh.id)); return String(sh.id);
}
function pcSkuOf_(v, f) { return String(v[f] || '').trim().toUpperCase(); }
function pcStock_(v, wh) {
  if (wh && Array.isArray(v.variations_warehouses)) { const w = v.variations_warehouses.find(x => String(x.warehouse_id) === String(wh)); return w ? num_(w.remain_quantity) : 0; }
  if (v.remain_quantity != null) return num_(v.remain_quantity);
  return (v.variations_warehouses || []).reduce((a, w) => a + num_(w.remain_quantity), 0);
}
function pcAllVariations_() {
  const shop = pcShop_(), out = []; let page = 1, pages = 1;
  do { const j = pcFetch_('/shops/' + shop + '/products/variations', { page_size: 100, page_number: page }); (j.data || []).forEach(v => out.push(v)); pages = num_(j.total_pages) || 1; page++; } while (page <= pages && page <= 50);
  return out;
}
function pcSync_(who) {
  const c = pc_(); if (!c) fail_('還沒設定 PANCAKE_API_KEY');
  const vars = pcAllVariations_(), map = {};
  vars.forEach(v => { const k = pcSkuOf_(v, c.sku); if (k && !map[k]) map[k] = v; });
  const lock = LockService.getScriptLock(); lock.waitLock(30000); dirty_();
  const res = { total: vars.length, matched: 0, changed: 0, out: 0, missing: [] };
  try {
    table_('Products').rows.forEach(p => {
      const v = map[String(p.code).trim().toUpperCase()]; if (!v) { res.missing.push(p.code); return; }
      res.matched++;
      const name = str_((v.product && v.product.name) || v.name || p.name), price = num_(v.retail_price), stock = pcStock_(v, c.wh), out = stock <= 0 ? '是' : '否';
      if (out === '是' && c.opt.stock) res.out++;
      const patch = {}; if (c.opt.name && name && name !== p.name) patch.name = name; if (c.opt.price && price > 0 && price !== num_(p.price)) patch.price = price; if (c.opt.stock && out !== (yes_(p.out) ? '是' : '否')) patch.out = out;
      if (Object.keys(patch).length) { patch.pcStock = stock; patch.pcAt = now_(); patch_('Products', p._row, patch); res.changed++; }
      else if (String(p.pcStock) !== String(stock)) patch_('Products', p._row, { pcStock: stock, pcAt: now_() });
    });
  } finally { lock.releaseLock(); }
  setSetting_('Pancake最後同步', now_() + '｜' + (who || '') + '｜對應 ' + res.matched + ' 項、更新 ' + res.changed + ' 項、缺貨 ' + res.out + ' 項' + (res.missing.length ? '、Pancake 找不到 ' + res.missing.length + ' 項' : ''));
  return res;
}
API.adminPcTest = function (req, ctx) {
  needAdmin_(ctx); const c = pc_(); if (!c) fail_('還沒設定 PANCAKE_API_KEY，請先到 Apps Script「指令碼屬性」新增');
  const sj = pcFetch_('/shops'), shops = (sj.shops || sj.data || []).map(x => ({ id: String(x.id), name: x.name }));
  const shop = pcShop_();
  let whs = []; try { const w = pcFetch_('/shops/' + shop + '/warehouses'); whs = (w.data || []).map(x => ({ id: String(x.id), name: x.name })); } catch (e) { }
  const j = pcFetch_('/shops/' + shop + '/products/variations', { page_size: 8, page_number: 1 });
  const ours = {}; table_('Products').rows.forEach(p => ours[String(p.code).trim().toUpperCase()] = p.name);
  const sample = (j.data || []).map(v => ({ display_id: v.display_id || '', custom_id: v.custom_id || '', barcode: v.barcode || '', name: (v.product && v.product.name) || v.name || '', price: num_(v.retail_price), stock: pcStock_(v, c.wh),
    hit: ['display_id', 'custom_id', 'barcode'].filter(f => ours[pcSkuOf_(v, f)]), whs: (v.variations_warehouses || []).map(w => ({ id: String(w.warehouse_id), q: num_(w.remain_quantity) })) }));
  return { shop, shops, warehouses: whs, field: c.sku, wh: c.wh, total: num_(j.total_entries), sample };
};
API.adminPcLast = function (req, ctx) { needAdmin_(ctx); const c = pc_(); return { last: setting_('Pancake最後同步'), on: !!c, opt: c ? c.opt : pcOpt_(), wh: c ? c.wh : '' }; };
API.adminPcSet = function (req, ctx) {
  needAdmin_(ctx);
  const o = req.opt || {}; setSetting_('Pancake同步項目', ['品名', '價格', '庫存'].filter((k, i) => o[['name', 'price', 'stock'][i]]).join('、'), '勾選的項目才會從 Pancake 同步');
  if (req.wh != null) setSetting_('Pancake倉庫ID', str_(req.wh), '庫存只看這個倉庫');
  return API.adminPcLast(req, ctx);
};
API.adminPcSync = function (req, ctx) { const a = needAdmin_(ctx); const r = pcSync_(a.name); r.last = setting_('Pancake最後同步'); return r; };

/* ================= 綠界物流（超商店到店） ================= */
const EC = {
  stage: { host: 'https://logistics-stage.ecpay.com.tw', mid: '2000933', key: 'XBERn1YOvpM9nfZc', iv: 'h1ONHk4P4yqbl5LK' },
  prod: { host: 'https://logistics.ecpay.com.tw' }
};
const EC_SHIPPED = ['2030', '3024', '2068', '3032'], EC_ARRIVED = ['2073', '3018', '2063'], EC_PICKED = ['2067', '3022'], EC_NOPICK = ['2074', '3020'];
const CVS_NAME = { UNIMARTC2C: '7-ELEVEN', FAMIC2C: '全家' };
function ec_() {
  const all = PropertiesService.getScriptProperties().getProperties(), P = {};
  Object.keys(all).forEach(k => { P[k.trim().toUpperCase()] = String(all[k] || '').trim(); });
  if (String(P.ECPAY_ENV || '').toLowerCase() !== 'prod') return Object.assign({ env: 'stage' }, EC.stage);
  const mid = P.ECPAY_MERCHANT_ID, key = P.ECPAY_HASH_KEY, iv = P.ECPAY_HASH_IV;
  if (!mid || !key || !iv) fail_('綠界正式環境的商店代號或金鑰尚未設定（指令碼屬性 ECPAY_MERCHANT_ID / ECPAY_HASH_KEY / ECPAY_HASH_IV）');
  return { env: 'prod', host: EC.prod.host, mid, key, iv };
}
function ecPublic_() { try { const c = ec_(); return { env: c.env, mid: c.mid, map: c.host + '/Express/map' }; } catch (e) { return null; } }
function ecEnc_(s) { return encodeURIComponent(s).replace(/%20/g, '+').replace(/~/g, '%7e').replace(/'/g, '%27'); }
function ecMac_(params, c) {
  const keys = Object.keys(params).filter(k => k !== 'CheckMacValue').sort((a, b) => { const x = a.toLowerCase(), y = b.toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; });
  const raw = 'HashKey=' + c.key + '&' + keys.map(k => k + '=' + params[k]).join('&') + '&HashIV=' + c.iv;
  const d = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, ecEnc_(raw).toLowerCase(), Utilities.Charset.UTF_8);
  return d.map(b => ('0' + ((b + 256) % 256).toString(16)).slice(-2)).join('').toUpperCase();
}
function ecKv_(t) { const o = {}; String(t || '').split('&').forEach(x => { const i = x.indexOf('='); if (i > 0) o[x.slice(0, i)] = x.slice(i + 1); }); return o; }
function ecPost_(path, params, c) {
  params.CheckMacValue = ecMac_(params, c);
  const r = UrlFetchApp.fetch(c.host + path, { method: 'post', payload: params, muteHttpExceptions: true });
  return String(r.getContentText() || '');
}
function senderOk_() {
  const name = settingOr_('寄件人姓名', '黃雅琪', '綠界超商寄件人：2～5 個中文字的真實姓名（退件要憑證件領取，請勿填公司名稱）');
  const phone = settingOr_('寄件人手機', '0961355159', '綠界超商寄件人手機：09 開頭 10 碼，退件時會收到簡訊');
  if (!nameOk_(name)) fail_('Settings 的「寄件人姓名」格式不符：需 2～5 個中文字的真實姓名');
  if (!/^09\d{8}$/.test(phone)) fail_('Settings 的「寄件人手機」格式不符：需 09 開頭 10 碼');
  return { name, phone };
}
const ISLAND_RE = /金門|連江|馬祖|澎湖|綠島|蘭嶼|琉球鄉|小琉球|東沙|南沙|釣魚臺/;
function mapBack_(p) {
  if (String(p.CVSOutSide) === '1' || ISLAND_RE.test(String(p.CVSAddress || ''))) {
    const back = (p.ExtraData === 'a' ? CONF.LIFF_URL + '/admin.html?' : CONF.LIFF_URL + '?' + (p.ExtraData === 'c' ? 'shop=1&' : '')) + 'cvsout=1';
    return HtmlService.createHtmlOutput('<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:-apple-system,"Noto Sans TC",sans-serif;text-align:center;padding:48px 20px;color:#1f2a2c}a{display:inline-block;margin-top:22px;background:#2a8f9c;color:#fff;padding:16px 28px;border-radius:6px;font-size:18px;font-weight:700;text-decoration:none}p{color:#667}</style></head><body><h2>離島門市不提供配送</h2><p>' + esc_((p.CVSStoreName || '') + '（' + (p.CVSStoreID || '') + '）') + '<br>請返回後重新選擇台灣本島的門市。</p><a href="' + esc_(back) + '" target="_top">返回重新選擇 ›</a><p style="margin-top:24px;font-size:13px">Không giao hàng đến cửa hàng ở đảo xa. Vui lòng quay lại và chọn cửa hàng khác.</p></body></html>').setTitle('離島不配送');
  }
  const q = ['cvsid=' + encodeURIComponent(p.CVSStoreID || ''), 'cvssub=' + encodeURIComponent(p.LogisticsSubType || ''), 'cvsn=' + encodeURIComponent(p.CVSStoreName || ''), 'cvsa=' + encodeURIComponent(p.CVSAddress || ''), 'cvsx=' + encodeURIComponent(p.ExtraData || '')].join('&');
  const url = (p.ExtraData === 'a' ? CONF.LIFF_URL + '/admin.html?' : CONF.LIFF_URL + '?' + (p.ExtraData === 'c' ? 'shop=1&' : '')) + q;
  const brand = CVS_NAME[p.LogisticsSubType] || '';
  const h = '<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{font-family:-apple-system,"Noto Sans TC",sans-serif;text-align:center;padding:48px 20px;color:#1f2a2c}a{display:inline-block;margin-top:22px;background:#2a8f9c;color:#fff;padding:16px 28px;border-radius:6px;font-size:18px;font-weight:700;text-decoration:none}p{color:#667}</style></head><body>'
    + '<h2>已選擇門市</h2><p>' + esc_(brand + ' ' + (p.CVSStoreName || '') + '（' + (p.CVSStoreID || '') + '）') + '<br>' + esc_(p.CVSAddress || '') + '</p>'
    + '<a href="' + esc_(url) + '" target="_top">' + (p.ExtraData === 'a' ? '返回後台，完成代客下單' : '返回訂貨，完成結帳') + ' ›</a><p style="margin-top:24px;font-size:13px">Đã chọn cửa hàng. Nhấn nút trên để quay lại đặt hàng.</p></body></html>';
  return HtmlService.createHtmlOutput(h).setTitle('已選擇門市').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function esc_(s) { return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch])); }
API.adminShipCvs = function (req, ctx) {
  const a = needAdmin_(ctx);
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const o = table_('Orders').rows.find(x => x.id === req.orderId); if (!o) fail_('找不到這張訂單');
    if (o.status !== S.SHIP) fail_('只有「待出貨」的訂單可以建立寄件單');
    if (o.lgId) fail_('這張訂單已經建立過寄件單');
    if (!o.cvsId || !o.cvsSub) fail_('這張訂單沒有用門市地圖選擇門市，請到綠界後台手動建單');
    if (num_(o.total) > CVS_MAX) fail_('訂單金額超過 NT$20,000，超商無法寄送');
    if (!nameOk_(o.rName) || !/^09\d{8}$/.test(o.rPhone)) fail_('取件人姓名或手機格式不符，請先用「修改訂單」更正');
    const apiUrl = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(str_(req.apiUrl)) ? str_(req.apiUrl) : ScriptApp.getService().getUrl();
    const c = ec_(), snd = senderOk_(), cod = o.method === M.COD;
    const params = { MerchantID: c.mid, MerchantTradeNo: (o.id.replace(/[^0-9A-Za-z]/g, '') + rid_(4)).slice(0, 20), MerchantTradeDate: Utilities.formatDate(new Date(), CONF.TZ, 'yyyy/MM/dd HH:mm:ss'),
      LogisticsType: 'CVS', LogisticsSubType: o.cvsSub, GoodsAmount: String(num_(o.total)), IsCollection: cod ? 'Y' : 'N', GoodsName: 'MDOR保養品',
      SenderName: snd.name, SenderCellPhone: snd.phone, ReceiverName: o.rName, ReceiverCellPhone: o.rPhone, ReceiverStoreID: o.cvsId, ServerReplyURL: apiUrl, TradeDesc: 'MDOR ' + o.id };
    if (cod) params.CollectionAmount = String(num_(o.total));
    const t = ecPost_('/Express/Create', params, c);
    if (t.indexOf('1|') !== 0) { log_(o.id, a.name, '建立綠界寄件單失敗：' + t.slice(0, 180)); fail_('綠界建單失敗：' + t.replace(/^0\|/, '').slice(0, 200)); }
    const k = ecKv_(t.slice(2));
    patch_('Orders', o._row, { lgId: k.AllPayLogisticsID || '', lgNo: k.CVSPaymentNo || '', lgVal: k.CVSValidationNo || '', lgMsg: (k.RtnCode || '') + ' ' + (k.RtnMsg || ''), track: (k.CVSPaymentNo || '') + (k.CVSValidationNo || ''), updated: now_() });
    log_(o.id, a.name, '建立綠界寄件單（' + (c.env === 'prod' ? '正式' : '測試環境') + '）：' + (CVS_NAME[o.cvsSub] || '') + ' 寄件代碼 ' + (k.CVSPaymentNo || '') + (k.CVSValidationNo || ''));
    return API.adminOrder({ orderId: o.id }, ctx);
  } finally { lock.releaseLock(); }
};
API.adminPrintCvs = function (req, ctx) {
  needAdmin_(ctx);
  const o = table_('Orders').rows.find(x => x.id === req.orderId); if (!o || !o.lgId) fail_('這張訂單還沒有綠界寄件單');
  const c = ec_();
  const f = o.cvsSub === 'UNIMARTC2C'
    ? { path: '/Express/PrintUniMartC2COrderInfo', p: { MerchantID: c.mid, AllPayLogisticsID: o.lgId, CVSPaymentNo: o.lgNo, CVSValidationNo: o.lgVal } }
    : { path: '/Express/PrintFAMIC2COrderInfo', p: { MerchantID: c.mid, AllPayLogisticsID: o.lgId, CVSPaymentNo: o.lgNo } };
  f.p.CheckMacValue = ecMac_(f.p, c);
  return { url: c.host + f.path, fields: f.p };
};
function ecApply_(o, code, msg, who) {
  code = String(code || '');
  if (!code || (String(o.lgMsg || '').split(' ')[0] === code)) return false;
  const set = p => patch_('Orders', o._row, Object.assign(p, { lgMsg: code + ' ' + (msg || ''), updated: now_() }));
  if (EC_PICKED.indexOf(code) >= 0 && o.status !== S.DONE && o.status !== S.CANCEL) {
    set({ status: S.DONE }); log_(o.id, who, '綠界：已取貨（' + code + ' ' + msg + '）');
    pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 已取貨完成，謝謝！\n\nĐơn hàng ' + o.id + ' đã được nhận. Cảm ơn bạn!');
  } else if (EC_ARRIVED.indexOf(code) >= 0 && (o.status === S.SHIP || o.status === S.SHIPPED)) {
    set({ status: S.READY }); log_(o.id, who, '綠界：已到店（' + code + ' ' + msg + '）');
    pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 已送達門市，可以取貨了\n取貨門市：' + o.cvs + '\n取件人：' + o.rName + '（請攜帶證件）' + (o.method === M.COD ? '\n取貨時請付款 NT$' + o.total : '') + '\n請於 7 天內取件，逾期會退回。\n\nĐơn hàng ' + o.id + ' đã đến cửa hàng, vui lòng nhận hàng trong 7 ngày (mang theo giấy tờ tùy thân).');
  } else if (EC_SHIPPED.indexOf(code) >= 0 && o.status === S.SHIP) {
    set({ status: S.SHIPPED }); log_(o.id, who, '綠界：已寄出（' + code + ' ' + msg + '）');
    pushShipped_(o, o.track || (o.lgNo || '') + (o.lgVal || ''));
  } else if (EC_NOPICK.indexOf(code) >= 0) {
    set({}); log_(o.id, who, '綠界：逾期未取件（' + code + ' ' + msg + '）');
    pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 超過 7 天未取件，包裹將退回，請盡快聯絡總部：' + CONF_PHONE + '\n\nĐơn hàng ' + o.id + ' quá 7 ngày chưa nhận, gói hàng sẽ bị trả về. Vui lòng liên hệ tổng công ty.');
    notifyMail_('逾期未取件 ' + o.id + '｜' + o.storeName, '<p>' + o.storeName + ' 的訂單 ' + o.id + ' 超過 7 天未取件，包裹將退回原寄件門市，請記得憑寄件人證件領回。</p>');
  } else { set({}); log_(o.id, who, '綠界物流狀態：' + code + ' ' + msg); }
  return true;
}
const CONF_PHONE = '02-2265-8258';
function pushShipped_(o, t) {
  if (o.method === M.CVS || o.method === M.COD) {
    pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 已出貨\n取貨門市：' + o.cvs + '\n取件人：' + (o.rName || '') + '\n包裹到店後會再通知您取貨' + (o.method === M.COD ? '，取貨時請付款 NT$' + o.total : '') + '。\n\nĐơn hàng ' + o.id + ' đã được gửi đi. Khi hàng đến cửa hàng chúng tôi sẽ thông báo.');
  } else {
    const url = settingOr_('宅配查件網址', 'https://www.kerrytj.com/', '大榮宅配出貨通知附上的查件網址');
    pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 已出貨\n' + (o.method === M.HOME ? '大榮託運單號：' + t + '\n查件：' + url + '（輸入託運單號查詢）' : '物流單號：' + t) + '\n\nĐơn hàng ' + o.id + ' đã được giao.\nMã vận đơn: ' + t + (o.method === M.HOME ? '\nTra cứu: ' + url : ''));
  }
}
function ecNotify_(p) {
  const c = ec_();
  if (String(p.CheckMacValue || '').toUpperCase() !== ecMac_(p, c)) { console.warn('ECPay CheckMacValue 不符', JSON.stringify(p)); return '0|CheckMacValueError'; }
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const o = table_('Orders').rows.find(x => x.lgId && x.lgId === String(p.AllPayLogisticsID));
    if (o) ecApply_(o, p.RtnCode, p.RtnMsg || '', '綠界通知');
  } finally { lock.releaseLock(); }
  return '1|OK';
}
function ecPoll_() {
  let c; try { c = ec_(); } catch (e) { return; }
  const since = Date.now() - 30 * 864e5;
  const list = table_('Orders').rows.filter(o => o.lgId && [S.SHIP, S.SHIPPED, S.READY].indexOf(o.status) >= 0 && num_(o.ts) > since).slice(0, 40);
  list.forEach(o => {
    try {
      const t = ecPost_('/Helper/QueryLogisticsTradeInfo/V5', { MerchantID: c.mid, AllPayLogisticsID: o.lgId, TimeStamp: String(Math.floor(Date.now() / 1000)) }, c);
      const k = ecKv_(t);
      if (k.LogisticsStatus) ecApply_(table_('Orders').rows.find(x => x.id === o.id), k.LogisticsStatus, '', '綠界查詢');
    } catch (e) { console.warn('ecPoll', o.id, e); }
  });
}

/* ================= 網紅分潤 ================= */
function infByCode_(code) { code = String(code || '').trim().toUpperCase(); if (!code) return null; return table_('Influencers').rows.find(x => String(x.code).toUpperCase() === code && yes_(x.on)) || null; }
function infCodes_(inf) { return String(inf.codes || '').split(',').map(x => x.trim()).filter(Boolean); }
function infCamp_(inf) { const v = num_(inf.val); if (!v || (inf.kind !== 'pct' && inf.kind !== 'off')) return null; return { id: 'INF' + inf.id, name: inf.name + ' 專屬優惠', type: 'F', cfg: { kind: inf.kind, val: v, min: num_(inf.min), codes: infCodes_(inf) } }; }
function infDesc_(inf) { const v = num_(inf.val); if (!v || (inf.kind !== 'pct' && inf.kind !== 'off')) return ''; return (inf.kind === 'pct' ? (v % 10 ? String(v / 10).replace('.', '') : v / 10) + ' 折' : '折 NT$' + v) + (num_(inf.min) ? '（滿 NT$' + num_(inf.min) + '）' : ''); }
function infOut_(inf) { return { code: String(inf.code).toUpperCase(), name: inf.name, camp: infCamp_(inf), desc: infDesc_(inf), codes: infCodes_(inf) }; }
function refBase_(o) { return o.refBase !== '' && o.refBase != null ? num_(o.refBase) : num_(o.total) - num_(o.ship); }
function commOf_(o) { return Math.round(refBase_(o) * num_(o.refRate) / 100); }
function infStats_(inf, orders, pays) {
  const mine = orders.filter(o => o.ref && String(o.ref).toUpperCase() === String(inf.code).toUpperCase() && o.status !== S.CANCEL);
  const done = mine.filter(o => o.status === S.DONE), pend = mine.filter(o => o.status !== S.DONE);
  const earned = done.reduce((a, o) => a + commOf_(o), 0), paid = pays.filter(p => p.infId === inf.id).reduce((a, p) => a + num_(p.amt), 0);
  const ym = today_().slice(0, 7);
  return { n: done.length, sales: done.reduce((a, o) => a + refBase_(o), 0), month: mine.filter(o => String(o.created).slice(0, 7) === ym).reduce((a, o) => a + refBase_(o), 0), monthN: mine.filter(o => String(o.created).slice(0, 7) === ym).length, earned, pendN: pend.length, pending: pend.reduce((a, o) => a + commOf_(o), 0), paid, balance: earned - paid, mine };
}
function infLink_(inf) { return CONF.LIFF_URL + '?shop=1&ref=' + encodeURIComponent(String(inf.code).toUpperCase()); }
API.cref = function (req, ctx) { if (!ctx.customer) fail_('AUTH'); const inf = infByCode_(req.code); return inf ? infOut_(inf) : null; };
API.infBind = function (req, ctx) {
  if (!ctx.customer) fail_('AUTH');
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const inf = table_('Influencers').rows.find(x => x.invite && x.invite === str_(req.invite));
    if (!inf) fail_('網紅邀請連結無效或已使用過，請聯絡總部');
    patch_('Influencers', inf._row, { lineId: ctx.customer.lineId, lineName: ctx.customer.lineName, invite: '' });
    return true;
  } finally { lock.releaseLock(); }
};
API.infMe = function (req, ctx) {
  if (!ctx.customer) fail_('AUTH');
  const inf = table_('Influencers').rows.find(x => x.lineId && x.lineId === ctx.customer.lineId); if (!inf) fail_('這個 LINE 帳號不是合作網紅');
  const pays = table_('Payouts').rows, st = infStats_(inf, table_('Orders').rows, pays);
  const recent = st.mine.sort((a, b) => num_(b.ts) - num_(a.ts)).slice(0, 30).map(o => ({ date: String(o.created).slice(0, 10), amt: refBase_(o), status: o.status, comm: commOf_(o), done: o.status === S.DONE }));
  const months = {}; st.mine.filter(o => o.status === S.DONE).forEach(o => { const k = String(o.created).slice(0, 7); months[k] = (months[k] || 0) + commOf_(o); });
  return { name: inf.name, code: String(inf.code).toUpperCase(), rate: num_(inf.rate), desc: infDesc_(inf), on: yes_(inf.on), link: infLink_(inf), n: st.n, sales: st.sales, month: st.month, monthN: st.monthN, earned: st.earned, pendN: st.pendN, pending: st.pending, paid: st.paid, balance: st.balance, recent, months,
    pays: pays.filter(p => p.infId === inf.id).map(p => ({ amt: num_(p.amt), date: p.date, note: p.note })).reverse() };
};
API.adminInfs = function (req, ctx) {
  needAdmin_(ctx);
  const orders = table_('Orders').rows, pays = table_('Payouts').rows;
  return table_('Influencers').rows.map(inf => { const st = infStats_(inf, orders, pays); delete st.mine;
    return Object.assign({ id: inf.id, name: inf.name, code: String(inf.code).toUpperCase(), rate: num_(inf.rate), codes: infCodes_(inf), kind: inf.kind || '', val: num_(inf.val), min: num_(inf.min), on: yes_(inf.on), lineName: inf.lineName, bound: !!inf.lineId, invite: inf.invite ? CONF.LIFF_URL + '?shop=1&inf=' + inf.invite : '', note: inf.note, desc: infDesc_(inf), link: infLink_(inf),
      pays: pays.filter(p => p.infId === inf.id).map(p => ({ id: p.id, amt: num_(p.amt), date: p.date, note: p.note, by: p.by })).reverse() }, st); }).reverse();
};
API.adminSaveInf = function (req, ctx) {
  const a = needAdmin_(ctx); const d = req.inf || {};
  const name = str_(d.name).slice(0, 30); if (!name) fail_('請填寫網紅名稱');
  const code = str_(d.code).toUpperCase(); if (!/^[A-Z0-9]{2,20}$/.test(code)) fail_('代號請用 2～20 個英文或數字');
  const rate = num_(d.rate); if (!(rate >= 0 && rate <= 100)) fail_('分潤比例請填 0～100');
  const kind = d.kind === 'pct' || d.kind === 'off' ? d.kind : '';
  let val = Math.floor(num_(d.val)); if (kind === 'pct') { if (val > 0 && val <= 10) val = val * 10; if (!(val > 0 && val < 100)) fail_('折數請填 1～99（例：9 折填 9、85 折填 85）'); } else if (kind === 'off' && !(val > 0)) fail_('請填寫折抵金額');
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const t = table_('Influencers');
    if (t.rows.some(x => x.id !== d.id && String(x.code).toUpperCase() === code)) fail_('這個代號已經有其他網紅使用');
    if (table_('Campaigns').rows.some(c => c.type === 'F' && String(campOut_(c).cfg.code || '').toUpperCase() === code)) fail_('這個代號跟優惠碼重複了，請換一個');
    const pc = {}; table_('Products').rows.forEach(p => pc[p.code] = 1); table_('Promos').rows.forEach(p => pc[p.code] = 1);
    const codes = (Array.isArray(d.codes) ? d.codes : []).filter(c => pc[c]).join(',');
    const rec = { name, code, rate, kind, val: kind ? val : '', min: kind ? Math.floor(num_(d.min)) || '' : '', codes, on: d.on === false ? '否' : '是', note: str_(d.note).slice(0, 100) };
    const ex = d.id && t.rows.find(x => x.id === d.id);
    if (ex) patch_('Influencers', ex._row, rec); else insert_('Influencers', Object.assign({ id: 'I' + rid_(6), invite: rid_(10), created: now_() }, rec));
  } finally { lock.releaseLock(); }
  return API.adminInfs(req, ctx);
};
API.adminToggleInf = function (req, ctx) { needAdmin_(ctx); const x = table_('Influencers').rows.find(i => i.id === req.id); if (!x) fail_('找不到網紅'); patch_('Influencers', x._row, { on: req.on ? '是' : '否' }); return API.adminInfs(req, ctx); };
API.adminInfInvite = function (req, ctx) { needAdmin_(ctx); const x = table_('Influencers').rows.find(i => i.id === req.id); if (!x) fail_('找不到網紅'); patch_('Influencers', x._row, { invite: rid_(10), lineId: '', lineName: '' }); return API.adminInfs(req, ctx); };
API.adminPayout = function (req, ctx) {
  const a = needAdmin_(ctx);
  const x = table_('Influencers').rows.find(i => i.id === req.id); if (!x) fail_('找不到網紅');
  const amt = Math.round(num_(req.amt)); if (!amt) fail_('請填寫撥款金額');
  insert_('Payouts', { id: 'P' + rid_(6), infId: x.id, amt, date: /^\d{4}-\d{2}-\d{2}$/.test(req.date || '') ? req.date : today_(), note: str_(req.note).slice(0, 60), by: a.name, created: now_() });
  return API.adminInfs(req, ctx);
};
API.adminDelPayout = function (req, ctx) { needAdmin_(ctx); const t = table_('Payouts'); const p = t.rows.find(x => x.id === req.id); if (!p) fail_('找不到撥款紀錄'); t.sh.deleteRow(p._row); dirty_(); return API.adminInfs(req, ctx); };

/* ================= 通知 ================= */
function sendMail_(subject, html) {
  const to = String(setting_('通知Email') || '').split(/[,，、;；\s]+/).map(x => x.trim()).filter(x => /@/.test(x)).join(','); if (!to) return;
  const cs = /\bMC\d{8}-\d{3}/.test(subject);
  try { MailApp.sendEmail({ to, subject: (cs ? '【MDOR 美迪兒｜線上購物 - 訂單通知】' : '【MDOR 夥伴專屬 - 訂單通知】') + subject.replace(/^消費者/, ''), htmlBody: html + '<p style="color:#888">後台：' + setting_('網站網址') + 'admin.html</p>', name: 'MDOR 夥伴專屬｜訂貨系統' }); } catch (e) { console.error(e); }
}
function notifyMail_(subject, html) {
  // 先排入佇列，由每分鐘的 flushMail 觸發器寄出，讓下單不用等寄信
  try {
    mailTrigger_();
    PropertiesService.getScriptProperties().setProperty('MQ_' + Date.now() + '_' + rid_(4), JSON.stringify({ subject, html }));
  } catch (e) { console.warn('mail queue', e); sendMail_(subject, html); }
}
function mailTrigger_() {
  const c = CacheService.getScriptCache(); if (c.get('mq_trig')) return;
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'flushMail')) ScriptApp.newTrigger('flushMail').timeBased().everyMinutes(1).create();
  c.put('mq_trig', '1', 21600);
}
function flushMail() {
  const p = PropertiesService.getScriptProperties(), all = p.getProperties();
  Object.keys(all).filter(k => k.indexOf('MQ_') === 0).sort().forEach(k => {
    p.deleteProperty(k);
    try { const m = JSON.parse(all[k]); sendMail_(m.subject, m.html); } catch (e) { console.error('flushMail', e); }
  });
}
function mailBody_(id, store, rec, title) {
  return '<p><b>' + title + '</b></p><p>單號：' + id + '<br>' + (store.consumer ? '顧客：' : '分店：') + store.name + '（' + store.tier + '）<br>出貨方式：' + rec.method + (rec.cvs ? '（' + rec.cvs + '）' : '') + (rec.rName ? '<br>收件人：' + rec.rName + '　' + rec.rPhone + (rec.method === M.HOME ? '<br>收件地址：' + rec.rAddr : '') : '') + (rec.camp ? '<br>套用活動：' + rec.camp + (rec.coupon ? '（優惠碼 ' + rec.coupon + '）' : '') : '') + '<br>品項：' + rec.itemsText + '<br>應付金額：NT$' + rec.total + (rec.merge ? '（與 ' + rec.merge + ' 合併出貨免運）' : '') + '</p>';
}
function oaToken_() {
  const cache = CacheService.getScriptCache();
  const c = cache.get('oa_token'); if (c) return c;
  const secret = PropertiesService.getScriptProperties().getProperty('OA_CHANNEL_SECRET');
  if (!secret) return '';
  const r = UrlFetchApp.fetch('https://api.line.me/oauth2/v3/token', { method: 'post', payload: { grant_type: 'client_credentials', client_id: CONF.OA_CHANNEL_ID, client_secret: secret }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) { console.error(r.getContentText()); return ''; }
  const tok = JSON.parse(r.getContentText()).access_token;
  cache.put('oa_token', tok, 600);
  return tok;
}
function pushStore_(storeId, text) {
  const tok = oaToken_(); if (!tok) return;
  if (String(storeId).charAt(0) === 'C') {
    const c = table_('Customers').rows.find(x => x.id === storeId); if (!c || !c.lineId) return;
    text = String(text).replace('【MDOR 夥伴專屬 - 訂單通知】', '【MDOR 美迪兒｜線上購物】');
    try { UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify({ to: c.lineId, messages: [{ type: 'text', text }] }), muteHttpExceptions: true }); } catch (e) { console.error(e); }
    return;
  }
  const ids = table_('Members').rows.filter(m => yes_(m.active) && m.lineId && m.stores.split(/[,，、\s]+/).indexOf(storeId) >= 0).map(m => m.lineId);
  ids.forEach(to => {
    try {
      UrlFetchApp.fetch('https://api.line.me/v2/bot/message/push', { method: 'post', contentType: 'application/json', headers: { Authorization: 'Bearer ' + tok }, payload: JSON.stringify({ to, messages: [{ type: 'text', text }] }), muteHttpExceptions: true });
    } catch (e) { console.error(e); }
  });
}

/* ================= 總部後台 ================= */
function needAdmin_(ctx) { if (!ctx.admin) fail_('沒有後台管理權限'); return ctx.admin; }
const SHIPPER = '出貨人員', SALES = '業務';
const ROLES = [SHIPPER, SALES];
// 業務只能代客下單、看自己代訂的單
const SALES_OK = { adminBoot: 1, adminOrders: 1, adminOrder: 1, adminPlaceOrder: 1, adminStores: 1, adminProducts: 1, adminPromos: 1, adminSales: 1, adminCamps: 1, adminCustomers: 1, adminEvents: 1 };
function salesOf_(admin) {
  const t = table_('Sales'); let x = t.rows.find(y => yes_(y.active) && y.name === admin.name);
  if (!x) { insert_('Sales', { id: 'S' + rid_(6), name: admin.name, active: '是', created: now_() }); x = table_('Sales').rows.find(y => yes_(y.active) && y.name === admin.name); }
  return x;
}
// 出貨人員只能使用這些後台功能
const SHIPPER_OK = { adminBoot: 1, adminOrders: 1, adminOrder: 1, adminAction: 1, adminShipCvs: 1, adminPrintCvs: 1, adminPlaceOrder: 1, adminStores: 1, adminProducts: 1, adminPromos: 1, adminSales: 1, adminCamps: 1, adminCustomers: 1, adminEvents: 1 };
const SHIPPER_ACTS = { paid: 1, reject: 1, settle: 1, confirm: 1, ship: 1, ready: 1, done: 1, note: 1, tag: 1 };
function roleGuard_(action, req, ctx) {
  if (!/^admin/.test(action) || !ctx.admin) return;
  if (ctx.admin.role === SALES) {
    if (!SALES_OK[action]) fail_('業務沒有這個權限');
    if (action === 'adminPlaceOrder') { req.src = '代訂'; req.sales = salesOf_(ctx.admin).id; req.paid = false; req.px = {}; req.extra = []; }
    return;
  }
  if (ctx.admin.role !== SHIPPER) return;
  if (!SHIPPER_OK[action]) fail_('出貨人員沒有這個權限');
  if (action === 'adminPlaceOrder') { req.src = '代訂'; req.sales = salesOf_(ctx.admin).id; req.px = {}; req.extra = []; }
  if (action === 'adminAction' && !SHIPPER_ACTS[req.act]) fail_('出貨人員不能取消或修改訂單，請聯絡管理員');
}

API.adminBoot = function (req, ctx) {
  const a = needAdmin_(ctx);
  return { name: a.name, role: ROLES.indexOf(a.role) >= 0 ? a.role : '管理員', bank: bank_(), rule: shipRule_(), ecpay: ecPublic_(), cvsMax: CVS_MAX };
};

API.adminOrders = function (req, ctx) {
  const me = needAdmin_(ctx);
  const rows = table_('Orders').rows.filter(o => me.role !== SALES || (o.src === '代訂' && o.sales === me.name)).map(o => orderOut_(o)).sort((a, b) => b.ts - a.ts);
  return rows.slice(0, num_(req.limit) || 1000);
};

API.adminOrder = function (req, ctx) {
  const me = needAdmin_(ctx);
  const o = table_('Orders').rows.find(x => x.id === req.orderId);
  if (!o || (me.role === SALES && !(o.src === '代訂' && o.sales === me.name))) fail_('找不到這張訂單');
  const out = orderOut_(o, true);
  out.note = o.note; out.comm = o.ref ? commOf_(o) : 0; out.refRate = num_(o.refRate);
  const st = table_('Stores').rows.find(s => s.id === o.storeId) || {};
  out.store = { name: st.name || o.storeName, tier: st.tier || o.tier, tel: st.tel || '', addr: st.addr || '' };
  out.members = table_('Members').rows.filter(m => m.stores.split(/[,，、\s]+/).indexOf(o.storeId) >= 0 && (!PERSONAL[st.tier] || (o.byId ? m.id === o.byId : m.name === o.by))).map(m => ({ name: m.name, phone: m.phone }));
  if (o.src === CONSUMER || o.tier === CONSUMER) { const c = table_('Customers').rows.find(x => x.id === o.storeId) || {}; out.store = { name: c.name || o.storeName, tier: CONSUMER, tel: c.phone || '', addr: o.rAddr || c.addr || '' }; out.members = [{ name: (c.name || c.lineName || '') + '（LINE：' + (c.lineName || '') + '）', phone: c.phone || '' }]; }
  out.logs = table_('Logs').rows.filter(l => l.orderId === o.id).map(l => ({ time: l.time, who: l.who, what: l.what })).reverse();
  if (o.shot) {
    try { const b = DriveApp.getFileById(o.shot).getBlob(); out.shotData = 'data:' + b.getContentType() + ';base64,' + Utilities.base64Encode(b.getBytes()); } catch (e) { out.shotData = ''; }
  }
  return out;
};

API.adminAction = function (req, ctx) {
  const a = needAdmin_(ctx);
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const o = table_('Orders').rows.find(x => x.id === req.orderId);
    if (!o) fail_('找不到這張訂單');
    const who = a.name, act = req.act;
    const set = p => patch_('Orders', o._row, Object.assign(p, { updated: now_() }));
    if (act === 'paid') { if (o.status !== S.VERIFY) fail_('狀態已改變，請重新整理'); set({ status: S.SHIP, paid: o.total }); log_(o.id, who, '確認收款'); }
    else if (act === 'confirm') { if (o.status !== S.CONFIRM) fail_('狀態已改變，請重新整理'); set({ status: S.SHIP }); log_(o.id, who, '確認訂單'); }
    else if (act === 'reject') {
      if (o.status !== S.VERIFY) fail_('狀態已改變，請重新整理');
      set({ status: S.PAY, ts: Date.now() }); log_(o.id, who, '匯款資料有誤，退回待付款：' + str_(req.reason));
      pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 的匯款資料需要確認，請重新回報或聯絡總部。\n' + (str_(req.reason) ? '原因：' + str_(req.reason) + '\n' : '') + 'Đơn ' + o.id + ': thông tin chuyển khoản cần kiểm tra lại, vui lòng báo lại hoặc liên hệ tổng công ty.');
    }
    else if (act === 'ship') {
      if (o.status !== S.SHIP || o.method === M.PICK) fail_('狀態已改變，請重新整理');
      const t = str_(req.track) || (o.lgNo ? o.lgNo + (o.lgVal || '') : ''); if (!t) fail_('請輸入物流單號');
      set({ status: S.SHIPPED, track: t }); log_(o.id, who, '出貨，物流單號 ' + t + '（LINE 通知店家）');
      pushShipped_(o, t);
    }
    else if (act === 'ready') {
      if (o.status !== S.SHIP || o.method !== M.PICK) fail_('狀態已改變，請重新整理');
      set({ status: S.READY }); log_(o.id, who, '通知可取貨（LINE）');
      pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】訂單 ' + o.id + ' 已備好，可以到總部取貨了，取貨時請付款 NT$' + o.total + '。\n\nĐơn hàng ' + o.id + ' đã sẵn sàng, mời đến tổng công ty nhận hàng và thanh toán NT$' + o.total + '.');
    }
    else if (act === 'done') { if ([S.SHIPPED, S.READY].indexOf(o.status) < 0) fail_('狀態已改變，請重新整理'); set({ status: S.DONE }); log_(o.id, who, '標記完成'); }
    else if (act === 'cancel') {
      if ([S.DONE, S.CANCEL, S.SHIPPED, S.READY].indexOf(o.status) >= 0) fail_('這張訂單無法取消');
      set({ status: S.CANCEL }); adjustSold_(JSON.parse(o.items || '{}'), -1); log_(o.id, who, '取消訂單' + (str_(req.reason) ? '：' + str_(req.reason) : ''));
    }
    else if (act === 'settle') { set({ paid: o.total }); log_(o.id, who, '差額已處理，已收金額更新為 NT$' + o.total); }
    else if (act === 'tag') { set({ tag: str_(req.tag) }); log_(o.id, who, '活動標籤改為「' + str_(req.tag) + '」'); }
    else if (act === 'note') { set({ note: str_(req.note) }); log_(o.id, who, '更新內部備註'); }
    else fail_('未知的動作');
    return API.adminOrder({ orderId: o.id }, ctx);
  } finally { lock.releaseLock(); }
};

/* ----- 活動訂單登錄、後台修改訂單 ----- */
function storeRow_(id) { if (String(id).charAt(0) === 'C') { const c = table_('Customers').rows.find(x => x.id === id); if (!c) fail_('找不到顧客'); return custStore_(c); } const s = table_('Stores').rows.find(x => x.id === id); if (!s) fail_('找不到分店'); return s; }
function checkMethod_(req) {
  const method = [M.HOME, M.CVS, M.COD, M.PICK].indexOf(req.method) >= 0 ? req.method : fail_('請選擇出貨方式');
  const cvs = (method === M.CVS || method === M.COD) ? str_(req.cvs) : '';
  if ((method === M.CVS || method === M.COD) && !cvs) fail_('請填寫取貨門市');
  return { method, cvs };
}
API.adminPlaceOrder = function (req, ctx) {
  const a = needAdmin_(ctx);
  const src = req.src === '代訂' ? '代訂' : '活動';
  const salesRow = req.sales ? table_('Sales').rows.find(x => x.id === req.sales && yes_(x.active)) : null;
  if (src === '代訂' && !salesRow) fail_('請選擇業務人員');
  let store = req.newCustomer ? offlineCustomer_(req.newCustomer) : storeRow_(req.storeId);
  if (!store.consumer && RATE[req.tier] && req.tier !== store.tier) store = Object.assign({}, store, { tier: req.tier }); // 代訂可改用其他身分折扣
  const { method, cvs } = checkMethod_(req);
  const tag = str_(req.tag); if (src === '活動' && !tag) fail_('請填寫活動標籤');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(req.date || '') ? req.date : today_();
  const paid = !!req.paid;
  if (paid && method === M.COD) fail_('現場已付款的訂單，請選「超商純取貨」而不是「超商取貨付款」');
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const cust = store.consumer ? { px: {}, extra: [] } : custIn_(req);
    const c = price_(store, req.items, method, '', true, store.consumer ? req.coupon : '', cust);
    const items = {}; c.lines.forEach(l => { if (!l.custom) items[l.code] = l.q; });
    const status = paid ? S.SHIP : (PREPAY(method) ? S.PAY : S.CONFIRM);
    const id = nextOrderId_(store.consumer ? 'MC' : '');
    const r = rcv_(req, method, storeDefRcv_(store), true);
    const cv = cvsPick_(req, method);
    const rec = { cvsId: cv.cvsId, cvsSub: cv.cvsSub, rName: r.rName, rPhone: r.rPhone, rAddr: r.rAddr, id, storeId: store.id, storeName: store.name, tier: store.tier, by: src === '代訂' ? salesRow.name : tag, created: date + ' ' + now_().slice(11), ts: Date.now(), method, cvs, itemsText: itemsText_(c.lines), items: JSON.stringify(items), A: c.A, D: c.D, Sp: c.Sp, ship: c.ship, total: c.total, merge: c.merge, status, src, tag, sales: salesRow ? salesRow.name : '', camp: c.camp ? c.camp.text : '', coupon: c.camp ? c.camp.coupon : '', gifts: c.camp && c.camp.gifts && c.camp.gifts.length ? JSON.stringify(c.camp.gifts) : '', paid: paid ? c.total : '', updated: now_() };
    rec.cust = (Object.keys(cust.px).length || cust.extra.length) ? JSON.stringify(cust) : ''; rec.X = c.X;
    insert_('Orders', rec);
    adjustSold_(items, 1);
    if (store.consumer) { const p = { name: r.rName || store.name, phone: r.rPhone || store.tel }; if (method === M.HOME && r.rAddr) p.addr = r.rAddr; if (cvs) Object.assign(p, { cvs, cvsId: cv.cvsId, cvsSub: cv.cvsSub }); patch_('Customers', store._row, p); }
    log_(id, a.name, (src === '代訂' ? '代客下單（業務 ' + salesRow.name + '）：' : '登錄活動訂單「' + tag + '」：') + rec.itemsText + '，' + method + '，應付 NT$' + c.total + (paid ? '，現場已付款' : '，待付款'));
    return API.adminOrder({ orderId: id }, ctx);
  } finally { lock.releaseLock(); }
};
API.adminEditOrder = function (req, ctx) {
  const a = needAdmin_(ctx);
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const o = table_('Orders').rows.find(x => x.id === req.orderId); if (!o) fail_('找不到這張訂單');
    if ([S.SHIPPED, S.READY, S.DONE, S.CANCEL].indexOf(o.status) >= 0) fail_('這張訂單已出貨或已結束，無法修改');
    let store = storeRow_(o.storeId);
    const tier = RATE[req.tier] ? req.tier : (RATE[o.tier] ? o.tier : store.tier);
    if (!store.consumer && tier !== store.tier) store = Object.assign({}, store, { tier });
    const { method, cvs } = checkMethod_(req);
    const oldItems = JSON.parse(o.items || '{}');
    adjustSold_(oldItems, -1);
    let c;
    const cust = req.px || req.extra ? custIn_(req) : custOf_(o);
    try { c = price_(store, req.items, method, o.id, true, o.coupon, cust, o.ref); } catch (e) { adjustSold_(oldItems, 1); throw e; }
    const items = {}; c.lines.forEach(l => { if (!l.custom) items[l.code] = l.q; });
    let status = o.status;
    if (status === S.PAY || status === S.CONFIRM) status = PREPAY(method) ? S.PAY : S.CONFIRM;
    const rec = { camp: c.camp ? c.camp.text : (o.camp || ''), gifts: c.camp ? (c.camp.gifts.length ? JSON.stringify(c.camp.gifts) : '') : (o.gifts || ''), method, cvs, itemsText: itemsText_(c.lines, c.camp), items: JSON.stringify(items), A: c.A, D: c.D, Sp: c.Sp, ship: c.ship, total: c.total, merge: c.merge, status, edited: '是', updated: now_() };
    if (!store.consumer) rec.tier = store.tier;
    if (o.src === '活動' && str_(req.tag)) { rec.tag = str_(req.tag); rec.by = rec.tag; }
    const dr = storeDefRcv_(store);
    const r = rcv_(req, method, { name: o.rName || dr.name, phone: o.rPhone || dr.phone, addr: o.rAddr || store.addr }, true); rec.rName = r.rName; rec.rPhone = r.rPhone; rec.rAddr = r.rAddr;
    if (method !== M.CVS && method !== M.COD) { rec.cvsId = ''; rec.cvsSub = ''; } else if (cvs !== o.cvs) { const cv = cvsPick_(req, method); rec.cvsId = cv.cvsId; rec.cvsSub = cv.cvsSub; }
    if (o.ref && c.camp && c.camp.inf) rec.refBase = c.camp.refBase;
    rec.cust = (Object.keys(cust.px).length || cust.extra.length) ? JSON.stringify(cust) : ''; rec.X = c.X;
    patch_('Orders', o._row, rec);
    adjustSold_(items, 1);
    log_(o.id, a.name, '修改訂單：' + o.itemsText + '（NT$' + o.total + '）→ ' + rec.itemsText + '（NT$' + c.total + '）' + (method !== o.method ? '，出貨方式改為' + method : ''));
    return API.adminOrder({ orderId: o.id }, ctx);
  } finally { lock.releaseLock(); }
};

/* ----- 帳號 ----- */
API.adminStores = function (req, ctx) {
  needAdmin_(ctx);
  const stores = table_('Stores').rows.map(s => ({ id: s.id, name: s.name, tier: s.tier, tel: s.tel, addr: s.addr, cvs: s.cvs, active: yes_(s.active) }));
  const members = table_('Members').rows.map(m => ({ id: m.id, name: m.name, phone: m.phone, stores: m.stores.split(/[,，、\s]+/).filter(Boolean), lineName: m.lineName, bound: !!m.lineId, invite: m.invite, inviteExp: m.inviteExp, active: yes_(m.active) }));
  return { stores, members, liff: CONF.LIFF_URL };
};

API.adminSaveStore = function (req, ctx) {
  needAdmin_(ctx);
  const d = req.store || {};
  if (!str_(d.name)) fail_('請填寫分店名稱');
  if (!RATE[d.tier]) fail_('身分不正確');
  const t = table_('Stores');
  if (d.id) {
    const s = t.rows.find(x => x.id === d.id); if (!s) fail_('找不到分店');
    patch_('Stores', s._row, { name: str_(d.name), tier: d.tier, tel: str_(d.tel), addr: str_(d.addr), cvs: str_(d.cvs), active: d.active === false ? '否' : '是' });
    return { id: d.id };
  }
  if (t.rows.find(x => x.name === str_(d.name) && yes_(x.active))) fail_('已經有同名的分店');
  const id = 'S' + rid_(5);
  insert_('Stores', { id, name: str_(d.name), tier: d.tier, tel: str_(d.tel), addr: str_(d.addr), cvs: str_(d.cvs), active: '是' });
  return { id };
};

API.adminSaveMember = function (req, ctx) {
  needAdmin_(ctx);
  const d = req.member || {};
  if (!str_(d.name)) fail_('請填寫姓名');
  const stores = (d.stores || []).filter(Boolean);
  if (!stores.length) fail_('請至少選一家分店');
  const t = table_('Members');
  if (d.id) {
    const m = t.rows.find(x => x.id === d.id); if (!m) fail_('找不到人員');
    patch_('Members', m._row, { name: str_(d.name), phone: str_(d.phone), stores: stores.join(','), active: d.active === false ? '否' : '是' });
    return { id: d.id };
  }
  const id = 'M' + rid_(5);
  insert_('Members', { id, name: str_(d.name), phone: str_(d.phone), stores: stores.join(','), invite: rid_(8), inviteExp: dayAdd_(CONF.INVITE_DAYS), active: '是' });
  return { id };
};

API.adminInvite = function (req, ctx) {
  needAdmin_(ctx);
  const m = table_('Members').rows.find(x => x.id === req.memberId); if (!m) fail_('找不到人員');
  const code = rid_(8);
  patch_('Members', m._row, { invite: code, inviteExp: dayAdd_(CONF.INVITE_DAYS) });
  return { link: CONF.LIFF_URL + '?invite=' + code, exp: dayAdd_(CONF.INVITE_DAYS) };
};

function offlineCustomer_(nc) {
  const name = str_(nc && nc.name).slice(0, 20), phone = String(nc && nc.phone || '').replace(/[^\d]/g, '').replace(/^886/, '0');
  if (!name) fail_('請填寫客人姓名'); if (!/^09\d{8}$/.test(phone)) fail_('客人手機格式不正確（09 開頭 10 碼）');
  const t = table_('Customers'), ex = t.rows.find(c => c.phone === phone);
  if (ex) return custStore_(ex);
  const id = 'C' + rid_(8); insert_('Customers', { id, lineId: '', lineName: '', name, phone, created: now_(), ref: '代訂' });
  return custStore_(table_('Customers').rows.find(c => c.id === id));
}
function mergeOffline_(custId, phone) {
  // 消費者用 LINE 下單時，若有業務先前用同一支手機代訂建立的顧客，把那些訂單併到這個 LINE 帳號
  phone = String(phone || ''); if (!/^09\d{8}$/.test(phone)) return;
  const t = table_('Customers'), off = t.rows.filter(c => !c.lineId && c.id !== custId && c.phone === phone);
  off.forEach(c => {
    table_('Orders').rows.filter(o => o.storeId === c.id).forEach(o => patch_('Orders', o._row, { storeId: custId }));
    patch_('Customers', c._row, { phone: '', ref: 'merged:' + custId });
  });
}
API.adminCustomers = function (req, ctx) {
  needAdmin_(ctx); const q = str_(req.q).toLowerCase().replace(/[^\w\u4e00-\u9fff]/g, ''); if (q.length < 2) return [];
  return table_('Customers').rows.filter(c => c.phone && ((c.name || '').toLowerCase().indexOf(q) >= 0 || (c.lineName || '').toLowerCase().indexOf(q) >= 0 || c.phone.indexOf(q) >= 0)).slice(0, 15)
    .map(c => ({ id: c.id, name: c.name || c.lineName, lineName: c.lineName, phone: c.phone, addr: c.addr, cvs: c.cvs, cvsId: c.cvsId, cvsSub: c.cvsSub, line: !!c.lineId }));
};
API.adminSales = function (req, ctx) { needAdmin_(ctx); return table_('Sales').rows.filter(x => yes_(x.active)).map(x => ({ id: x.id, name: x.name })); };
API.adminSaveSales = function (req, ctx) {
  needAdmin_(ctx); const name = str_(req.name).slice(0, 20); if (!name) fail_('請填寫業務姓名');
  if (table_('Sales').rows.some(x => yes_(x.active) && x.name === name)) fail_('已經有這位業務');
  insert_('Sales', { id: 'S' + rid_(6), name, active: '是', created: now_() }); return API.adminSales(req, ctx);
};
API.adminEvents = function (req, ctx) { needAdmin_(ctx); return table_('Events').rows.filter(x => yes_(x.active)).map(x => ({ id: x.id, name: x.name, date: String(x.date || '').slice(0, 10) })).sort((a, b) => (b.date || '').localeCompare(a.date || '')); };
API.adminSaveEvent = function (req, ctx) {
  needAdmin_(ctx); const name = str_(req.name).slice(0, 40); if (!name) fail_('請填寫活動標籤名稱');
  const date = /^\d{4}-\d{2}-\d{2}$/.test(req.date || '') ? req.date : '';
  if (table_('Events').rows.some(x => yes_(x.active) && x.name === name)) fail_('已經有同名的活動標籤');
  insert_('Events', { id: 'E' + rid_(6), name, date, active: '是', created: now_() }); return API.adminEvents(req, ctx);
};
API.adminDelEvent = function (req, ctx) { needAdmin_(ctx); const x = table_('Events').rows.find(y => y.id === req.id); if (!x) fail_('找不到活動標籤'); patch_('Events', x._row, { active: '否' }); return API.adminEvents(req, ctx); };
API.adminDelSales = function (req, ctx) { needAdmin_(ctx); const x = table_('Sales').rows.find(y => y.id === req.id); if (!x) fail_('找不到業務'); patch_('Sales', x._row, { active: '否' }); return API.adminSales(req, ctx); };
API.adminDeleteStore = function (req, ctx) {
  needAdmin_(ctx);
  const lock = LockService.getScriptLock(); lock.waitLock(20000); dirty_();
  try {
    const st = table_('Stores').rows.find(x => x.id === req.storeId); if (!st) fail_('找不到分店');
    const open = table_('Orders').rows.filter(o => o.storeId === st.id && [S.PAY, S.VERIFY, S.CONFIRM, S.SHIP, S.SHIPPED, S.READY].indexOf(o.status) >= 0);
    if (open.length) fail_('這家分店還有 ' + open.length + ' 張進行中的訂單，請先處理完再刪除');
    // 保留資料列供歷史訂單與報表參照，只停用
    patch_('Stores', st._row, { active: '否' });
    table_('Members').rows.forEach(m => { const ids = String(m.stores || '').split(/[,，、\s]+/).filter(Boolean); if (ids.indexOf(st.id) >= 0) patch_('Members', m._row, { stores: ids.filter(x => x !== st.id).join(',') }); });
    return { ok: true };
  } finally { lock.releaseLock(); }
};
API.adminDeleteMember = function (req, ctx) {
  needAdmin_(ctx);
  const m = table_('Members').rows.find(x => x.id === req.memberId); if (!m) fail_('找不到人員');
  // 保留資料列供歷史訂單參照，只停用並移除登入
  patch_('Members', m._row, { active: '否', lineId: '', lineName: '', invite: '', inviteExp: '' });
  return { ok: true };
};
API.adminUnbind = function (req, ctx) {
  needAdmin_(ctx);
  const m = table_('Members').rows.find(x => x.id === req.memberId); if (!m) fail_('找不到人員');
  patch_('Members', m._row, { lineId: '', lineName: '', invite: '', inviteExp: '' });
  return { ok: true };
};

API.adminImport = function (req, ctx) {
  needAdmin_(ctx);
  const lock = LockService.getScriptLock(); lock.waitLock(30000); dirty_();
  try {
    const rows = (req.rows || []).map(r => ({ store: str_(r[0]), name: str_(r[1]), phone: str_(r[2]), tier: str_(r[3]) || '加盟', addr: str_(r[4]), tel: str_(r[5]) })).filter(r => r.store && r.name);
    let ns = 0, nm = 0, skip = 0;
    rows.forEach(r => {
      if (!RATE[r.tier]) r.tier = '加盟';
      let st = table_('Stores').rows.find(s => s.name === r.store);
      if (!st) { insert_('Stores', { id: 'S' + rid_(5), name: r.store, tier: r.tier, tel: r.tel, addr: r.addr, active: '是' }); ns++; st = table_('Stores').rows.find(s => s.name === r.store); }
      const mt = table_('Members');
      const key = r.phone.replace(/\D/g, '');
      const m = mt.rows.find(x => x.name === r.name && (!key || x.phone.replace(/\D/g, '') === key));
      if (m) {
        const list = m.stores.split(/[,，、\s]+/).filter(Boolean);
        if (list.indexOf(st.id) < 0) { list.push(st.id); patch_('Members', m._row, { stores: list.join(',') }); } else skip++;
      } else { insert_('Members', { id: 'M' + rid_(5), name: r.name, phone: r.phone, stores: st.id, invite: rid_(8), inviteExp: dayAdd_(CONF.INVITE_DAYS), active: '是' }); nm++; }
    });
    return { stores: ns, members: nm, skipped: skip };
  } finally { lock.releaseLock(); }
};

/* ----- 商品 ----- */
API.adminProducts = function (req, ctx) {
  needAdmin_(ctx);
  return table_('Products').rows.sort((a, b) => num_(a.sort) - num_(b.sort)).map(p => ({ code: p.code, name: p.name, cat: p.cat, price: num_(p.price), unit: p.unit, out: yes_(p.out), img: p.img, on: yes_(p.on) }));
};
function saveImage_(dataUrl, name) {
  const m = String(dataUrl).match(/^data:(image\/[\w+.-]+);base64,(.+)$/); if (!m) fail_('圖片格式不正確');
  const f = DriveApp.getFolderById(setting_('產品照資料夾ID')).createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], name));
  f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return 'https://lh3.googleusercontent.com/d/' + f.getId();
}
API.adminSaveProduct = function (req, ctx) {
  needAdmin_(ctx);
  const d = req.product || {}; const t = table_('Products');
  const code = str_(d.code); if (!code) fail_('請填寫貨號');
  const p = t.rows.find(x => x.code === code);
  const rec = {};
  ['name', 'cat', 'unit'].forEach(k => { if (d[k] !== undefined) rec[k] = str_(d[k]); });
  if (d.price !== undefined) { if (num_(d.price) <= 0) fail_('價格不正確'); rec.price = num_(d.price); }
  if (d.out !== undefined) rec.out = d.out ? '是' : '否';
  if (d.on !== undefined) rec.on = d.on ? '是' : '否';
  if (d.image) rec.img = saveImage_(d.image, code + '.jpg');
  if (p) patch_('Products', p._row, rec);
  else { if (!rec.name || !rec.price) fail_('請填寫品名和原價'); insert_('Products', Object.assign({ code, out: '否', on: '是', sort: t.rows.length + 1, cat: '保養品', unit: '瓶' }, rec)); }
  return API.adminProducts(req, ctx);
};

/* ----- 特惠 ----- */
API.adminPromos = function (req, ctx) {
  needAdmin_(ctx);
  const pm = productMap_();
  const used = {}; table_('Orders').rows.forEach(o => Object.keys(JSON.parse(o.items || '{}')).forEach(c => used[c] = (used[c] || 0) + 1));
  return table_('Promos').rows.map(p => ({ id: p.id, code: p.code, name: p.name, base: p.base, img: pm[p.base] ? pm[p.base].img : '', orig: pm[p.base] ? num_(pm[p.base].price) : 0, price: num_(p.price), disc: yes_(p.disc), start: p.start, end: p.end, limit: num_(p.limit), total: num_(p.total), sold: num_(p.sold), on: yes_(p.on), offline: yes_(p.offline), used: used[p.code] || 0 })).reverse();
};
API.adminSavePromo = function (req, ctx) {
  needAdmin_(ctx);
  const d = req.promo || {};
  if (!str_(d.name)) fail_('請填寫活動名稱');
  if (!productMap_()[d.base]) fail_('請選擇商品');
  if (num_(d.price) <= 0) fail_('請填寫特惠價');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.start) || !/^\d{4}-\d{2}-\d{2}$/.test(d.end) || d.end < d.start) fail_('活動日期不正確');
  const rec = { name: str_(d.name), base: d.base, price: num_(d.price), disc: d.disc ? '是' : '否', start: d.start, end: d.end, limit: num_(d.limit) || '', total: num_(d.total) || '', offline: d.offline ? '是' : '否' };
  if (d.id) {
    const p = table_('Promos').rows.find(x => x.id === d.id); if (!p) fail_('找不到特惠');
    if (p.base !== d.base && table_('Orders').rows.some(o => JSON.parse(o.items || '{}')[p.code])) fail_('這個特惠已有訂單，不能更換商品；請改用「複製」建立新的特惠');
    if (d.on !== undefined) rec.on = d.on ? '是' : '否';
    patch_('Promos', p._row, rec);
    return API.adminPromos(req, ctx);
  }
  const id = 'P' + rid_(5);
  insert_('Promos', Object.assign(rec, { id, code: str_(d.base).replace(/\s/g, '') + '-' + id, sold: 0, on: '是' }));
  return API.adminPromos(req, ctx);
};
API.adminDeletePromo = function (req, ctx) {
  needAdmin_(ctx);
  const t = table_('Promos'); const p = t.rows.find(x => x.id === req.id); if (!p) fail_('找不到特惠');
  if (table_('Orders').rows.some(o => JSON.parse(o.items || '{}')[p.code])) fail_('這個特惠已有訂單，不能刪除，只能「結束」');
  t.sh.deleteRow(p._row); dirty_();
  return API.adminPromos(req, ctx);
};
API.adminEndPromo = function (req, ctx) {
  needAdmin_(ctx);
  const p = table_('Promos').rows.find(x => x.id === req.id); if (!p) fail_('找不到特惠');
  patch_('Promos', p._row, { on: '否' });
  return API.adminPromos(req, ctx);
};

/* ----- 管理員 ----- */
API.adminAdmins = function (req, ctx) {
  const me = needAdmin_(ctx);
  return table_('Admins').rows.filter(a => yes_(a.active)).map(a => ({ id: a.id, name: a.name, role: ROLES.indexOf(a.role) >= 0 ? a.role : '管理員', lineName: a.lineName, bound: !!a.lineId, me: a.id === me.id, link: a.invite ? CONF.LIFF_URL + '?admin=' + a.invite : '', exp: a.inviteExp }));
};
API.adminAddAdmin = function (req, ctx) {
  needAdmin_(ctx);
  if (!str_(req.name)) fail_('請填寫姓名');
  insert_('Admins', { id: 'A' + rid_(6), name: str_(req.name), invite: rid_(8), inviteExp: dayAdd_(CONF.INVITE_DAYS), active: '是', role: ROLES.indexOf(req.role) >= 0 ? req.role : '' });
  if (req.role === SALES) salesOf_({ name: str_(req.name) });
  return API.adminAdmins(req, ctx);
};
API.adminSetRole = function (req, ctx) {
  const me = needAdmin_(ctx);
  if (req.id === me.id) fail_('不能修改自己的權限');
  const a = table_('Admins').rows.find(x => x.id === req.id); if (!a) fail_('找不到管理員');
  patch_('Admins', a._row, { role: ROLES.indexOf(req.role) >= 0 ? req.role : '' }); if (req.role === SALES) salesOf_(a);
  return API.adminAdmins(req, ctx);
};
API.adminRemoveAdmin = function (req, ctx) {
  const me = needAdmin_(ctx);
  if (req.id === me.id) fail_('不能移除自己');
  const a = table_('Admins').rows.find(x => x.id === req.id); if (!a) fail_('找不到管理員');
  patch_('Admins', a._row, { active: '否', lineId: '', invite: '' });
  return API.adminAdmins(req, ctx);
};

/* ---------- 出貨公告（例如過年暫停出貨） ---------- */
function noticeRaw_() { try { return JSON.parse(setting_('出貨公告') || '{}') || {}; } catch (e) { return {}; } }
function notice_(consumer) {
  const n = noticeRaw_(); if (!n.on || !str_(n.text)) return null;
  const d = today_(); if (n.from && d < n.from) return null; if (n.end && d > n.end) return null;
  if (n.who === '夥伴' && consumer) return null; if (n.who === '消費者' && !consumer) return null;
  const t = str_(n.text); return { text: t, pop: !!n.pop, v: Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, t + (n.end || ''), Utilities.Charset.UTF_8)).slice(0, 10) };
}
API.adminNotice = function (req, ctx) { needAdmin_(ctx); const n = noticeRaw_(); return { on: !!n.on, pop: !!n.pop, text: n.text || '', from: n.from || '', end: n.end || '', who: n.who || '全部' }; };
API.adminSaveNotice = function (req, ctx) {
  needAdmin_(ctx);
  const dt = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '';
  const n = { on: !!req.on, pop: !!req.pop, text: str_(req.text).slice(0, 300), from: dt(req.from), end: dt(req.end), who: ['夥伴', '消費者'].indexOf(req.who) >= 0 ? req.who : '全部' };
  if (n.on && !n.text) fail_('請填寫公告內容');
  setSetting_('出貨公告', JSON.stringify(n), '訂貨頁與線上購物最上方的公告（後台「公告與備份」設定）');
  return API.adminNotice(req, ctx);
};
const catalogBase_ = API.catalog;
API.catalog = function (req, ctx) { const r = catalogBase_(req, ctx); if (r && typeof r === 'object') r.notice = notice_(!!r.consumer); return r; };

/* ---------- 每日自動備份（匯出成 Excel 檔，保留 30 天） ---------- */
const BACKUP_KEEP_DAYS = 30;
function backupFolder_() {
  let id = setting_('備份資料夾ID'), f = null;
  if (id) try { f = DriveApp.getFolderById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; }
  if (!f) {
    const file = DriveApp.getFileById(ss_().getId());
    const root = file.getParents().hasNext() ? file.getParents().next() : DriveApp.getRootFolder();
    f = root.createFolder('訂貨系統－每日備份');
    setSetting_('備份資料夾ID', f.getId(), '自動建立，請勿刪除');
  }
  return f;
}
function runBackup_() {
  const ss = ss_(), f = backupFolder_();
  const url = 'https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx';
  const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('備份匯出失敗（' + res.getResponseCode() + '）');
  const name = '訂貨系統備份 ' + Utilities.formatDate(new Date(), CONF.TZ, 'yyyy-MM-dd HHmm') + '.xlsx';
  f.createFile(res.getBlob().setName(name));
  const cut = Date.now() - BACKUP_KEEP_DAYS * 864e5, it = f.getFiles();
  while (it.hasNext()) { const x = it.next(); if (/^訂貨系統備份 /.test(x.getName()) && x.getDateCreated().getTime() < cut) x.setTrashed(true); }
  setSetting_('最後備份時間', now_(), '每日自動備份的最後一次時間');
  return name;
}
function dailyBackup() { try { runBackup_(); } catch (e) { console.error(e); sendMail_('訂貨系統備份失敗', '<p>今天的自動備份沒有成功：' + String(e.message || e) + '</p><p>請到後台「公告與備份」按「立即備份」再試一次。</p>'); } }
function backupTrigger_() {
  const c = CacheService.getScriptCache(); if (c.get('bk_trig')) return;
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'dailyBackup')) ScriptApp.newTrigger('dailyBackup').timeBased().everyDays(1).atHour(3).inTimezone(CONF.TZ).create();
  c.put('bk_trig', '1', 21600);
}
API.adminBackupInfo = function (req, ctx) {
  needAdmin_(ctx); try { backupTrigger_(); } catch (e) { console.warn('backup trigger', e); }
  let url = '', n = 0; const id = setting_('備份資料夾ID');
  if (id) try { const f = DriveApp.getFolderById(id); url = f.getUrl(); const it = f.getFiles(); while (it.hasNext()) { if (/^訂貨系統備份 /.test(it.next().getName())) n++; } } catch (e) { }
  return { last: setting_('最後備份時間') || '', url, n, keep: BACKUP_KEEP_DAYS, auto: ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'dailyBackup') };
};
API.adminBackupNow = function (req, ctx) { needAdmin_(ctx); runBackup_(); return API.adminBackupInfo(req, ctx); };

/* ---------- 從 Pancake（鬆餅）匯入加盟經銷 ---------- */
function pcCustOut_(c) {
  const arr = v => Array.isArray(v) ? v : (v ? [v] : []);
  const nm = v => v == null ? '' : typeof v === 'object' ? str_(v.name || v.title || v.label || v.text || v.id || '') : str_(v);
  const phone = str_(arr(c.phone_numbers)[0] || c.phone_number || c.phone || '').replace(/^\+?886/, '0').replace(/[^0-9]/g, '');
  const ad = arr(c.shop_customer_addresses || c.addresses)[0] || {};
  const addr = str_(c.address || ad.full_address || [ad.province_name, ad.district_name, ad.commune_name, ad.address].filter(Boolean).join(''));
  const level = nm(c.level || c.customer_level || c.membership || c.member_level || c.level_name || c.rank);
  const tags = arr(c.tags).map(nm).filter(Boolean);
  const lv = c.level || c.customer_level || {};
  const disc = [c.discount, c.discount_percent, lv && lv.discount, lv && lv.discount_percent, lv && lv.discount_value].find(v => v != null && v !== '');
  return { id: String(c.id || c.customer_id || ''), name: str_(c.name || c.full_name || ''), phone, addr, level, tags, disc: disc == null ? '' : String(disc),
    orders: num_(c.order_count || c.succeed_order_count || 0), spent: num_(c.purchased_amount || c.total_amount || 0), note: str_(c.note || '').slice(0, 120) };
}
API.adminPcCustomers = function (req, ctx) {
  needAdmin_(ctx); const shop = pcShop_(), out = []; let page = 1, pages = 1, keys = [], lvRaw = null;
  do {
    const j = pcFetch_('/shops/' + shop + '/customers', { page_size: 100, page_number: page });
    const L = j.data || j.customers || [];
    if (page === 1 && L[0]) { keys = Object.keys(L[0]); const f = L.find(x => x.level || x.customer_level || x.tags && x.tags.length) || L[0]; lvRaw = JSON.stringify({ level: f.level || f.customer_level || null, tags: f.tags || null }).slice(0, 600); }
    L.forEach(c => out.push(pcCustOut_(c))); pages = num_(j.total_pages) || (L.length === 100 ? page + 1 : page); page++;
  } while (page <= pages && page <= 60);
  const st = table_('Stores').rows.filter(x => yes_(x.active));
  out.forEach(c => { const m = st.find(x => (c.id && x.pcId === c.id) || (c.phone && str_(x.tel).replace(/[^0-9]/g, '') === c.phone) || x.name === c.name); if (m) c.store = m.name; });
  return { list: out, keys, sample: lvRaw };
};
API.adminPcImport = function (req, ctx) {
  needAdmin_(ctx); const rows = (req.rows || []).slice(0, 500); let ok = 0; const skip = [];
  rows.forEach(r => {
    const name = str_(r.name); if (!name || !RATE[r.tier]) return;
    const t = table_('Stores'); const ex = t.rows.find(x => yes_(x.active) && (x.name === name || (r.pcId && x.pcId === String(r.pcId))));
    if (ex) { skip.push(name); return; }
    insert_('Stores', { id: 'S' + rid_(5), name, tier: r.tier, tel: str_(r.tel), addr: str_(r.addr), active: '是', pcId: str_(r.pcId) });
    ok++; delete TC.Stores;
  });
  return { ok, skip };
};

/* ---------- 未匯款提醒（每小時檢查，每張訂單只提醒一次） ---------- */
function remindUnpaid_(days) {
  const v = setting_('未匯款提醒時數'), hrs = v === '' || v == null ? 24 : num_(v); if (!hrs) return;
  const now = Date.now(), lim = now - hrs * 36e5, cut = now - days * 864e5;
  table_('Orders').rows.filter(o => o.status === S.PAY && !o.remind && num_(o.ts) && num_(o.ts) < lim && num_(o.ts) >= cut && !num_(o.payAmt)).slice(0, 40).forEach(o => {
    const dl = Utilities.formatDate(new Date(num_(o.ts) + days * 864e5), CONF.TZ, 'M/d HH:mm');
    const shop = String(o.storeId).charAt(0) === 'C';
    const url = CONF.LIFF_URL + (shop ? '/shop.html' : '');
    try {
      pushStore_(o.storeId, '【MDOR 夥伴專屬 - 訂單通知】提醒您：訂單 ' + o.id + ' 還沒有收到匯款回報\n應付金額：NT$' + num_(o.total).toLocaleString() + '\n請於 ' + dl + ' 前完成匯款並回報，逾期訂單會自動取消。\n回報匯款：' + url +
        '\n\nNhắc nhở: đơn hàng ' + o.id + ' chưa có báo chuyển khoản. Số tiền: NT$' + num_(o.total).toLocaleString() + '. Vui lòng chuyển khoản và báo trước ' + dl + ', quá hạn đơn sẽ tự hủy.');
      patch_('Orders', o._row, { remind: now_() }); log_(o.id, '系統', '已用 LINE 提醒匯款');
    } catch (e) { console.warn('remind', e); }
  });
}

/* ---------- 清除測試資料 ---------- */
API.adminPurge = function (req, ctx) {
  needAdmin_(ctx);
  const ids = (req.storeIds || []).map(String).filter(Boolean); if (!ids.length) fail_('請選擇要清除的對象');
  let bk = ''; try { bk = runBackup_(); } catch (e) { fail_('清除前的自動備份失敗，為了安全先不刪除：' + (e.message || e)); }
  const lock = LockService.getScriptLock(); lock.waitLock(30000); dirty_();
  let n = 0;
  try {
    const t = table_('Orders'), del = t.rows.filter(o => ids.indexOf(String(o.storeId)) >= 0), oid = {};
    del.forEach(o => { oid[o.id] = 1; if (o.status !== S.CANCEL) try { adjustSold_(JSON.parse(o.items || '{}'), -1); } catch (e) { } });
    del.map(o => o._row).sort((a, b) => b - a).forEach(r => t.sh.deleteRow(r)); n = del.length; dirty_();
    const L = table_('Logs'); L.rows.filter(x => oid[x.orderId]).map(x => x._row).sort((a, b) => b - a).forEach(r => L.sh.deleteRow(r)); dirty_();
    if (req.delStore) {
      const st = table_('Stores'); st.rows.filter(x => ids.indexOf(x.id) >= 0).forEach(x => patch_('Stores', x._row, { active: '否' }));
    }
  } finally { lock.releaseLock(); }
  return { orders: n, backup: bk };
};
