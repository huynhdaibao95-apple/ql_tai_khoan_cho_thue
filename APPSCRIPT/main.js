/**
* QUẢN LÝ TÀI KHOẢN CHO THUÊ - Google Apps Script WebApp (SPA, kiến trúc NexHRM)
* Gắn script vào Google Sheet (Extensions > Apps Script), chạy hàm setup() 1 lần rồi Deploy Web app.
*/
const APP = { name: 'Quản Lý Tài Khoản Thuê', tz: 'Asia/Ho_Chi_Minh', sessionTtl: 12 * 3600, rememberTtl: 30 * 86400 };

const COLS = {
    Accounts: ['id', 'service', 'account', 'password', 'customer', 'phone', 'email', 'zalo',
        'startDate', 'endDate', 'price', 'status', 'note', 'lastNotified', 'updatedAt', 'fb'],
    Users: ['username', 'salt', 'hash', 'role', 'name', 'active'],
    Config: ['key', 'value'],
    Logs: ['time', 'type', 'channel', 'result', 'detail'],
    Revenue: ['id', 'date', 'accountId', 'service', 'account', 'customer', 'amount', 'type', 'note', 'createdAt']   // sổ doanh thu: mỗi lần bán mới / gia hạn 1 dòng
};

const NUM_COLS = { Accounts: ['price'], Revenue: ['amount'] };   // cột số (còn lại lưu dạng text)

const DEFAULTS = {
    services: 'MS365, Capcut, Google AI Pro, ChatGPT',   // danh mục dịch vụ cho thuê (sửa được trong Cài đặt)
    notifyHour: 8,
    remindDays: '30,14,7,3,1,0',
    weeklyEnabled: true, weeklyDay: 1,        // 1 = Thứ 2 ... 7 = Chủ nhật
    monthlyEnabled: true, monthlyDay: 1,      // ngày trong tháng (1-28)
    emailEnabled: false, emailTo: '',
    zaloEnabled: false, zaloToken: '', zaloChatId: '',
    zaloApiBase: 'https://bot-api.zaloplatforms.com',
    appUrl: ''
};

/* ============================ WEB APP ============================ */

