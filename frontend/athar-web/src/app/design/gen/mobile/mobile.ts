// @ts-nocheck
// Generated from the Athar design file Mobile.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-mobile',
  templateUrl: './mobile.html',
  styleUrl: './mobile.css'
})
export class DcMobile extends DcBase {
componentDidMount() {
this._onLang = (e) => { if (e && e.detail && e.detail !== this.lang()) this.setState({ lang: e.detail }); };
window.addEventListener('athar-lang', this._onLang);
let stored = null;
try { stored = window.localStorage.getItem('athar-lang'); } catch (err) {}
if (stored === 'ar' || stored === 'en') this.setState({ lang: stored });
this._hwm = () => {
const lists = document.querySelectorAll('.hwm-list');
let list = null;
for (const l of lists) { if (l.offsetParent !== null) { list = l; break; } }
if (!list) return;
const line = (window.innerHeight || 800) * 0.62;
let step = 0;
for (const d of list.querySelectorAll('.hwm-dot')) { if (d.getBoundingClientRect().top < line) step += 1; }
if (step !== ((this.state && this.state.hwmStep) || 0)) this.setState({ hwmStep: step });
};
document.addEventListener('scroll', this._hwm, true);
window.addEventListener('scroll', this._hwm, { passive: true });
window.addEventListener('resize', this._hwm);
setTimeout(this._hwm, 0);
}
componentWillUnmount() {
window.removeEventListener('athar-lang', this._onLang);
document.removeEventListener('scroll', this._hwm, true);
window.removeEventListener('scroll', this._hwm);
window.removeEventListener('resize', this._hwm);
}
lang() {
return (this.state && this.state.lang) || 'ar';
}
renderVals() {
const lang = this.lang();
const en = lang === 'en';
const i18n = { lang, dir: en ? 'ltr' : 'rtl', isAr: !en, isEn: en, setLang: (l) => { try { window.localStorage.setItem('athar-lang', l); } catch (err) {} this.setState({ lang: l }); } };
const repFilter = (this.state && this.state.repFilter) || 'all';
const repPick = (list) => (repFilter === 'all' ? list : list.filter((r) => r.status === repFilter));
const tabOn = (f) => repFilter === f;
const repVals = { repFilter, repAr: repPick(this.props.repAr || [{ k: 1, status: 'search', name: 'أحمد محمد', meta: '8 سنوات · الغربية', time: 'منذ ساعتين', badge: 'قيد البحث', photo: "/design/29c746ad541ab93683ce05bf98141f5d.jpg", alt: 'صورة أحمد محمد', linked: true, closed: false }, { k: 2, status: 'search', name: 'سارة محمود', meta: '6 سنوات · القاهرة', time: 'منذ 5 ساعات', badge: 'قيد البحث', photo: "/design/931b153f3a1749699adfc519df246aa4.jpg", alt: 'صورة سارة محمود', linked: true, closed: false }, { k: 3, status: 'search', name: 'يوسف أحمد', meta: '10 سنوات · الدقهلية', time: 'منذ يوم', badge: 'قيد البحث', photo: "/design/c2eb9e4fb4774a5e1090a818375779be.jpg", alt: 'صورة يوسف أحمد', linked: true, closed: false }, { k: 4, status: 'found', name: 'حالة مغلقة', meta: '7 سنوات · الإسكندرية', time: 'منذ يومين', badge: 'تم العثور عليها', photo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'><rect width='120' height='140' fill='%23e4ebf4'/><circle cx='60' cy='58' r='20' fill='none' stroke='%238a9bb3' stroke-width='3'/><path d='M26 124c5-22 18-34 34-34s29 12 34 34' fill='none' stroke='%238a9bb3' stroke-width='3' stroke-linecap='round'/></svg>", alt: 'لا توجد صورة', linked: false, closed: true }]), repEn: repPick(this.props.repEn || [{ k: 1, status: 'search', name: 'Ahmed Mohamed', meta: '8 years · Gharbia', time: '2 hours ago', badge: 'Searching', photo: "/design/29c746ad541ab93683ce05bf98141f5d.jpg", alt: 'Photo of Ahmed Mohamed', linked: true, closed: false }, { k: 2, status: 'search', name: 'Sara Mahmoud', meta: '6 years · Cairo', time: '5 hours ago', badge: 'Searching', photo: "/design/931b153f3a1749699adfc519df246aa4.jpg", alt: 'Photo of Sara Mahmoud', linked: true, closed: false }, { k: 3, status: 'search', name: 'Youssef Ahmed', meta: '10 years · Dakahlia', time: '1 day ago', badge: 'Searching', photo: "/design/c2eb9e4fb4774a5e1090a818375779be.jpg", alt: 'Photo of Youssef Ahmed', linked: true, closed: false }, { k: 4, status: 'found', name: 'Closed Case', meta: '7 years · Alexandria', time: '2 days ago', badge: 'Found', photo: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 140'><rect width='120' height='140' fill='%23e4ebf4'/><circle cx='60' cy='58' r='20' fill='none' stroke='%238a9bb3' stroke-width='3'/><path d='M26 124c5-22 18-34 34-34s29 12 34 34' fill='none' stroke='%238a9bb3' stroke-width='3' stroke-linecap='round'/></svg>", alt: 'No photo', linked: false, closed: true }]), fIsAll: tabOn('all'), fIsSearch: tabOn('search'), fIsFound: tabOn('found'), tabBg1: tabOn('all') ? '#0b1f3a' : 'transparent', tabBg2: tabOn('search') ? '#0b1f3a' : 'transparent', tabBg3: tabOn('found') ? '#0b1f3a' : 'transparent', tabFg1: tabOn('all') ? '#ffffff' : '#6b7280', tabFg2: tabOn('search') ? '#ffffff' : '#6b7280', tabFg3: tabOn('found') ? '#ffffff' : '#6b7280', fAll: () => this.setState({ repFilter: 'all' }), fSearch: () => this.setState({ repFilter: 'search' }), fFound: () => this.setState({ repFilter: 'found' }) };
const heroImage = this.props.heroImage ?? '/design/112fc1c0d133ddcc1760394d3a3d31a3.jpg';
return { ...i18n, ...repVals, hwmStep: String((this.state && this.state.hwmStep) || 0), heroImage, hasImage: !!heroImage, noImage: !heroImage, cases: [{ k: 1 }, { k: 2 }, { k: 3 }] };
}
}
