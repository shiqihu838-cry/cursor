/* grilledpixels - 全局脚本 */

(function () {
  'use strict';

  // Loading
  var loading = document.getElementById('loading');
  if (loading) {
    var pct = 0;
    var loadingInterval = setInterval(function () {
      pct += Math.random() * 15 + 5;
      if (pct >= 100) {
        pct = 100;
        clearInterval(loadingInterval);
        loading.querySelector('.loading-text').textContent = '100%';
        setTimeout(function () {
          loading.classList.add('hidden');
        }, 400);
      } else {
        loading.querySelector('.loading-text').textContent = Math.floor(pct) + '%';
      }
    }, 150);
  }

  // Scroll-triggered visibility
  var observerOpts = { threshold: 0.2, rootMargin: '0px 0px -50px 0px' };
  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) entry.target.classList.add('visible');
    });
  }, observerOpts);
  document.querySelectorAll('.about-section, .statement-text, .project-card').forEach(function (el) {
    observer.observe(el);
  });

  // Contact modal (if exists on page)
  var contactModal = document.getElementById('contactModal');
  var modalClose = document.getElementById('modalClose');
  var openContact = document.getElementById('openContact');
  var sayHi = document.getElementById('sayHi');
  var contactForm = document.getElementById('contactForm');
  var formFields = document.getElementById('formFields');
  var thanksMsg = document.getElementById('thanksMsg');
  var btnSend = document.getElementById('btnSend');

  function openModal() {
    if (contactModal) {
      contactModal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  }

  function closeModal() {
    if (contactModal) {
      contactModal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  if (openContact) {
    openContact.addEventListener('click', function (e) {
      e.preventDefault();
      openModal();
    });
  }
  if (sayHi) {
    sayHi.addEventListener('click', function (e) {
      e.preventDefault();
      openModal();
    });
  }
  if (modalClose) modalClose.addEventListener('click', closeModal);
  if (contactModal) {
    contactModal.addEventListener('click', function (e) {
      if (e.target === contactModal) closeModal();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal();
      var projectDetail = document.getElementById('projectDetail');
      if (projectDetail) projectDetail.classList.remove('active');
    }
  });

  if (contactForm && formFields && thanksMsg && btnSend) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      btnSend.textContent = 'Sending…';
      setTimeout(function () {
        formFields.classList.add('hide');
        thanksMsg.classList.add('show');
        btnSend.textContent = 'Send';
        setTimeout(function () {
          closeModal();
          formFields.classList.remove('hide');
          thanksMsg.classList.remove('show');
        }, 2000);
      }, 800);
    });
  }

  // Project expand layer
  var projectDetail = document.getElementById('projectDetail');
  var projectDetailClose = document.getElementById('projectDetailClose');
  document.querySelectorAll('.btn-expand').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (projectDetail) {
        projectDetail.classList.add('active');
        document.body.style.overflow = 'hidden';
      }
    });
  });
  if (projectDetailClose && projectDetail) {
    projectDetailClose.addEventListener('click', function () {
      projectDetail.classList.remove('active');
      document.body.style.overflow = '';
    });
    projectDetail.addEventListener('click', function (e) {
      if (e.target === projectDetail) {
        projectDetail.classList.remove('active');
        document.body.style.overflow = '';
      }
    });
  }

  // Smooth scroll for anchor links (same page)
  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    var href = a.getAttribute('href');
    if (href === '#') return;
    var target = document.querySelector(href);
    if (target) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth' });
      });
    }
  });
})();
