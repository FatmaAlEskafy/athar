import { Component } from '@angular/core';
import { DcPrivacy } from '../gen/privacy/privacy';
import { DcMobilePrivacy } from '../gen/mobile-privacy/mobile-privacy';

/** The design's desktop and mobile versions; CSS shows one of them by screen width. */
@Component({
  selector: 'page-privacy',
  imports: [DcPrivacy, DcMobilePrivacy],
  template: `
    <div class="rsp-desk"><dc-privacy /></div>
    <div class="rsp-mob"><dc-mobile-privacy /></div>
  `
})
export class PrivacyPage {}
