// @ts-nocheck
// Generated from the Athar design file MobileContact.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';

const CX_KEYS = ['name', 'email', 'topic', 'report', 'msg'];
const CX_IDS = { name: 'mb-c-name', email: 'mb-c-email', topic: 'mb-c-topic', report: 'mb-c-report', msg: 'mb-c-msg' };
const CX_HINT = {
correction: 'اكتب البيانات التي تريد تصحيحها في البلاغ، والقيمة الصحيحة لكل منها.',
privacy: 'اكتب استفسارك أو طلبك المتعلق ببياناتك.',
report: 'صف المشكلة التي تواجهك أثناء تقديم البلاغ.'
};

@Component({
  selector: 'dc-mobile-contact',
  templateUrl: './mobile-contact.html',
  styleUrl: './mobile-contact.css'
})
export class DcMobileContact extends DcBase {
componentDidMount() {
this._apply = (raw) => {
let pre = null;
try { pre = JSON.parse(raw || 'null'); } catch (err) {}
if (!pre || pre.topic !== 'correction') return;
try { window.localStorage.removeItem('athar-correction-m'); } catch (err) {}
this.setState({ topic: 'correction', report: String(pre.report || ''), fromReports: true, errors: {}, ready: false });
};
this._pull = () => { let raw = null; try { raw = window.localStorage.getItem('athar-correction-m'); } catch (err) {} if (raw) this._apply(raw); };
this._onStorage = (ev) => { if (ev && ev.key === 'athar-correction-m' && ev.newValue) this._apply(ev.newValue); };
this._pull();
window.addEventListener('storage', this._onStorage);
window.addEventListener('focus', this._pull);
this._poll = setInterval(this._pull, 700);
}
componentWillUnmount() {
window.removeEventListener('storage', this._onStorage);
window.removeEventListener('focus', this._pull);
clearInterval(this._poll);
}
val(id) { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
submit() {
const v = {};
for (const k of CX_KEYS) v[k] = this.val(CX_IDS[k]);
const errors = {};
if (!v.name) errors.name = 'اكتب اسمك.';
if (!v.email) errors.email = 'اكتب بريدك الإلكتروني.';
else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email)) errors.email = 'اكتب بريدًا إلكترونيًا صحيحًا، مثل name@example.com.';
if (!v.topic) errors.topic = 'اختر موضوع الرسالة.';
if (!v.msg) errors.msg = 'اكتب رسالتك.';
const ok = Object.keys(errors).length === 0;
this.setState({ errors, ready: ok });
if (!ok) {
const first = CX_KEYS.find((k) => errors[k]);
setTimeout(() => { const el = document.getElementById(CX_IDS[first]); if (el && el.focus) el.focus(); }, 0);
}
}
renderVals() {
const s = this.state || {};
const e = s.errors || {};
const inv = {}, err = {};
for (const k of CX_KEYS) { inv[k] = e[k] ? 'true' : 'false'; err[k] = e[k] || ''; }
const topic = s.topic || '';
return {
inv, err, topic,
showReport: topic === 'correction' || topic === 'report',
reportPrefill: s.report || '',
fromReports: !!s.fromReports && topic === 'correction',
msgPlaceholder: CX_HINT[topic] || 'اكتب رسالتك هنا.',
showReady: !!s.ready,
pickTopic: (ev) => { const t = ev && ev.target ? ev.target.value : ''; this.setState({ topic: t, ready: false, fromReports: false }); },
setReport: (ev) => { this.setState({ report: ev && ev.target ? ev.target.value : '' }); },
submit: () => this.submit()
};
}
}
