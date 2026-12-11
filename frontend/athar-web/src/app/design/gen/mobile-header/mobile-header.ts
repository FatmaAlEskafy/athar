// @ts-nocheck
// Generated from the Athar design file MobileHeader.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-mobile-header',
  templateUrl: './mobile-header.html',
  styleUrl: './mobile-header.css'
})
export class DcMobileHeader extends DcBase {
componentDidMount() {
this._onNav = () => { if (this.state && this.state.menu) this.setState({ menu: false }); };
window.addEventListener('athar-nav', this._onNav);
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
this._onKey = (e) => { if (e && e.key === 'Escape' && this.state && this.state.menu) this.setState({ menu: false }); };
document.addEventListener('keydown', this._onKey);
}
componentWillUnmount() {
window.removeEventListener('athar-nav', this._onNav);
document.removeEventListener('scroll', this._onScroll, true);
window.removeEventListener('scroll', this._onScroll);
window.removeEventListener('athar-lang', this._onLang);
document.removeEventListener('keydown', this._onKey);
}
currentLang() {
return this.props.lang === 'en' || this.props.lang === 'ar' ? this.props.lang : ((this.state && this.state.lang) || 'ar');
}
setLang(l) {
try { window.localStorage.setItem('athar-lang', l); } catch (err) {}
this.setState({ lang: l });
if (typeof this.props.onLang === 'function') this.props.onLang(l);
try { window.dispatchEvent(new CustomEvent('athar-lang', { detail: l })); } catch (err) {}
}
renderVals() {
const flag = (v) => v === true || v === 'true';
const signedIn = flag(this.props.signedIn);
const overlay = flag(this.props.overlay);
const open = !!(this.state && this.state.menu);
const light = open || !overlay || flag(this.props.scrolled) || !!(this.state && this.state.scrolled);
const en = this.currentLang() === 'en';
const navy = '#0b2d5b';
const t = en
? { emergency: 'Police emergency:', closeBar: 'Close the bar', brand: 'Athar', menu: 'Open menu', closeMenu: 'Close menu', nav: 'Site menu', report: 'Report Now', search: 'Find a child', otherShort: 'عربي', otherLang: 'ar', otherLabel: 'العربية' }
: { emergency: 'طوارئ الشرطة:', closeBar: 'إغلاق الشريط', brand: 'أثر', menu: 'فتح القائمة', closeMenu: 'إغلاق القائمة', nav: 'قائمة الموقع', report: 'أبلغ الآن', search: 'ابحث عن طفل', otherShort: 'EN', otherLang: 'en', otherLabel: 'English' };
const act = this.props.active || '';
const items = [
{ key: 'home', ar: 'الرئيسية', en: 'Home', href: '/' },
{ key: 'about', ar: 'من نحن', en: 'About Us', href: '/about' },
{ key: 'missing', ar: 'الأطفال المفقودون', en: 'Missing Children', href: '/missing' },
{ key: 'how', ar: 'كيف نعمل', en: 'How It Works', href: '/how-we-work' },
{ key: 'contact', ar: 'تواصل معنا', en: 'Contact Us', href: '/contact' }
];
return {
t,
isOpen: open, isClosed: !open, menuOpen: open ? 'true' : 'false',
menuLabel: open ? t.closeMenu : t.menu,
toggleMenu: () => this.setState({ menu: !open }),
menu: items.map((i) => { const on = i.key === act; return { href: i.href, label: en ? i.en : i.ar, cur: on ? 'page' : 'false', color: on ? '#8a6531' : navy, weight: on ? 700 : 600, dot: on ? '#d4a359' : 'transparent' }; }),
dir: en ? 'ltr' : 'rtl',
mode: light ? 'ah-light' : 'ah-dark',
toggleLang: () => this.setLang(en ? 'ar' : 'en'),
showBar: !(this.state && this.state.barClosed),
closeBar: () => this.setState({ barClosed: true }),
headerBg: light ? 'rgba(255, 255, 255, 0.9)' : (overlay ? 'transparent' : navy),
blur: light ? 'blur(12px)' : 'none',
line: light ? 'rgba(11, 45, 91, 0.1)' : (overlay ? 'rgba(255, 255, 255, 0.14)' : navy),
text: light ? navy : '#ffffff',
logo: light ? '/design/2a65fe5bafd47b5b0628f4ba0d6b3ff2.png' : '/design/192d07479c0bf3bcd54e2e84fd89a628.png',
showLogout: signedIn, logout: () => { if (typeof this.props.onLogout === 'function') this.props.onLogout(); },
ctaBorder: light ? navy : '#d9b382',
cta: this.props.ctaHref ? { label: this.props.ctaLabel, href: this.props.ctaHref } : signedIn ? { label: en ? 'My Reports' : 'بلاغاتي', href: '/my-reports' } : { label: en ? 'Sign In' : 'تسجيل الدخول', href: '/login' }
};
}
}
