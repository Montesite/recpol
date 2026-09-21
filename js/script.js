// ============ WhatsApp helper ============
const WHATSAPP_NUMBER = '5511947442886';

function openWhatsApp(message) {
  const url = `https://wa.me/${WHATSAPP_NUMBER}${message ? '?text=' + encodeURIComponent(message) : ''}`;
  const go = () => window.open(url, '_blank');

  if (typeof gtag !== 'undefined') {
    gtag('event', 'conversion_event_contact_1', {
      event_callback: go,
      event_timeout: 2000,
    });
  } else {
    go();
  }
}

// ============ Header scroll + mobile menu ============
(function initHeader() {
  const header = document.querySelector('.site-header');
  const menuBtn = document.querySelector('.mobile-menu-btn');
  const panel = document.querySelector('.mobile-panel');
  const overlay = document.querySelector('.mobile-overlay');
  const closeBtn = document.querySelector('.mobile-panel-header button');

  function onScroll() {
    if (!header) return;
    if (window.scrollY > 10) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  }
  window.addEventListener('scroll', onScroll);
  onScroll();

  function openMenu() {
    panel && panel.classList.add('is-open');
    overlay && overlay.classList.add('is-open');
    menuBtn && menuBtn.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }
  function closeMenu() {
    panel && panel.classList.remove('is-open');
    overlay && overlay.classList.remove('is-open');
    menuBtn && menuBtn.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      if (panel && panel.classList.contains('is-open')) closeMenu();
      else openMenu();
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);
  if (overlay) overlay.addEventListener('click', closeMenu);

  document.querySelectorAll('.mobile-nav a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  window.addEventListener('resize', () => {
    if (window.innerWidth >= 768) closeMenu();
  });
})();

// ============ Smooth anchor scroll with header offset (same page only) ============
(function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href').substring(1);
      if (!targetId) return;
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;
      e.preventDefault();
      window.scrollTo({
        top: targetEl.offsetTop - 70,
        behavior: 'smooth'
      });
    });
  });

  if (window.location.hash) {
    const id = window.location.hash.substring(1);
    const el = document.getElementById(id);
    if (el) {
      window.addEventListener('load', () => {
        window.scrollTo({ top: el.offsetTop - 70, behavior: 'auto' });
      });
    }
  }
})();

// ============ Generic slide carousel (nylon process + product images) ============
function initCarousel(root) {
  const trackWrap = root.querySelector('.carousel-track-wrap');
  const track = root.querySelector('.carousel-track');
  if (!trackWrap || !track) return;

  const slides = Array.from(track.children);
  const dotsWrap = root.querySelector('.carousel-dots');
  const prevBtn = root.querySelector('.carousel-nav.prev');
  const nextBtn = root.querySelector('.carousel-nav.next');
  let index = 0;

  function update() {
    track.style.transform = `translateX(-${index * 100}%)`;
    if (dotsWrap) {
      Array.from(dotsWrap.children).forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
      });
    }
  }

  function goTo(i) {
    index = (i + slides.length) % slides.length;
    update();
  }

  if (dotsWrap) {
    slides.forEach((_, i) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', `Ir para slide ${i + 1}`);
      dot.addEventListener('click', () => goTo(i));
      dotsWrap.appendChild(dot);
    });
  }

  if (prevBtn) prevBtn.addEventListener('click', () => goTo(index - 1));
  if (nextBtn) nextBtn.addEventListener('click', () => goTo(index + 1));

  if (slides.length <= 1) {
    if (prevBtn) prevBtn.style.display = 'none';
    if (nextBtn) nextBtn.style.display = 'none';
  }

  update();

  if (root.dataset.autoplay === 'true' && slides.length > 1) {
    let autoplayId = setInterval(() => goTo(index + 1), 5000);
    root.addEventListener('mouseenter', () => clearInterval(autoplayId));
    root.addEventListener('mouseleave', () => {
      autoplayId = setInterval(() => goTo(index + 1), 5000);
    });
  }
}

(function initAllCarousels() {
  document.querySelectorAll('.carousel').forEach(initCarousel);
})();

// ============ Reveal on scroll (IntersectionObserver) ============
(function initReveal() {
  const items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const delay = parseInt(entry.target.dataset.delay || '0', 10);
        setTimeout(() => entry.target.classList.add('is-visible'), delay);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.2 });

  items.forEach(item => observer.observe(item));
})();

// ============ Video fallback (hide broken <video> and show a message) ============
(function initVideoFallback() {
  document.querySelectorAll('video[data-fallback]').forEach(video => {
    video.addEventListener('error', () => {
      video.style.display = 'none';
      const fallback = document.createElement('p');
      fallback.className = 'fallback-note';
      fallback.innerHTML = 'Vídeo não disponível no momento. Entre em contato conosco para mais informações.';
      video.parentNode.appendChild(fallback);
    });
  });
})();

// ============ WhatsApp float + header CTA ============
(function initWhatsAppButtons() {
  document.querySelectorAll('.js-whatsapp').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openWhatsApp(btn.dataset.message || '');
    });
  });
})();
