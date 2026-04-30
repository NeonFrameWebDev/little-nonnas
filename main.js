(() => {
  'use strict';

  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* -----------------------------------------------
     LOADER
     1.2s total: wordmark fades in (CSS), rule draws (CSS),
     then loader fades out.
  ----------------------------------------------- */
  const loader = document.getElementById('loader');
  if (loader) {
    const dismiss = () => loader.classList.add('is-done');
    // Dismiss after 1.4s (animation completes at ~1.3s), or immediately on load
    // whichever is later, capped at 2.5s so a stalled resource doesn't trap users
    if (prefersReduced) {
      window.addEventListener('load', dismiss);
      setTimeout(dismiss, 500);
    } else {
      window.addEventListener('load', () => setTimeout(dismiss, 300));
      setTimeout(dismiss, 2400);
    }
  }

  /* -----------------------------------------------
     NAV SCROLL STATE
  ----------------------------------------------- */
  const nav = document.getElementById('nav');
  if (nav) {
    const syncNav = () => nav.classList.toggle('is-scrolled', window.scrollY > 60);
    syncNav();
    window.addEventListener('scroll', syncNav, { passive: true });
  }

  /* -----------------------------------------------
     HERO SCROLL CUE
  ----------------------------------------------- */
  const scrollCue = document.querySelector('.hero__scroll');
  if (scrollCue) {
    const syncCue = () => scrollCue.classList.toggle('is-hidden', window.scrollY > 100);
    syncCue();
    window.addEventListener('scroll', syncCue, { passive: true });
  }

  /* -----------------------------------------------
     HERO PARALLAX (background-position shift only)
     Spec: 0.3 rate, text static. Uses transform on
     the .hero__bg pseudo-element stand-in div.
  ----------------------------------------------- */
  const heroBg = document.querySelector('.hero__bg');
  if (heroBg && !prefersReduced) {
    const onScroll = () => {
      const y = Math.min(window.scrollY, 800) * 0.3;
      heroBg.style.transform = `translate3d(0, ${y}px, 0) scale(1.04)`;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* -----------------------------------------------
     MOBILE MENU
  ----------------------------------------------- */
  const menuBtn   = document.getElementById('menuBtn');
  const mobileMenu = document.getElementById('mobileMenu');
  const menuClose = document.getElementById('menuClose');

  if (menuBtn && mobileMenu) {
    const openMenu = () => {
      mobileMenu.classList.add('is-open');
      mobileMenu.removeAttribute('inert');
      menuBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      menuClose && menuClose.focus();
    };
    const closeMenu = () => {
      mobileMenu.classList.remove('is-open');
      mobileMenu.setAttribute('inert', '');
      menuBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      menuBtn.focus();
    };

    menuBtn.addEventListener('click', openMenu);
    menuClose && menuClose.addEventListener('click', closeMenu);
    mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && mobileMenu.classList.contains('is-open')) closeMenu();
    });
  }

  /* -----------------------------------------------
     SCROLL REVEAL (IntersectionObserver)
     Sections fade in: opacity 0->1, translateY 20->0
     over 400ms ease-out, triggered at 15% visibility.
  ----------------------------------------------- */
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && !prefersReduced) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -32px 0px' });
    reveals.forEach(el => io.observe(el));
  } else {
    // No motion: show everything immediately
    reveals.forEach(el => el.classList.add('is-in'));
  }

  /* -----------------------------------------------
     GALLERY LIGHTBOX
     Click opens full-screen. Keyboard: Escape closes,
     arrows navigate. Touch: swipe-to-dismiss.
  ----------------------------------------------- */
  const lightbox        = document.getElementById('lightbox');
  const lightboxImg     = document.getElementById('lightboxImg');
  const lightboxCaption = document.getElementById('lightboxCaption');
  const lightboxClose   = document.getElementById('lightboxClose');
  const galleryItems    = Array.from(document.querySelectorAll('.gallery__item'));

  let currentIdx = 0;

  const openLightbox = (idx) => {
    if (!lightbox || !lightboxImg) return;
    const item = galleryItems[idx];
    if (!item) return;
    const img    = item.querySelector('img');
    const cap    = item.dataset.caption || '';
    currentIdx = idx;
    lightboxImg.src = img ? img.src : '';
    lightboxImg.alt = img ? img.alt : '';
    if (lightboxCaption) lightboxCaption.textContent = cap;
    lightbox.hidden = false;
    document.body.style.overflow = 'hidden';
    lightboxClose && lightboxClose.focus();
  };

  const closeLightbox = () => {
    if (!lightbox) return;
    lightbox.hidden = true;
    document.body.style.overflow = '';
  };

  const navLightbox = (dir) => {
    const next = (currentIdx + dir + galleryItems.length) % galleryItems.length;
    openLightbox(next);
  };

  galleryItems.forEach((item, idx) => {
    item.addEventListener('click', () => openLightbox(idx));
    item.setAttribute('tabindex', '0');
    item.setAttribute('role', 'button');
    item.setAttribute('aria-label', `View photo: ${item.dataset.caption || ''}`);
    item.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openLightbox(idx);
      }
    });
  });

  lightboxClose && lightboxClose.addEventListener('click', closeLightbox);

  if (lightbox) {
    lightbox.addEventListener('click', e => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  document.addEventListener('keydown', e => {
    if (!lightbox || lightbox.hidden) return;
    if (e.key === 'Escape')       closeLightbox();
    if (e.key === 'ArrowRight')   navLightbox(1);
    if (e.key === 'ArrowLeft')    navLightbox(-1);
  });

  // Touch swipe-to-dismiss on lightbox
  if (lightbox) {
    let touchStartY = 0;
    lightbox.addEventListener('touchstart', e => { touchStartY = e.touches[0].clientY; }, { passive: true });
    lightbox.addEventListener('touchend', e => {
      const delta = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(delta) > 60) closeLightbox();
    }, { passive: true });
  }

  /* -----------------------------------------------
     SMOOTH SCROLL for anchor links
  ----------------------------------------------- */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const id = link.getAttribute('href').slice(1);
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      const top = target.getBoundingClientRect().top + window.scrollY - 72; // nav-h offset
      window.scrollTo({ top, behavior: prefersReduced ? 'auto' : 'smooth' });
    });
  });

})();