function doGet() {
    return HtmlService.createHtmlOutputFromFile('index')
        .setTitle(APP.name)
        .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * Chạy trong editor (chọn hàm setup → Run). An toàn để chạy lại bất cứ lúc nào, KHÔNG xoá dữ liệu:
 * tạo sheet còn thiếu, bổ sung cột mới, đặt lại định dạng cột, nạp dữ liệu mặc định còn thiếu, cài trigger hằng ngày.
 * Kết quả từng bước xem ở Execution log.
 */
function setup() {
    PropertiesService.getScriptProperties().deleteProperty('SETUP_DONE');   // ép chạy lại cấu trúc
    const report = ensureSetup_();
    try {
        const hour = getConfig_().notifyHour;
        installTrigger_(hour);
        report.push('✔ Trigger hằng ngày lúc ' + hour + ':00');
    } catch (e) { report.push('⚠ Chưa cài được trigger: ' + e.message); }
    report.push('ℹ Tài khoản mặc định (chỉ khi mới tạo): admin / admin123 - hãy đổi mật khẩu ngay.');
    console.log('\n' + report.join('\n'));
    return report.join('\n');
}

/* ============================ SHEET HELPERS ============================ */

function ss_() {
    const a = SpreadsheetApp.getActiveSpreadsheet();
    if (a) return a;
    const id = PropertiesService.getScriptProperties().getProperty('SS_ID');
    if (!id) throw new Error('Chưa gắn Google Sheet. Mở script từ Sheet (Extensions > Apps Script) hoặc đặt Script Property SS_ID.');
    return SpreadsheetApp.openById(id);
}

const SETUP_VERSION = '3';   // tăng khi đổi cấu trúc sheet để mọi người dùng tự cập nhật ở lần gọi API kế tiếp

/** Tạo/chỉnh cấu trúc các sheet theo COLS. Trả về danh sách dòng báo cáo (rỗng nếu đã cập nhật rồi). */
function ensureSetup_() {
    const props = PropertiesService.getScriptProperties();
    if (props.getProperty('SETUP_DONE') === SETUP_VERSION) return [];
    const ss = ss_(), report = [], skipped = {};

    Object.keys(COLS).forEach(name => {
        const cols = COLS[name];
        let sh = ss.getSheetByName(name), created = false;
        if (!sh) { sh = ss.insertSheet(name); created = true; }
        const cur = sh.getLastRow() ? sh.getRange(1, 1, 1, Math.max(cols.length, sh.getLastColumn())).getValues()[0].map(String) : [];
        const bad = cur.slice(0, cols.length).findIndex((v, i) => v !== '' && v !== cols[i]);
        if (bad >= 0) {                                            // thứ tự/tên cột khác thiết kế: không ghi đè để khỏi làm lệch dữ liệu
            skipped[name] = true;
            report.push('⚠ ' + name + ': cột ' + (bad + 1) + ' đang là "' + cur[bad] + '" nhưng cần "' + cols[bad] + '". Bỏ qua sheet này; hãy sắp cột theo: ' + cols.join(', '));
            return;
        }
        const added = created ? [] : cols.filter((c, i) => !cur[i]);
        sh.getRange(1, 1, 1, cols.length).setValues([cols]).setFontWeight('bold').setBackground('#E7F0FE');
        sh.setFrozenRows(1);
        sh.getRange(1, 1, sh.getMaxRows(), cols.length).setNumberFormat('@');   // text: không bị tự đổi ngày/số
        (NUM_COLS[name] || []).forEach(c => sh.getRange(2, cols.indexOf(c) + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat('0'));
        report.push((created ? '✔ Tạo sheet ' : '✔ Cập nhật sheet ') + name + ' (' + cols.length + ' cột, ' + Math.max(0, sh.getLastRow() - 1) + ' dòng dữ liệu)'
            + (added.length ? ' - bổ sung cột: ' + added.join(', ') : ''));
    });

    if (!skipped.Users && ss.getSheetByName('Users').getLastRow() < 2) {
        saveUserRow_({ username: 'admin', password: 'admin123', role: 'admin', name: 'Quản trị', active: 'true' });
        report.push('✔ Tạo tài khoản quản trị mặc định');
    }
    if (!skipped.Config && ss.getSheetByName('Config').getLastRow() < 2) {
        setConfig_(DEFAULTS);
        report.push('✔ Nạp cấu hình mặc định');
    }
    if (!skipped.Revenue && !skipped.Accounts && ss.getSheetByName('Revenue').getLastRow() < 2) {   // dữ liệu cũ: ghi nhận doanh thu theo giá + ngày bắt đầu
        const old = readTable_('Accounts').filter(a => Number(a.price) > 0 && isDate_(a.startDate)).map(a => ({
            date: a.startDate, accountId: a.id, service: a.service, account: a.account, customer: a.customer,
            amount: Number(a.price), type: 'new', note: 'Nhập từ dữ liệu cũ'
        }));
        appendRevenue_(old);
        if (old.length) report.push('✔ Ghi nhận doanh thu từ ' + old.length + ' tài khoản có sẵn');
    }
    props.setProperty('SETUP_DONE', SETUP_VERSION);
    return report;
}

function cell_(col, v) {
    if (v instanceof Date) return Utilities.formatDate(v, APP.tz, /Date$/.test(col) ? 'yyyy-MM-dd' : 'yyyy-MM-dd HH:mm:ss');
    return v;
}

function rowObj_(cols, row) {
    const o = {};
    cols.forEach((c, i) => { o[c] = cell_(c, row[i]); });
    return o;
}

function readTable_(name) {
    const sh = ss_().getSheetByName(name), cols = COLS[name];
    const last = sh.getLastRow();
    if (last < 2) return [];
    const out = [];
    sh.getRange(2, 1, last - 1, cols.length).getValues().forEach((r, i) => {
        if (!r.some(c => c !== '')) return;
        const o = rowObj_(cols, r); o._row = i + 2; out.push(o);
    });
    return out;
}

function upsertRow_(name, keyCol, obj, hook) {
    const sh = ss_().getSheetByName(name), cols = COLS[name], last = sh.getLastRow();
    const data = last > 1 ? sh.getRange(2, 1, last - 1, cols.length).getValues() : [];
    const ki = cols.indexOf(keyCol);
    const idx = data.findIndex(r => String(r[ki]) === String(obj[keyCol]));
    const oldRow = idx >= 0 ? data[idx] : null;
    const merged = {};
    cols.forEach((c, i) => { merged[c] = obj[c] !== undefined ? obj[c] : (oldRow ? cell_(c, oldRow[i]) : ''); });
    if (hook) hook(oldRow ? rowObj_(cols, oldRow) : null, merged);
    const rng = sh.getRange(idx >= 0 ? idx + 2 : last + 1, 1, 1, cols.length);
    rng.setNumberFormats([cols.map(c => (NUM_COLS[name] || []).indexOf(c) >= 0 ? '0' : '@')])
        .setValues([cols.map(c => merged[c] == null ? '' : merged[c])]);
    return merged;
}

function deleteRow_(name, keyCol, key) {
    const sh = ss_().getSheetByName(name), cols = COLS[name], last = sh.getLastRow();
    if (last < 2) return false;
    const vals = sh.getRange(2, cols.indexOf(keyCol) + 1, last - 1, 1).getValues();
    const i = vals.findIndex(r => String(r[0]) === String(key));
    if (i < 0) return false;
    sh.deleteRow(i + 2);
    return true;
}

function withLock_(fn) {
    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try { const r = fn(); SpreadsheetApp.flush(); return r; } finally { lock.releaseLock(); }   // flush: để Gviz đọc ngay dữ liệu mới
}

/* ============================ CONFIG ============================ */

function getConfig_() {
    const raw = {};
    readTable_('Config').forEach(r => { raw[r.key] = r.value; });
    const cfg = {};
    Object.keys(DEFAULTS).forEach(k => {
        const d = DEFAULTS[k], v = raw[k];
        if (v === undefined || v === '') cfg[k] = d;
        else if (typeof d === 'boolean') cfg[k] = String(v).toLowerCase() === 'true';
        else if (typeof d === 'number') cfg[k] = Number(v) || d;
        else cfg[k] = String(v);
    });
    return cfg;
}

function setConfig_(cfg) {
    const sh = ss_().getSheetByName('Config');
    const rows = Object.keys(DEFAULTS).map(k => [k, String(cfg[k] === undefined ? DEFAULTS[k] : cfg[k])]);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, 2).clearContent();
    sh.getRange(2, 1, rows.length, 2).setNumberFormat('@').setValues(rows);
}

function splitList_(s) { return String(s || '').split(/[,;\n]+/).map(x => x.trim()).filter(String); }

function sanitizeConfig_(c) {
    const clamp = (v, lo, hi, d) => { v = parseInt(v, 10); return isNaN(v) ? d : Math.min(hi, Math.max(lo, v)); };
    const days = String(c.remindDays || '').split(/[,\s;]+/).map(x => parseInt(x, 10)).filter(x => !isNaN(x));
    const seen = {};
    const services = String(c.services || '').split(/[,;\n]+/).map(x => x.trim().slice(0, 40))
        .filter(x => x && !seen[x.toLowerCase()] && (seen[x.toLowerCase()] = 1)).slice(0, 50);
    return {
        services: (services.length ? services : splitList_(DEFAULTS.services)).join(', '),
        notifyHour: clamp(c.notifyHour, 0, 23, 8),
        remindDays: (days.length ? days : [7, 1, 0]).join(','),
        weeklyEnabled: !!c.weeklyEnabled, weeklyDay: clamp(c.weeklyDay, 1, 7, 1),
        monthlyEnabled: !!c.monthlyEnabled, monthlyDay: clamp(c.monthlyDay, 1, 28, 1),
        emailEnabled: !!c.emailEnabled, emailTo: String(c.emailTo || '').trim(),
        zaloEnabled: !!c.zaloEnabled, zaloToken: String(c.zaloToken || '').trim(),
        zaloChatId: String(c.zaloChatId || '').trim(),
        zaloApiBase: String(c.zaloApiBase || DEFAULTS.zaloApiBase).trim(),
        appUrl: String(c.appUrl || '').trim()
    };
}

/* ============================ AUTH ============================ */

function hash_(pw, salt) {
    const d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + pw, Utilities.Charset.UTF_8);
    return d.map(b => ('0' + (b & 0xff).toString(16)).slice(-2)).join('');
}

