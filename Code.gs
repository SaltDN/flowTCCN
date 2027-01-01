/**
 * FlowRecord: API đồng bộ giữa app Tài chính cá nhân và Google Sheets "FlowRecord_DB".
 *
 * TRIỂN KHAI (làm một lần):
 *  1. Tạo một Google Sheets trống, đặt tên FlowRecord_DB. Mở file đó > Tiện ích mở rộng > Apps Script. Xóa mã có sẵn, dán toàn bộ file này vào.
 *  2. Đổi SYNC_KEY bên dưới thành mã của bạn (ít nhất 6 ký tự), rồi bấm Lưu.
 *  3. Chọn hàm khoiTaoDatabase > Chạy > cấp quyền. Hàm chạy lại nhiều lần cũng không mất dữ liệu.
 *  4. Triển khai > Tùy chọn triển khai mới > Ứng dụng web.
 *     Thực thi dưới dạng: Tôi. Người có quyền truy cập: Bất kỳ ai (Anyone).
 *  5. Sao chép URL kết thúc bằng /exec, dán vào màn hình đăng nhập của app cùng với SYNC_KEY.
 *
 * Khi sửa mã hoặc đổi SYNC_KEY: Triển khai > Quản lý các tùy chọn triển khai > Chỉnh sửa >
 * Phiên bản mới > Triển khai. Làm cách này thì URL giữ nguyên. Nhớ chép lại SYNC_KEY cũ trước khi dán mã mới.
 */

const SYNC_KEY = 'DOI_MA_NAY';

// Để trống nếu mở Apps Script từ chính file FlowRecord_DB (cách khuyên dùng).
// Chỉ điền ID của Google Sheets nếu bạn tạo dự án Apps Script độc lập.
const SPREADSHEET_ID = '';

const DB_NAME = 'FlowRecord_DB';
const PHIEN_BAN = 2; // app đọc số này để biết Code.gs đã hỗ trợ "Chia quỹ" và chuyển giữa hai quỹ
const LOAI = ['Thu', 'Chi', 'Chia quỹ'];
const TINH_CHAT = ['Thu nhập', 'Chi phí', 'Phân bổ thu nhập', 'Gom tích lũy', 'Chuyển giữa quỹ', 'Trả nợ gốc thực tế'];
const MUI_TEN = ' → '; // khoản chuyển giữa hai quỹ ghi "Quỹ A → Quỹ B" ở cột Quỹ / Hạng mục

// Thứ tự trường khớp thứ tự cột. t: text, d: ngày, n: số
const SCHEMA = {
  Transactions: {
    headers: ['ID', 'Ngày', 'Loại', 'Quỹ / Hạng mục', 'Tính chất dòng tiền', 'Số tiền', 'Ghi chú'],
    fields: [['id', 't'], ['ngay', 'd'], ['loai', 't'], ['quy', 't'], ['tinhChat', 't'], ['soTien', 'n'], ['ghiChu', 't']]
  },
  Funds: {
    headers: ['ID', 'Tên quỹ', 'Hạn mức tháng', 'Số tiền ứng sẵn đầu kỳ', 'Màu nhãn'],
    fields: [['id', 't'], ['ten', 't'], ['hanMuc', 'n'], ['ungSan', 'n'], ['mau', 't']]
  },
  Debts: {
    headers: ['ID', 'Tên khoản nợ', 'Dư nợ ban đầu', 'Lãi suất (%/năm)', 'Phí phạt trả trước (%)'],
    fields: [['id', 't'], ['ten', 't'], ['duNo', 'n'], ['laiSuat', 'n'], ['phiPhat', 'n']]
  },
  Settings: {
    headers: ['Key', 'Value'],
    fields: [['key', 't'], ['value', 't']]
  }
};

const CAI_DAT_MAC_DINH = [
  ['don_vi_tien_te', 'VNĐ'],
  ['ngay_bat_dau_chu_ky', 1],
  ['muc_tieu_tich_luy', 0]
];

