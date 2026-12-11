// @ts-nocheck
// Generated from the Athar design file Terms.dc.html by tools/dc2ng.py.
// The logic below is the design's own component logic, kept as written.
import { Component } from '@angular/core';
import { DcBase } from '../../dc-base';

const PV_IDS = ['about', 'account', 'reports', 'accuracy', 'review', 'matching', 'use', 'data', 'limits', 'updates', 'contact'];

@Component({
  selector: 'dc-terms',
  templateUrl: './terms.html',
  styleUrl: './terms.css'
})
export class DcTerms extends DcBase {
componentDidMount() {
this._pvTick = () => {
if (this._pvRaf) return;
this._pvRaf = requestAnimationFrame(() => {
this._pvRaf = 0;
let cur = PV_IDS[0];
for (const id of PV_IDS) {
const el = document.getElementById('pv-' + id);
if (el && el.getBoundingClientRect().top <= 170) cur = id;
}
const doc = document.documentElement;
if (window.scrollY > 0 && window.innerHeight + window.scrollY >= doc.scrollHeight - 4) {
const last = document.getElementById('pv-' + PV_IDS[PV_IDS.length - 1]);
if (last && last.getBoundingClientRect().top < window.innerHeight) cur = PV_IDS[PV_IDS.length - 1];
}
if (cur !== ((this.state || {}).active || PV_IDS[0])) this.setState({ active: cur });
});
};
window.addEventListener('scroll', this._pvTick, { passive: true });
window.addEventListener('resize', this._pvTick);
this._pvTick();
}
componentWillUnmount() {
window.removeEventListener('scroll', this._pvTick);
window.removeEventListener('resize', this._pvTick);
}
renderVals() {
const cur = {};
const act = (this.state || {}).active || PV_IDS[0];
for (const id of PV_IDS) cur[id] = id === act ? 'true' : 'false';
return { cur };
}
}
