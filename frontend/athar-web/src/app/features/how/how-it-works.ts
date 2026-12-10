import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-how-it-works',
  imports: [RouterLink],
  template: `
    <section class="at-hero">
      <div class="at-container at-hero__in">
        <nav class="at-crumb" aria-label="مسار التنقل">
          <a routerLink="/">الرئيسية</a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">كيف نعمل</span>
        </nav>
        <h1>كيف يعمل أثر؟</h1>
        <p>من تقديم البلاغ إلى مراجعته والبحث عن حالات متشابهة، هذه هي الخطوات بالترتيب.</p>
        <span class="at-hero__mark" aria-hidden="true">أ</span>
      </div>
    </section>

    <section class="at-section">
      <div class="at-container">
        <div class="at-grid at-grid--2">
          <article class="at-card at-card--pad-lg">
            <span class="at-chip" aria-hidden="true">1</span>
            <h3>تقديم البلاغ</h3>
            <p class="at-muted">
              تملأ نموذجًا واحدًا ببيانات الطفل: الاسم والعمر أو سنة الميلاد والنوع والمحافظة
              والمنطقة وتاريخ الواقعة ووقتها ووصف الملابس وأي تفاصيل تساعد على التعرف عليه، مع
              بيانات التواصل مع مقدّم البلاغ.
            </p>
          </article>

          <article class="at-card at-card--pad-lg">
            <span class="at-chip" aria-hidden="true">2</span>
            <h3>مراجعة الجهة المختصة</h3>
            <p class="at-muted">
              تراجع الجهة المختصة كل بلاغ وتعتمده أو ترفضه مع ذكر السبب. لا يظهر أي بلاغ في
              قائمة الأطفال المفقودين قبل الاعتماد.
            </p>
          </article>

          <article class="at-card at-card--pad-lg">
            <span class="at-chip" aria-hidden="true">3</span>
            <h3>المطابقة الذكية</h3>
            <p class="at-muted">
              عند المراجعة تقارن المنصة البلاغ ببلاغات الأطفال المعثور عليهم، وتعطي كل حالة
              محتملة درجة تشابه مبنية على تقارب العمر والنوع والمحافظة والمنطقة وقرب تاريخ
              الواقعة وتشابه الوصف. الجهة المختصة هي التي تراجع النتائج وتقرر.
            </p>
          </article>

          <article class="at-card at-card--pad-lg">
            <span class="at-chip" aria-hidden="true">4</span>
            <h3>إغلاق الحالة</h3>
            <p class="at-muted">
              بعد التحقق، تسجل الجهة المختصة أن الطفل عاد إلى أسرته وتغلق الحالة.
            </p>
          </article>
        </div>
      </div>
    </section>

    <section class="at-section--tight" style="background: var(--cream-warm)">
      <div class="at-container">
        <div class="at-head">
          <h2>قبل أن تبلغ</h2>
        </div>
        <div class="at-notice">
          <span aria-hidden="true">•</span>
          <span>
            في حالة الطوارئ اتصل بالشرطة على <a href="tel:122">122</a> فورًا. أثر لا يغني عن
            تحرير محضر رسمي، ولا يتخذ إجراءات بنفسه.
          </span>
        </div>
        <div class="at-notice" style="margin-top: var(--space-3)">
          <span aria-hidden="true">•</span>
          <span>
            بلاغات الأطفال المعثور عليهم لا تُنشر للعامة. تصل إلى الجهة المختصة فقط، وتُستخدم في
            المراجعة والمطابقة.
          </span>
        </div>
      </div>
    </section>

    <section class="at-section">
      <div class="at-container">
        <div class="at-closing">
          <h2>جاهز لتقديم بلاغ؟</h2>
          <div class="at-row" style="justify-content: center; margin-top: var(--space-6)">
            <a class="at-btn at-btn--primary at-btn--lg" routerLink="/report">أبلغ الآن</a>
            <a class="at-btn at-btn--outline at-btn--lg" routerLink="/missing">ابحث عن طفل</a>
          </div>
        </div>
      </div>
    </section>
  `
})
export class HowItWorks {}
