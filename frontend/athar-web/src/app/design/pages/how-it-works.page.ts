import { Component } from '@angular/core';
import { DcHowItWorks } from '../gen/how-it-works/how-it-works';
import { DcMobileHowItWorks } from '../gen/mobile-how-it-works/mobile-how-it-works';

/** The design's desktop and mobile versions; CSS shows one of them by screen width. */
@Component({
  selector: 'page-how-it-works',
  imports: [DcHowItWorks, DcMobileHowItWorks],
  template: `
    <div class="rsp-desk"><dc-how-it-works /></div>
    <div class="rsp-mob"><dc-mobile-how-it-works /></div>
  `
})
export class HowItWorksPage {}