/* ===================== Web App ===================== */

/** GET ...exec?key=SYNC_KEY : trả về toàn bộ 4 sheet. */
function doGet(e) {
  return traLoi_(function () {
    kiemTraKhoa_(e && e.parameter && e.parameter.key);
    return voiKhoa_(function () { return { data: docTatCa_() }; });
  });
}

/**
 * POST JSON: { key, action, data }.
 * App gửi Content-Type text/plain nên trình duyệt không gửi OPTIONS (Apps Script không trả lời được OPTIONS).
 * Ngoài các action đơn lẻ, app dùng "sync" với { ops: [{ opId, action, data }] } để gửi nhiều thay đổi
 * và nhận lại dữ liệu mới nhất trong một lần gọi.
 */
function doPost(e) {
  return traLoi_(function () {
    let req;
    try {
      req = JSON.parse(e.postData.contents);
    } catch (err) {
      throw new Error('Nội dung gửi lên không phải JSON hợp lệ.');
    }
    kiemTraKhoa_(req.key);
    return voiKhoa_(function () {
      if (req.action === 'get_all') return { data: docTatCa_() };
      if (req.action === 'sync') {
        const results = (req.ops || []).map(function (op) {
          try {
            thucHien_(op.action, op.data || {});
            return { opId: op.opId, ok: true };
          } catch (err) {
            if (!err.duLieuSai) throw err; // lỗi hệ thống: app giữ hàng chờ và gửi lại
            return { opId: op.opId, ok: false, error: err.message };
          }
        });
        SpreadsheetApp.flush();
        return { results: results, data: docTatCa_() };
      }
      thucHien_(req.action, req.data || {});
      SpreadsheetApp.flush();
      return { data: docTatCa_() };
    });
  });
}

function thucHien_(action, d) {
  switch (action) {
    case 'add_tx':
    case 'update_tx':
      // Cùng ID thì ghi đè, nên gửi lại khi mạng chập chờn không tạo dòng trùng.
      return ghiDong_('Transactions', chuanHoaGiaoDich_(d));
    case 'delete_tx':
      return xoaDong_('Transactions', d.id);
    case 'save_fund':
      batBuoc_(d.ten, 'Thiếu tên quỹ.');
      return luuVaDoiTen_('Funds', {
        id: d.id, ten: String(d.ten).trim(), hanMuc: soKhongAm_(d.hanMuc), ungSan: soKhongAm_(d.ungSan),
        mau: /^#[0-9a-f]{6}$/i.test(d.mau) ? d.mau : '#64748B'
      });
    case 'delete_fund':
      return xoaDong_('Funds', d.id);
    case 'save_debt':
      batBuoc_(d.ten, 'Thiếu tên khoản nợ.');
      return luuVaDoiTen_('Debts', {
        id: d.id, ten: String(d.ten).trim(), duNo: soKhongAm_(d.duNo),
        laiSuat: soKhongAm_(d.laiSuat), phiPhat: soKhongAm_(d.phiPhat)
      });
    case 'delete_debt':
      return xoaDong_('Debts', d.id);
    case 'save_setting':
      batBuoc_(d.key, 'Thiếu tên cài đặt.');
      return ghiDong_('Settings', { key: String(d.key), value: d.value });
    default:
      throw loiDuLieu_('Action không hợp lệ: ' + action);
  }
}

/* ===================== Khởi tạo ===================== */

