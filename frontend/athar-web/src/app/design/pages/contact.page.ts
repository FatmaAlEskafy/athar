import { Component } from '@angular/core';
import { DcContact } from '../gen/contact/contact';
import { DcMobileContact } from '../gen/mobile-contact/mobile-contact';

/** The design's desktop and mobile versions; CSS shows one of them by screen width. */
@Component({
  selector: 'page-contact',
  imports: [DcContact, DcMobileContact],
  template: `
    <div class="rsp-desk"><dc-contact /></div>
    <div class="rsp-mob"><dc-mobile-contact /></div>
  `
})
export class ContactPage {}