function saveUserRow_(u) {
    const old = readTable_('Users').find(x => x.username.toLowerCase() === String(u.username).toLowerCase());
    const row = { username: u.username, role: u.role, name: u.name || u.username, active: u.active };
    if (u.password) { row.salt = Utilities.getUuid(); row.hash = hash_(u.password, row.salt); }
    if (old) row.username = old.username;
    upsertRow_('Users', 'username', row);
}

/* Token không lưu trạng thái: base64(user|hết hạn|đầu hash mật khẩu).chữ ký HMAC. Đổi mật khẩu -> mọi token cũ vô hiệu. */
function secret_() {
    const p = PropertiesService.getScriptProperties();
    let s = p.getProperty('SECRET');
    if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
    return s;
}

function sign_(data) { return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(data, secret_())); }

function makeToken_(u, remember) {
    const exp = Date.now() + (remember ? APP.rememberTtl : APP.sessionTtl) * 1000;
    const data = Utilities.base64EncodeWebSafe([u.username, exp, u.hash.slice(0, 8)].join('|'));
    return data + '.' + sign_(data);
}

function auth_(token) {
    const parts = String(token || '').split('.');
    if (parts.length !== 2 || sign_(parts[0]) !== parts[1]) throw new Error('AUTH');
    const f = Utilities.newBlob(Utilities.base64DecodeWebSafe(parts[0])).getDataAsString().split('|');
    if (Number(f[1]) < Date.now()) throw new Error('AUTH');
    const u = readTable_('Users').find(x => x.username === f[0]);
    if (!u || String(u.active).toLowerCase() === 'false' || u.hash.slice(0, 8) !== f[2]) throw new Error('AUTH');
    return { username: u.username, role: u.role, name: u.name };
}

function api_(token, adminOnly, fn) {
    try {
        ensureSetup_();
        const user = auth_(token);
        if (adminOnly && user.role !== 'admin') throw new Error('Bạn không có quyền thực hiện thao tác này');
        const r = fn(user);
        return r === undefined ? { ok: true } : r;
    } catch (e) {
        return { ok: false, error: e.message === 'AUTH' ? 'Phiên đăng nhập đã hết hạn' : e.message, auth: e.message === 'AUTH' };
    }
}

function apiLogin(username, password, remember) {
    try {
        ensureSetup_();
        username = String(username || '').trim();
        const cache = CacheService.getScriptCache(), fk = 'f:' + username.toLowerCase();
        const fails = Number(cache.get(fk) || 0);
        if (fails >= 5) return { ok: false, error: 'Sai quá nhiều lần, vui lòng thử lại sau 10 phút' };
        const u = readTable_('Users').find(x => x.username.toLowerCase() === username.toLowerCase());
        const valid = u && String(u.active).toLowerCase() !== 'false' && u.hash === hash_(String(password || ''), u.salt);
        if (!valid) { cache.put(fk, String(fails + 1), 600); return { ok: false, error: 'Sai tài khoản hoặc mật khẩu' }; }
        cache.remove(fk);
        return Object.assign({ ok: true, token: makeToken_(u, !!remember) }, buildBoot_({ username: u.username, role: u.role, name: u.name }));
    } catch (e) { return { ok: false, error: e.message }; }
}

function apiGetBootData(token) {
    return api_(token, false, user => Object.assign({ ok: true }, buildBoot_(user)));
}

