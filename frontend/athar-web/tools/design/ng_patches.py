"""Wire the generated design components to the real API. Run after dc2ng.py.

Each patch is an exact text replacement that must match, so a design change that
moves the code fails loudly here instead of silently dropping the wiring.
"""
import os
import re
import sys

GEN = sys.argv[1]


def patch(rel, pairs, regex=False):
    p = os.path.join(GEN, rel)
    s = open(p, encoding='utf-8').read()
    for a, b in pairs:
        if regex:
            s2, n = re.subn(a, b, s)
        else:
            n = s.count(a)
            s2 = s.replace(a, b)
        assert n >= 1, f'{rel}: no match for {a[:80]!r}'
        s = s2
    open(p, 'w', encoding='utf-8').write(s)


def link_cards(rel):
    """Cards that the design links to the list page now link to the child's own page."""
    def rep(m):
        tag, var = m.group(0), m.group(1)
        return tag.replace(' href="/missing"', f' [attr.href]="{var}.href || \'/missing\'"')
    p = os.path.join(GEN, rel)
    s = open(p, encoding='utf-8').read()
    s2, n = re.subn(r'<a\b(?=[^>]*\shref="/missing")(?=[^>]*\[attr\.data-k\]="(\w+)\.k")[^>]*>', rep, s)
    assert n >= 1, f'{rel}: no card links'
    open(p, 'w', encoding='utf-8').write(s2)


# ---- Missing children list: real reports instead of the design's demo cards ----
for f in ['missing-list/missing-list.ts', 'mobile-missing-list/mobile-missing-list.ts']:
    patch(f, [('const demoCases = [', 'const demoCases = this.props.cases || [')])
for f in ['missing-list/missing-list.html', 'mobile-missing-list/mobile-missing-list.html']:
    link_cards(f)

# ---- Child page: the report from the URL, other reports as «بلاغات أخرى» ----
for f in ['child-detail/child-detail.ts', 'mobile-child-detail/mobile-child-detail.ts']:
    patch(f, [
        ('const ALL = [', 'const ALL = this.props.all && this.props.all.length ? this.props.all : ['),
        ('const c = ALL.find((x) => x.k === Number(st.k)) || ALL[0];',
         'const c = this.props.current || ALL.find((x) => x.k === Number(st.k)) || ALL[0];'),
        ('const related = [1, 2, 3].map((n) => ALL[(i + n) % ALL.length]);',
         'const related = this.props.related || [1, 2, 3].map((n) => ALL[(i + n) % ALL.length]);'),
    ])
for f in ['child-detail/child-detail.html', 'mobile-child-detail/mobile-child-detail.html']:
    link_cards(f)

# ---- Home: «أحدث البلاغات» from the API ----
for f in ['main/main.ts', 'mobile/mobile.ts']:
    patch(f, [('repAr: repPick([', 'repAr: repPick(this.props.repAr || ['),
              ('repEn: repPick([', 'repEn: repPick(this.props.repEn || [')])
for f in ['main/main.html', 'mobile/mobile.html']:
    link_cards(f)

