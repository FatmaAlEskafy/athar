// @ts-nocheck
// Generated from the Athar design file MobileReport.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';

const RP_IDS = {"m_name": "mm-name", "m_age": "mm-age", "m_gender": "mm-gender", "m_gov": "mm-gov", "m_since": "mm-since", "m_place": "mm-place", "f_age": "mf-age", "f_gender": "mf-gender", "f_gov": "mf-gov", "f_date": "mf-date", "f_place": "mf-place", "marks": "mmarks", "phone": "mrphone"};
const RP_PHOTO = 'mphoto', RP_CONFIRM = 'mrp-confirm', RP_DONE = 'mrp-done-h';
const RP_ORDER = { missing: ['m_name', 'm_age', 'm_gender', 'm_gov', 'm_since', 'm_place', 'marks', 'photo', 'phone', 'confirm'], found: ['f_age', 'f_gender', 'f_gov', 'f_date', 'f_place', 'marks', 'photo', 'phone', 'confirm'] };
const rpDigits = (s) => String(s || '').replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
const rpToday = () => { const d = new Date(); const p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };

@Component({
  selector: 'dc-mobile-report',
  templateUrl: './mobile-report.html',
  styleUrl: './mobile-report.css'
})
export class DcMobileReport extends DcBase {
val(k) { const el = document.getElementById(RP_IDS[k]); return el ? String(el.value || '').trim() : ''; }
check() {
const s = this.state || {};
const type = s.type || 'missing';
const e = {};
const today = rpToday();
const age = (k, label) => {
const v = rpDigits(this.val(k));
if (!v) e[k] = label;
else if (!/^\d{1,2}$/.test(v) || Number(v) > 17) e[k] = 'اكتب عمرًا بين 0 و17 سنة.';
};
const date = (k, label) => { const v = this.val(k); if (!v) e[k] = label; else if (v > today) e[k] = 'لا يمكن أن يكون التاريخ في المستقبل.'; };
if (type === 'missing') {
if (!this.val('m_name')) e.m_name = 'اكتب اسم الطفل.';
age('m_age', 'اكتب العمر التقريبي للطفل.');
if (!this.val('m_gender')) e.m_gender = 'اختر النوع.';
if (!this.val('m_gov')) e.m_gov = 'اختر المحافظة.';
date('m_since', 'اختر التاريخ الذي فُقد فيه الطفل.');
if (!this.val('m_place')) e.m_place = 'اكتب آخر مكان شوهد فيه الطفل.';
} else {
age('f_age', 'اكتب العمر التقريبي للطفل.');
if (!this.val('f_gender')) e.f_gender = 'اختر النوع.';
if (!this.val('f_gov')) e.f_gov = 'اختر المحافظة.';
date('f_date', 'اختر تاريخ العثور على الطفل.');
if (!this.val('f_place')) e.f_place = 'اكتب المكان الذي وُجد فيه الطفل.';
}
let ph = rpDigits(this.val('phone')).replace(/[\s()-]/g, '');
if (ph.indexOf('+20') === 0) ph = '0' + ph.slice(3); else if (ph.indexOf('0020') === 0) ph = '0' + ph.slice(4);
if (!/^01[0125][0-9]{8}$/.test(ph)) e.phone = 'اكتب رقم موبايل مصري صحيحًا من 11 رقمًا، مثل 01012345678.';
if (s.photoErr) e.photo = s.photoErr;
const cb = document.getElementById(RP_CONFIRM);
if (!cb || !cb.checked) e.confirm = 'أكّد أن المعلومات التي قدمتها صحيحة.';
return { e, type };
}
submit() {
const { e, type } = this.check();
const first = RP_ORDER[type].find((k) => e[k]);
if (first) {
this.setState({ errors: e, tried: true });
const id = first === 'confirm' ? RP_CONFIRM : first === 'photo' ? RP_PHOTO : RP_IDS[first];
setTimeout(() => { const el = document.getElementById(id); if (el && el.focus) { el.focus(); if (el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } }, 0);
return;
}
if (this.state.sending) return;
const send = this.props.submitReport;
if (!send) {
const no = 'ATH-26-' + String(1100 + Math.floor(Math.random() * 8900));
this.save(no, type);
this.setState({ sent: true, sentType: type, reportNo: no, errors: {}, tried: false, photoName: '', photoErr: '' });
setTimeout(() => { const h = document.getElementById(RP_DONE); if (h) { if (h.scrollIntoView) h.scrollIntoView({ block: 'center' }); if (h.focus) h.focus(); } }, 0);
return;
}
this.setState({ sending: true, serverErr: '' });
send(this.buildForm(type)).then((no) => {
this.save(no, type);
this._photos = [];
const picker = document.getElementById(RP_PHOTO); if (picker) picker.value = '';
this.setState({ sending: false, sent: true, sentType: type, reportNo: no, errors: {}, tried: false, photoName: '', photoErr: '' });
setTimeout(() => { const h = document.getElementById(RP_DONE); if (h) { if (h.scrollIntoView) h.scrollIntoView({ block: 'center' }); if (h.focus) h.focus(); } }, 0);
}, (msg) => {
this.setState({ sending: false, tried: true, serverErr: msg || 'تعذّر إرسال البلاغ. تحقق من اتصالك وحاول مرة أخرى.' });
});
}
buildForm(type) {
const m = type === 'missing';
const fd = new FormData();
const place = this.val(m ? 'm_place' : 'f_place');
let ph = rpDigits(this.val('phone')).replace(/[\s()-]/g, '');
if (ph.indexOf('+20') === 0) ph = '0' + ph.slice(3); else if (ph.indexOf('0020') === 0) ph = '0' + ph.slice(4);
fd.append('Type', m ? 'Missing' : 'Found');
fd.append('ChildName', m ? this.val('m_name') : 'طفل لم يُعرف اسمه');
fd.append('Age', rpDigits(this.val(m ? 'm_age' : 'f_age')));
fd.append('Gender', this.val(m ? 'm_gender' : 'f_gender') === 'female' ? 'Female' : 'Male');
fd.append('Governorate', this.val(m ? 'm_gov' : 'f_gov'));
fd.append('Area', place.slice(0, 120));
fd.append('IncidentDate', this.val(m ? 'm_since' : 'f_date'));
// The optional fields the design's first pass dropped. Only the visible layout holds a value,
// because both layouts stay in the DOM and the hidden one is empty.
const picked = (ids) => { for (const id of ids) { const el = document.getElementById(id); if (el && el.getClientRects().length) return String(el.value || '').trim(); } return ''; };
const time = picked(['rp-time', 'mrp-time']);
if (time) fd.append('IncidentTime', time);
const birth = rpDigits(picked(['rp-birth', 'mrp-birth']));
if (birth) fd.append('BirthYear', birth);
const detail = picked(['rp-desc', 'mrp-desc']);
fd.append('Description', (detail || (place.length > 120 ? place : '')).slice(0, 2000));
const relation = picked(['rp-rel', 'mrp-rel']);
if (relation) fd.append('ReporterRelation', relation.slice(0, 60));
const marks = this.val('marks');
if (marks) fd.append('Clothing', marks.slice(0, 500));
fd.append('ReporterName', this.props.reporterName || 'مقدّم البلاغ');
fd.append('ReporterPhone', ph);
this._lastPhone = ph;
for (const photo of (this._photos || [])) fd.append('Photos', photo);
return fd;
}
save(no, type) {
const missing = type === 'missing';
const n = Number(rpDigits(this.val(missing ? 'm_age' : 'f_age')));
let age = n === 0 ? 'أقل من سنة' : n === 1 ? 'سنة واحدة' : n === 2 ? 'سنتان' : n <= 10 ? n + ' سنوات' : n + ' سنة';
if (!missing) age += ' تقريبًا';
const M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const d = new Date();
const day = d.getDate() + ' ' + M[d.getMonth()] + ' ' + d.getFullYear();
const rec = { id: 'n' + no, kind: type, no, phone: this._lastPhone || '', name: missing ? this.val('m_name') : 'طفل لم يُعرف اسمه', gov: this.val(missing ? 'm_gov' : 'f_gov'), age, sent: day, upd: day, status: 'review', path: ['review'], img: '' };
try {
let list = JSON.parse(window.localStorage.getItem('athar-my-new-reports') || '[]');
if (!Array.isArray(list)) list = [];
list.unshift(rec);
window.localStorage.setItem('athar-my-new-reports', JSON.stringify(list.slice(0, 20)));
} catch (err) {}
}
pickPhoto(ev) {
const input = ev && ev.target ? ev.target : null;
const picked = input && input.files ? Array.from(input.files) : [];
if (!picked.length) return;
const errors = Object.assign({}, (this.state || {}).errors || {});
const fail = (msg) => { this._photos = []; errors.photo = msg; this.setState({ photoName: '', photoErr: msg, errors }); };
if (picked.some((f) => !/^image\/(jpeg|png|webp)$/.test(f.type || ''))) { fail('اختر صورًا بصيغة JPG أو PNG أو WebP.'); return; }
const chosen = picked.slice(0, 3);
const ready = this.props.preparePhotos ? this.props.preparePhotos(chosen) : Promise.resolve(chosen);
ready.then((files) => {
const big = files.find((f) => f.size > 5 * 1024 * 1024);
if (big) { fail('الصورة ' + big.name + ' أكبر من 5MB، اختر صورة أصغر.'); return; }
this._photos = files;
delete errors.photo;
this.setState({ photoName: files.map((f) => f.name).join(', '), photoErr: '', errors });
});
}
renderVals() {
const s = this.state || {};
const type = s.type || 'missing';
const isMissing = type === 'missing';
const isFound = type === 'found';
const e = s.errors || {};
const inv = {}, err = {};
for (const k of Object.keys(RP_IDS).concat(['photo', 'confirm'])) { inv[k] = e[k] ? 'true' : 'false'; err[k] = e[k] || ''; }
const sent = !!s.sent;
return {
isMissing, isFound, inv, err,
missingBorder: isMissing ? '#0b1f3a' : '#d3d9e1',
missingBg: isMissing ? '#e6eef6' : '#ffffff',
foundBorder: isFound ? '#0b1f3a' : '#d3d9e1',
foundBg: isFound ? '#e6eef6' : '#ffffff',
today: rpToday(),
hasErrors: !!s.tried && (Object.keys(e).length > 0 || !!s.serverErr),
summaryText: s.serverErr || 'راجع الحقول المعلّمة باللون الأحمر، ثم أرسل البلاغ مرة أخرى.',
sending: !!s.sending,
hasPhoto: !!s.photoName, photoName: s.photoName || '', photoBad: !!e.photo,
confirmBad: !!e.confirm,
sent, notSent: !sent, reportNo: s.reportNo || '', rootMin: sent ? '0px' : '3390px',
doneMissing: s.sentType !== 'found', doneFound: s.sentType === 'found',
pickMissing: () => this.setState({ type: 'missing', errors: {}, tried: false }),
pickFound: () => this.setState({ type: 'found', errors: {}, tried: false }),
pickPhoto: (ev) => this.pickPhoto(ev),
submit: () => this.submit(),
again: () => { this.setState({ sent: false, type: 'missing', reportNo: '' }); setTimeout(() => { const h = document.getElementById('rp-type-h'); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'start' }); }, 0); }
};
}
}