function buildBoot_(user) {
    const cfg = getConfig_();
    const boot = { user: user, appName: APP.name, today: todayStr_(), catalog: splitList_(cfg.services), dash: null, dashError: '' };
    try { boot.dash = dashboard_(); } catch (e) { boot.dashError = e.message; }
    if (user.role === 'admin') {
        boot.config = cfg;
        boot.users = readTable_('Users').map(u => ({ username: u.username, role: u.role, name: u.name, active: String(u.active).toLowerCase() !== 'false' }));
        boot.logs = recentLogs_();
        boot.trigger = hasTrigger_();
    }
    return boot;
}

function apiChangePassword(token, oldPw, newPw) {
    return api_(token, false, user => withLock_(() => {
        newPw = String(newPw || '');
        if (newPw.length < 6) throw new Error('Mật khẩu mới tối thiểu 6 ký tự');
        const u = readTable_('Users').find(x => x.username === user.username);
        if (u.hash !== hash_(String(oldPw || ''), u.salt)) throw new Error('Mật khẩu hiện tại không đúng');
        saveUserRow_({ username: u.username, role: u.role, name: u.name, active: u.active, password: newPw });
    }));
}

/* ============================ GVIZ: ĐỌC + PHÂN TRANG ============================
* Đọc sheet Accounts bằng Gviz (/gviz/tq) ở phía server: lọc, tìm kiếm, sắp xếp, đếm và phân trang
* đều do Google Sheets thực hiện bằng câu truy vấn, trình duyệt chỉ nhận 1 trang dữ liệu.
* Cột text 'yyyy-MM-dd' so sánh chuỗi được, nên điều kiện ngày viết thẳng trong where. */

const DASH_PER = 10;

