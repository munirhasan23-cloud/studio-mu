(() => {
  'use strict';

  const WHATSAPP_NUMBER = '31617789766';
  const STORAGE_KEY = 'sm-lang';
  const DEFAULT_LANG = 'en';
  const ROTATE_EVERY_MS = 2400;

  const translations = {
    en: {
      title: 'Studio Mu | Web studio for Arabic-speaking businesses',
      logo: 'Studio Mu',
      logo_small: 'WEB STUDIO',
      nav_work: 'Work',
      nav_services: 'Services',
      nav_process: 'Process',
      nav_contact: 'Contact',
      h1: 'Studio <span>Mu</span>',
      lead: 'I build <b>websites and platforms for Arabic-speaking businesses</b>, coded by hand from idea to launch: restaurants, clinics, shops and small companies.',
      rotatorWords: ['Websites', 'Stores', 'Platforms', 'Automation'],
      cta_start: 'Start your project',
      cta_work: 'See the work',
      cap: 'The code workshop',
      back_h: 'What I do',
      b1: 'Fast business websites',
      b2: 'Full stores and platforms',
      b3: 'Automation and AI',
      b4: 'Support after launch',
      work_h: 'Work',
      vh_p: 'A Dutch platform for comparing insurance, energy and mobile plans.',
      mai_p: 'An AI marketing SaaS: campaign plans, social posts, images and marketing emails.',
      services_h: 'Services',
      s1_h: 'Business websites',
      s1_p: 'A fast, tidy site for your restaurant, clinic or company that works great on phones.',
      s2_h: 'Platforms and stores',
      s2_p: 'Booking systems, stores and dashboards with a database and user logins.',
      s3_h: 'Automation and AI',
      s3_p: 'Plug AI into your work: smart replies, analysis and hours saved.',
      about: 'I’m <b>Munir</b>, a freelance web developer. I design and code clean, fast sites, and I sweat the details because your website is <b>your storefront</b>.',
      quote: 'Where Arabic script meets technology.',
      process_h: 'Process',
      st1: 'Idea',
      st2: 'Plan',
      st3: 'Design',
      st4: 'Code',
      st5: 'Review',
      st6: 'Launch',
      stepnote: 'You see and approve every step before I move on to the next.',
      form_h: 'Send me a message',
      ph_name: 'Your name',
      ph_msg: 'Tell me about your project...',
      send: 'Send via WhatsApp',
      call: 'Or call directly:',
      q1: 'How long does a website take?',
      a1: 'A simple business website usually takes about a week. Larger platforms take several weeks. I confirm the timeline in writing before I start.',
      q2: 'How is the price decided?',
      a2: 'Tell me about your idea and I send a clear quote for what you need, with no surprises.',
      q3: 'Will the site work well on phones?',
      a3: 'Yes. I design for phones first, then scale up to bigger screens.',
      q4: 'Do you support Arabic and right-to-left layouts?',
      a4: 'Yes. Arabic sites come out native, with proper fonts, direction and spacing, and can be bilingual or trilingual.',
      q5: 'Is there support after launch?',
      a5: 'Yes. I stay available for changes and maintenance after the site goes live.',
      footer: '© <span id="year"></span> Studio Mu · Made by hand in the Netherlands',
      whatsappMessage: (name, email, message) => 'Hello, I’m ' + name + ' (' + email + ')\n' + message,
    },
    ar: {
      title: 'ستوديو مو | استوديو ويب للشركات الناطقة بالعربية',
      logo: 'ستوديو مو',
      logo_small: 'STUDIO MU',
      nav_work: 'الأعمال',
      nav_services: 'الخدمات',
      nav_process: 'طريقة العمل',
      nav_contact: 'تواصل',
      h1: 'ستوديو <span>مو</span>',
      lead: 'أبني <b>مواقع ومنصات للشركات الناطقة بالعربية</b> بالكود، من الفكرة للإطلاق: مطاعم وعيادات ومتاجر وشركات صغيرة.',
      rotatorWords: ['مواقع', 'متاجر', 'منصّات', 'أتمتة'],
      cta_start: 'ابدأ مشروعك',
      cta_work: 'شاهد الأعمال',
      cap: 'ورشة الكود',
      back_h: 'شو بعمل؟',
      b1: 'مواقع تعريفية سريعة',
      b2: 'متاجر ومنصات كاملة',
      b3: 'أتمتة وذكاء اصطناعي',
      b4: 'دعم بعد الإطلاق',
      work_h: 'الأعمال',
      vh_p: 'منصة هولندية لمقارنة التأمينات والطاقة واشتراكات الجوال.',
      mai_p: 'منصة SaaS للتسويق بالذكاء الاصطناعي: خطط حملات، منشورات سوشيال، صور، ورسائل بريد تسويقية.',
      services_h: 'الخدمات',
      s1_h: 'مواقع تعريفية',
      s1_p: 'موقع سريع ومرتب لمطعمك أو عيادتك أو شركتك، يشتغل ممتاز على الجوال.',
      s2_h: 'منصات ومتاجر',
      s2_p: 'أنظمة حجز ومتاجر ولوحات تحكم بقاعدة بيانات ودخول للمستخدمين.',
      s3_h: 'أتمتة وذكاء اصطناعي',
      s3_p: 'ربط أدوات الذكاء الاصطناعي بشغلك: ردود ذكية، تحليل، وتوفير وقت.',
      about: 'أنا <b>منير</b>، مطوّر ويب مستقل. بصمم وببرمج مواقع نظيفة وسريعة، وبهتم بالتفاصيل لأن الموقع <b>واجهة شغلك</b>.',
      quote: 'حيث الحرف العربي يلتقي بالتقنية.',
      process_h: 'طريقة العمل',
      st1: 'فكرة',
      st2: 'تخطيط',
      st3: 'تصميم',
      st4: 'كود',
      st5: 'مراجعة',
      st6: 'إطلاق',
      stepnote: 'كل خطوة بتشوفها وبتوافق عليها قبل ما أكمل للي بعدها.',
      form_h: 'ابعتلي رسالة',
      ph_name: 'اسمك',
      ph_msg: 'احكيلي عن مشروعك...',
      send: 'إرسال عبر واتساب',
      call: 'أو اتصل مباشرة:',
      q1: 'كم بياخد تنفيذ الموقع؟',
      a1: 'موقع الأعمال البسيط بياخد غالباً حوالي أسبوع، والمنصات الأكبر بتاخد عدة أسابيع. بأكّد لك المدة كتابياً قبل ما أبدأ.',
      q2: 'كيف بتتحدد التكلفة؟',
      a2: 'بتحكيلي عن فكرتك وبعطيك عرض واضح حسب المطلوب، بدون مفاجآت.',
      q3: 'هل الموقع بيشتغل ممتاز على الجوال؟',
      a3: 'أكيد، بصمّم للجوال أولاً وبعدين بوسّعه للشاشات الكبيرة.',
      q4: 'بتدعم اللغة العربية والاتجاه من اليمين؟',
      a4: 'أكيد. المواقع العربية بتطلع أصلية بخطوط واتجاه وتنسيق مظبوط، وممكن تكون ثنائية أو ثلاثية اللغة.',
      q5: 'في دعم بعد الإطلاق؟',
      a5: 'أكيد، بضل معك للتعديلات والصيانة بعد ما يطلع الموقع.',
      footer: '© <span id="year"></span> Studio Mu · صُنع يدوياً في هولندا',
      whatsappMessage: (name, email, message) => 'مرحبا، أنا ' + name + ' (' + email + ')\n' + message,
    },
    nl: {
      title: 'Studio Mu | Webstudio voor Arabischtalige bedrijven',
      logo: 'Studio Mu',
      logo_small: 'WEBSTUDIO',
      nav_work: 'Werk',
      nav_services: 'Diensten',
      nav_process: 'Werkwijze',
      nav_contact: 'Contact',
      h1: 'Studio <span>Mu</span>',
      lead: 'Ik bouw <b>websites en platforms voor Arabischtalige bedrijven</b>, met de hand gecodeerd van idee tot lancering: restaurants, klinieken, winkels en kleine bedrijven.',
      rotatorWords: ['Websites', 'Webshops', 'Platforms', 'Automatisering'],
      cta_start: 'Start je project',
      cta_work: 'Bekijk het werk',
      cap: 'De codewerkplaats',
      back_h: 'Wat ik doe',
      b1: 'Snelle bedrijfswebsites',
      b2: 'Complete webshops en platforms',
      b3: 'Automatisering en AI',
      b4: 'Ondersteuning na de lancering',
      work_h: 'Werk',
      vh_p: 'Een Nederlands platform om verzekeringen, energie en mobiele abonnementen te vergelijken.',
      mai_p: 'Een AI-marketing-SaaS: campagneplannen, social posts, afbeeldingen en marketingmails.',
      services_h: 'Diensten',
      s1_h: 'Bedrijfswebsites',
      s1_p: 'Een snelle, nette website voor je restaurant, kliniek of bedrijf die prima werkt op mobiel.',
      s2_h: 'Platforms en webshops',
      s2_p: 'Reserveringssystemen, webshops en dashboards met een database en gebruikersaccounts.',
      s3_h: 'Automatisering en AI',
      s3_p: 'Zet AI in voor je werk: slimme antwoorden, analyses en tijdwinst.',
      about: 'Ik ben <b>Munir</b>, freelance webontwikkelaar. Ik ontwerp en bouw schone, snelle websites en let op elk detail, want je website is <b>je uithangbord</b>.',
      quote: 'Waar het Arabische schrift technologie ontmoet.',
      process_h: 'Werkwijze',
      st1: 'Idee',
      st2: 'Plan',
      st3: 'Ontwerp',
      st4: 'Code',
      st5: 'Review',
      st6: 'Lancering',
      stepnote: 'Je ziet en keurt elke stap goed voordat ik doorga naar de volgende.',
      form_h: 'Stuur me een bericht',
      ph_name: 'Je naam',
      ph_msg: 'Vertel me over je project...',
      send: 'Verstuur via WhatsApp',
      call: 'Of bel direct:',
      q1: 'Hoe lang duurt het maken van een website?',
      a1: 'Een eenvoudige bedrijfswebsite duurt meestal ongeveer een week. Grotere platforms duren enkele weken. Ik bevestig de planning schriftelijk voordat ik begin.',
      q2: 'Hoe wordt de prijs bepaald?',
      a2: 'Vertel me je idee en ik stuur een duidelijke offerte voor wat je nodig hebt, zonder verrassingen.',
      q3: 'Werkt de website goed op mobiel?',
      a3: 'Ja. Ik ontwerp eerst voor mobiel en schaal daarna op naar grotere schermen.',
      q4: 'Ondersteun je Arabisch en rechts-naar-links teksten?',
      a4: 'Ja. Arabische sites worden native opgebouwd, met de juiste lettertypen, richting en spatiëring, en kunnen twee- of drietalig zijn.',
      q5: 'Is er ondersteuning na de lancering?',
      a5: 'Ja. Ik blijf beschikbaar voor aanpassingen en onderhoud nadat de site live is.',
      footer: '© <span id="year"></span> Studio Mu · Met de hand gemaakt in Nederland',
      whatsappMessage: (name, email, message) => 'Hallo, ik ben ' + name + ' (' + email + ')\n' + message,
    },
  };

  const root = document.documentElement;
  const langButtons = document.querySelectorAll('#lang-switch button');
  let currentLang = DEFAULT_LANG;
  let rotatorTimer = null;

  // Canvas colors come from the stylesheet so the palette has a single source.
  const cssRgb = (name) => getComputedStyle(root).getPropertyValue(`--rgb-${name}`).trim();

  // The address lives in mail.js so it is not hard-coded in the markup.
  function revealEmail() {
    const address = window.SM_MAIL || '';
    if (!address) return;
    const icon = document.getElementById('mail-icon');
    const text = document.getElementById('mail-text');
    icon.href = `mailto:${address}`;
    text.href = `mailto:${address}`;
    text.textContent = address;
    icon.classList.remove('is-hidden');
    text.classList.remove('is-hidden');
  }

  function initialLang() {
    try {
      const fromQuery = new URLSearchParams(location.search).get('lang');
      if (fromQuery && translations[fromQuery]) return fromQuery;
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored && translations[stored]) return stored;
    } catch {
      // Storage access throws in some private-browsing modes; the default language is fine.
    }
    return DEFAULT_LANG;
  }

  function startRotator(words) {
    const box = document.getElementById('rotator');
    const dots = document.getElementById('rotator-dots');
    box.replaceChildren();
    dots.replaceChildren();

    words.forEach((word, i) => {
      const wordEl = document.createElement('span');
      wordEl.className = i === 0 ? 'rotator-word is-active' : 'rotator-word';
      wordEl.textContent = word;
      box.append(wordEl);

      const dot = document.createElement('span');
      dot.className = i === 0 ? 'rotator-dot is-active' : 'rotator-dot';
      dots.append(dot);
    });

    let index = 0;
    clearInterval(rotatorTimer);
    rotatorTimer = setInterval(() => {
      box.children[index].classList.remove('is-active');
      dots.children[index].classList.remove('is-active');
      index = (index + 1) % words.length;
      box.children[index].classList.add('is-active');
      dots.children[index].classList.add('is-active');
    }, ROTATE_EVERY_MS);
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
    langButtons.forEach((button) => {
      button.classList.toggle('is-active', button.dataset.lang === lang);
    });

    // The footer markup is replaced above, so the year is filled in again.
    const year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    startRotator(strings.rotatorWords);

    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Not persisting the choice is acceptable when storage is unavailable.
    }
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

  function initFlipCard() {
    const card = document.getElementById('flip-card');
    const toggle = () => card.classList.toggle('is-flipped');
    card.addEventListener('click', toggle);
    card.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        toggle();
      }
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

  function initReveal() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));
  }

  function startSky(dpr) {
    const canvas = document.getElementById('sky-canvas');
    const ctx = canvas.getContext('2d');
    const colors = [cssRgb('cyan'), cssRgb('gold'), cssRgb('violet'), cssRgb('white')];
    const particles = [];
    let width = 0;
    let height = 0;
    let pointerX = 0;
    let pointerY = 0;

    function resize() {
      width = innerWidth;
      height = innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    addEventListener('resize', resize);

    // Fewer stars on small screens keeps phones smooth.
    const count = innerWidth < 600 ? 70 : 130;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.4 + 0.3,
        speed: Math.random() * 0.00006 + 0.00002,
        alpha: Math.random() * 0.5 + 0.15,
        color: colors[Math.floor(Math.random() * colors.length)],
        phase: Math.random() * 6,
      });
    }

    addEventListener('pointermove', (event) => {
      pointerX = event.clientX / width - 0.5;
      pointerY = event.clientY / height - 0.5;
    }, { passive: true });

    // With reduced motion the sky is drawn once and then stays still.
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

    function frame(time) {
      ctx.clearRect(0, 0, width, height);
      particles.forEach((p) => {
        p.y -= p.speed * 16;
        if (p.y < -0.02) {
          p.y = 1.02;
          p.x = Math.random();
        }
        const twinkle = 0.6 + 0.4 * Math.sin(time * 0.001 + p.phase);
        ctx.fillStyle = `rgba(${p.color},${p.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(p.x * width + pointerX * p.r * 16, p.y * height + pointerY * p.r * 16, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      if (!still) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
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
    button.addEventListener('click', () => applyLanguage(button.dataset.lang));
  });
  initMenu();
  initFlipCard();
  startClock();
  initContactForm();
  initReveal();

  const dpr = Math.min(devicePixelRatio || 1, 2);
  startSky(dpr);
  drawSpirals(dpr);
  applyLanguage(initialLang());
})();
