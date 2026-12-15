/**
 * Sổ sticker và quay thưởng: API đọc/ghi cho trang web.
 * Dán vào file Google Sheets "Danh sách lớp" (Tiện ích mở rộng → Apps Script).
 * Mã PIN đặt ở Cài đặt dự án → Thuộc tính tập lệnh, tên thuộc tính: PIN.
 * Nhiều giáo viên cùng dùng thì mỗi người một PIN, ngăn bằng dấu phẩy: 6789,2468
 * Trang web chỉ nhận tên học sinh, số sticker và lượt quay.
 *
 * GIÁO VIÊN KHÁC DÙNG CHO SHEETS CỦA MÌNH: chỉ cần sửa TITLE và CLASSES bên dưới.
 *   id: mã ngắn, không dấu, không trùng;  name: tên lớp hiện trên trang;  tab: tên tab trong Sheets (gõ đúng từng chữ)
 *   nameCol / stickerCol: cột họ tên / cột số sticker (mặc định D và E)
 *   from: dòng có học sinh đầu tiên (mặc định 3)
 */
const TITLE = 'Sổ sticker & quay thưởng';
const CLASSES = [
  { id: 'lop2',  name: 'Lớp 2',   tab: 'L2 - 2019' },
  { id: 'lop3',  name: 'Lớp 3',   tab: 'L3 - 2018' },
  { id: 'lop45', name: 'Lớp 4+5', tab: 'L5 - 16 17' },
];
const PER = 10;
const SPIN_TAB = 'Lượt quay';
const HIDE_TAB = 'Ẩn';
const SPIN_HEAD = ['Lớp', 'Học sinh', 'Mã', 'Lượt', 'Ngày quay', 'Phần thưởng', 'Ghi lúc'];
const HIDE_HEAD = ['Lớp', 'Mã', 'Học sinh'];

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function norm_(s) { return String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(); }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cls_(key) { return CLASSES.find(c => c.id === key || c.name === key); }

function tab_(name, head) {
  let sh = ss_().getSheetByName(name);
  if (!sh) {
    sh = ss_().insertSheet(name);
    sh.appendRow(head);
    sh.setFrozenRows(1);
    if (name === SPIN_TAB) sh.getRange('E:G').setNumberFormat('@');
  }
  return sh;
}

function students_(c) {
  const sh = ss_().getSheetByName(c.tab);
  if (!sh) return [];
  const seen = {}, rows = [], from = c.from || 3;
  const col = l => sh.getRange(from, sh.getRange((l || 'A') + '1').getColumn(), 300, 1).getDisplayValues();
  const names = col(c.nameCol || 'D'), nums = col(c.stickerCol || 'E');
  names.forEach((v, i) => {
    const name = String(v[0]).trim();
    if (!name) return;
    const k = norm_(name);
    seen[k] = (seen[k] || 0) + 1;
    const n = parseInt(String(nums[i][0]).replace(/[^\d-]/g, ''), 10);
    rows.push({ key: k + '#' + seen[k], name: name, n: isNaN(n) ? 0 : Math.max(0, n) });
  });
  return rows;
}

function date_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, ss_().getSpreadsheetTimeZone(), 'yyyy-MM-dd');
  const s = String(v || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '';
}

function spins_() {
  const sh = tab_(SPIN_TAB, SPIN_HEAD), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 7).getValues().map((v, i) => {
    const c = cls_(String(v[0]).trim());
    return { row: i + 2, cls: c ? c.id : '', key: norm_(v[2]).replace(/\s*#\s*/, '#'), n: Number(v[3]),
             date: date_(v[4]), prize: String(v[5] || ''), at: v[6] instanceof Date ? v[6].toISOString() : String(v[6] || '') };
  }).filter(s => s.cls && s.key && s.n > 0);
}

function hidden_() {
  const sh = tab_(HIDE_TAB, HIDE_HEAD), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, 2).getValues()
    .map(v => { const c = cls_(String(v[0]).trim()); return { cls: c ? c.id : '', key: norm_(v[1]) }; })
    .filter(h => h.cls && h.key);
}