function q_(s) { return String(s == null ? '' : s).replace(/['"\\\n\r]/g, ' ').trim(); }
function addDays_(s, n) { return new Date(Date.parse(s + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
function col_(name, sheet) { return String.fromCharCode(65 + COLS[sheet || 'Accounts'].indexOf(name)); }

function gvizAll_(tqs, sheet) {
    const id = ss_().getId(), token = ScriptApp.getOAuthToken();
    const reqs = tqs.map(tq => ({
        url: 'https://docs.google.com/spreadsheets/d/' + id + '/gviz/tq?tqx=out:json&headers=1&sheet=' + encodeURIComponent(sheet || 'Accounts') + '&tq=' + encodeURIComponent(tq),
        headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true
    }));
    return UrlFetchApp.fetchAll(reqs).map(res => {
        const m = res.getContentText().match(/setResponse\(([\s\S]*)\);?\s*$/);
        if (!m) throw new Error('Gviz không trả về dữ liệu (HTTP ' + res.getResponseCode() + '). Kiểm tra quyền truy cập Sheet.');
        const json = JSON.parse(m[1]);
        if (json.status === 'error') {
            const e = json.errors && json.errors[0];
            throw new Error('Gviz: ' + ((e && (e.detailed_message || e.message)) || 'lỗi truy vấn'));
        }
        return json.table;
    });
}

const ACTIVE_ = "(" + col_('status') + " is null or " + col_('status') + " != 'cancelled')";

/** Điều kiện where theo bộ lọc. filter: all|expired|week|month8|month30|ok|cancelled */
function accWhere_(o) {
    const T = todayStr_(), J = col_('endDate'), c = [];
    switch (o.filter) {
        case 'expired': c.push(ACTIVE_, J + " < '" + T + "'"); break;
        case 'week': c.push(ACTIVE_, J + " >= '" + T + "'", J + " <= '" + addDays_(T, 7) + "'"); break;
        case 'month8': c.push(ACTIVE_, J + " > '" + addDays_(T, 7) + "'", J + " <= '" + addDays_(T, 30) + "'"); break;
        case 'month30': c.push(ACTIVE_, J + " >= '" + T + "'", J + " <= '" + addDays_(T, 30) + "'"); break;
        case 'ok': c.push(ACTIVE_, J + " > '" + addDays_(T, 30) + "'"); break;
        case 'cancelled': c.push(col_('status') + " = 'cancelled'"); break;
    }
    const svc = q_(o.svc), k = q_(o.q).toLowerCase();
    if (svc) c.push(col_('service') + " = '" + svc + "'");
    if (k) c.push('(' + ['service', 'account', 'customer', 'phone', 'email', 'fb', 'note']
        .map(n => 'lower(' + col_(n) + ") contains '" + k + "'").join(' or ') + ')');
    return c.length ? ' where ' + c.join(' and ') : '';
}

function listQueries_(o) {
    const per = Math.min(50, Math.max(5, parseInt(o.per, 10) || 20)), page = Math.max(1, parseInt(o.page, 10) || 1);
    const w = accWhere_(o), J = col_('endDate');
    return {
        per: per, page: page,
        qs: ['select *' + w + ' order by ' + J + ' asc, ' + col_('service') + ' asc limit ' + per + ' offset ' + (page - 1) * per,
        'select count(' + col_('id') + ')' + w]
    };
}

function parseList_(tables, per, page) {
    const rows = tables[0].rows.map(r => {
        const o = {};
        COLS.Accounts.forEach((c, i) => { const cell = r.c[i]; o[c] = cell && cell.v != null ? cell.v : ''; });
        return o;
    });
    const total = tables[1].rows.length && tables[1].rows[0].c[0] ? Number(tables[1].rows[0].c[0].v) || 0 : 0;
    return { rows: rows, total: total, page: page, per: per };
}

function statsQueries_() {
    const T = todayStr_(), J = col_('endDate'), K = col_('price'), A = col_('id'), B = col_('service');
    return [
        'select count(' + A + ') where ' + ACTIVE_ + ' and ' + J + " < '" + T + "'",
        'select count(' + A + ') where ' + ACTIVE_ + ' and ' + J + " >= '" + T + "' and " + J + " <= '" + addDays_(T, 7) + "'",
        'select count(' + A + ') where ' + ACTIVE_ + ' and ' + J + " > '" + addDays_(T, 7) + "' and " + J + " <= '" + addDays_(T, 30) + "'",
        'select count(' + A + ') where ' + ACTIVE_ + ' and ' + J + " >= '" + T + "'",
        'select ' + B + ', count(' + A + ') group by ' + B + ' order by ' + B,
        // Không dùng sum(): Gviz từ chối khi cột bị nhận là text. Lấy cột giá rồi cộng ở server.
        'select ' + K + ' where ' + ACTIVE_ + ' and ' + J + " >= '" + T + "' and " + K + ' is not null'
    ];
}

function parseStats_(t) {
    const n = (tb, i) => (tb.rows.length && tb.rows[0].c[i] && Number(tb.rows[0].c[i].v)) || 0;
    return {
        expired: n(t[0], 0), week: n(t[1], 0), month8: n(t[2], 0), active: n(t[3], 0),
        value: t[5].rows.reduce((s, r) => s + ((r.c[0] && Number(r.c[0].v)) || 0), 0),
        services: t[4].rows.map(r => r.c[0] && r.c[0].v).filter(String)
    };
}

function dashboard_(tab, page) {
    const SQ = statsQueries_().length;
    if (!tab) {                                   // lần đầu: biết số liệu rồi mới chọn tab có dữ liệu
        const stats = parseStats_(gvizAll_(statsQueries_()));
        tab = stats.expired ? 'expired' : stats.week ? 'week' : stats.month8 ? 'month8' : 'expired';
        const lq = listQueries_({ filter: tab, page: 1, per: DASH_PER });
        return Object.assign({ stats: stats, tab: tab }, parseList_(gvizAll_(lq.qs), lq.per, lq.page));
    }
    if (['expired', 'week', 'month8'].indexOf(tab) < 0) tab = 'expired';
    const lq = listQueries_({ filter: tab, page: page, per: DASH_PER });
    const t = gvizAll_(statsQueries_().concat(lq.qs));
    return Object.assign({ stats: parseStats_(t.slice(0, SQ)), tab: tab }, parseList_(t.slice(SQ), lq.per, lq.page));
}

function apiDashboard(token, tab, page) {
    return api_(token, false, () => Object.assign({ ok: true }, dashboard_(tab, page)));
}

function apiListAccounts(token, opts) {
    return api_(token, false, () => {
        const lq = listQueries_(opts || {});
        return Object.assign({ ok: true }, parseList_(gvizAll_(lq.qs), lq.per, lq.page));
    });
}

/* ============================ ACCOUNTS CRUD ============================ */

function apiSaveAccount(token, a, rev) {
    return api_(token, false, () => withLock_(() => {
        a = a || {};
        ['service', 'account'].forEach(k => { if (!String(a[k] || '').trim()) throw new Error('Thiếu trường bắt buộc: ' + k); });
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(a.endDate || ''))) throw new Error('Ngày hết hạn không hợp lệ');
        const obj = {};
        COLS.Accounts.forEach(c => { if (a[c] !== undefined) obj[c] = a[c]; });
        obj.id = a.id || Utilities.getUuid();
        obj.status = a.status === 'cancelled' ? 'cancelled' : 'active';
        obj.price = a.price === '' || a.price == null ? '' : Number(a.price) || 0;
        obj.updatedAt = Utilities.formatDate(new Date(), APP.tz, 'yyyy-MM-dd HH:mm:ss');
        let wasNew = false;
        const saved = upsertRow_('Accounts', 'id', obj, (old, merged) => {
            wasNew = !old;
            if (!old || old.endDate !== merged.endDate) merged.lastNotified = '';   // gia hạn -> nhắc lại từ đầu
        });
        const base = { accountId: saved.id, service: saved.service, account: saved.account, customer: saved.customer }, entries = [];
        if (wasNew && Number(saved.price) > 0) {                                  // bán mới: doanh thu tính theo ngày bắt đầu
            entries.push(Object.assign({ date: isDate_(saved.startDate) ? saved.startDate : todayStr_(), amount: Number(saved.price), type: 'new' }, base));
        }
        if (rev && Number(rev.amount) > 0) {                                      // gia hạn: số tiền + ngày thu do người dùng nhập
            entries.push(Object.assign({ date: isDate_(rev.date) ? rev.date : todayStr_(), amount: Number(rev.amount), type: 'renew' }, base));
        }
        appendRevenue_(entries);
        return { ok: true, account: saved };
    }));
}

function apiDeleteAccount(token, id) {
    return api_(token, false, () => withLock_(() => { deleteRow_('Accounts', 'id', id); }));
}

/* ============================ DOANH THU ============================ */

function appendRevenue_(list) {
    if (!list.length) return;
    const sh = ss_().getSheetByName('Revenue'), cols = COLS.Revenue, now = Utilities.formatDate(new Date(), APP.tz, 'yyyy-MM-dd HH:mm:ss');
    const rows = list.map(e => cols.map(c => c === 'id' ? Utilities.getUuid() : c === 'createdAt' ? now : e[c] == null ? '' : e[c]));
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, cols.length)
        .setNumberFormats(rows.map(() => cols.map(c => (NUM_COLS.Revenue.indexOf(c) >= 0 ? '0' : '@')))).setValues(rows);
}

/** Thống kê doanh thu trong khoảng [from, to] (yyyy-MM-dd, bỏ trống = không giới hạn). Lọc bằng Gviz, cộng gộp ở server. */
function revenue_(o) {
    const from = isDate_(o.from) ? o.from : '', to = isDate_(o.to) ? o.to : '';
    const D = col_('date', 'Revenue'), c = [];
    if (from) c.push(D + " >= '" + from + "'");
    if (to) c.push(D + " <= '" + to + "'");
    const names = ['date', 'service', 'account', 'customer', 'amount', 'type'];
    let list = [];
    if (ss_().getSheetByName('Revenue').getLastRow() > 1) {
        const t = gvizAll_(['select ' + names.map(n => col_(n, 'Revenue')).join(',') + (c.length ? ' where ' + c.join(' and ') : '') + ' order by ' + D + ' desc'], 'Revenue')[0];
        const v = (r, i) => (r.c[i] && r.c[i].v != null ? r.c[i].v : '');
        list = t.rows.map(r => ({ date: String(v(r, 0)), service: v(r, 1), account: v(r, 2), customer: v(r, 3), amount: Number(v(r, 4)) || 0, type: v(r, 5) }));
    }
    const today = todayStr_();
    const lo = from || (list.length ? list[list.length - 1].date : today), hi = to || (list.length ? list[0].date : today);
    const monthly = !from || !to || daysLeft_(hi, lo) > 62;
    const key = d => monthly ? d.slice(0, 7) : d;
    const buckets = {}, svc = {};
    let total = 0, newCount = 0, renewCount = 0;
    list.forEach(e => {
        total += e.amount;
        if (e.type === 'renew') renewCount++; else newCount++;
        const b = buckets[key(e.date)] || (buckets[key(e.date)] = { amount: 0, count: 0 });
        b.amount += e.amount; b.count++;
        const s = svc[e.service || '(Khác)'] || (svc[e.service || '(Khác)'] = { amount: 0, count: 0 });
        s.amount += e.amount; s.count++;
    });
    const series = [], pad2 = n => ('0' + n).slice(-2), push = k => series.push({ key: k, amount: (buckets[k] || {}).amount || 0, count: (buckets[k] || {}).count || 0 });
    if (monthly) {
        let y = Number(lo.slice(0, 4)), m = Number(lo.slice(5, 7));
        const ey = Number(hi.slice(0, 4)), em = Number(hi.slice(5, 7));
        for (let n = 0; n < 240 && (y < ey || (y === ey && m <= em)); n++) { push(y + '-' + pad2(m)); if (++m > 12) { m = 1; y++; } }
    } else {
        for (let d = lo, n = 0; d <= hi && n < 70; d = addDays_(d, 1), n++) push(d);
    }
    return {
        from: from, to: to, monthly: monthly, total: total, count: list.length, newCount: newCount, renewCount: renewCount,
        avg: list.length ? Math.round(total / list.length) : 0,
        byService: Object.keys(svc).map(k => ({ service: k, amount: svc[k].amount, count: svc[k].count })).sort((a, b) => b.amount - a.amount),
        series: series, rows: list.slice(0, 50), moreRows: Math.max(0, list.length - 50)
    };
}

function apiRevenue(token, opts) {
    return api_(token, true, () => Object.assign({ ok: true }, revenue_(opts || {})));
}

/* ============================ SETTINGS / USERS ============================ */

function apiSaveConfig(token, cfg) {
    return api_(token, true, () => withLock_(() => {
        const clean = sanitizeConfig_(cfg || {});
        setConfig_(clean);
        let warn = '';
        try { installTrigger_(clean.notifyHour); } catch (e) { warn = 'Đã lưu, nhưng chưa cài được trigger: ' + e.message; }
        return { ok: true, config: clean, trigger: hasTrigger_(), warn: warn };
    }));
}

function apiSaveUser(token, u) {
    return api_(token, true, () => withLock_(() => {
        u = u || {};
        const username = String(u.username || '').trim();
        if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) throw new Error('Tên đăng nhập 3-30 ký tự (chữ, số, . _ -)');
        const users = readTable_('Users');
        const old = users.find(x => x.username.toLowerCase() === username.toLowerCase());
        if (!old && String(u.password || '').length < 6) throw new Error('Mật khẩu tối thiểu 6 ký tự');
        if (u.password && String(u.password).length < 6) throw new Error('Mật khẩu tối thiểu 6 ký tự');
        const role = u.role === 'admin' ? 'admin' : 'staff', active = u.active === false ? 'false' : 'true';
        const admins = users.filter(x => x.role === 'admin' && String(x.active).toLowerCase() !== 'false' && (!old || x.username !== old.username));
        if (!(role === 'admin' && active === 'true') && !admins.length) throw new Error('Phải còn ít nhất 1 quản trị viên đang hoạt động');
        saveUserRow_({ username: username, password: u.password, role: role, name: u.name, active: active });
    }));
}

function apiDeleteUser(token, username) {
    return api_(token, true, me => withLock_(() => {
        if (username === me.username) throw new Error('Không thể xoá chính mình');
        const users = readTable_('Users'), t = users.find(x => x.username === username);
        if (t && t.role === 'admin' && users.filter(x => x.role === 'admin').length < 2) throw new Error('Phải còn ít nhất 1 quản trị viên');
        deleteRow_('Users', 'username', username);
    }));
}

/* ============================ DATE HELPERS ============================ */

function todayStr_() { return Utilities.formatDate(new Date(), APP.tz, 'yyyy-MM-dd'); }
function isDate_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function daysLeft_(end, today) { return Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000); }
function fmtVN_(s) { return s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4); }

