import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-about',
  imports: [RouterLink],
  template: `
    <section class="at-hero">
      <div class="at-container at-hero__in">
        <nav class="at-crumb" aria-label="مسار التنقل">
          <a routerLink="/">الرئيسية</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">من نحن</span>
        </nav>
        <h1>معًا من أجل أطفالنا</h1>
        <p>
          أثر منصة ويب عربية تجمع بلاغات الأطفال المفقودين والأطفال المعثور عليهم في مكان واحد
          منظم، وتساعد الجهات المختصة على مراجعة هذه البلاغات والربط بين الحالات المتشابهة.
        </p>
        <span class="at-hero__mark" aria-hidden="true">أ</span>
      </div>
    </section>

    <section class="at-section">
      <div class="at-container">
        <div class="at-grid at-grid--3">
          <article class="at-card">
            <h3>المشكلة</h3>
            <p class="at-muted">
              عند فقد طفل، تنتشر المعلومات عادة في منشورات متفرقة على مواقع التواصل، وقد تكون غير
              مكتملة أو غير موثقة. ويصعب الربط بين بلاغ عن طفل مفقود ومعلومة عن طفل عُثر عليه في
              مكان آخر، وقد تُنشر بيانات وصور حساسة للأطفال دون أي ضوابط.
            </p>
          </article>
          <article class="at-card">
            <h3>الحل</h3>
            <p class="at-muted">
              منصة تستقبل البلاغات بنموذج موحد، وتعرضها على الجهة المختصة لمراجعتها قبل نشر أي
              معلومة، وتستخدم المطابقة الذكية لمقارنة بلاغات الأطفال المفقودين ببلاغات الأطفال
              المعثور عليهم، وترتيب الحالات المحتملة حسب درجة التشابه.
            </p>
          </article>
          <article class="at-card">
            <h3>الهدف</h3>
            <p class="at-muted">
              تقريب المسافة بين الطفل وأسرته، عبر معلومات منظمة وموثقة تصل إلى الجهة المختصة، مع
              حماية خصوصية الأطفال والأسر.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="at-section--tight" style="background: var(--cream-warm)">
      <div class="at-container">
        <div class="at-head">
          <h2>ما نحرص عليه</h2>
          <p>قواعد ثابتة تحكم كل ما يُنشر على أثر.</p>
        </div>
        <div class="at-grid at-grid--2">
          <div class="at-notice">
            <span aria-hidden="true">•</span>
            <span>لا يُنشر أي بلاغ إلا بعد اعتماد الجهة المختصة.</span>
          </div>
          <div class="at-notice">
            <span aria-hidden="true">•</span>
            <span>بلاغات الأطفال المعثور عليهم لا تُنشر للعامة، وتصل للجهة المختصة فقط.</span>
          </div>
          <div class="at-notice">
            <span aria-hidden="true">•</span>
            <span>المطابقة الذكية تقترح حالات متشابهة لمراجعتها، ولا تحدد هوية أي طفل.</span>
          </div>
          <div class="at-notice">
            <span aria-hidden="true">•</span>
            <span>أثر لا يغني عن تحرير محضر رسمي في قسم الشرطة.</span>
          </div>
        </div>
      </div>
    </section>

    <section class="at-section">
      <div class="at-container">
        <div class="at-closing">
          <h2>بجهودنا المشتركة <span class="at-gold-word">تكتمل العائلات</span></h2>
          <p class="at-muted" style="max-width: 60ch; margin: 0 auto var(--space-6)">
            إذا كان لديك أي معلومة عن طفل مفقود أو طفل عُثر عليه، فتقديم البلاغ هو الخطوة الأولى.
          </p>
          <div class="at-row" style="justify-content: center">
            <a class="at-btn at-btn--primary at-btn--lg" routerLink="/report">أبلغ الآن</a>
            <a class="at-btn at-btn--outline at-btn--lg" routerLink="/contact">تواصل معنا</a>
          </div>
        </div>
      </div>
    </section>
  `
})
export class About {}
