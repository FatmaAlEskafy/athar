import { Component } from '@angular/core';
import { DcAbout } from '../gen/about/about';
import { DcMobileAbout } from '../gen/mobile-about/mobile-about';

/** The design's desktop and mobile versions; CSS shows one of them by screen width. */
@Component({
  selector: 'page-about',
  imports: [DcAbout, DcMobileAbout],
  template: `
    <div class="rsp-desk"><dc-about /></div>
    <div class="rsp-mob"><dc-mobile-about /></div>
  `
})
export class AboutPage {}