/* ============================ NOTIFICATIONS ============================ */

/** Trigger hằng ngày gọi hàm này. */
function dailyCheck() { runCheck_(false); }

function accLine_(a, html) {
    const d = a._d, T = html ? esc_ : (x => x), B = html ? (x => '<b>' + esc_(x) + '</b>') : (x => x);
    const st = d < 0 ? 'ĐÃ QUÁ HẠN ' + (-d) + ' ngày' : d === 0 ? 'HẾT HẠN HÔM NAY' : 'còn ' + d + ' ngày';
    return '• ' + B(a.service) + ' | ' + T(a.account) + (a.customer ? ' | KH: ' + T(a.customer) : '') +
        (a.phone ? ' (' + T(a.phone) + ')' : '') + ' | ' + fmtVN_(a.endDate) + ' (' + st + ')';
}

/** Nội dung báo cáo: html=true cho Zalo Bot (parse_mode html, có chữ đậm, đã escape), false cho email. */
function composeReport_(html, cfg, today, dueOnly, weekly, monthly) {
    const B = html ? (x => '<b>' + x + '</b>') : (x => x);
    const sec = (title, list) => '\n' + B(title + ' (' + list.length + '):') + '\n' + list.map(a => accLine_(a, html)).join('\n');
    const parts = ['📢 ' + B(APP.name + ' - ' + fmtVN_(today))];
    if (dueOnly.length) parts.push(sec('⏰ Đến mốc nhắc', dueOnly));
    if (weekly.length) parts.push(sec('📅 Tuần này - hết hạn trong 7 ngày / đã quá hạn', weekly));
    if (monthly.length) parts.push(sec('🗓 Tháng này - hết hạn trong 8-30 ngày', monthly));
    if (cfg.appUrl) parts.push('\n🔗 ' + (html ? esc_(cfg.appUrl) : cfg.appUrl));
    return parts.join('\n');
}

