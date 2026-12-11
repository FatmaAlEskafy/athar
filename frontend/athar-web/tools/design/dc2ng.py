"""Convert Claude Design .dc.html components into Angular standalone components.

Usage: python3 dc2ng.py <folder with the .dc.html files> src/app/design
Then: python3 ng_patches.py src/app/design/gen

Each DC file X becomes gen/<kebab>/<kebab>.{ts,html,css} with class Dc<X> and selector dc-<kebab>.
The DC logic class is kept verbatim on top of DcBase (state/setState/props/renderVals).
Header/footer imports and the embedded mobile import are stripped from pages: the app shell
renders SiteHeader/MobileHeader and SiteFooter/MobileFooter, and page wrappers render the
desktop and mobile components side by side (.rsp-desk / .rsp-mob).
"""
import json
import os
import re
import sys

SRC, OUT = sys.argv[1], sys.argv[2]

ROUTES = {
    'Main': '/', 'Mobile': '/',
    'MissingList': '/missing', 'MobileMissingList': '/missing',
    'ChildDetail': '/missing', 'MobileChildDetail': '/missing',
    'Report': '/report', 'MobileReport': '/report',
    'SignIn': '/login', 'MobileSignIn': '/login',
    'MyReports': '/my-reports', 'MobileMyReports': '/my-reports',
    'HowItWorks': '/how-we-work', 'MobileHowItWorks': '/how-we-work',
    'About': '/about', 'MobileAbout': '/about',
    'Contact': '/contact', 'MobileContact': '/contact',
    'Privacy': '/privacy', 'MobilePrivacy': '/privacy',
    'Terms': '/terms', 'MobileTerms': '/terms',
}

# Design images live in public/design/<blob id>.<ext>; the design files refer to them as /_blob/<blob id>.
IMAGES = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'design')
BLOBS = {os.path.splitext(f)[0]: f for f in os.listdir(IMAGES)}


def kebab(name):
    return re.sub(r'(?<!^)(?=[A-Z])', '-', name).lower()


def blob_url(m):
    return f'/design/{BLOBS[m.group(1)]}'


def fix_links(text):
    """Design page links (X.dc.html, X.dc.html?query) -> app routes."""
    def rep(m):
        name, query = m.group(1), m.group(2) or ''
        route = ROUTES.get(name)
        if route is None:
            return m.group(0)
        return route + query
    text = re.sub(r'\./([A-Z]\w*)\.dc\.html', r'\1.dc.html', text)
    return re.sub(r'\b([A-Z]\w*)\.dc\.html(\?[^"\'\s]*)?', rep, text)


def esc_text(s):
    return s.replace('@', '&#64;').replace('{', '&#123;').replace('}', '&#125;')


PROP_ATTRS = {'value': 'value', 'checked': 'checked', 'disabled': 'disabled', 'selected': 'selected',
              'readonly': 'readOnly', 'readOnly': 'readOnly', 'required': 'required'}
EVENTS = {'onClick': 'click', 'onSubmit': 'submit', 'onKeyDown': 'keydown', 'onFocus': 'focus',
          'onBlur': 'blur', 'onInput': 'input'}


def expr(path, loops):
    root = path.split('.')[0]
    return path if root in loops else f'v().{path}'


def attr_expr(value, loops):
    parts = re.split(r'(\{\{\s*.*?\s*\}\})', value)
    out = []
    for p in parts:
        if not p:
            continue
        m = re.fullmatch(r'\{\{\s*(.*?)\s*\}\}', p)
        if m:
            out.append(f'({expr(m.group(1), loops)})')
        else:
            out.append("'" + p.replace('\\', '\\\\').replace("'", "\\'") + "'")
    if len(out) == 1 and out[0].startswith('('):
        return out[0][1:-1]
    return ' + '.join(out)


def convert_tag(tag, loops):
    m = re.match(r'<([a-zA-Z][\w:-]*)', tag)
    tname = m.group(1)
    if '{{' not in tag:
        return tag
    def rep(am):
        lead, name, val = am.group(1), am.group(2), am.group(3)
        if '{{' not in val:
            return am.group(0)
        if name.startswith('on') and name[2:3].isupper():
            if name == 'onChange':
                ev = 'input' if tname in ('input', 'textarea') else 'change'
            else:
                ev = EVENTS.get(name, name[2:].lower())
            inner = re.fullmatch(r'\{\{\s*(.*?)\s*\}\}', val).group(1)
            return f'{lead}({ev})="{expr(inner, loops)}($event)"'
        e = attr_expr(val, loops).replace('"', '&quot;')
        if name in PROP_ATTRS and tname in ('input', 'textarea', 'select', 'option', 'button'):
            return f'{lead}[{PROP_ATTRS[name]}]="{e}"'
        return f'{lead}[attr.{name}]="{e}"'
    return re.sub(r'(\s)([\w:.-]+)="([^"]*)"', rep, tag)