# ---- Report form: send to POST /api/reports, number comes back from the server ----
SEND = """if (this.state.sending) return;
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
let ph = rpDigits(this.val('phone')).replace(/[\\s()-]/g, '');
if (ph.indexOf('+20') === 0) ph = '0' + ph.slice(3); else if (ph.indexOf('0020') === 0) ph = '0' + ph.slice(4);
fd.append('Type', m ? 'Missing' : 'Found');
fd.append('ChildName', m ? this.val('m_name') : 'طفل لم يُعرف اسمه');
fd.append('Age', rpDigits(this.val(m ? 'm_age' : 'f_age')));
fd.append('Gender', this.val(m ? 'm_gender' : 'f_gender') === 'female' ? 'Female' : 'Male');
fd.append('Governorate', this.val(m ? 'm_gov' : 'f_gov'));
fd.append('Area', place.slice(0, 120));
if (place.length > 120) fd.append('Description', place);
fd.append('IncidentDate', this.val(m ? 'm_since' : 'f_date'));
const marks = this.val('marks');
if (marks) fd.append('Clothing', marks.slice(0, 500));
fd.append('ReporterName', this.props.reporterName || 'مقدّم البلاغ');
fd.append('ReporterPhone', ph);
const file = document.getElementById(RP_PHOTO);
if (file && file.files && file.files[0] && !(this.state && this.state.photoErr)) fd.append('Photo', file.files[0]);
return fd;
}"""
OLD = """const no = 'ATH-26-' + String(1100 + Math.floor(Math.random() * 8900));
this.save(no, type);
this.setState({ sent: true, sentType: type, reportNo: no, errors: {}, tried: false, photoName: '', photoErr: '' });
setTimeout(() => { const h = document.getElementById(RP_DONE); if (h) { if (h.scrollIntoView) h.scrollIntoView({ block: 'center' }); if (h.focus) h.focus(); } }, 0);
}"""
for f in ['report/report.ts', 'mobile-report/mobile-report.ts']:
    patch(f, [
        (OLD, SEND),
        # the API needs a phone number to reach the reporter, so it is required here too
        ("if (ph && !/^01[0125][0-9]{8}$/.test(ph)) e.phone", "if (!/^01[0125][0-9]{8}$/.test(ph)) e.phone"),
        ("hasErrors: !!s.tried && Object.keys(e).length > 0,",
         "hasErrors: !!s.tried && (Object.keys(e).length > 0 || !!s.serverErr),\n"
         "summaryText: s.serverErr || 'راجع الحقول المعلّمة باللون الأحمر، ثم أرسل البلاغ مرة أخرى.',\n"
         "sending: !!s.sending,"),
    ])
for f in ['report/report.html', 'mobile-report/mobile-report.html']:
    patch(f, [
        ('راجع الحقول المعلّمة باللون الأحمر، ثم أرسل البلاغ مرة أخرى.', '{{ v().summaryText }}'),
        ('class="rp-submit" (click)="v().submit($event)"', 'class="rp-submit" [disabled]="v().sending" (click)="v().submit($event)"'),
    ])

# ---- Sign in / sign up: the real auth API ----
AUTH = """_auth(kind, payload) {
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
renderVals() {"""
for f, P in [('sign-in/sign-in.ts', ''), ('mobile-sign-in/mobile-sign-in.ts', 'mb-')]:
    patch(f, [
        ("this.setState({ errs: {}, done: 'in' });",
         f"this._auth('in', {{ email: id, password: siVal('{P}in-pw') }});"),
        ("this.setState({ errs: {}, done: 'up' });",
         f"this._auth('up', {{ fullName: siVal('{P}up-name'), phoneNumber: ph, email: em, password: pw }});"),
        ('renderVals() {', AUTH),
    ])

# ---- Header: authority accounts go to their queue; signed-in users can sign out ----
for f in ['site-header/site-header.ts', 'mobile-header/mobile-header.ts']:
    patch(f, [
        ('cta: signedIn ?', 'cta: this.props.ctaHref ? { label: this.props.ctaLabel, href: this.props.ctaHref } : signedIn ?'),
        ('ctaBorder:', "showLogout: signedIn, logout: () => { if (typeof this.props.onLogout === 'function') this.props.onLogout(); },\nctaBorder:"),
    ])
LOGOUT_DESK = ('@if (v().showLogout) {<button type="button" (click)="v().logout($event)" '
               '[attr.style]="\'min-height: 40px; padding: 0 4px; border: none; background: transparent; font-family: inherit; '
               'font-size: 13px; font-weight: 500; cursor: pointer; color: \' + v().text">خروج</button>}')
patch('site-header/site-header.html', [(r'(<a class="ah-cta"[^>]*>\{\{ v\(\)\.cta\.label \}\}</a>)', r'\1' + LOGOUT_DESK)], regex=True)
LOGOUT_MOB = ('@if (v().showLogout) {<button type="button" class="ah-mbtn ah-mout" (click)="v().logout($event)" '
              'style="box-sizing: border-box; min-height: 50px; border-radius: 9999px; background: transparent; '
              'border: 1px solid #d3d9e1; color: #0b1f3a; font-family: inherit; font-size: 16px; font-weight: 600; cursor: pointer">'
              'تسجيل الخروج</button>}')