/** Tạo đủ 4 sheet, tiêu đề và định dạng. Không xóa dữ liệu đang có. */
function khoiTaoDatabase() {
  let ss = moFile_();
  if (!ss) {
    ss = SpreadsheetApp.create(DB_NAME);
    PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  }
  ss.setSpreadsheetLocale('vi_VN'); // để ngày gõ tay được hiểu là dd/mm/yyyy

  Object.keys(SCHEMA).forEach(function (name) {
    const headers = SCHEMA[name].headers;
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, headers.length).setValues([headers])
      .setFontWeight('bold').setFontColor('#FFFFFF').setBackground('#1E293B');
    sh.setFrozenRows(1);
  });

  const tx = ss.getSheetByName('Transactions');
  tx.getRange('B2:B').setNumberFormat('dd/mm/yyyy');
  tx.getRange('F2:F').setNumberFormat('#,##0');
  datDanhSachChon_(tx);
  ss.getSheetByName('Funds').getRange('C2:D').setNumberFormat('#,##0');
  ss.getSheetByName('Debts').getRange('C2:C').setNumberFormat('#,##0');

  const daCo = docSheet_(ss, 'Settings').map(function (r) { return r.key; });
  CAI_DAT_MAC_DINH.forEach(function (r) {
    if (daCo.indexOf(r[0]) < 0) ss.getSheetByName('Settings').appendRow(r);
  });
  ['Sheet1', 'Trang tính1', 'Trang tính 1'].forEach(function (n) {
    const sh = ss.getSheetByName(n);
    if (sh && sh.getLastRow() === 0) ss.deleteSheet(sh);
  });
  console.log('Đã sẵn sàng: ' + ss.getUrl());
}

function datDanhSachChon_(tx) {
  const goiY = function (ds) {
    return SpreadsheetApp.newDataValidation().requireValueInList(ds, true).setAllowInvalid(true).build();
  };
  tx.getRange('C2:C').setDataValidation(goiY(LOAI));
  tx.getRange('E2:E').setDataValidation(goiY(TINH_CHAT));
}

/** Tên cũ "Chuyển quỹ" + "Thu nhập" đổi thành "Chia quỹ" + "Phân bổ thu nhập". Nhận và trả về [loại, tính chất]. */
function tenMoi_(loai, tinhChat) {
  if (loai === 'Chuyển quỹ') loai = 'Chia quỹ';
  if (loai === 'Chia quỹ' && tinhChat === 'Thu nhập') tinhChat = 'Phân bổ thu nhập';
  return [loai, tinhChat];
}

/** Tự chạy một lần sau khi cập nhật mã: đổi tên trong các dòng cũ và danh sách chọn. Không đụng cột khác. */
function nangCap_() {
  const props = PropertiesService.getScriptProperties();
  if (Number(props.getProperty('PHIEN_BAN')) >= PHIEN_BAN) return;
  const tx = laySheet_('Transactions');
  const last = tx.getLastRow();
  if (last > 1) tx.getRange(2, 3, last - 1, 3).getValues().forEach(function (r, i) {
    const m = tenMoi_(docChu_(r[0]), docChu_(r[2]));
    if (m[0] !== docChu_(r[0])) tx.getRange(i + 2, 3).setValue(m[0]);
    if (m[1] !== docChu_(r[2])) tx.getRange(i + 2, 5).setValue(m[1]);
  });
  datDanhSachChon_(tx);
  props.setProperty('PHIEN_BAN', String(PHIEN_BAN));
}

/* ===================== Đọc / ghi Sheets ===================== */