function doGet() {
  try {
    const hid = hidden_();
    return out_({
      ok: true,
      title: TITLE,
      classes: CLASSES.map(c => ({ id: c.id, name: c.name, students: students_(c),
        hidden: hid.filter(h => h.cls === c.id).map(h => h.key) })),
      spins: spins_().map(s => ({ cls: s.cls, key: s.key, n: s.n, date: s.date, prize: s.prize, at: s.at })),
      at: new Date().toISOString(),
    });
  } catch (e) {
    return out_({ ok: false, error: 'Lỗi đọc dữ liệu: ' + e.message });
  }
}

function checkPin_(pin) {
  const cache = CacheService.getScriptCache();
  const fails = Number(cache.get('fails') || 0);
  if (fails >= 5) throw new Error('Nhập sai PIN quá 5 lần. Thử lại sau 10 phút.');
  const real = String(PropertiesService.getScriptProperties().getProperty('PIN') || '')
    .split(',').map(x => x.trim()).filter(Boolean);
  if (!real.length) throw new Error('Chưa đặt mã PIN trong Apps Script (Cài đặt dự án → Thuộc tính tập lệnh → PIN).');
  if (!real.includes(String(pin || '').trim())) {
    cache.put('fails', String(fails + 1), 600);
    throw new Error('Sai mã PIN.');
  }
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (_) { return out_({ ok: false, error: 'Yêu cầu không hợp lệ.' }); }
  const lock = LockService.getScriptLock();
  try {
    checkPin_(body.pin);
    if (body.action === 'checkpin') return out_({ ok: true });
    lock.waitLock(20000);
    const c = cls_(body.cls);
    if (!c) throw new Error('Không tìm thấy lớp.');
    const key = norm_(body.key);
    const st = students_(c).find(s => s.key === key);
    const mine = spins_().filter(s => s.cls === c.id && s.key === key).sort((a, b) => a.n - b.n);

    if (body.action === 'spin') {
      if (!st) throw new Error('Không thấy học sinh này trên Sheets.');
      const n = Number(body.n);
      if (n !== mine.length + 1) throw new Error('Lượt này đã được đánh dấu rồi. Tải lại trang để xem số mới.');
      if (n > Math.floor(st.n / PER)) throw new Error('Em chưa đủ sticker cho lượt ' + n + '.');
      const d = String(body.date || '');
      tab_(SPIN_TAB, SPIN_HEAD).appendRow([c.name, st.name, key, n, /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : 'trước đây',
        String(body.prize || '').slice(0, 200), new Date().toISOString()]);
      return out_({ ok: true });
    }
    if (body.action === 'edit') {
      const x = mine.find(m => m.n === Number(body.n));
      if (!x) throw new Error('Không tìm thấy lượt này. Tải lại trang.');
      const d = String(body.date || '');
      tab_(SPIN_TAB, SPIN_HEAD).getRange(x.row, 5, 1, 2)
        .setValues([[/^\d{4}-\d{2}-\d{2}$/.test(d) ? d : 'trước đây', String(body.prize || '').slice(0, 200)]]);
      return out_({ ok: true });
    }
    if (body.action === 'unspin') {
      const last = mine[mine.length - 1];
      if (!last || last.n !== Number(body.n)) throw new Error('Chỉ bỏ đánh dấu được lượt gần nhất của em này.');
      tab_(SPIN_TAB, SPIN_HEAD).deleteRow(last.row);
      return out_({ ok: true });
    }
    if (body.action === 'hide') {
      tab_(HIDE_TAB, HIDE_HEAD).appendRow([c.name, key, st ? st.name : '']);
      return out_({ ok: true });
    }
    if (body.action === 'unhide') {
      const sh = tab_(HIDE_TAB, HIDE_HEAD), last = sh.getLastRow();
      if (last >= 2) {
        const v = sh.getRange(2, 1, last - 1, 2).getValues();
        for (let i = v.length - 1; i >= 0; i--) {
          const hc = cls_(String(v[i][0]).trim());
          if (hc && hc.id === c.id && norm_(v[i][1]) === key) sh.deleteRow(i + 2);
        }
      }
      return out_({ ok: true });
    }
    throw new Error('Thao tác không hợp lệ.');
  } catch (err) {
    return out_({ ok: false, error: err.message });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}
