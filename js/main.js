(() => {
  'use strict';

  // Reveal styles hang on this class, so without scripts every section simply stays visible.
  document.documentElement.classList.add('has-js');

  const WHATSAPP_NUMBER = '31617789766';
  // Shared with js/lang-init.js, which reads it before the first paint.
  const CHOICE_KEY = 'sm-lang-choice';
  const DEFAULT_LANG = 'en';

  const translations = {
    en: {
      title: 'Studio Munir | Websites and software for growing businesses',
      logo: 'Studio Munir',
      logo_small: 'WEB STUDIO',
      nav_check: 'Free check',
      nav_work: 'Work',
      nav_services: 'Services',
      nav_process: 'Process',
      nav_contact: 'Contact',
      h1: 'Studio Munir',
      hero_sub: 'Websites and software for growing businesses',
      hero_whatsapp: 'WhatsApp',
      hero_drag: 'Drag to turn',
      check_kicker: 'FREE TOOL · NO SIGNUP',
      check_h: 'Check your website',
      check_lead: 'Paste your website address. The tool opens your page, runs 16 checks for search, mobile, trust and contact, and shows exactly what it found.',
      check_label: 'Website address',
      check_button: 'Check my site',
      check_privacy: 'No signup. We don’t keep your report; only the domain and score are logged.',
      check_tag_search: 'Search',
      check_tag_mobile: 'Mobile',
      check_tag_trust: 'Trust',
      check_tag_contact: 'Contact',
      check_retry: 'Try again in a moment.',
      check_group_search: 'Search basics',
      check_group_trust: 'Mobile and trust',
      check_offer_h: 'Want these fixed?',
      check_whatsapp: 'Send report on WhatsApp',
      work_kicker: 'FEATURED WORK',
      work_h: 'Work',
      compare_h: 'Comparison platform',
      compare_alt: 'Comparison platform on a phone: search and comparison categories',
      compare_p: 'A Dutch platform for comparing insurance, energy and mobile plans.',
      marketing_h: 'AI marketing platform',
      marketing_alt: 'AI marketing platform: tools for campaigns, social posts, images and emails',
      marketing_p: 'An AI marketing SaaS: campaign plans, social posts, images and marketing emails.',
      badge_estates: '3D Real Estate Website',
      badge_store: '3D Online Store',
      estate_alt: 'Real estate website homepage: a residential tower rising from an empty plot to a finished glass building',
      estate_h: 'Real estate website',
      estate_p: 'A real estate website with a rotating 3D property gallery and a tower that builds as you scroll.',
      fashion_alt: 'Women’s fashion website homepage: a 3D fitting room and a wall of garments with prices',
      fashion_h: 'Women’s fashion website',
      fashion_p: 'A women’s fashion store with a 3D fitting room: tap a garment to see it on the model.',
      preview_pause: 'Pause preview',
      services_kicker: 'WHAT WE DO',
      services_h: 'Services',
      s1_h: 'Business websites',
      s1_p: 'A fast, tidy website for your restaurant, clinic or company that works great on phones.',
      s2_h: '3D websites',
      s2_p: 'A website with depth and motion that visitors remember, and that stays fast on phones.',
      s3_h: 'Stores, booking and AI',
      s3_p: 'An online store or booking system with a dashboard, plus smart replies and automated tasks.',
      s4_h: 'Fix your current website',
      s4_p: 'We fix errors, slow pages and mobile problems. Your logo and design stay.',
      s5_h: 'Hosting and care',
      s5_p: 'Hosting, updates and small changes every month, so you can focus on your work.',
      location_kicker: 'LOCATION',
      country: 'NETHERLANDS',
      about: 'We are <b>Studio Munir</b>, a web and software company in Enschede, the Netherlands. We design and build clean, fast websites, and we care about the details because your website is <b>the face of your business</b>.',
      quote: 'Where Arabic script meets technology.',
      process_kicker: 'HOW WE WORK',
      workflow_kicker: 'WORKFLOW',
      process_h: 'Process',
      st1: 'Idea',
      st2: 'Plan',
      st3: 'Design',
      st4: 'Code',
      st5: 'Review',
      st6: 'Launch',
      stepnote: 'You see and approve every step before we move on to the next.',
      form_h: 'Send us a message',
      label_name: 'NAME',
      label_email: 'EMAIL',
      label_message: 'MESSAGE',
      ph_name: 'Your name',
      ph_msg: 'Tell us about your project...',
      send: 'Send via WhatsApp',
      call: 'Or call directly:',
      faq_kicker: 'FAQ',
      q1: 'How long does a website take?',
      a1: 'A simple business website usually takes about a week. Larger platforms take several weeks. We confirm the timeline in writing before we start.',
      q2: 'How is the price decided?',
      a2: 'Tell us about your idea and we send a clear quote for what you need, with no surprises.',
      q3: 'Will the site work well on phones?',
      a3: 'Yes. We design for phones first, then scale up to bigger screens.',
      q4: 'Do you support Arabic and right-to-left layouts?',
      a4: 'Yes. Arabic sites come out native, with proper fonts, direction and spacing, and can be bilingual or trilingual.',
      q5: 'Is there support after launch?',
      a5: 'Yes. We stay available for changes and maintenance after the site goes live.',
      aria_language: 'Language',
      aria_menu: 'Menu',
      footer: '© <span id="year"></span> Studio Munir · Enschede, the Netherlands',
      whatsappMessage: (name, email, message) => 'Hello, I’m ' + name + ' (' + email + ')\n' + message,
      siteCheck: {
        loading: 'Checking…',
        notInTime: 'Could not be checked in time.',
        score: (score) => `${score} out of 100`,
        verdicts: { strong: 'Strong', good_base: 'Good base', needs_work: 'Needs work' },
        statuses: { pass: 'Passed', improve: 'Improve', fix: 'Fix', unchecked: 'Not checked' },
        counts: { pass: (n) => `${n} passed`, improve: (n) => `${n} to improve`, fix: (n) => `${n} to fix`, unchecked: (n) => `${n} not checked` },
        errors: {
          invalid_url: 'This does not look like a public web address. Try something like example.com.',
          blocked_address: 'This address points to a private or reserved network, so it cannot be checked.',
          unreachable: 'This site could not be opened. Check the address and try again.',
          timeout: 'The check took too long and was stopped. Try again later.',
          too_large: 'This page is larger than 1.5 MB, so it was not checked.',
          not_html: 'This address does not return a web page (HTML).',
          rate_limited: 'Limit reached: 10 checks an hour from one connection. Try again later.',
          failed: 'The check did not work. Check your connection and try again.',
        },
        whatsappReport: ({ url, score, issues }) => `Hello, I checked my website with your free tool.\n${url}\nScore: ${score}/100\n\nMain points:\n${issues}\n\nCan you help me fix this?`,
        checks: {
          title: {
            title: 'Page title',
            missing: () => 'No page title found',
            length: (p) => `Title "${p.text}" is ${p.length} characters`,
          },
          meta_description: {
            title: 'Meta description',
            missing: () => 'No meta description found',
            length: (p) => `Meta description is ${p.length} characters`,
          },
          h1: {
            title: 'Main heading',
            none: () => 'No <h1> heading found',
            many: (p) => `${p.count} <h1> headings found`,
            one: (p) => `One <h1>: "${p.text}"`,
          },
          image_alt: {
            title: 'Image descriptions',
            none: () => 'No images on the page',
            all: (p) => `${p.total} of ${p.total} images have alt text`,
            missing: (p) => `${p.missing} of ${p.total} images have no alt`,
          },
          canonical: {
            title: 'Canonical link',
            missing: () => 'No canonical link found',
            found: (p) => `Canonical: ${p.href}`,
          },
          html_lang: {
            title: 'Page language',
            missing: () => 'No lang attribute on <html>',
            found: (p) => `Page language is set to "${p.lang}"`,
          },
          indexable: {
            title: 'Visible to search engines',
            meta: () => 'noindex found in a robots meta tag',
            header: (p) => `X-Robots-Tag header says "${p.value}"`,
            ok: () => 'No noindex in meta tags or headers',
          },
          viewport: {
            title: 'Phone layout set',
            missing: () => 'No viewport meta tag found',
            ok: (p) => `Viewport: "${p.value}"`,
            no_device_width: (p) => `Viewport "${p.value}" has no width=device-width`,
          },
          https: {
            title: 'Secure connection',
            https: () => 'The page loads over https',
            http: () => 'The page loads over plain http',
          },
          http_redirect: {
            title: 'http redirects to https',
            no_answer: () => 'The http:// version did not answer',
            redirects: () => 'http:// redirects to https://',
            stays: (p) => `http:// answers with HTTP ${p.code} and stays on http`,
          },
          hsts: {
            title: 'HSTS header',
            found: (p) => `Strict-Transport-Security: ${p.value}`,
            missing: () => 'No Strict-Transport-Security header',
          },
          og_image: {
            title: 'Share preview image',
            missing: () => 'No og:image found',
            found: (p) => `og:image: ${p.url}`,
          },
          favicon: {
            title: 'Site icon',
            link: (p) => `Icon link: ${p.href}`,
            ico: () => '/favicon.ico is reachable',
            missing: () => 'No icon link and no /favicon.ico',
          },
          contact: {
            title: 'Easy to contact',
            whatsapp: (p) => `WhatsApp link: ${p.href}`,
            tel: (p) => `Phone link: ${p.href}`,
            missing: () => 'No WhatsApp or tel: link found',
          },
          robots: {
            title: 'robots.txt',
            found: () => '/robots.txt found',
            html: () => '/robots.txt returns a web page, not a robots file',
            status: (p) => `/robots.txt answers with HTTP ${p.code}`,
            no_answer: () => '/robots.txt did not answer',
          },
          sitemap: {
            title: 'Sitemap',
            robots: (p) => `robots.txt lists ${p.url}`,
            default: () => '/sitemap.xml found',
            missing: () => 'No Sitemap: line in robots.txt and no /sitemap.xml',
          },
        },
      },
    },
    ar: {
      title: 'ستوديو منير | مواقع وبرمجيات للشركات الطموحة',
      logo: 'Studio Munir',
      logo_small: 'WEB STUDIO',
      nav_check: 'فحص مجاني',
      nav_work: 'الأعمال',
      nav_services: 'الخدمات',
      nav_process: 'طريقة العمل',
      nav_contact: 'تواصل',
      h1: 'ستوديو منير',
      hero_sub: 'مواقع وبرمجيات للشركات الطموحة',
      hero_whatsapp: 'واتساب',
      hero_drag: 'اسحب للتدوير',
      check_kicker: 'أداة مجانية · بدون تسجيل',
      check_h: 'افحص موقعك',
      check_lead: 'أدخل عنوان موقعك. تفتح الأداة صفحتك وتُجري 16 فحصًا للبحث والجوال والثقة والتواصل، ثم تعرض لك ما وجدته بالضبط.',
      check_label: 'عنوان الموقع',
      check_button: 'افحص موقعي',
      check_privacy: 'بدون تسجيل. لا نحتفظ بتقريرك؛ يُسجَّل فقط اسم النطاق والنتيجة.',
      check_tag_search: 'البحث',
      check_tag_mobile: 'الجوال',
      check_tag_trust: 'الثقة',
      check_tag_contact: 'التواصل',
      check_retry: 'أعد المحاولة بعد قليل.',
      check_group_search: 'أساسيات البحث',
      check_group_trust: 'الجوال والثقة',
      check_offer_h: 'هل تريد إصلاح هذه النقاط؟',
      check_whatsapp: 'أرسل التقرير عبر واتساب',
      work_kicker: 'أعمال مختارة',
      work_h: 'الأعمال',
      compare_h: 'منصة مقارنة',
      compare_alt: 'منصة المقارنة على الهاتف: البحث وفئات المقارنة',
      compare_p: 'منصة هولندية لمقارنة التأمينات والطاقة واشتراكات الجوال.',
      marketing_h: 'منصة تسويق بالذكاء الاصطناعي',
      marketing_alt: 'منصة تسويق بالذكاء الاصطناعي: أدوات للحملات والمنشورات والصور ورسائل البريد',
      marketing_p: 'منصة SaaS للتسويق بالذكاء الاصطناعي: خطط حملات، منشورات سوشيال، صور، ورسائل بريد تسويقية.',
      badge_estates: 'موقع عقارات ثلاثي الأبعاد',
      badge_store: 'متجر إلكتروني ثلاثي الأبعاد',
      estate_alt: 'الصفحة الرئيسية لموقع عقاري: برج سكني يرتفع من أرض فارغة حتى مبنى زجاجي مكتمل',
      estate_h: 'موقع عقاري',
      estate_p: 'موقع عقاري فيه معرض عقارات ثلاثي الأبعاد يدور، وبرج يُبنى أمامك أثناء التمرير.',
      fashion_alt: 'الصفحة الرئيسية لموقع أزياء نسائية: غرفة قياس ثلاثية الأبعاد وجدار من الملابس بأسعارها',
      fashion_h: 'موقع أزياء نسائية',
      fashion_p: 'متجر أزياء نسائية فيه غرفة قياس ثلاثية الأبعاد: اضغط على أي قطعة لتراها على العارضة.',
      preview_pause: 'إيقاف المعاينة مؤقتًا',
      services_kicker: 'ماذا نقدّم',
      services_h: 'الخدمات',
      s1_h: 'مواقع تعريفية',
      s1_p: 'موقع سريع ومرتّب لمطعمك أو عيادتك أو شركتك، بيشتغل ممتاز على الجوال.',
      s2_h: 'مواقع 3D',
      s2_p: 'موقع بحركة وعمق بيخلي الزائر يتذكّرك، وبيضل سريع على الجوال.',
      s3_h: 'متاجر وحجوزات وذكاء اصطناعي',
      s3_p: 'متجر أو نظام حجز بلوحة تحكم، ومعه ردود ذكية ومهام بتمشي لحالها.',
      s4_h: 'تصليح موقعك الحالي',
      s4_p: 'منصلّح الأخطاء والبطء ومشاكل الجوال، وبيضل شعارك وتصميمك.',
      s5_h: 'استضافة وصيانة',
      s5_p: 'استضافة وتحديثات وتعديلات صغيرة كل شهر، وإنت بتهتم بشغلك.',
      location_kicker: 'الموقع',
      country: 'هولندا',
      about: 'نحن <b>ستوديو منير</b>، شركة مواقع وبرمجيات في إنسخيده بهولندا. بنصمّم وبنبرمج مواقع نظيفة وسريعة، وبنهتم بالتفاصيل لأن الموقع <b>واجهة شغلك</b>.',
      quote: 'حيث الحرف العربي يلتقي بالتقنية.',
      process_kicker: 'كيف نعمل',
      workflow_kicker: 'سير العمل',
      process_h: 'طريقة العمل',
      st1: 'فكرة',
      st2: 'تخطيط',
      st3: 'تصميم',
      st4: 'كود',
      st5: 'مراجعة',
      st6: 'إطلاق',
      stepnote: 'كل خطوة بتشوفها وبتوافق عليها قبل ما نكمل للي بعدها.',
      form_h: 'ابعتلنا رسالة',
      label_name: 'الاسم',
      label_email: 'البريد الإلكتروني',
      label_message: 'الرسالة',
      ph_name: 'اسمك',
      ph_msg: 'احكيلنا عن مشروعك...',
      send: 'إرسال عبر واتساب',
      call: 'أو اتصل مباشرة:',
      faq_kicker: 'الأسئلة الشائعة',
      q1: 'كم بياخد تنفيذ الموقع؟',
      a1: 'موقع الأعمال البسيط بياخد غالباً حوالي أسبوع، والمنصات الأكبر بتاخد عدة أسابيع. بنأكّد لك المدة كتابياً قبل ما نبدأ.',
      q2: 'كيف بتتحدد التكلفة؟',
      a2: 'بتحكيلنا عن فكرتك وبنعطيك عرض واضح حسب المطلوب، بدون مفاجآت.',
      q3: 'هل الموقع بيشتغل ممتاز على الجوال؟',
      a3: 'أكيد، بنصمّم للجوال أولاً وبعدين بنوسّعه للشاشات الكبيرة.',
      q4: 'بتدعموا اللغة العربية والاتجاه من اليمين؟',
      a4: 'أكيد. المواقع العربية بتطلع أصلية بخطوط واتجاه وتنسيق مظبوط، وممكن تكون ثنائية أو ثلاثية اللغة.',
      q5: 'في دعم بعد الإطلاق؟',
      a5: 'أكيد، بنضل معك للتعديلات والصيانة بعد ما يطلع الموقع.',
      aria_language: 'اللغة',
      aria_menu: 'القائمة',
      footer: '© <span id="year"></span> ستوديو منير · إنسخيده، هولندا',
      whatsappMessage: (name, email, message) => 'مرحبا، أنا ' + name + ' (' + email + ')\n' + message,
      // Latin terms here avoid leading or trailing punctuation (no "/robots.txt" or
      // "http://"), because right-to-left text would move it to the wrong side.
      siteCheck: {
        loading: 'جارٍ الفحص…',
        notInTime: 'تعذّر الفحص في الوقت المحدد.',
        score: (score) => `${score} من 100`,
        verdicts: { strong: 'ممتاز', good_base: 'أساس جيد', needs_work: 'يحتاج إلى عمل' },
        statuses: { pass: 'سليم', improve: 'للتحسين', fix: 'للإصلاح', unchecked: 'لم يُفحص' },
        counts: { pass: (n) => `سليم: ${n}`, improve: (n) => `للتحسين: ${n}`, fix: (n) => `للإصلاح: ${n}`, unchecked: (n) => `لم يُفحص: ${n}` },
        errors: {
          // Isolates keep the address left to right inside the Arabic sentence
          invalid_url: 'لا يبدو هذا عنوان موقع عام. جرّب عنوانًا مثل \u2066example.com\u2069',
          blocked_address: 'يشير هذا العنوان إلى شبكة خاصة أو محجوزة، لذلك لا يمكن فحصه.',
          unreachable: 'تعذّر فتح الموقع. تأكد من العنوان وحاول مرة أخرى.',
          timeout: 'استغرق الفحص وقتًا طويلًا فتوقّف. حاول مرة أخرى لاحقًا.',
          too_large: 'حجم هذه الصفحة أكبر من 1.5 ميغابايت، لذلك لم تُفحص.',
          not_html: 'لا يعرض هذا العنوان صفحة ويب (HTML).',
          rate_limited: 'بلغت الحد الأقصى: 10 فحوصات في الساعة من الاتصال نفسه. حاول مرة أخرى لاحقًا.',
          failed: 'لم ينجح الفحص. تأكد من اتصالك بالإنترنت وحاول مرة أخرى.',
        },
        whatsappReport: ({ url, score, issues }) => `مرحبًا، فحصت موقعي بأداتكم المجانية.\n${url}\nالنتيجة: ${score} من 100\n\nأهم النقاط:\n${issues}\n\nهل يمكنكم مساعدتي في إصلاحها؟`,
        checks: {
          title: {
            title: 'عنوان الصفحة',
            missing: () => 'لا يوجد عنوان للصفحة',
            length: (p) => `العنوان "${p.text}"، عدد الأحرف: ${p.length}`,
          },
          meta_description: {
            title: 'وصف الصفحة',
            missing: () => 'لا يوجد وصف للصفحة (meta description)',
            length: (p) => `عدد أحرف الوصف: ${p.length}`,
          },
          h1: {
            title: 'العنوان الرئيسي',
            none: () => 'لا يوجد عنوان رئيسي h1',
            many: (p) => `عدد عناوين h1 في الصفحة: ${p.count}`,
            one: (p) => `عنوان h1 واحد: "${p.text}"`,
          },
          image_alt: {
            title: 'وصف الصور',
            none: () => 'لا توجد صور في الصفحة',
            all: (p) => `الصور التي لها نص بديل: ${p.total} من ${p.total}`,
            missing: (p) => `الصور التي ليس لها نص بديل: ${p.missing} من ${p.total}`,
          },
          canonical: {
            title: 'الرابط الأساسي canonical',
            missing: () => 'لا يوجد رابط canonical',
            found: (p) => `رابط canonical: ${p.href}`,
          },
          html_lang: {
            title: 'لغة الصفحة',
            missing: () => 'لا توجد خاصية lang في وسم html',
            found: (p) => `لغة الصفحة المحددة: "${p.lang}"`,
          },
          indexable: {
            title: 'الظهور في محركات البحث',
            meta: () => 'يوجد noindex في وسم robots',
            header: (p) => `تحتوي ترويسة X-Robots-Tag على "${p.value}"`,
            ok: () => 'لا يوجد noindex في الوسوم أو الترويسات',
          },
          viewport: {
            title: 'إعداد العرض على الجوال',
            missing: () => 'لا يوجد وسم viewport',
            ok: (p) => `وسم viewport: "${p.value}"`,
            no_device_width: (p) => `وسم viewport "${p.value}" لا يحتوي على width=device-width`,
          },
          https: {
            title: 'اتصال آمن',
            https: () => 'تُفتح الصفحة عبر https',
            http: () => 'تُفتح الصفحة عبر http دون تشفير',
          },
          http_redirect: {
            title: 'التحويل من http إلى https',
            no_answer: () => 'لم تستجب نسخة http',
            redirects: () => 'نسخة http تحوّل إلى https',
            stays: (p) => `نسخة http ترد بالرمز HTTP ${p.code} وتبقى على http`,
          },
          hsts: {
            title: 'ترويسة HSTS',
            found: (p) => `ترويسة Strict-Transport-Security: ${p.value}`,
            missing: () => 'لا توجد ترويسة Strict-Transport-Security',
          },
          og_image: {
            title: 'صورة المشاركة',
            missing: () => 'لا توجد صورة og:image',
            found: (p) => `صورة og:image: ${p.url}`,
          },
          favicon: {
            title: 'أيقونة الموقع',
            link: (p) => `رابط الأيقونة: ${p.href}`,
            ico: () => 'ملف favicon.ico متاح',
            missing: () => 'لا يوجد رابط أيقونة ولا ملف favicon.ico',
          },
          contact: {
            title: 'سهولة التواصل',
            whatsapp: (p) => `رابط واتساب: ${p.href}`,
            tel: (p) => `رابط اتصال: ${p.href}`,
            missing: () => 'لا يوجد رابط واتساب ولا رابط اتصال',
          },
          robots: {
            title: 'ملف robots.txt',
            found: () => 'ملف robots.txt موجود',
            html: () => 'عنوان robots.txt يعرض صفحة ويب، وليس ملف robots',
            status: (p) => `ملف robots.txt يرد بالرمز HTTP ${p.code}`,
            no_answer: () => 'لم يستجب ملف robots.txt',
          },
          sitemap: {
            title: 'خريطة الموقع',
            robots: (p) => `مذكورة في ملف robots.txt: ${p.url}`,
            default: () => 'ملف sitemap.xml موجود',
            missing: () => 'لا يوجد سطر Sitemap في ملف robots.txt ولا ملف sitemap.xml',
          },
        },
      },
    },
    nl: {
      title: 'Studio Munir | Websites en software voor groeiende bedrijven',
      logo: 'Studio Munir',
      logo_small: 'WEBSTUDIO',
      nav_check: 'Gratis check',
      nav_work: 'Werk',
      nav_services: 'Diensten',
      nav_process: 'Werkwijze',
      nav_contact: 'Contact',
      h1: 'Studio Munir',
      hero_sub: 'Websites en software voor groeiende bedrijven',
      hero_whatsapp: 'WhatsApp',
      hero_drag: 'Sleep om te draaien',
      check_kicker: 'GRATIS TOOL · GEEN REGISTRATIE',
      check_h: 'Check je website',
      check_lead: 'Plak het adres van je website. De tool opent je pagina, doet 16 controles op vindbaarheid, mobiel, vertrouwen en contact, en laat precies zien wat er is gevonden.',
      check_label: 'Websiteadres',
      check_button: 'Check mijn site',
      check_privacy: 'Geen registratie. We bewaren je rapport niet; alleen het domein en de score worden gelogd.',
      check_tag_search: 'Vindbaarheid',
      check_tag_mobile: 'Mobiel',
      check_tag_trust: 'Vertrouwen',
      check_tag_contact: 'Contact',
      check_retry: 'Probeer het zo opnieuw.',
      check_group_search: 'Basis voor zoekmachines',
      check_group_trust: 'Mobiel en vertrouwen',
      check_offer_h: 'Wil je dit laten oplossen?',
      check_whatsapp: 'Stuur rapport via WhatsApp',
      work_kicker: 'UITGELICHT WERK',
      work_h: 'Werk',
      compare_h: 'Vergelijkingsplatform',
      compare_alt: 'Vergelijkingsplatform op een telefoon: zoeken en vergelijkingscategorieën',
      compare_p: 'Een Nederlands platform om verzekeringen, energie en mobiele abonnementen te vergelijken.',
      marketing_h: 'AI-marketingplatform',
      marketing_alt: 'AI-marketingplatform: tools voor campagnes, social posts, afbeeldingen en e-mails',
      marketing_p: 'Een AI-marketing-SaaS: campagneplannen, social posts, afbeeldingen en marketingmails.',
      badge_estates: '3D-vastgoedwebsite',
      badge_store: '3D-webshop',
      estate_alt: 'Homepage van een vastgoedwebsite: een woontoren die van leeg terrein uitgroeit tot een glazen gebouw',
      estate_h: 'Vastgoedwebsite',
      estate_p: 'Een vastgoedwebsite met een draaiende 3D-galerij van panden en een woontoren die tijdens het scrollen verrijst.',
      fashion_alt: 'Homepage van een website voor damesmode: een 3D-paskamer en een wand met kleding en prijzen',
      fashion_h: 'Website voor damesmode',
      fashion_p: 'Een webshop voor damesmode met een 3D-paskamer: tik op een kledingstuk en zie het aan het model.',
      preview_pause: 'Voorbeeld pauzeren',
      services_kicker: 'WAT WE DOEN',
      services_h: 'Diensten',
      s1_h: 'Bedrijfswebsites',
      s1_p: 'Een snelle, verzorgde website voor je restaurant, praktijk of bedrijf, die perfect werkt op mobiel.',
      s2_h: '3D-websites',
      s2_p: 'Een website met diepte en beweging die bezoekers onthouden en die snel blijft op mobiel.',
      s3_h: 'Webshops, reserveringen en AI',
      s3_p: 'Een webshop of reserveringssysteem met dashboard, plus slimme antwoorden en geautomatiseerde taken.',
      s4_h: 'Je huidige website verbeteren',
      s4_p: 'We lossen fouten, trage pagina\'s en mobiele problemen op. Je logo en ontwerp blijven.',
      s5_h: 'Hosting en onderhoud',
      s5_p: 'Hosting, updates en kleine aanpassingen, elke maand. Jij richt je op je werk.',
      location_kicker: 'LOCATIE',
      country: 'NEDERLAND',
      about: 'Wij zijn <b>Studio Munir</b>, een web- en softwarebedrijf in Enschede. We ontwerpen en bouwen strakke, snelle websites met oog voor detail, want je website is <b>het gezicht van je bedrijf</b>.',
      quote: 'Waar het Arabische schrift technologie ontmoet.',
      process_kicker: 'HOE WE WERKEN',
      workflow_kicker: 'WERKWIJZE',
      process_h: 'Werkwijze',
      st1: 'Idee',
      st2: 'Plan',
      st3: 'Ontwerp',
      st4: 'Code',
      st5: 'Review',
      st6: 'Lancering',
      stepnote: 'Je ziet en keurt elke stap goed voordat we doorgaan naar de volgende.',
      form_h: 'Stuur ons een bericht',
      label_name: 'NAAM',
      label_email: 'E-MAIL',
      label_message: 'BERICHT',
      ph_name: 'Je naam',
      ph_msg: 'Vertel ons over je project...',
      send: 'Verstuur via WhatsApp',
      call: 'Of bel direct:',
      faq_kicker: 'VEELGESTELDE VRAGEN',
      q1: 'Hoe lang duurt het maken van een website?',
      a1: 'Een eenvoudige bedrijfswebsite duurt meestal ongeveer een week. Grotere platforms duren enkele weken. We bevestigen de planning schriftelijk voordat we beginnen.',
      q2: 'Hoe wordt de prijs bepaald?',
      a2: 'Vertel ons je idee en we sturen een duidelijke offerte voor wat je nodig hebt, zonder verrassingen.',
      q3: 'Werkt de website goed op mobiel?',
      a3: 'Ja. We ontwerpen eerst voor mobiel en schalen daarna op naar grotere schermen.',
      q4: 'Ondersteunen jullie Arabisch en rechts-naar-links teksten?',
      a4: 'Ja. Arabische sites worden native opgebouwd, met de juiste lettertypen, richting en spatiëring, en kunnen twee- of drietalig zijn.',
      q5: 'Is er ondersteuning na de lancering?',
      a5: 'Ja. We blijven beschikbaar voor aanpassingen en onderhoud nadat de site live is.',
      aria_language: 'Taal',
      aria_menu: 'Menu',
      footer: '© <span id="year"></span> Studio Munir · Enschede, Nederland',
      whatsappMessage: (name, email, message) => 'Hallo, ik ben ' + name + ' (' + email + ')\n' + message,
      siteCheck: {
        loading: 'Bezig met controleren…',
        notInTime: 'Niet op tijd te controleren.',
        score: (score) => `${score} van de 100`,
        verdicts: { strong: 'Sterk', good_base: 'Goede basis', needs_work: 'Kan beter' },
        statuses: { pass: 'In orde', improve: 'Verbeteren', fix: 'Oplossen', unchecked: 'Niet gecontroleerd' },
        counts: { pass: (n) => `${n} in orde`, improve: (n) => `${n} te verbeteren`, fix: (n) => `${n} op te lossen`, unchecked: (n) => `${n} niet gecontroleerd` },
        errors: {
          invalid_url: 'Dit lijkt geen openbaar webadres. Probeer iets als example.com.',
          blocked_address: 'Dit adres hoort bij een privé- of gereserveerd netwerk en kan niet worden gecontroleerd.',
          unreachable: 'Deze site kon niet worden geopend. Controleer het adres en probeer het opnieuw.',
          timeout: 'De controle duurde te lang en is gestopt. Probeer het later opnieuw.',
          too_large: 'Deze pagina is groter dan 1,5 MB en is daarom niet gecontroleerd.',
          not_html: 'Dit adres geeft geen webpagina (HTML) terug.',
          rate_limited: 'Limiet bereikt: 10 controles per uur vanaf één verbinding. Probeer het later opnieuw.',
          failed: 'De controle is niet gelukt. Controleer je verbinding en probeer het opnieuw.',
        },
        whatsappReport: ({ url, score, issues }) => `Hallo, ik heb mijn website gecontroleerd met jullie gratis tool.\n${url}\nScore: ${score}/100\n\nBelangrijkste punten:\n${issues}\n\nKunnen jullie me helpen dit op te lossen?`,
        checks: {
          title: {
            title: 'Paginatitel',
            missing: () => 'Geen paginatitel gevonden',
            length: (p) => `Titel "${p.text}" is ${p.length} tekens`,
          },
          meta_description: {
            title: 'Metabeschrijving',
            missing: () => 'Geen metabeschrijving gevonden',
            length: (p) => `Metabeschrijving is ${p.length} tekens`,
          },
          h1: {
            title: 'Hoofdkop',
            none: () => 'Geen <h1>-kop gevonden',
            many: (p) => `${p.count} <h1>-koppen gevonden`,
            one: (p) => `Eén <h1>: "${p.text}"`,
          },
          image_alt: {
            title: 'Beschrijving van afbeeldingen',
            none: () => 'Geen afbeeldingen op de pagina',
            all: (p) => `${p.total} van ${p.total} afbeeldingen hebben alt-tekst`,
            missing: (p) => `${p.missing} van ${p.total} afbeeldingen hebben geen alt`,
          },
          canonical: {
            title: 'Canonieke link',
            missing: () => 'Geen canonieke link gevonden',
            found: (p) => `Canoniek: ${p.href}`,
          },
          html_lang: {
            title: 'Paginataal',
            missing: () => 'Geen lang-attribuut op <html>',
            found: (p) => `Paginataal is ingesteld op "${p.lang}"`,
          },
          indexable: {
            title: 'Zichtbaar voor zoekmachines',
            meta: () => 'noindex gevonden in een robots-metatag',
            header: (p) => `De X-Robots-Tag-header bevat "${p.value}"`,
            ok: () => 'Geen noindex in metatags of headers',
          },
          viewport: {
            title: 'Weergave op telefoons ingesteld',
            missing: () => 'Geen viewport-metatag gevonden',
            ok: (p) => `Viewport: "${p.value}"`,
            no_device_width: (p) => `Viewport "${p.value}" heeft geen width=device-width`,
          },
          https: {
            title: 'Beveiligde verbinding',
            https: () => 'De pagina laadt via https',
            http: () => 'De pagina laadt via onbeveiligd http',
          },
          http_redirect: {
            title: 'http verwijst door naar https',
            no_answer: () => 'De http://-versie gaf geen antwoord',
            redirects: () => 'http:// verwijst door naar https://',
            stays: (p) => `http:// antwoordt met HTTP ${p.code} en blijft op http`,
          },
          hsts: {
            title: 'HSTS-header',
            found: (p) => `Strict-Transport-Security: ${p.value}`,
            missing: () => 'Geen Strict-Transport-Security-header',
          },
          og_image: {
            title: 'Afbeelding bij delen',
            missing: () => 'Geen og:image gevonden',
            found: (p) => `og:image: ${p.url}`,
          },
          favicon: {
            title: 'Site-icoon',
            link: (p) => `Link naar icoon: ${p.href}`,
            ico: () => '/favicon.ico is bereikbaar',
            missing: () => 'Geen link naar een icoon en geen /favicon.ico',
          },
          contact: {
            title: 'Makkelijk te bereiken',
            whatsapp: (p) => `WhatsApp-link: ${p.href}`,
            tel: (p) => `Telefoonlink: ${p.href}`,
            missing: () => 'Geen WhatsApp- of tel:-link gevonden',
          },
          robots: {
            title: 'robots.txt',
            found: () => '/robots.txt gevonden',
            html: () => '/robots.txt geeft een webpagina terug, geen robots-bestand',
            status: (p) => `/robots.txt antwoordt met HTTP ${p.code}`,
            no_answer: () => '/robots.txt gaf geen antwoord',
          },
          sitemap: {
            title: 'Sitemap',
            robots: (p) => `robots.txt verwijst naar ${p.url}`,
            default: () => '/sitemap.xml gevonden',
            missing: () => 'Geen Sitemap:-regel in robots.txt en geen /sitemap.xml',
          },
        },
      },
    },
  };

  const root = document.documentElement;
  const langButtons = document.querySelectorAll('#lang-switch button');
  let currentLang = DEFAULT_LANG;

  // Canvas colors come from the stylesheet so the palette has a single source.
  const cssRgb = (name) => getComputedStyle(root).getPropertyValue(`--rgb-${name}`).trim();

  // The address lives in mail.js so it is not hard-coded in the markup.
  function revealEmail() {
    const address = window.SM_MAIL || '';
    if (!address) return;
    const text = document.getElementById('mail-text');
    text.href = `mailto:${address}`;
    text.textContent = address;
    text.classList.remove('is-hidden');
  }

  // js/lang-init.js already chose the language in the head; if it did not run, the markup's
  // own lang applies. Own keys only: "constructor" exists on every object but is no language.
  function initialLang() {
    return Object.hasOwn(translations, root.lang) ? root.lang : DEFAULT_LANG;
  }

  // Only a click is remembered, so a link with ?lang= or the browser language never overrides it.
  function saveChoice(lang) {
    try {
      localStorage.setItem(CHOICE_KEY, lang);
    } catch {
      // Not persisting the choice is acceptable when storage is unavailable.
    }
  }

  function applyLanguage(lang) {
    currentLang = lang;
    const strings = translations[lang];

    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = strings.title;

    document.querySelectorAll('[data-t]').forEach((el) => {
      const value = strings[el.dataset.t];
      if (value != null) el.innerHTML = value;
    });
    document.querySelectorAll('[data-tp]').forEach((el) => {
      const value = strings[el.dataset.tp];
      if (value != null) el.placeholder = value;
    });
    document.querySelectorAll('[data-ta]').forEach((el) => {
      const value = strings[el.dataset.ta];
      if (value != null) el.setAttribute('aria-label', value);
    });
    langButtons.forEach((button) => {
      button.classList.toggle('is-active', button.dataset.lang === lang);
    });

    // The footer markup is replaced above, so the year is filled in again.
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    // js/site-check.js builds its report from these strings and redraws it on a switch.
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang, strings } }));
  }

  function initMenu() {
    const menu = document.getElementById('mobile-menu');
    document.getElementById('menu-button').addEventListener('click', () => {
      menu.classList.toggle('is-open');
    });
    menu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => menu.classList.remove('is-open'));
    });
  }

  function startClock() {
    const clock = document.getElementById('clock');
    const tick = () => {
      try {
        clock.textContent = new Intl.DateTimeFormat('en-GB', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          timeZone: 'Europe/Amsterdam',
        }).format(new Date());
      } catch {
        // Browsers without time-zone support keep the placeholder.
      }
    };
    tick();
    setInterval(tick, 1000);
  }

  function initContactForm() {
    const form = document.getElementById('contact-form');
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = translations[currentLang].whatsappMessage(
        document.getElementById('contact-name').value,
        document.getElementById('contact-email').value,
        document.getElementById('contact-message').value,
      );
      window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`, '_blank');
    });
  }

  // Sections already on screen are shown in this same pass, before any paint, so they never
  // blink out and back in; the rest fade in as they scroll into view.
  function initReveal() {
    const pending = [...document.querySelectorAll('.reveal')].filter((el) => {
      if (el.getBoundingClientRect().top >= innerHeight) return true;
      el.classList.add('is-visible');
      return false;
    });
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    pending.forEach((el) => observer.observe(el));
  }

  // Previews run only while on screen, so off-screen ones cost no bandwidth or battery,
  // and never for visitors who asked for less motion.
  function initPreviews() {
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    const previews = [...document.querySelectorAll('.preview')].map((box) => ({
      video: box.querySelector('video'),
      toggle: box.querySelector('.preview-toggle'),
      visible: false,
    }));

    const sync = (preview) => {
      const pausedByVisitor = preview.toggle.getAttribute('aria-pressed') === 'true';
      if (preview.visible && !pausedByVisitor && !reducedMotion.matches) {
        // play() rejects when the browser blocks or interrupts playback; the poster is a fine fallback.
        preview.video.play().catch(() => {});
      } else {
        preview.video.pause();
      }
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const preview = previews.find((p) => p.video === entry.target);
        preview.visible = entry.isIntersecting;
        sync(preview);
      });
    }, { threshold: 0.25 });

    previews.forEach((preview) => {
      observer.observe(preview.video);
      preview.toggle.addEventListener('click', () => {
        const pausedByVisitor = preview.toggle.getAttribute('aria-pressed') === 'true';
        preview.toggle.setAttribute('aria-pressed', String(!pausedByVisitor));
        sync(preview);
      });
    });

    reducedMotion.addEventListener('change', () => {
      previews.forEach((preview) => {
        sync(preview);
        // load() brings the poster back, so the card is truly still and not frozen mid-frame.
        if (reducedMotion.matches) preview.video.load();
      });
    });
  }

  // Drawn once and left still: the hero laptop is the only moving thing near the top.
  function startSky(dpr) {
    const canvas = document.getElementById('sky-canvas');
    const ctx = canvas.getContext('2d');
    const colors = [cssRgb('cyan'), cssRgb('gold'), cssRgb('violet'), cssRgb('white')];
    // Fewer stars on small screens, so the sky looks as sparse there as on a desktop.
    const stars = Array.from({ length: innerWidth < 600 ? 70 : 130 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.4 + 0.3,
      alpha: Math.random() * 0.5 + 0.15,
      color: colors[Math.floor(Math.random() * colors.length)],
    }));
    let pending = 0;

    // Resizing a canvas clears it, so every resize draws the same stars again.
    function draw() {
      pending = 0;
      const width = innerWidth;
      const height = innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      stars.forEach((star) => {
        ctx.fillStyle = `rgba(${star.color},${star.alpha})`;
        ctx.beginPath();
        ctx.arc(star.x * width, star.y * height, star.r, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    draw();
    // A drag-resize fires many events; one redraw per frame is plenty.
    addEventListener('resize', () => {
      if (!pending) pending = requestAnimationFrame(draw);
    });
  }

  function drawSpirals(dpr) {
    const size = 340;
    const cyan = cssRgb('cyan');
    const gold = cssRgb('gold');

    document.querySelectorAll('.divider-canvas').forEach((canvas) => {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);

      const glow = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      glow.addColorStop(0, `rgba(${cyan},.28)`);
      glow.addColorStop(0.5, `rgba(${cyan},.06)`);
      glow.addColorStop(1, `rgba(${cyan},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, size, size);

      for (let j = 0; j < 260; j++) {
        const angle = j * 0.23;
        const radius = 2 + j * 0.6;
        const x = size / 2 + Math.cos(angle) * radius + (Math.random() - 0.5) * 8;
        // Flattening the y radius tilts the spiral into a galaxy-like ellipse.
        const y = size / 2 + Math.sin(angle) * radius * 0.62 + (Math.random() - 0.5) * 8;
        ctx.fillStyle = `rgba(${j % 5 === 0 ? gold : cyan},${0.15 + Math.random() * 0.5})`;
        ctx.beginPath();
        ctx.arc(x, y, Math.random() * 1.3 + 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  }

  revealEmail();
  langButtons.forEach((button) => {
    button.addEventListener('click', () => {
      applyLanguage(button.dataset.lang);
      saveChoice(button.dataset.lang);
    });
  });
  initMenu();
  startClock();
  initContactForm();
  initReveal();
  initPreviews();

  const dpr = Math.min(devicePixelRatio || 1, 2);
  startSky(dpr);
  drawSpirals(dpr);
  applyLanguage(initialLang());
})();
