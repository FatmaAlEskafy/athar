import { Component } from '@angular/core';
import { DcTerms } from '../gen/terms/terms';
import { DcMobileTerms } from '../gen/mobile-terms/mobile-terms';

/** The design's desktop and mobile versions; CSS shows one of them by screen width. */
@Component({
  selector: 'page-terms',
  imports: [DcTerms, DcMobileTerms],
  template: `
    <div class="rsp-desk"><dc-terms /></div>
    <div class="rsp-mob"><dc-mobile-terms /></div>
  `
})
export class TermsPage {}
