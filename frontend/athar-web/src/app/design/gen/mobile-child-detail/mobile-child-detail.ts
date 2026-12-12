// @ts-nocheck
// Generated from the Athar design file MobileChildDetail.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-mobile-child-detail',
  templateUrl: './mobile-child-detail.html',
  styleUrl: './mobile-child-detail.css'
})
export class DcMobileChildDetail extends DcBase {
submit() {
if (this.state && this.state.sending) return;
const val = (id) => { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
const msg = val('mmsg');
const phone = val('mphone').replace(/[\s-]/g, '');
const errors = {};
if (!msg) errors.msg = 'اكتب المعلومة التي لديك.';
else if (msg.length < 10) errors.msg = 'اكتب تفاصيل أكثر، 10 أحرف على الأقل.';
if (!phone) errors.phone = 'اكتب رقم هاتف للتواصل، تحتاجه الجهة المختصة للتحقق من المعلومة.';
else if (!/^01[0125][0-9]{8}$/.test(phone)) errors.phone = 'اكتب رقم موبايل مصري صحيح من 11 رقمًا يبدأ بـ 01.';
const ok = Object.keys(errors).length === 0;
this.setState({ errors, sent: false, serverErr: '' });
if (!ok) {
const first = ['msg', 'phone'].find((k) => errors[k]);
const el = document.getElementById(first === 'msg' ? 'mmsg' : 'mphone');
if (el) el.focus();
return;
}
const send = this.props.sendLead;
if (!send) { this.setState({ ready: true }); return; }
this.setState({ sending: true });
send({ name: val('mlead-name').slice(0, 120), phone, note: msg }).then(() => {
for (const id of ['mmsg', 'mphone', 'mlead-name']) { const el = document.getElementById(id); if (el) el.value = ''; }
this.setState({ sending: false, sent: true });
}, (m) => this.setState({ sending: false, serverErr: m || 'تعذّر إرسال المعلومة. حاول مرة أخرى.' }));
}
share() {
const url = (typeof window !== 'undefined' && window.location) ? window.location.href : '';
const flash = (v) => { this.setState({ copied: v }); clearTimeout(this._t); this._t = setTimeout(() => this.setState({ copied: false }), 5000); };
const legacyCopy = () => {
try {
const ta = document.createElement('textarea');
ta.value = url; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
document.body.appendChild(ta); ta.select();
const ok = document.execCommand && document.execCommand('copy');
document.body.removeChild(ta);
return !!ok;
} catch (err) { return false; }
};
const copy = () => {
const fallback = () => flash(legacyCopy() ? 'ok' : 'fail');
try {
if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(() => flash('ok'), fallback); return; }
} catch (err) {}
fallback();
};
try {
if (navigator.share) {
navigator.share({ title: 'بلاغ على منصة أثر', url }).catch((err) => { if (!err || err.name !== 'AbortError') copy(); });
return;
}
} catch (err) {}
copy();
}
componentDidMount() {
let k = null;
try { const q = new URLSearchParams(window.location.search).get('child'); if (q) k = Number(q); } catch (err) {}
if (!k) { try { k = Number(window.localStorage.getItem('athar-child')); } catch (err) {} }
if (k) this.setState({ k });
this._onStorage = (ev) => { if (ev && ev.key === 'athar-child' && ev.newValue) this.setState({ k: Number(ev.newValue), errors: {}, ready: false, copied: false }); };
window.addEventListener('storage', this._onStorage);
}
componentWillUnmount() { clearTimeout(this._t); window.removeEventListener('storage', this._onStorage); }
renderVals() {
const ALL = this.props.all && this.props.all.length ? this.props.all : [{"k": 1, "name": "يوسف أحمد", "age": "7 سنوات", "gov": "الغربية", "since": "3 أيام", "date": "27 نوفمبر 2026", "f": false, "img": "/design/8d36d77c5e90db1d7528b6996942b97e.jpg", "alt": "صورة توضيحية للطفل يوسف أحمد", "ralt": "صورة توضيحية لطفل"}, {"k": 2, "name": "مريم محمود", "age": "5 سنوات", "gov": "القاهرة", "since": "أسبوع", "date": "23 نوفمبر 2026", "f": true, "img": "/design/6891a5ada5f97ffef4fc76e6ff65a7eb.jpg", "alt": "صورة توضيحية للطفلة مريم محمود", "ralt": "صورة توضيحية لطفلة"}, {"k": 3, "name": "آدم طارق", "age": "8 سنوات", "gov": "الجيزة", "since": "5 أيام", "date": "25 نوفمبر 2026", "f": false, "img": "/design/89ab3dee746d6ceea9021c02ffc37176.jpg", "alt": "صورة توضيحية للطفل آدم طارق", "ralt": "صورة توضيحية لطفل"}, {"k": 4, "name": "سلمى خالد", "age": "6 سنوات", "gov": "الإسكندرية", "since": "أسبوعين", "date": "16 نوفمبر 2026", "f": true, "img": "/design/fb69b89f20fa66944a2f08c7d2047b00.jpg", "alt": "صورة توضيحية للطفلة سلمى خالد", "ralt": "صورة توضيحية لطفلة"}, {"k": 5, "name": "عمر حسن", "age": "9 سنوات", "gov": "الدقهلية", "since": "يومين", "date": "28 نوفمبر 2026", "f": false, "img": "/design/c6a092d2007d8f2b2ce77d12e3fd796f.jpg", "alt": "صورة توضيحية للطفل عمر حسن", "ralt": "صورة توضيحية لطفل"}, {"k": 6, "name": "ليلى إبراهيم", "age": "4 سنوات", "gov": "الشرقية", "since": "4 أيام", "date": "26 نوفمبر 2026", "f": true, "img": "/design/7a145c1942e7659cd3512e7d4bcd3e4c.jpg", "alt": "صورة توضيحية للطفلة ليلى إبراهيم", "ralt": "صورة توضيحية لطفلة"}, {"k": 7, "name": "كريم مصطفى", "age": "10 سنوات", "gov": "أسيوط", "since": "10 أيام", "date": "20 نوفمبر 2026", "f": false, "img": "/design/51cc0d3555acf9720fd3183773ae7e75.jpg", "alt": "صورة توضيحية للطفل كريم مصطفى", "ralt": "صورة توضيحية لطفل"}, {"k": 8, "name": "جنى سامح", "age": "7 سنوات", "gov": "المنوفية", "since": "6 أيام", "date": "24 نوفمبر 2026", "f": true, "img": "/design/9d9af5605754c925b9d8374dc06d9c72.jpg", "alt": "صورة توضيحية للطفلة جنى سامح", "ralt": "صورة توضيحية لطفلة"}, {"k": 9, "name": "زياد وليد", "age": "6 سنوات", "gov": "القليوبية", "since": "3 أسابيع", "date": "9 نوفمبر 2026", "f": false, "img": "/design/69de08dd22cb545b54b5848c283104ed.jpg", "alt": "صورة توضيحية للطفل زياد وليد", "ralt": "صورة توضيحية لطفل"}];
const st = this.state || {};
const c = this.props.current || ALL.find((x) => x.k === Number(st.k)) || ALL[0];
const i = ALL.indexOf(c);
const related = this.props.related || [1, 2, 3].map((n) => ALL[(i + n) % ALL.length]);
const pickRelated = (ev) => {
const el = ev && ev.target && ev.target.closest ? ev.target.closest('[data-k]') : null;
if (!el) return;
const k = Number(el.getAttribute('data-k'));
try { window.localStorage.setItem('athar-child', String(k)); } catch (err) {}
this.setState({ k, errors: {}, ready: false, copied: false });
try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (err) {}
};
const e = (this.state && this.state.errors) || {};
const f = (k) => (e[k] ? 'true' : 'false');
return {
msgInvalid: f('msg'), phoneInvalid: f('phone'), msgErr: e.msg || '', phoneErr: e.phone || '',
showReady: !!(this.state && this.state.ready), leadSent: !!st.sent, leadErr: st.serverErr || '', hasLeadErr: !!st.serverErr, sending: !!st.sending, copiedOk: !!(this.state && this.state.copied === 'ok'), copiedFail: !!(this.state && this.state.copied === 'fail'),
submit: () => this.submit(), share: () => this.share(),
cName: c.name, cAge: c.age, cGov: c.gov, cDate: c.date, cSince: c.since, cImg: (c.imgs && c.imgs[st.pi || 0]) || c.img, hasThumbs: !!(c.imgs && c.imgs.length > 1), cThumbs: (c.imgs || []).map((src, i) => ({ src, i, on: i === (st.pi || 0) ? 'true' : 'false' })), pickThumb: (i) => this.setState({ pi: i }), cAlt: c.alt, related, pickRelated
};
}
}
