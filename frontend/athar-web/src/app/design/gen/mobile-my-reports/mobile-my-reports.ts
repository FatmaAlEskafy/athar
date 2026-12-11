// @ts-nocheck
// Generated from the Athar design file MobileMyReports.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';

const MR_REPORTS = [{"id": "r1", "kind": "missing", "no": "ATH-26-1058", "name": "حمزة سامي", "gov": "البحيرة", "age": "6 سنوات", "sent": "30 نوفمبر 2026", "upd": "1 ديسمبر 2026", "status": "review", "path": ["review"], "img": ""}, {"id": "r2", "kind": "missing", "no": "ATH-26-1042", "name": "يوسف أحمد", "gov": "الغربية", "age": "7 سنوات", "sent": "27 نوفمبر 2026", "upd": "28 نوفمبر 2026", "status": "approved", "path": ["review", "approved"], "img": "/design/8d36d77c5e90db1d7528b6996942b97e.jpg", "k": 1}, {"id": "r3", "kind": "missing", "no": "ATH-26-0987", "name": "نور حسام", "gov": "القاهرة", "age": "9 سنوات", "sent": "3 نوفمبر 2026", "upd": "12 نوفمبر 2026", "status": "found", "path": ["review", "approved", "found"], "img": ""}, {"id": "r4", "kind": "found", "no": "ATH-26-0911", "name": "طفل لم يُعرف اسمه", "gov": "الإسكندرية", "age": "5 سنوات تقريبًا", "sent": "20 أكتوبر 2026", "upd": "2 نوفمبر 2026", "status": "closed", "path": ["review", "approved", "closed"], "img": ""}];
const MR_STATUS = {
review: { t: 'قيد المراجعة', bg: '#fbf3e4', bd: 'rgba(212,163,89,0.55)', fg: '#6b4a1c', dot: '#d4a359' },
approved: { t: 'معتمد', bg: '#e7eff7', bd: '#c9d6e4', fg: '#0b1f3a', dot: '#0b1f3a' },
found: { t: 'تم العثور', bg: '#e8f4ee', bd: '#b9dcc9', fg: '#1d5e3f', dot: '#2f8a5c' },
closed: { t: 'مغلق', bg: '#f2f4f7', bd: '#dde2e8', fg: '#4b5563', dot: '#8a94a3' }
};
const MR_FLOW = { missing: ['review', 'approved', 'found', 'closed'], found: ['review', 'approved', 'closed'] };
const MR_FINAL = { closed: true };
function mrSteps(r) {
const flow = MR_FLOW[r.kind];
const path = Array.isArray(r.path) && r.path.length ? r.path : [r.status];
const state = flow.map((k) => {
if (k === r.status) return MR_FINAL[k] ? 'done' : 'cur';
return path.indexOf(k) !== -1 ? 'done' : 'todo';
});
return flow.map((k, i) => {
const s = state[i];
const next = state[i + 1];
return {
t: MR_STATUS[k].t,
s,
cur: s === 'cur' ? 'step' : 'false',
ln: s === 'done' && (next === 'done' || next === 'cur') ? 'on' : 'off',
sr: s === 'done' ? 'مكتملة' : (s === 'cur' ? 'المرحلة الحالية' : (i < flow.indexOf(r.status) ? 'لم تحدث' : 'لم تبدأ'))
};
});
}
const MR_NOTE = {
missing: {
review: 'تراجع الجهة المختصة بيانات البلاغ، وقد نتواصل معك لاستكمال بعض المعلومات.',
approved: 'تم اعتماد البلاغ، وهو معروض الآن في قائمة الأطفال المفقودين.',
found: 'تم العثور على الطفل بعد استكمال إجراءات التحقق.',
closed: 'انتهت متابعة البلاغ وتم إغلاق الحالة.'
},
found: {
review: 'تراجع الجهة المختصة بيانات البلاغ، وقد نتواصل معك لاستكمال بعض المعلومات.',
approved: 'تم اعتماد البلاغ لأغراض المراجعة والمطابقة، ولا يُعرض للعامة.',
closed: 'انتهت متابعة البلاغ وتم إغلاق الحالة. بلاغات الأطفال المعثور عليهم لا تُعرض للعامة.'
}
};