patch('mobile-header/mobile-header.html', [(r'(<a class="ah-mbtn ah-mout"[^>]*>.*?</a>)', r'\1' + LOGOUT_MOB)], regex=True)
print('patched')

# ---- Mobile menu: the header stays mounted across pages, so close it after each navigation ----
patch('mobile-header/mobile-header.ts', [
    ('componentDidMount() {', "componentDidMount() {\nthis._onNav = () => { if (this.state && this.state.menu) this.setState({ menu: false }); };\nwindow.addEventListener('athar-nav', this._onNav);"),
    ('componentWillUnmount() {', "componentWillUnmount() {\nwindow.removeEventListener('athar-nav', this._onNav);"),
])
print('patched menu')

# ---- Report form: up to three photos, shrunk in the browser (the API takes them as Photos) ----
PICK = """pickPhoto(ev) {
const input = ev && ev.target ? ev.target : null;
const picked = input && input.files ? Array.from(input.files) : [];
if (!picked.length) return;
const errors = Object.assign({}, (this.state || {}).errors || {});
const fail = (msg) => { this._photos = []; errors.photo = msg; this.setState({ photoName: '', photoErr: msg, errors }); };
if (picked.some((f) => !/^image\\/(jpeg|png|webp)$/.test(f.type || ''))) { fail('اختر صورًا بصيغة JPG أو PNG أو WebP.'); return; }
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
renderVals() {"""
OLD_PICK = re.compile(r"pickPhoto\(ev\) \{\n.*?\n\}\nrenderVals\(\) \{", re.S)
for f, pid in [('report/report.ts', 'photo'), ('mobile-report/mobile-report.ts', 'mphoto')]:
    p = os.path.join(GEN, f)
    s = open(p, encoding='utf-8').read()
    s, n = OLD_PICK.subn(lambda m: PICK, s)
    assert n == 1, f
    open(p, 'w', encoding='utf-8').write(s)
    patch(f, [
        ("const file = document.getElementById(RP_PHOTO);\nif (file && file.files && file.files[0] && !(this.state && this.state.photoErr)) fd.append('Photo', file.files[0]);",
         "for (const photo of (this._photos || [])) fd.append('Photos', photo);"),
        ("fd.append('ReporterPhone', ph);", "fd.append('ReporterPhone', ph);\nthis._lastPhone = ph;"),
        ("send(this.buildForm(type)).then((no) => {\nthis.save(no, type);",
         "send(this.buildForm(type)).then((no) => {\nthis.save(no, type);\nthis._photos = [];\nconst picker = document.getElementById(RP_PHOTO); if (picker) picker.value = '';"),
        # «بلاغاتي» asks the API for the live status of each saved report, which needs the phone on it
        ("const rec = { id: 'n' + no, kind: type, no,", "const rec = { id: 'n' + no, kind: type, no, phone: this._lastPhone || '',"),
        ("list.slice(0, 5)", "list.slice(0, 20)"),
    ])
for f in ['report/report.html', 'mobile-report/mobile-report.html']:
    patch(f, [
        ('type="file" accept="image/jpeg,image/png"', 'type="file" accept="image/jpeg,image/png,image/webp" multiple'),
        ('اسحب الصورة هنا أو اختر ملفًا', 'اسحب الصور هنا أو اختر ملفات'),
        ('الصيغ المسموح بها: JPG أو PNG، بحد أقصى 5MB', 'حتى 3 صور بصيغة JPG أو PNG أو WebP'),
    ])

