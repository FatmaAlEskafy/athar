// @ts-nocheck
// Generated from the Athar design file MobileMissingList.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';



@Component({
  selector: 'dc-mobile-missing-list',
  templateUrl: './mobile-missing-list.html',
  styleUrl: './mobile-missing-list.css'
})
export class DcMobileMissingList extends DcBase {
renderVals() {
// Fictional demo records for design review only. Not real reports.
const demoCases = this.props.cases || [{"k": 1, "name": "يوسف أحمد", "age": "7 سنوات", "ageN": 7, "days": 3, "gov": "الغربية", "since": "3 أيام", "avatar": "/design/8d36d77c5e90db1d7528b6996942b97e.jpg", "alt": "صورة توضيحية لطفل"}, {"k": 2, "name": "مريم محمود", "age": "5 سنوات", "ageN": 5, "days": 7, "gov": "القاهرة", "since": "أسبوع", "avatar": "/design/6891a5ada5f97ffef4fc76e6ff65a7eb.jpg", "alt": "صورة توضيحية لطفلة"}, {"k": 3, "name": "آدم طارق", "age": "8 سنوات", "ageN": 8, "days": 5, "gov": "الجيزة", "since": "5 أيام", "avatar": "/design/89ab3dee746d6ceea9021c02ffc37176.jpg", "alt": "صورة توضيحية لطفل"}, {"k": 4, "name": "سلمى خالد", "age": "6 سنوات", "ageN": 6, "days": 14, "gov": "الإسكندرية", "since": "أسبوعين", "avatar": "/design/fb69b89f20fa66944a2f08c7d2047b00.jpg", "alt": "صورة توضيحية لطفلة"}, {"k": 5, "name": "عمر حسن", "age": "9 سنوات", "ageN": 9, "days": 2, "gov": "الدقهلية", "since": "يومين", "avatar": "/design/c6a092d2007d8f2b2ce77d12e3fd796f.jpg", "alt": "صورة توضيحية لطفل"}, {"k": 6, "name": "ليلى إبراهيم", "age": "4 سنوات", "ageN": 4, "days": 4, "gov": "الشرقية", "since": "4 أيام", "avatar": "/design/7a145c1942e7659cd3512e7d4bcd3e4c.jpg", "alt": "صورة توضيحية لطفلة"}, {"k": 7, "name": "كريم مصطفى", "age": "10 سنوات", "ageN": 10, "days": 10, "gov": "أسيوط", "since": "10 أيام", "avatar": "/design/51cc0d3555acf9720fd3183773ae7e75.jpg", "alt": "صورة توضيحية لطفل"}, {"k": 8, "name": "جنى سامح", "age": "7 سنوات", "ageN": 7, "days": 6, "gov": "المنوفية", "since": "6 أيام", "avatar": "/design/9d9af5605754c925b9d8374dc06d9c72.jpg", "alt": "صورة توضيحية لطفلة"}, {"k": 9, "name": "زياد وليد", "age": "6 سنوات", "ageN": 6, "days": 21, "gov": "القليوبية", "since": "3 أسابيع", "avatar": "/design/69de08dd22cb545b54b5848c283104ed.jpg", "alt": "صورة توضيحية لطفل"}];
const forceEmpty = this.props.empty === true || this.props.empty === "true";
const st = this.state || {};
const gov = st.gov || ""; const q = String(st.q || "").trim(); const age = st.age || ""; const since = st.since || ""; const sort = st.sort || "new";
const norm = (t) => String(t).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").toLowerCase();
const ageOk = (n) => { if (!age) return true; const [lo, hi] = age.split("-").map(Number); return n >= lo && n <= hi; };
const sinceOk = (d) => { if (!since) return true; if (since === "31+") return d > 30; return d <= Number(since); };
const serverFiltered = this.props.serverFiltered === true;
const list = (forceEmpty ? [] : serverFiltered ? demoCases : demoCases.filter((c) => (!gov || c.gov === gov) && (!q || norm(c.name).includes(norm(q))) && ageOk(c.ageN) && sinceOk(c.days))).sort((x, y) => (sort === "old" ? y.days - x.days : x.days - y.days));
const per = 3; const pages = Math.max(1, Math.ceil(list.length / per));
const page = Math.min(pages, Math.max(1, st.page || 1));
const go = (n) => () => this.setState({ page: Math.min(pages, Math.max(1, n)) });
const cur = (n) => (page === n ? "page" : "false");
const IDS = { q: "mq", gov: "mgov", age: "mage", since: "msince", sort: "msort" };
const notify = (next) => { const cb = this.props.onFilterChange; if (typeof cb === "function") { try { cb(next); } catch (err) {} } };
const readVal = (id) => { const el = document.getElementById(id); return el ? String(el.value || "") : ""; };
const pick = (v) => (v && v !== "all" ? v : "");
const readAll = () => ({ gov: pick(readVal(IDS.gov)), age: pick(readVal(IDS.age)), since: pick(readVal(IDS.since)), sort: readVal(IDS.sort) || "new" });
const onFilter = () => { const next = readAll(); this.setState({ ...next, page: 1 }); notify({ q, gov: next.gov, age: next.age, since: next.since, sort: next.sort }); };
const doSearch = () => { const next = { ...readAll(), q: readVal(IDS.q).trim() }; this.setState({ ...next, page: 1 }); notify({ q: next.q, gov: next.gov, age: next.age, since: next.since, sort: next.sort }); };
const clearFilters = () => { [["gov", "all"], ["age", "all"], ["since", "all"], ["q", ""]].forEach(([k, v]) => { const el = document.getElementById(IDS[k]); if (el) el.value = v; }); this.setState({ gov: "", q: "", age: "", since: "", page: 1 }); notify({ q: "", gov: "", age: "", since: "", sort: readVal(IDS.sort) || "new" }); };
const ageText = { "0-4": "من 0 إلى 4 سنوات", "5-8": "من 5 إلى 8 سنوات", "9-12": "من 9 إلى 12 سنة", "13-17": "من 13 إلى 17 سنة" };
const sinceText = { "3": "آخر 3 أيام", "7": "آخر أسبوع", "14": "آخر أسبوعين", "30": "آخر شهر", "31+": "أكثر من شهر" };
const label = [gov, age ? ageText[age] : "", since ? sinceText[since] : "", q ? "«" + q + "»" : ""].filter(Boolean).join("، ");
const total = serverFiltered ? Number(this.props.total != null ? this.props.total : list.length) : list.length;
const isEmpty = total === 0;
return { cases: list.slice((page - 1) * per, page * per), isEmpty, hasResults: !isEmpty, total, page, pages, has2: pages >= 2, has3: pages >= 3, cur1: cur(1), cur2: cur(2), cur3: cur(3), go1: go(1), go2: go(2), go3: go(3), goPrev: go(page - 1), goNext: go(page + 1), atFirst: page === 1 ? "true" : "false", atLast: page === pages ? "true" : "false", onFilter, doSearch, clearFilters, pickChild: (ev) => { const el = ev && ev.target && ev.target.closest ? ev.target.closest("[data-k]") : null; if (el) { try { window.localStorage.setItem("athar-child", el.getAttribute("data-k")); } catch (err) {} } }, hasFilter: !!(gov || q || age || since), filterLabel: label };
}
}