@Component({
  selector: 'dc-mobile-my-reports',
  templateUrl: './mobile-my-reports.html',
  styleUrl: './mobile-my-reports.css'
})
export class DcMobileMyReports extends DcBase {
componentDidMount() {
let empty = false;
try { empty = new URLSearchParams(window.location.search).get('empty') === '1'; } catch (err) {}
if (empty) this.setState({ empty: true });
this._mrLoad = () => {
let raw = null;
try { raw = window.localStorage.getItem('athar-my-new-reports'); } catch (err) {}
if ((raw || '') === (this._mrRaw || '')) return;
this._mrRaw = raw || '';
let list = [];
try { list = JSON.parse(raw || '[]'); } catch (err) {}
this.setState({ extra: Array.isArray(list) ? list.filter((r) => r && r.no && MR_FLOW[r.kind]) : [] });
};
this._mrLoad();
this._mrStorage = (ev) => { if (ev && ev.key === 'athar-my-new-reports') this._mrLoad(); };
window.addEventListener('storage', this._mrStorage);
window.addEventListener('focus', this._mrLoad);
this._mrPoll = setInterval(this._mrLoad, 800);
}
componentWillUnmount() {
window.removeEventListener('storage', this._mrStorage);
window.removeEventListener('focus', this._mrLoad);
clearInterval(this._mrPoll);
}
renderVals() {
const real = this.props.reports;
const noReports = real ? real.length === 0 : !!(this.state && this.state.empty);
const all = real ? real : (noReports ? [] : ((this.state && this.state.extra) || []).concat(MR_REPORTS));
const f = (this.state && this.state.f) || 'all';
const count = { all: all.length };
for (const k of Object.keys(MR_STATUS)) count[k] = all.filter((r) => r.status === k).length;
const on = {};
for (const k of ['all', 'review', 'approved', 'found', 'closed']) on[k] = k === f ? 'true' : 'false';
const items = all.filter((r) => f === 'all' || r.status === f).map((r) => {
const s = MR_STATUS[r.status];
return Object.assign({}, r, {
kindLabel: r.kind === 'found' ? 'بلاغ طفل معثور عليه' : 'بلاغ طفل مفقود',
statusLabel: r.statusText || s.t, sBg: s.bg, sBd: s.bd, sFg: s.fg, sDot: s.dot,
hasImg: !!r.img, noImg: !r.img, alt: 'صورة توضيحية للطفل ' + r.name,
isPublic: r.kind === 'missing' && r.status === 'approved',
k: r.k || '',
note: r.noteText || MR_NOTE[r.kind][r.status],
steps: mrSteps(r),
fixLabel: 'طلب تصحيح بيانات البلاغ رقم ' + r.no
});
});
const label = { all: '', review: 'قيد المراجعة', approved: 'معتمد', found: 'تم العثور', closed: 'مغلق' }[f];
return {
isReal: !!real, items, hasItems: items.length > 0, isEmpty: !noReports && items.length === 0, noReports, hasReports: !noReports, count, on,
summary: f === 'all' ? ('عرض جميع البلاغات: ' + all.length) : ('عدد البلاغات بحالة «' + label + '»: ' + items.length),
pickFilter: (e) => { const el = e && e.target && e.target.closest ? e.target.closest('[data-f]') : null; if (el) this.setState({ f: el.getAttribute('data-f') }); },
pickChild: (e) => {
const t = e && e.target && e.target.closest ? e.target : null;
if (!t) return;
const fix = t.closest('[data-report]');
if (fix) { try { window.localStorage.setItem('athar-correction-m', JSON.stringify({ topic: 'correction', report: fix.getAttribute('data-report') })); } catch (err) {} return; }
const el = t.closest('[data-k]');
if (el && el.getAttribute('data-k')) { try { window.localStorage.setItem('athar-child', el.getAttribute('data-k')); } catch (err) {} }
}
};
}
}