# ---- Child page: the «لديك معلومة» form sends a lead to the authority; up to three photos ----
LEAD = """submit() {
if (this.state && this.state.sending) return;
const val = (id) => { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; };
const msg = val('{P}msg');
const phone = val('{P}phone').replace(/[\\s-]/g, '');
const errors = {};
if (!msg) errors.msg = 'اكتب المعلومة التي لديك.';
else if (msg.length < 10) errors.msg = 'اكتب تفاصيل أكثر، 10 أحرف على الأقل.';
if (!phone) errors.phone = 'اكتب رقم هاتف للتواصل، تحتاجه الجهة المختصة للتحقق من المعلومة.';
else if (!/^01[0125][0-9]{8}$/.test(phone)) errors.phone = 'اكتب رقم موبايل مصري صحيح من 11 رقمًا يبدأ بـ 01.';
const ok = Object.keys(errors).length === 0;
this.setState({ errors, sent: false, serverErr: '' });
if (!ok) {
const first = ['msg', 'phone'].find((k) => errors[k]);
const el = document.getElementById(first === 'msg' ? '{P}msg' : '{P}phone');
if (el) el.focus();
return;
}
const send = this.props.sendLead;
if (!send) { this.setState({ ready: true }); return; }
this.setState({ sending: true });
send({ phone, note: msg }).then(() => {
for (const id of ['{P}msg', '{P}phone']) { const el = document.getElementById(id); if (el) el.value = ''; }
this.setState({ sending: false, sent: true });
}, (m) => this.setState({ sending: false, serverErr: m || 'تعذّر إرسال المعلومة. حاول مرة أخرى.' }));
}
share() {"""
OLD_SUBMIT = re.compile(r"submit\(\) \{\n.*?\n\}\nshare\(\) \{", re.S)
THUMBS = ('@if (v().hasThumbs) {<div style="position: absolute; bottom: 14px; inset-inline-start: 14px; display: flex; gap: 8px">'
          '@for (t of v().cThumbs; track t.i) {<button type="button" (click)="v().pickThumb(t.i)" [attr.aria-pressed]="t.on" '
          '[attr.aria-label]="\'الصورة \' + (t.i + 1)" [attr.style]="\'width: 52px; height: 52px; padding: 0; border-radius: 10px; overflow: hidden; '
          'cursor: pointer; background: #e7eff7; border: 2px solid \' + (t.on === \'true\' ? \'#d4a359\' : \'rgba(255, 255, 255, 0.95)\')">'
          '<img [attr.src]="t.src" alt="" style="display: block; width: 100%; height: 100%; object-fit: cover"></button>}</div>}')
for f, P in [('child-detail/child-detail.ts', ''), ('mobile-child-detail/mobile-child-detail.ts', 'm')]:
    p = os.path.join(GEN, f)
    s = open(p, encoding='utf-8').read()
    s, n = OLD_SUBMIT.subn(lambda m: LEAD.replace('{P}', P), s)
    assert n == 1, f
    open(p, 'w', encoding='utf-8').write(s)
    patch(f, [
        ("showReady: !!(this.state && this.state.ready),",
         "showReady: !!(this.state && this.state.ready), leadSent: !!st.sent, leadErr: st.serverErr || '', hasLeadErr: !!st.serverErr, sending: !!st.sending,"),
        ("cImg: c.img,",
         "cImg: (c.imgs && c.imgs[st.pi || 0]) || c.img, hasThumbs: !!(c.imgs && c.imgs.length > 1), "
         "cThumbs: (c.imgs || []).map((src, i) => ({ src, i, on: i === (st.pi || 0) ? 'true' : 'false' })), "
         "pickThumb: (i) => this.setState({ pi: i }),"),
    ])
