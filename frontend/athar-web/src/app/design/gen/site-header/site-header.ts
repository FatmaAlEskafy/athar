// @ts-nocheck
// Generated from the Athar design file SiteHeader.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-site-header',
  templateUrl: './site-header.html',
  styleUrl: './site-header.css'
})
export class DcSiteHeader extends DcBase {
componentDidMount() {
this._fit = () => {
const w = window.innerWidth || 1440;
const z = w > 600 && w < 1280 ? w / 1280 : 1;
document.querySelectorAll('.rsp-desk').forEach((el) => { el.style.zoom = z === 1 ? '' : String(z); el.style.minWidth = z === 1 ? '' : '1280px'; el.style.setProperty('--rsp-z', String(z)); });
};
this._fit();
window.addEventListener('resize', this._fit);
this._onScroll = (e) => {
const t = e && e.target;
let y = 0;
if (!t || t === document || t === document.documentElement || t === document.body) {
y = window.scrollY || (document.documentElement && document.documentElement.scrollTop) || 0;
} else {
if (!t.scrollTop && t.scrollLeft) return;
y = t.scrollTop || 0;
}
const s = y > 24;
if (s !== !!(this.state && this.state.scrolled)) this.setState({ scrolled: s });
};
this._onLang = (e) => { if (e && e.detail) this.setState({ lang: e.detail }); };
document.addEventListener('scroll', this._onScroll, true);
window.addEventListener('scroll', this._onScroll, { passive: true });
window.addEventListener('athar-lang', this._onLang);
let stored = null;
try { stored = window.localStorage.getItem('athar-lang'); } catch (err) {}
if (stored === 'ar' || stored === 'en') this.setState({ lang: stored });
this._onScroll();
}
componentWillUnmount() {
window.removeEventListener('resize', this._fit);
document.removeEventListener('scroll', this._onScroll, true);
window.removeEventListener('scroll', this._onScroll);
window.removeEventListener('athar-lang', this._onLang);
}
setLang(l) {
try { window.localStorage.setItem('athar-lang', l); } catch (err) {}
this.setState({ lang: l });
if (typeof this.props.onLang === 'function') this.props.onLang(l);
try { window.dispatchEvent(new CustomEvent('athar-lang', { detail: l })); } catch (err) {}
}
renderVals() {
const active = this.props.active ?? 'home';
const flag = (v) => v === true || v === 'true';
const signedIn = flag(this.props.signedIn);
const overlay = flag(this.props.overlay);
const light = !overlay || flag(this.props.scrolled) || !!(this.state && this.state.scrolled);
const lang = this.props.lang === 'en' || this.props.lang === 'ar' ? this.props.lang : ((this.state && this.state.lang) || 'ar');
const en = lang === 'en';
const navy = '#0b2d5b';
const beige = '#d9b382';
const hl = light ? '#8a6531' : beige;
const t = en ? {
bar: 'We take care to protect your data, and the competent authority reviews every report before any action.',
emergency: 'In an emergency, call the police on',
closeBar: 'Close the bar', brand: 'Athar', navLabel: 'Main menu', langLabel: 'Language', search: 'Find a child'
} : {
bar: 'نحرص على حماية بياناتك، وكل بلاغ تراجعه الجهة المختصة قبل اتخاذ أي إجراء.',
emergency: 'في حالة الطوارئ، اتصل بالشرطة على',
closeBar: 'إغلاق الشريط', brand: 'أثر', navLabel: 'القائمة الرئيسية', langLabel: 'اللغة', search: 'ابحث عن طفل'
};
const items = [
{ key: 'home', ar: 'الرئيسية', en: 'Home', href: '/' },
{ key: 'about', ar: 'من نحن', en: 'About Us', href: '/about' },
{ key: 'missing', ar: 'الأطفال المفقودون', en: 'Missing Children', href: '/missing' },
{ key: 'how', ar: 'كيف نعمل', en: 'How It Works', href: '/how-we-work' },
{ key: 'contact', ar: 'تواصل معنا', en: 'Contact Us', href: '/contact' }
];
const offLang = light ? '#6b7280' : 'rgba(255, 255, 255, 0.8)';
return {
t,
dir: en ? 'ltr' : 'rtl',
mode: light ? 'ah-light' : 'ah-dark',
isAr: !en,
isEn: en,
pickAr: () => this.setLang('ar'),
pickEn: () => this.setLang('en'),
arColor: en ? offLang : hl,
enColor: en ? hl : offLang,
arWeight: en ? 500 : 700,
enWeight: en ? 700 : 500,
langSep: light ? '#6d819d' : 'rgba(255, 255, 255, 0.5)',
showBar: !(this.state && this.state.barClosed),
closeBar: () => this.setState({ barClosed: true }),
showNav: !(this.props.showNav === false || this.props.showNav === 'false'),
headerBg: light ? 'rgba(255, 255, 255, 0.9)' : (overlay ? 'transparent' : navy),
blur: light ? 'blur(12px)' : 'none',
line: light ? 'rgba(11, 45, 91, 0.1)' : (overlay ? 'rgba(255, 255, 255, 0.14)' : navy),
text: light ? navy : '#ffffff',
logo: light ? '/design/2a65fe5bafd47b5b0628f4ba0d6b3ff2.png' : '/design/192d07479c0bf3bcd54e2e84fd89a628.png',
nav: items.map((i) => {
const on = i.key === active;
return { href: i.href, label: en ? i.en : i.ar, color: on ? hl : (light ? navy : '#ffffff'), weight: on ? 700 : 500, line: on ? hl : 'transparent' };
}),
showLogout: signedIn, logout: () => { if (typeof this.props.onLogout === 'function') this.props.onLogout(); },
ctaBorder: light ? navy : beige,
cta: this.props.ctaHref ? { label: this.props.ctaLabel, href: this.props.ctaHref } : signedIn ? { label: en ? 'My Reports' : 'بلاغاتي', href: '/my-reports' } : { label: en ? 'Sign In' : 'تسجيل الدخول', href: '/login' }
};
}
}
