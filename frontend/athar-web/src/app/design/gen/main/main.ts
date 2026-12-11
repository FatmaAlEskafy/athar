// @ts-nocheck
// Generated from the Athar design file Main.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-main',
  templateUrl: './main.html',
  styleUrl: './main.css'
})
export class DcMain extends DcBase {
componentDidMount() {
this._onLang = (e) => { if (e && e.detail && e.detail !== this.lang()) this.setState({ lang: e.detail }); };
window.addEventListener('athar-lang', this._onLang);
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
// The section used to pin itself and grow to 340vh while scrolling, which pushed the text
// over the photo on smaller screens. It keeps one height now and only the highlight moves.
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroller = () => {
const el = document.querySelector('.hw-sec');
let p = el ? el.parentElement : null;
while (p && p !== document.body) {
const oy = window.getComputedStyle(p).overflowY;
if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p;
p = p.parentElement;
}
return null;
};
this._howMeasure = () => {
const vh = window.innerHeight || (document.documentElement && document.documentElement.clientHeight) || 0;
const pin = !!vh && vh <= 1800 && (window.innerWidth || 0) >= 1180;
if (pin !== !!(this.state && this.state.howPin)) this.setState({ howPin: pin });
return vh;
};
this._howScroll = () => {
const el = document.querySelector('.hw-sec');
if (!el) return;
const vh = this._howMeasure();
if (!vh || vh > 1800) return;
const r = el.getBoundingClientRect();
let step = 1;
if (this.state && this.state.howPin) {
const stage = el.querySelector('.hw-stage');
const total = r.height - (stage ? stage.getBoundingClientRect().height : vh);
const p = total > 0 ? Math.min(0.999, Math.max(0, -r.top / total)) : 0;
step = Math.floor(p * 4) + 1;
} else {
if (r.bottom < 0 || r.top > vh) return;
const p = (vh * 0.55 - r.top) / r.height;
step = p < 0.28 ? 1 : p < 0.5 ? 2 : p < 0.72 ? 3 : 4;
}
if (step !== this.howStep()) this.setState({ howStep: step });
};
this._howGo = (i) => {
const el = document.querySelector('.hw-sec');
if (!el || !(this.state && this.state.howPin)) { this.setState({ howStep: i }); return; }
const stage = el.querySelector('.hw-stage');
const r = el.getBoundingClientRect();
const total = r.height - (stage ? stage.getBoundingClientRect().height : 0);
const delta = r.top + total * ((i - 0.5) / 4);
const sc = this._howScroller();
const smooth = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
if (sc) sc.scrollBy({ top: delta, behavior: smooth ? 'smooth' : 'auto' }); else window.scrollBy({ top: delta, behavior: smooth ? 'smooth' : 'auto' });
this.setState({ howStep: i });
};
document.addEventListener('scroll', this._howScroll, true);
window.addEventListener('scroll', this._howScroll, { passive: true });
window.addEventListener('resize', this._howScroll);
this._howScroll();
let stored = null;
try { stored = window.localStorage.getItem('athar-lang'); } catch (err) {}
if (stored === 'ar' || stored === 'en') this.setState({ lang: stored });
}
componentWillUnmount() {
window.removeEventListener('athar-lang', this._onLang);
document.removeEventListener('scroll', this._howScroll, true);
window.removeEventListener('scroll', this._howScroll);
window.removeEventListener('resize', this._howScroll);
}
howStep() {
return (this.state && this.state.howStep) || 1;
}
lang() {
return (this.state && this.state.lang) || 'ar';
}
renderVals() {
const lang = this.lang();
const en = lang === 'en';
const i18n = { lang, dir: en ? 'ltr' : 'rtl', isAr: !en, isEn: en, setLang: (l) => { try { window.localStorage.setItem('athar-lang', l); } catch (err) {} this.setState({ lang: l }); } };
const hstep = this.howStep();
const hst = (i) => (i === hstep ? 'active' : i < hstep ? 'done' : 'todo');
const go = (i) => () => (this._howGo ? this._howGo(i) : this.setState({ howStep: i }));
const howVals = { howStep: hstep, howPin: !!(this.state && this.state.howPin), hs1: hst(1), hs2: hst(2), hs3: hst(3), hs4: hst(4), hc1: hstep === 1 ? 'step' : 'false', hc2: hstep === 2 ? 'step' : 'false', hc3: hstep === 3 ? 'step' : 'false', hc4: hstep === 4 ? 'step' : 'false', howPick1: go(1), howPick2: go(2), howPick3: go(3), howPick4: go(4) };
const repFilter = (this.state && this.state.repFilter) || 'all';
const repPick = (list) => (repFilter === 'all' ? list : list.filter((r) => r.status === repFilter));
const tabOn = (f) => repFilter === f;
const repVals = { repFilter, repAr: repPick(this.props.repAr || [{ k: 1, status: 'search', name: 'أحمد محمد', meta: '8 سنوات · الغربية', time: 'منذ ساعتين', badge: 'قيد البحث', photo: "/design/29c746ad541ab93683ce05bf98141f5d.jpg", alt: 'صورة أحمد محمد', linked: true, closed: false }, { k: 2, status: 'search', name: 'سارة محمود', meta: '6 سنوات · القاهرة', time: 'منذ 5 ساعات', badge: 'قيد البحث', photo: "/design/931b153f3a1749699adfc519df246aa4.jpg", alt: 'صورة سارة محمود', linked: true, closed: false }, { k: 3, status: 'search', name: 'يوسف أحمد', meta: '10 سنوات · الدقهلية', time: 'منذ يوم', badge: 'قيد البحث', photo: "/design/c2eb9e4fb4774a5e1090a818375779be.jpg", alt: 'صورة يوسف أحمد', linked: true, closed: false }, { k: 4, status: 'found', name: 'حالة مغلقة', meta: '7 سنوات · الإسكندرية', time: 'منذ يومين', badge: 'تم العثور عليها', photo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'><rect width='120' height='140' fill='%23e4ebf4'/><circle cx='60' cy='58' r='20' fill='none' stroke='%238a9bb3' stroke-width='3'/><path d='M26 124c5-22 18-34 34-34s29 12 34 34' fill='none' stroke='%238a9bb3' stroke-width='3' stroke-linecap='round'/></svg>", alt: 'لا توجد صورة', linked: false, closed: true }]), repEn: repPick(this.props.repEn || [{ k: 1, status: 'search', name: 'Ahmed Mohamed', meta: '8 years · Gharbia', time: '2 hours ago', badge: 'Searching', photo: "/design/29c746ad541ab93683ce05bf98141f5d.jpg", alt: 'Photo of Ahmed Mohamed', linked: true, closed: false }, { k: 2, status: 'search', name: 'Sara Mahmoud', meta: '6 years · Cairo', time: '5 hours ago', badge: 'Searching', photo: "/design/931b153f3a1749699adfc519df246aa4.jpg", alt: 'Photo of Sara Mahmoud', linked: true, closed: false }, { k: 3, status: 'search', name: 'Youssef Ahmed', meta: '10 years · Dakahlia', time: '1 day ago', badge: 'Searching', photo: "/design/c2eb9e4fb4774a5e1090a818375779be.jpg", alt: 'Photo of Youssef Ahmed', linked: true, closed: false }, { k: 4, status: 'found', name: 'Closed Case', meta: '7 years · Alexandria', time: '2 days ago', badge: 'Found', photo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'><rect width='120' height='140' fill='%23e4ebf4'/><circle cx='60' cy='58' r='20' fill='none' stroke='%238a9bb3' stroke-width='3'/><path d='M26 124c5-22 18-34 34-34s29 12 34 34' fill='none' stroke='%238a9bb3' stroke-width='3' stroke-linecap='round'/></svg>", alt: 'No photo', linked: false, closed: true }]), fIsAll: tabOn('all'), fIsSearch: tabOn('search'), fIsFound: tabOn('found'), tabBg1: tabOn('all') ? '#0b1f3a' : 'transparent', tabBg2: tabOn('search') ? '#0b1f3a' : 'transparent', tabBg3: tabOn('found') ? '#0b1f3a' : 'transparent', tabFg1: tabOn('all') ? '#ffffff' : '#6b7280', tabFg2: tabOn('search') ? '#ffffff' : '#6b7280', tabFg3: tabOn('found') ? '#ffffff' : '#6b7280', fAll: () => this.setState({ repFilter: 'all' }), fSearch: () => this.setState({ repFilter: 'search' }), fFound: () => this.setState({ repFilter: 'found' }) };
const heroImage = this.props.heroImage ?? '/design/112fc1c0d133ddcc1760394d3a3d31a3.jpg';
return { ...i18n, ...repVals, ...howVals, heroImage, hasImage: !!heroImage, noImage: !heroImage, cases: [{ k: 1 }, { k: 2 }, { k: 3 }, { k: 4 }, { k: 5 }, { k: 6 }] };
}
}
