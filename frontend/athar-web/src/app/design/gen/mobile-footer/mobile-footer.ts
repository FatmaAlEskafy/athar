// @ts-nocheck
// Generated from the Athar design file MobileFooter.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-mobile-footer',
  templateUrl: './mobile-footer.html',
  styleUrl: './mobile-footer.css'
})
export class DcMobileFooter extends DcBase {
componentDidMount() {
this._onLang = (e) => { if (e && e.detail) this.setState({ lang: e.detail }); };
window.addEventListener('athar-lang', this._onLang);
let stored = null;
try { stored = window.localStorage.getItem('athar-lang'); } catch (err) {}
if (stored === 'ar' || stored === 'en') this.setState({ lang: stored });
}
componentWillUnmount() {
window.removeEventListener('athar-lang', this._onLang);
}
renderVals() {
const lang = this.props.lang === 'en' || this.props.lang === 'ar' ? this.props.lang : ((this.state && this.state.lang) || 'ar');
const en = lang === 'en';
const t = en ? {
brand: 'Athar', logoAlt: 'Athar logo',
tagline: 'Through Our Shared Effort, Families Are Made Whole',
desc: 'A platform that helps find missing children and reunite them with their families.',
notice: 'In an emergency, call the police on',
colLinks: 'Quick Links', colHelp: 'Help',
home: 'Home', how: 'How Athar Works', latest: 'Latest Reports', contact: 'Contact Us',
privacy: 'Privacy Policy', terms: 'Terms of Use', legal: 'Legal',
reportMissing: 'Report a Missing Child', reportFound: 'Report a Found Child', faq: 'FAQ', soon: 'Coming Soon',
copyright: '\u00a9 2026 Athar \u2013 All Rights Reserved', label: 'أثر | Athar'
} : {
brand: 'أثر', logoAlt: 'شعار أثر',
tagline: 'بجهودنا المشتركة تكتمل العائلات',
desc: 'منصة تهدف إلى المساهمة في العثور على الأطفال المفقودين ولمّ شملهم بأسرهم.',
notice: 'في حالات الطوارئ اتصل بالشرطة على',
colLinks: 'روابط سريعة', colHelp: 'المساعدة',
home: 'الرئيسية', how: 'كيف يعمل أثر؟', latest: 'أحدث البلاغات', contact: 'تواصل معنا',
privacy: 'سياسة الخصوصية', terms: 'شروط الاستخدام', legal: 'روابط قانونية',
reportMissing: 'الإبلاغ عن طفل مفقود', reportFound: 'الإبلاغ عن طفل تم العثور عليه', faq: 'الأسئلة الشائعة', soon: 'قريبًا',
copyright: '\u00a9 2026 أثر \u2013 جميع الحقوق محفوظة', label: 'أثر | Athar'
};
return { t, dir: en ? 'ltr' : 'rtl', align: en ? 'left' : 'right' };
}
}