function moFile_() {
  const id = SPREADSHEET_ID || PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function laySheet_(name) {
  const ss = moFile_();
  const sh = ss && ss.getSheetByName(name);
  if (!sh) throw new Error('Chưa có sheet ' + name + '. Hãy chạy hàm khoiTaoDatabase() trong Apps Script.');
  return sh;
}

function docTatCa_() {
  nangCap_();
  const ss = moFile_();
  const settings = {};
  docSheet_(ss, 'Settings').forEach(function (r) { settings[r.key] = r.value; });
  return {
    transactions: docSheet_(ss, 'Transactions'),
    funds: docSheet_(ss, 'Funds'),
    debts: docSheet_(ss, 'Debts'),
    settings: settings
  };
}

function docSheet_(ss, name) {
  const sh = ss.getSheetByName(name);
  const last = sh ? sh.getLastRow() : 0;
  if (last < 2) return [];
  const fields = SCHEMA[name].fields;
  const tz = ss.getSpreadsheetTimeZone();
  const out = [];
  sh.getRange(2, 1, last - 1, fields.length).getValues().forEach(function (row, i) {
    const trong = row.slice(1).every(function (v) { return v === ''; });
    if (trong) return;
    if (fields[0][0] === 'id' && row[0] === '') {
      // Dòng gõ tay trong Google Sheets chưa có ID: cấp ID để app sửa/xóa được.
      row[0] = Utilities.getUuid();
      sh.getRange(i + 2, 1).setValue(row[0]);
    }
    const o = {};
    fields.forEach(function (f, c) {
      o[f[0]] = f[1] === 'n' ? docSo_(row[c]) : f[1] === 'd' ? docNgay_(row[c], tz) : docChu_(row[c]);
    });
    if (name === 'Transactions') {
      const m = tenMoi_(o.loai, o.tinhChat);
      o.loai = m[0];
      o.tinhChat = m[1];
    }
    out.push(o);
  });
  return out;
}

function ghiDong_(name, obj) {
  const fields = SCHEMA[name].fields;
  const khoa = obj[fields[0][0]];
  batBuoc_(khoa, 'Thiếu ID.');
  const sh = laySheet_(name);
  const row = timDong_(sh, khoa) || sh.getLastRow() + 1;
  if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
  const values = fields.map(function (f) {
    const v = obj[f[0]];
    if (f[1] === 'n' || typeof v === 'number') return Number(v) || 0;
    if (f[1] === 'd') return v.split('/').reverse().join('-'); // yyyy-mm-dd được hiểu đúng ở mọi ngôn ngữ
    return ghiChu_(v);
  });
  sh.getRange(row, 1, 1, values.length).setValues([values]);
  if (name === 'Transactions') sh.getRange(row, 2).setNumberFormat('dd/mm/yyyy');
}

function xoaDong_(name, id) {
  batBuoc_(id, 'Thiếu ID.');
  const sh = laySheet_(name);
  const row = timDong_(sh, id);
  if (!row) return; // đã bị xóa từ thiết bị khác
  // Sheets không cho xóa dòng cuối cùng không bị cố định
  if (sh.getMaxRows() - sh.getFrozenRows() <= 1) sh.getRange(row, 1, 1, sh.getLastColumn()).clearContent();
  else sh.deleteRow(row);
}

function timDong_(sh, id) {
  const last = sh.getLastRow();
  if (last < 2) return 0;
  const ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < ids.length; i++) if (docChu_(ids[i][0]) === String(id)) return i + 2;
  return 0;
}

/** Lưu quỹ hoặc khoản nợ. Nếu đổi tên thì đổi luôn trong các giao dịch cũ. */
function luuVaDoiTen_(name, obj) {
  const sh = laySheet_(name);
  const row = timDong_(sh, obj.id);
  const tenCu = row ? docChu_(sh.getRange(row, 2).getValue()) : '';
  ghiDong_(name, obj);
  if (!tenCu || tenCu === obj.ten) return;
  const tx = laySheet_('Transactions');
  const last = tx.getLastRow();
  if (last < 2) return;
  tx.getRange(2, 4, last - 1, 2).getValues().forEach(function (r, i) {
    const laTraNo = docChu_(r[1]) === 'Trả nợ gốc thực tế';
    if (laTraNo !== (name === 'Debts')) return;
    const cu = docChu_(r[0]);
    const moi = docChu_(r[1]) === 'Chuyển giữa quỹ'
      ? cu.split(MUI_TEN).map(function (x) { return x === tenCu ? obj.ten : x; }).join(MUI_TEN)
      : cu === tenCu ? obj.ten : cu;
    if (moi !== cu) tx.getRange(i + 2, 4).setValue(ghiChu_(moi));
  });
}

/* ===================== Kiểm tra dữ liệu ===================== */