for f, P in [('child-detail/child-detail.html', ''), ('mobile-child-detail/mobile-child-detail.html', 'm')]:
    p = os.path.join(GEN, f)
    s = open(p, encoding='utf-8').read()
    star = re.search(r'<label for="' + P + r'msg"[^>]*>المعلومة (<span aria-hidden="true"[^>]*>\*</span>)</label>', s).group(1)
    s, n = re.subn(r'(<label for="' + P + r'phone"[^>]*>رقم الهاتف للتواصل)(</label>)', lambda m: m.group(1) + ' ' + star + m.group(2), s)
    assert n == 1, f
    s, n = re.subn(r'@if \(v\(\)\.showReady\) \{\n(<div role="status"[^>]*>)(<svg.*?</svg>)<span[^>]*>البيانات مكتملة، لكن خدمة إرسال المعلومات لم تُفعّل بعد على المنصة\.</span></div>\n\}',
                   lambda m: (m.group(0) + '\n@if (v().leadSent) {\n' + m.group(1) + m.group(2)
                              + '<span>وصلت معلومتك إلى الجهة المختصة، وستراجعها وتتواصل معك إذا احتاجت.</span></div>\n}'
                              + '\n@if (v().hasLeadErr) {\n' + m.group(1).replace('role="status"', 'role="alert"') + m.group(2)
                              + '<span>{{ v().leadErr }}</span></div>\n}'), s, flags=re.S)
    assert n == 1, f + ' status'
    s, n = re.subn(r'(\(click\)="v\(\)\.submit\(\$event\)")', r'[disabled]="v().sending" \1', s)
    assert n == 1, f + ' button'
    s, n = re.subn(r'(بلاغ معتمد من الجهة المختصة</span>\n)(</div>)', lambda m: m.group(1) + THUMBS + '\n' + m.group(2), s, count=1)
    assert n == 1, f + ' thumbs'
    open(p, 'w', encoding='utf-8').write(s)

# ---- «بلاغاتي»: the reports sent from this device, with their live status from the API ----
for f in ['my-reports/my-reports.ts', 'mobile-my-reports/mobile-my-reports.ts']:
    patch(f, [
        ("const noReports = !!(this.state && this.state.empty);\nconst all = noReports ? [] : ((this.state && this.state.extra) || []).concat(MR_REPORTS);",
         "const real = this.props.reports;\nconst noReports = real ? real.length === 0 : !!(this.state && this.state.empty);\n"
         "const all = real ? real : (noReports ? [] : ((this.state && this.state.extra) || []).concat(MR_REPORTS));"),
        ("statusLabel: s.t,", "statusLabel: r.statusText || s.t,"),
        ("items, hasItems:", "isReal: !!real, items, hasItems:"),
        ("note: MR_NOTE[r.kind][r.status],", "note: r.noteText || MR_NOTE[r.kind][r.status],"),
    ])
for f in ['my-reports/my-reports.html', 'mobile-my-reports/mobile-my-reports.html']:
    patch(f, [
        ('class="mr-out" href="/missing"', 'class="mr-out" [attr.href]="r.href || \'/missing\'"'),
        ('<span>البلاغات المعروضة في هذه الصفحة تجريبية لأغراض العرض والاختبار فقط، ولا تمثل بلاغات حقيقية.</span>',
         '<span>@if (v().isReal) {تظهر هنا البلاغات التي أرسلتها من هذا الجهاز. لبلاغ أرسلته من جهاز آخر، '
         '<a href="/track" style="color: #0b1f3a; font-weight: 600">تابعه برقم البلاغ</a>.} @else {'
         'البلاغات المعروضة في هذه الصفحة تجريبية لأغراض العرض والاختبار فقط، ولا تمثل بلاغات حقيقية.}</span>'),
    ])
print('patched v2')

# ---- The design marks its demo cards as test data; the app shows real reports, so drop that note ----
for f in ['main/main.html', 'mobile/mobile.html', 'missing-list/missing-list.html', 'mobile-missing-list/mobile-missing-list.html',
          'child-detail/child-detail.html', 'mobile-child-detail/mobile-child-detail.html']:
    p = os.path.join(GEN, f)
    s = open(p, encoding='utf-8').read()
    s, n = re.subn(r'^<p\b[^\n]*تجريبية لأغراض العرض والاختبار فقط[^\n]*</p>\n', '', s, flags=re.M)
    assert n == 1, f + ' demo note'
    open(p, 'w', encoding='utf-8').write(s)
print('patched notes')