function runCheck_(force) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return { ok: false, error: 'Hệ thống đang bận, thử lại sau' };
    try {
        const cfg = getConfig_(), today = todayStr_();
        const dow = Number(Utilities.formatDate(new Date(), APP.tz, 'u'));
        const dom = Number(Utilities.formatDate(new Date(), APP.tz, 'd'));
        const accounts = readTable_('Accounts')
            .filter(a => a.status !== 'cancelled' && isDate_(a.endDate))
            .map(a => { a._d = daysLeft_(a.endDate, today); return a; })
            .sort((x, y) => x._d - y._d);

        const remind = cfg.remindDays.split(',').map(Number);
        const due = accounts.filter(a => remind.indexOf(a._d) >= 0 && (force || a.lastNotified !== a._d + '|' + a.endDate));
        const weekly = (cfg.weeklyEnabled && (force || dow === cfg.weeklyDay)) ? accounts.filter(a => a._d <= 7) : [];
        const monthly = (cfg.monthlyEnabled && (force || dom === cfg.monthlyDay)) ? accounts.filter(a => a._d > 7 && a._d <= 30) : [];

        const shown = {};
        weekly.concat(monthly).forEach(a => { shown[a.id] = 1; });
        const dueOnly = due.filter(a => !shown[a.id]);
        const total = dueOnly.length + weekly.length + monthly.length;
        if (!total) {
            if (force) appendLog_('report', '-', 'OK', 'Không có tài khoản nào cần nhắc');
            return { ok: true, sent: 0, logs: recentLogs_(), message: 'Không có tài khoản nào cần nhắc hôm nay' };
        }

        const text = composeReport_(false, cfg, today, dueOnly, weekly, monthly);
        const zaloText = composeReport_(true, cfg, today, dueOnly, weekly, monthly);
        const subject = '[Hết hạn] ' + total + ' tài khoản cần chú ý - ' + fmtVN_(today);

        const results = [];
        if (cfg.emailEnabled) results.push(['email', sendEmail_(cfg, subject, text)]);
        if (cfg.zaloEnabled) results.push(['zalo', sendZalo_(cfg, zaloText)]);
        if (!results.length) {
            appendLog_('report', '-', 'BỎ QUA', 'Chưa bật kênh thông báo nào (' + total + ' tài khoản cần nhắc)');
            return { ok: false, error: 'Chưa bật kênh thông báo nào (Email / Zalo)', logs: recentLogs_() };
        }
        results.forEach(r => appendLog_('report', r[0], r[1].ok ? 'OK' : 'LỖI', r[1].ok ? total + ' tài khoản' : r[1].error));

        if (results.some(r => r[1].ok)) {                           // ghi nhớ mốc đã nhắc, tránh gửi lặp
            const sh = ss_().getSheetByName('Accounts'), ci = COLS.Accounts.indexOf('lastNotified') + 1;
            due.forEach(a => sh.getRange(a._row, ci).setNumberFormat('@').setValue(a._d + '|' + a.endDate));
        }
        const okAll = results.every(r => r[1].ok);
        return {
            ok: results.some(r => r[1].ok), sent: total, logs: recentLogs_(),
            error: okAll ? '' : results.filter(r => !r[1].ok).map(r => r[0] + ': ' + r[1].error).join(' | ')
        };
    } finally { lock.releaseLock(); }
}

