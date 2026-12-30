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
      nav_work: 'Work',
      nav_services: 'Services',
      nav_company: 'Company',
      nav_contact: 'Contact',
      menu: 'Menu',
      h1: 'Websites and software for growing businesses',
      hero_p: 'Studio Munir designs and builds websites, online stores and custom software, in English, Dutch and Arabic.',
      cta_start: 'Start a project',
      cta_work: 'See our work',
      wa_start: 'Hello Studio Munir, I would like to start a project.',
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
      work_h: 'Work',
      compare_h: 'Comparison platform',
      compare_alt: 'Comparison platform on a phone: search and comparison categories',
      compare_p: 'A Dutch platform for comparing insurance, energy and mobile plans.',
      marketing_h: 'AI marketing platform',
      marketing_alt: 'AI marketing platform: tools for campaigns, social posts, images and emails',
      marketing_p: 'An AI marketing SaaS: campaign plans, social posts, images and marketing emails.',
      estate_alt: 'Real estate website homepage: a residential tower rising from an empty plot to a finished glass building',
      estate_h: 'Real estate website',
      estate_p: 'A real estate website with a rotating 3D property gallery and a tower that builds as you scroll.',
      fashion_alt: 'Women’s fashion website homepage: a 3D fitting room and a wall of garments with prices',
      fashion_h: 'Women’s fashion website',
      fashion_p: 'A women’s fashion store with a 3D fitting room: tap a garment to see it on the model.',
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
      process_h: 'Process',
      aria_language: 'Language',
      aria_nav: 'Main',
      footer: '© <span id="year"></span> Studio Munir · Enschede, the Netherlands',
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
      nav_work: 'أعمالنا',
      nav_services: 'خدماتنا',
      nav_company: 'الشركة',
      nav_contact: 'تواصل معنا',
      menu: 'القائمة',
      h1: 'مواقع وبرمجيات للشركات الطموحة',
      hero_p: 'ستوديو منير يصمّم ويبني مواقع ومتاجر إلكترونية وبرمجيات حسب الطلب، بالعربية والإنجليزية والهولندية.',
      cta_start: 'ابدأ مشروعك',
      cta_work: 'شاهد أعمالنا',
      wa_start: 'مرحباً ستوديو منير، أريد أن أبدأ مشروعاً.',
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
      work_h: 'الأعمال',
      compare_h: 'منصة مقارنة',
      compare_alt: 'منصة المقارنة على الهاتف: البحث وفئات المقارنة',
      compare_p: 'منصة هولندية لمقارنة التأمينات والطاقة واشتراكات الجوال.',
      marketing_h: 'منصة تسويق بالذكاء الاصطناعي',
      marketing_alt: 'منصة تسويق بالذكاء الاصطناعي: أدوات للحملات والمنشورات والصور ورسائل البريد',
      marketing_p: 'منصة SaaS للتسويق بالذكاء الاصطناعي: خطط حملات، منشورات سوشيال، صور، ورسائل بريد تسويقية.',
      estate_alt: 'الصفحة الرئيسية لموقع عقاري: برج سكني يرتفع من أرض فارغة حتى مبنى زجاجي مكتمل',
      estate_h: 'موقع عقاري',
      estate_p: 'موقع عقاري فيه معرض عقارات ثلاثي الأبعاد يدور، وبرج يُبنى أمامك أثناء التمرير.',
      fashion_alt: 'الصفحة الرئيسية لموقع أزياء نسائية: غرفة قياس ثلاثية الأبعاد وجدار من الملابس بأسعارها',
      fashion_h: 'موقع أزياء نسائية',
      fashion_p: 'متجر أزياء نسائية فيه غرفة قياس ثلاثية الأبعاد: اضغط على أي قطعة لتراها على العارضة.',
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
      process_h: 'طريقة العمل',
      aria_language: 'اللغة',
      aria_nav: 'القائمة الرئيسية',
      footer: '© <span id="year"></span> ستوديو منير · إنسخيده، هولندا',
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
      nav_work: 'Werk',
      nav_services: 'Diensten',
      nav_company: 'Bedrijf',
      nav_contact: 'Contact',
      menu: 'Menu',
      h1: 'Websites en software voor groeiende bedrijven',
      hero_p: 'Studio Munir ontwerpt en bouwt websites, webshops en software op maat, in het Nederlands, Engels en Arabisch.',
      cta_start: 'Start een project',
      cta_work: 'Bekijk ons werk',
      wa_start: 'Hallo Studio Munir, ik wil graag een project starten.',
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
      work_h: 'Werk',
      compare_h: 'Vergelijkingsplatform',
      compare_alt: 'Vergelijkingsplatform op een telefoon: zoeken en vergelijkingscategorieën',
      compare_p: 'Een Nederlands platform om verzekeringen, energie en mobiele abonnementen te vergelijken.',
      marketing_h: 'AI-marketingplatform',
      marketing_alt: 'AI-marketingplatform: tools voor campagnes, social posts, afbeeldingen en e-mails',
      marketing_p: 'Een AI-marketing-SaaS: campagneplannen, social posts, afbeeldingen en marketingmails.',
      estate_alt: 'Homepage van een vastgoedwebsite: een woontoren die van leeg terrein uitgroeit tot een glazen gebouw',
      estate_h: 'Vastgoedwebsite',
      estate_p: 'Een vastgoedwebsite met een draaiende 3D-galerij van panden en een woontoren die tijdens het scrollen verrijst.',
      fashion_alt: 'Homepage van een website voor damesmode: een 3D-paskamer en een wand met kleding en prijzen',
      fashion_h: 'Website voor damesmode',
      fashion_p: 'Een webshop voor damesmode met een 3D-paskamer: tik op een kledingstuk en zie het aan het model.',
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
      process_h: 'Werkwijze',
      aria_language: 'Taal',
      aria_nav: 'Hoofdmenu',
      footer: '© <span id="year"></span> Studio Munir · Enschede, Nederland',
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

  // The markup carries the English message, so the links work before and without this script.
  const whatsappLink = (message) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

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
    document.querySelectorAll('[data-wa]').forEach((link) => {
      link.href = whatsappLink(strings[link.dataset.wa]);
    });
    langButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    });

    // The footer markup is replaced above, so the year is filled in again.
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    // js/site-check.js builds its report from these strings and redraws it on a switch.
    document.dispatchEvent(new CustomEvent('langchange', { detail: { lang, strings } }));
  }

  // On small screens the links fold away behind one button; wide screens hide the button in CSS.
  function initMenu() {
    const button = document.getElementById('menu-button');
    const nav = document.getElementById('site-nav');
    const setOpen = (open) => {
      button.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
    };
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    // A link jumps down the page, so the panel would otherwise stay open over the section.
    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || button.getAttribute('aria-expanded') !== 'true') return;
      setOpen(false);
      button.focus();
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

  revealEmail();
  langButtons.forEach((button) => {
    button.addEventListener('click', () => {
      applyLanguage(button.dataset.lang);
      saveChoice(button.dataset.lang);
    });
  });
  initMenu();
  initReveal();

  applyLanguage(initialLang());
})();