def convert_template(t):
    out, loops, stack = [], [], []
    pos = 0
    token = re.compile(r'<!--.*?-->|</?sc-(?:if|for)\b[^>]*>|<[a-zA-Z][^>]*>|</[a-zA-Z][^>]*>|\{\{\s*.*?\s*\}\}', re.S)
    for m in token.finditer(t):
        out.append(esc_text(t[pos:m.start()]))
        tok = m.group(0)
        pos = m.end()
        if tok.startswith('<!--'):
            continue
        if tok.startswith('<sc-if'):
            cond = re.search(r'value="\{\{\s*(.*?)\s*\}\}"', tok).group(1)
            out.append(f'@if ({expr(cond, loops)}) {{')
            stack.append('if')
        elif tok.startswith('<sc-for'):
            lst = re.search(r'list="\{\{\s*(.*?)\s*\}\}"', tok).group(1)
            var = re.search(r'as="(\w+)"', tok).group(1)
            out.append(f'@for ({var} of {expr(lst, loops)}; track $index) {{')
            loops.append(var)
            stack.append('for')
        elif tok.startswith('</sc-'):
            kind = stack.pop()
            if kind == 'for':
                loops.pop()
            out.append('}')
        elif tok.startswith('{{'):
            inner = re.fullmatch(r'\{\{\s*(.*?)\s*\}\}', tok, re.S).group(1)
            out.append('{{ ' + expr(inner, loops) + ' }}')
        elif tok.startswith('</'):
            out.append(tok)
        elif tok.startswith('<'):
            out.append(convert_tag(tok, loops))
        else:
            out.append(tok)
    out.append(esc_text(t[pos:]))
    assert not stack, 'unbalanced sc tags'
    return ''.join(out)


HEADER_WRAP = re.compile(r'<div style="position: sticky; top: 0; z-index: 20">\s*<dc-import name="(SiteHeader|MobileHeader)"([^>]*)></dc-import>\s*</div>')
FOOTER = re.compile(r'<dc-import name="(SiteFooter|MobileFooter)"[^>]*></dc-import>')
MOBILE = re.compile(r'<div class="rsp-mob"><dc-import name="(\w+)"[^>]*></dc-import></div>')


def header_props(attrs):
    props = {}
    for k, v in re.findall(r'([\w-]+)="([^"]*)"', attrs):
        if k.startswith('hint-'):
            continue
        key = re.sub(r'-(\w)', lambda m: m.group(1).upper(), k)
        hv = re.fullmatch(r'\{\{\s*(.*?)\s*\}\}', v)
        if hv:
            val = hv.group(1)
            props[key] = True if val == 'true' else False if val == 'false' else {'$bind': val}
        else:
            props[key] = v
    return props


def convert(name):
    s = open(os.path.join(SRC, name + '.dc.html'), encoding='utf-8').read()
    s = re.sub(r'/_blob/([0-9a-f]{32})', blob_url, s)
    s = fix_links(s)
    helmet = s[s.index('<helmet>'):s.index('</helmet>')]
    css = '\n'.join(re.findall(r'<style>(.*?)</style>', helmet, re.S))
    css = re.sub(r'/\*rsp-start\*/.*?/\*rsp-end\*/', '', css, flags=re.S)
    body = s[s.index('</helmet>') + len('</helmet>'):s.rindex('</x-dc>')]
    meta = {'name': name}
    hm = HEADER_WRAP.search(body)
    if hm:
        meta['header'] = {'component': hm.group(1), 'props': header_props(hm.group(2))}
        body = body[:hm.start()] + body[hm.end():]
    body = FOOTER.sub('', body)
    mm = MOBILE.search(body)
    if mm:
        meta['mobile'] = mm.group(1)
        body = body[:mm.start()] + body[mm.end():]
    # the page root: drop the rsp-desk class (the page wrapper provides it) and the fixed board height
    body = re.sub(r'^(\s*<div) class="rsp-desk"', r'\1', body, count=1)
    body = re.sub(r'(^\s*<div[^>]*?style="[^"]*?)min-height: \d+px;?\s*', r'\1', body, count=1)
    left = [m for m in re.findall(r'<dc-import name="(\w+)"', body)]
    assert not left, f'{name}: unhandled imports {left}'
    html = convert_template(body.strip())

    script = s[s.index('data-dc-script'):]
    script = script[script.index('>') + 1:script.rindex('</script>')]
    ci = script.index('class Component extends DCLogic {')
    pre = script[:ci].strip()
    cls_body = script[ci + len('class Component extends DCLogic {'):].rstrip()
    assert cls_body.endswith('}')
    cls_body = cls_body[:-1]

    k = kebab(name)
    d = os.path.join(OUT, 'gen', k)
    os.makedirs(d, exist_ok=True)
    open(os.path.join(d, k + '.html'), 'w', encoding='utf-8').write(html + '\n')
    open(os.path.join(d, k + '.css'), 'w', encoding='utf-8').write(css.strip() + '\n')
    ts = f"""// @ts-nocheck
// Generated from the Athar design file {name}.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import {{ Component }} from '@angular/core';
import {{ DcBase }} from '../../dc-base';

{pre}

@Component({{
  selector: 'dc-{k}',
  templateUrl: './{k}.html',
  styleUrl: './{k}.css'
}})
export class Dc{name} extends DcBase {{
{cls_body.strip()}
}}
"""
    open(os.path.join(d, k + '.ts'), 'w', encoding='utf-8').write(ts)
    return meta


if __name__ == '__main__':
    names = sys.argv[3:] or sorted(f[:-8] for f in os.listdir(SRC) if f.endswith('.dc.html'))
    metas = {n: convert(n) for n in names}
    json.dump(metas, open(os.path.join(OUT, 'gen', 'meta.json'), 'w'), ensure_ascii=False, indent=1)
    print(json.dumps(metas, ensure_ascii=False))