function chuanHoaGiaoDich_(d) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(d.ngay || '');
  const dt = m && new Date(+m[3], m[2] - 1, +m[1]);
  if (!dt || dt.getDate() !== +m[1] || dt.getMonth() !== m[2] - 1) throw loiDuLieu_('Ngày phải có dạng dd/mm/yyyy.');
  const ten = tenMoi_(d.loai, d.tinhChat);
  if (LOAI.indexOf(ten[0]) < 0) throw loiDuLieu_('Loại giao dịch không hợp lệ.');
  if (TINH_CHAT.indexOf(ten[1]) < 0) throw loiDuLieu_('Tính chất dòng tiền không hợp lệ.');
  const soTien = Number(d.soTien);
  if (!(soTien > 0) || !isFinite(soTien)) throw loiDuLieu_('Số tiền phải lớn hơn 0.');
  return {
    id: d.id, ngay: d.ngay, loai: ten[0], quy: String(d.quy || ''),
    tinhChat: ten[1], soTien: soTien, ghiChu: String(d.ghiChu || '').slice(0, 1000)
  };
}

function docSo_(v) {
  if (typeof v === 'number') return v;
  let s = String(v).replace(/[^\d.,-]/g, '');
  // Nhóm 3 chữ số là dấu ngăn cách hàng nghìn, còn lại là dấu thập phân
  s = /^-?\d{1,3}([.,]\d{3})+$/.test(s) ? s.replace(/[.,]/g, '') : s.replace(',', '.');
  return Number(s) || 0;
}

function docNgay_(v, tz) {
  if (v instanceof Date) return Utilities.formatDate(v, tz, 'dd/MM/yyyy');
  const m = /^\s*'?(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})/.exec(String(v));
  return m ? ('0' + m[1]).slice(-2) + '/' + ('0' + m[2]).slice(-2) + '/' + m[3] : '';
}

function docChu_(v) { return String(v).replace(/^'/, ''); }

// Dấu ' giúp Sheets giữ nguyên chữ, không biến "=..." thành công thức hay "01/02" thành ngày.
function ghiChu_(v) { return v === '' || v == null ? '' : "'" + v; }

function soKhongAm_(v) {
  const n = Number(v || 0);
  if (!(n >= 0) || !isFinite(n)) throw loiDuLieu_('Giá trị số không hợp lệ.');
  return n;
}

function batBuoc_(v, msg) { if (v == null || String(v).trim() === '') throw loiDuLieu_(msg); }

function loiDuLieu_(msg) { const e = new Error(msg); e.duLieuSai = true; return e; }

/* ===================== Bảo vệ và trả lời ===================== */

/** Sai mã quá 10 lần thì khóa tạm 10 phút, để không thể dò mã ngắn. */
function kiemTraKhoa_(key) {
  if (SYNC_KEY === 'DOI_MA' + '_NAY' || SYNC_KEY.length < 6) {
    throw new Error('Hãy đặt SYNC_KEY riêng (ít nhất 6 ký tự) trong Code.gs rồi triển khai phiên bản mới.');
  }
  const cache = CacheService.getScriptCache();
  const sai = Number(cache.get('sai_ma') || 0);
  if (sai >= 10) throw new Error('Nhập sai mã quá nhiều lần. Hãy thử lại sau 10 phút.');
  if (String(key || '') !== SYNC_KEY) {
    cache.put('sai_ma', String(sai + 1), 600);
    throw new Error('SYNC_KEY không đúng.');
  }
}

/** Hai thiết bị ghi cùng lúc thì lần lượt từng thiết bị. */
function voiKhoa_(fn) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw new Error('Google Sheets đang bận. Hãy thử lại sau ít giây.');
  try { return fn(); } finally { lock.releaseLock(); }
}

function traLoi_(fn) {
  let out;
  try {
    out = Object.assign({ ok: true, phienBan: PHIEN_BAN }, fn());
  } catch (err) {
    out = { ok: false, error: err.message };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
