---
layout: default
permalink: /cv/
title: CV
nav: true
nav_order: 5
cv_pdf: /assets/pdf/Leyi_Sheng_CV.pdf
---

<header class="section-heading cv-heading">
  <h1 class="post-title">{{ page.title }}</h1>
  <div class="cv-actions">
    <a href="{{ page.cv_pdf | relative_url }}" target="_blank" rel="noopener">Open PDF <i class="ti ti-arrow-up-right" aria-hidden="true"></i></a>
    <a href="{{ page.cv_pdf | relative_url }}" download><i class="ti ti-download" aria-hidden="true"></i> Download CV</a>
  </div>
</header>

<object data="{{ page.cv_pdf | relative_url }}" type="application/pdf" aria-label="Leyi Sheng's curriculum vitae" class="cv-preview">
  <p><a href="{{ page.cv_pdf | relative_url }}">View the CV as a PDF</a></p>
</object>
