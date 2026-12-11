// @ts-nocheck
// Generated from the Athar design file MobileSignIn.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';

const SI_FIELDS = ['in_id', 'in_pw', 'up_name', 'up_phone', 'up_email', 'up_pw', 'up_terms'];
const SI_PHONE = /^01[0125][0-9]{8}$/;
const SI_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const siVal = (id) => { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
const siDigits = (v) => v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/[\s-]/g, '');

@Component({
  selector: 'dc-mobile-sign-in',
  templateUrl: './mobile-sign-in.html',
  styleUrl: './mobile-sign-in.css'
})
export class DcMobileSignIn extends DcBase {
st() { return this.state || {}; }
focusFirst(errs) {
const first = SI_FIELDS.find((k) => errs[k]);
if (!first) return;
setTimeout(() => { const el = document.getElementById('mb-' + first.replace('_', '-')); if (el && el.focus) el.focus(); }, 0);
}
submitIn(e) {
if (e && e.preventDefault) e.preventDefault();
const errs = {};
const id = siDigits(siVal('mb-in-id'));
if (!id) errs.in_id = 'أدخل البريد الإلكتروني أو رقم الهاتف.';
else if (!SI_EMAIL.test(id) && !SI_PHONE.test(id)) errs.in_id = 'أدخل بريدًا إلكترونيًا صحيحًا أو رقم هاتف مصريًا من 11 رقمًا يبدأ بـ 01.';
if (!siVal('mb-in-pw')) errs.in_pw = 'أدخل كلمة المرور.';
if (Object.keys(errs).length) { this.setState({ errs }); this.focusFirst(errs); return; }
this._auth('in', { email: id, password: siVal('mb-in-pw') });
}
submitUp(e) {
if (e && e.preventDefault) e.preventDefault();
const errs = {};
if (siVal('mb-up-name').length < 3) errs.up_name = 'أدخل الاسم الكامل.';
const ph = siDigits(siVal('mb-up-phone'));
if (!ph) errs.up_phone = 'أدخل رقم الهاتف.';
else if (!SI_PHONE.test(ph)) errs.up_phone = 'أدخل رقم هاتف مصريًا من 11 رقمًا يبدأ بـ 01.';
const em = siVal('mb-up-email');
if (!em) errs.up_email = 'أدخل البريد الإلكتروني.';
else if (!SI_EMAIL.test(em)) errs.up_email = 'أدخل بريدًا إلكترونيًا صحيحًا، مثل name@example.com.';
const pw = siVal('mb-up-pw');
if (!pw) errs.up_pw = 'أدخل كلمة المرور.';
else if (pw.length < 8) errs.up_pw = 'يجب ألا تقل كلمة المرور عن 8 أحرف.';
const t = document.getElementById('mb-up-terms');
if (!t || !t.checked) errs.up_terms = 'يجب الموافقة على شروط الاستخدام وسياسة الخصوصية لإنشاء الحساب.';
if (Object.keys(errs).length) { this.setState({ errs }); this.focusFirst(errs); return; }
this._auth('up', { fullName: siVal('mb-up-name'), phoneNumber: ph, email: em, password: pw });
}
_auth(kind, payload) {
const fn = kind === 'in' ? this.props.login : this.props.register;
if (!fn) { this.setState({ errs: {}, done: kind }); return; }
if (this.state && this.state.busy) return;
this.setState({ busy: true });
fn(payload).then(() => this.setState({ busy: false, errs: {}, done: kind }), (msg) => {
const errs = kind === 'in' ? { in_pw: msg || 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' } : { up_email: msg || 'تعذّر إنشاء الحساب. حاول مرة أخرى.' };
this.setState({ busy: false, errs });
this.focusFirst(errs);
});
}
renderVals() {
const s = this.st();
const tab = s.tab || 'in';
const isIn = tab === 'in', isUp = tab === 'up';
const done = s.done || '';
const errs = s.errs || {};
const inv = {}, msg = {};
for (const k of SI_FIELDS) { inv[k] = errs[k] ? 'true' : 'false'; msg[k] = errs[k] || ''; }
const shown = !!s.showPw;
const on = { bg: '#0b1f3a', fg: '#ffffff', sh: '0 1px 2px rgba(11,31,58,0.12)' };
const off = { bg: 'transparent', fg: '#3f4a5a', sh: 'none' };
const a = isIn ? on : off, b = isUp ? on : off;
return {
isIn, isUp, inv, msg,
isDone: !!done, notDone: !done,
title: done ? (done === 'up' ? 'تم إنشاء الحساب' : 'تم تسجيل الدخول') : (isIn ? 'تسجيل الدخول' : 'إنشاء حساب'),
sub: done ? 'يمكنك الآن تقديم بلاغ أو متابعة بلاغاتك.' : (isIn ? 'سجّل الدخول لتقديم بلاغ أو متابعة بلاغاتك.' : 'يتطلب تقديم البلاغات حسابًا مسجلًا، للحد من البلاغات الوهمية ولتتمكن من متابعة بلاغك.'),
inBg: a.bg, inFg: a.fg, inSh: a.sh, upBg: b.bg, upFg: b.fg, upSh: b.sh,
pwType: shown ? 'text' : 'password', pwShown: shown, pwHidden: !shown,
pwLabel: shown ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور',
forgotOpen: !!s.forgot,
pickIn: () => this.setState({ tab: 'in', errs: {}, forgot: false }),
pickUp: () => this.setState({ tab: 'up', errs: {}, forgot: false }),
togglePw: () => this.setState({ showPw: !shown }),
forgot: () => this.setState({ forgot: !s.forgot }),
submitIn: (e) => this.submitIn(e),
submitUp: (e) => this.submitUp(e)
};
}
}