function apiRunCheck(token) { return api_(token, true, () => runCheck_(true)); }

function apiTestNotify(token, channel, override) {
    return api_(token, true, () => {
        const cfg = Object.assign(getConfig_(), sanitizeConfig_(override || getConfig_()));
        const text = '✅ Tin nhắn thử từ ' + APP.name + ' - ' + Utilities.formatDate(new Date(), APP.tz, 'HH:mm dd/MM/yyyy');
        const r = channel === 'email' ? sendEmail_(cfg, '[Thử] ' + APP.name, text) : sendZalo_(cfg, text);
        appendLog_('test', channel, r.ok ? 'OK' : 'LỖI', r.ok ? 'Gửi thử thành công' : r.error);
        return { ok: r.ok, error: r.error, logs: recentLogs_() };
    });
}

function esc_(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

function sendEmail_(cfg, subject, text) {
    try {
        if (!cfg.emailTo) return { ok: false, error: 'Chưa nhập email nhận thông báo' };
        MailApp.sendEmail({
            to: cfg.emailTo, subject: subject, body: text,
            htmlBody: '<div style="font:14px/1.6 Arial,sans-serif">' + esc_(text).replace(/\n/g, '<br>') + '</div>',
            name: APP.name
        });
        return { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
}

function chunk_(text, max) {
    const out = []; let cur = '';
    text.split('\n').forEach(l => {
        if ((cur + '\n' + l).length > max && cur) { out.push(cur); cur = l; } else cur = cur ? cur + '\n' + l : l;
    });
    if (cur) out.push(cur);
    return out;
}

/** Lỗi Zalo Bot API dễ hiểu (mã 410 / 404 giống dự án BDI Manager). */
function zaloError_(body, httpCode) {
    const code = body.error_code || httpCode;
    if (code === 410) return 'Chat ID không hợp lệ (410): kiểm tra đã thêm bot vào nhóm Zalo và Chat ID nhóm đã đúng chưa';
    if (code === 404) return 'Bot Token sai (404): token phải có dạng bot_id:secret';
    return body.description || body.message || 'HTTP ' + httpCode;
}

/** Gửi qua Zalo Bot Platform: POST {base}/bot{token}/sendMessage {chat_id, text, parse_mode:'html'}. text phải là HTML đã escape. */
function sendZalo_(cfg, text) {
    try {
        if (!cfg.zaloToken || !cfg.zaloChatId) return { ok: false, error: 'Thiếu Bot Token hoặc Chat ID' };
        const url = (cfg.zaloApiBase || DEFAULTS.zaloApiBase).replace(/\/+$/, '') + '/bot' + cfg.zaloToken + '/sendMessage';
        const chunks = chunk_(text, 1800).map((c, i, all) => all.length > 1 ? '<b>[Phần ' + (i + 1) + '/' + all.length + ']</b>\n' + c : c);
        const errs = [];
        cfg.zaloChatId.split(/[,;\s]+/).filter(String).forEach(chat => {
            for (let i = 0; i < chunks.length; i++) {
                const res = UrlFetchApp.fetch(url, {
                    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
                    payload: JSON.stringify({ chat_id: chat, text: chunks[i], parse_mode: 'html' })
                });
                let body = {}; try { body = JSON.parse(res.getContentText()); } catch (e) { /* không phải JSON */ }
                if (res.getResponseCode() !== 200 || body.ok === false) { errs.push(chat + ': ' + zaloError_(body, res.getResponseCode())); break; }
            }
        });
        return errs.length ? { ok: false, error: errs.join('; ') } : { ok: true };
    } catch (e) { return { ok: false, error: e.message }; }
}

/* ============================ LOGS & TRIGGER ============================ */

function appendLog_(type, channel, result, detail) {
    const sh = ss_().getSheetByName('Logs');
    sh.appendRow([Utilities.formatDate(new Date(), APP.tz, 'yyyy-MM-dd HH:mm:ss'), type, channel, result, String(detail).slice(0, 500)]);
    if (sh.getLastRow() > 600) sh.deleteRows(2, 200);
}

function recentLogs_() {
    const sh = ss_().getSheetByName('Logs'), last = sh.getLastRow();
    if (last < 2) return [];
    const n = Math.min(40, last - 1);
    return sh.getRange(last - n + 1, 1, n, COLS.Logs.length).getValues().map(r => rowObj_(COLS.Logs, r)).reverse();
}

function installTrigger_(hour) {
    ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'dailyCheck') ScriptApp.deleteTrigger(t); });
    ScriptApp.newTrigger('dailyCheck').timeBased().everyDays(1).atHour(hour).inTimezone(APP.tz).create();
}

function hasTrigger_() {
    try { return ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'dailyCheck'); } catch (e) { return false; }
}
