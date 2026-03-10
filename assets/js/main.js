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

  // 顶栏随背景切换：深色区白+黄，浅色区黑+黄
  var navBar = document.querySelector('.header.nav-bar');
  if (navBar) {
    function updateNavBarTheme() {
      var y = 50;
      var x = window.innerWidth / 2;
      navBar.style.pointerEvents = 'none';
      var el = document.elementFromPoint(x, y);
      navBar.style.pointerEvents = '';
      if (!el) return;
      var overLight = el.closest('.archive, .talk-section, .talk-section-wrap, .footer-studio');
      navBar.classList.toggle('is-over-light', !!overLight);
    }
    window.addEventListener('scroll', function () { requestAnimationFrame(updateNavBarTheme); }, { passive: true });
    window.addEventListener('resize', updateNavBarTheme);
    updateNavBarTheme();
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

  // Let's Talk 区块：绕左下角旋转（不 skew），字体图片不变形，旋出视口的被裁掉
  var talkSection = document.getElementById('talkSection');
  var talkWrap = talkSection && talkSection.parentElement;
  var rotateMaxDeg = 12;
  var tiltRange = 600;

  function updateTalkTilt() {
    if (!talkSection || !talkWrap) return;
    var scrollY = window.scrollY;
    var wrapRect = talkWrap.getBoundingClientRect();
    var wrapTop = wrapRect.top + scrollY;
    var wrapHeight = talkWrap.offsetHeight;
    var viewHeight = window.innerHeight;
    var tiltStart = wrapTop + wrapHeight - viewHeight;
    var tiltEnd = tiltStart + tiltRange;
    var angle = 0;
    if (scrollY >= tiltEnd) {
      angle = rotateMaxDeg;
    } else if (scrollY > tiltStart) {
      angle = ((scrollY - tiltStart) / tiltRange) * rotateMaxDeg;
    }
    talkSection.style.transform = 'rotate(-' + angle + 'deg)';
  }

  function onScrollTalkTilt() {
    requestAnimationFrame(updateTalkTilt);
  }
  window.addEventListener('scroll', onScrollTalkTilt, { passive: true });
  updateTalkTilt();

  // 自定义光标 + 32×32 网格：路径点亮、高速弹性形变
  if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
    var cursorEl = document.createElement('div');
    cursorEl.className = 'cursor';
    cursorEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursorEl);

    var gridCanvas = document.createElement('canvas');
    gridCanvas.className = 'cursor-grid';
    gridCanvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(gridCanvas);

    var mouseX = 0, mouseY = 0;
    var prevMouseX = 0, prevMouseY = 0;
    var curX = 0, curY = 0;
    var curAngle = 0;
    var targetAngle = 0;
    var ease = 0.082;
    var angleEase = 0.38;

    var cellSize = 32;
    var maxOpacity = 0.8;
    var glowRadius = 28;
    var pathHistory = [];
    var pathLength = 50;
    var pathSampleDist = 8;
    var pathHeadX = 0, pathHeadY = 0;
    var lastPushedX = -9999, lastPushedY = -9999;
    var pathHeadEase = 0.15;
    var pathChaseEase = 0.28;
    var pathFadeSec = 0.55;
    var lastMouseMoveTime = 0;

    function drawGrid() {
      var w = window.innerWidth;
      var h = window.innerHeight;
      if (gridCanvas.width !== w || gridCanvas.height !== h) {
        gridCanvas.width = w;
        gridCanvas.height = h;
      }
      var ctx = gridCanvas.getContext('2d');
      ctx.clearRect(0, 0, w, h);
      var now = performance.now() / 1000;
      var cols = Math.ceil(w / cellSize) + 1;
      var rows = Math.ceil(h / cellSize) + 1;
      for (var col = 0; col < cols; col++) {
        for (var row = 0; row < rows; row++) {
          var cx = col * cellSize + cellSize / 2;
          var cy = row * cellSize + cellSize / 2;
          var opacity = 0;
          var px, py, dist, r, weight, age;
          var peakMult;
          for (var i = 0; i < pathHistory.length; i++) {
            age = now - pathHistory[i].time;
            if (age >= pathFadeSec) continue;
            weight = 1 - age / pathFadeSec;
            if (i === 0) peakMult = 0.88;
            else if (i === 1) peakMult = 1;
            else if (i === 2) peakMult = 0.92;
            else peakMult = Math.max(0.5, 0.88 - (i - 2) * 0.08);
            weight *= peakMult;
            var spread = 1 + (i / Math.max(1, pathHistory.length)) * 0.45;
            var wobbleX = Math.cos(i * 0.35) * 3;
            var wobbleY = Math.sin(i * 0.5 + now * 1.8) * 5;
            px = pathHistory[i].x + wobbleX;
            py = pathHistory[i].y + wobbleY;
            dist = Math.sqrt((px - cx) * (px - cx) + (py - cy) * (py - cy));
            r = glowRadius * weight * spread;
            if (dist < r) {
              opacity = Math.max(opacity, maxOpacity * weight * (1 - dist / r));
            }
          }
          age = now - lastMouseMoveTime;
          if (age < pathFadeSec) {
            weight = (1 - age / pathFadeSec) * 0.58;
            dist = Math.sqrt((pathHeadX - cx) * (pathHeadX - cx) + (pathHeadY - cy) * (pathHeadY - cy));
            if (dist < glowRadius) {
              opacity = Math.max(opacity, maxOpacity * weight * (1 - dist / glowRadius));
            }
          }
          if (opacity > 0) {
            ctx.fillStyle = 'rgba(255, 57, 30, ' + opacity + ')';
            ctx.fillRect(col * cellSize, row * cellSize, cellSize, cellSize);
          }
        }
      }
    }

    function animateCursor() {
      curX += (mouseX - curX) * ease;
      curY += (mouseY - curY) * ease;
      var dx = mouseX - prevMouseX;
      var dy = mouseY - prevMouseY;
      var speed = Math.sqrt(dx * dx + dy * dy);
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        targetAngle = Math.atan2(dy, dx) * (180 / Math.PI);
      }
      prevMouseX = mouseX;
      prevMouseY = mouseY;
      curAngle += (targetAngle - curAngle) * angleEase;

      pathHeadX += (mouseX - pathHeadX) * pathHeadEase;
      pathHeadY += (mouseY - pathHeadY) * pathHeadEase;

      var distFromLast = Math.sqrt((pathHeadX - lastPushedX) * (pathHeadX - lastPushedX) + (pathHeadY - lastPushedY) * (pathHeadY - lastPushedY));
      if (lastPushedX < -9998 || distFromLast >= pathSampleDist) {
        pathHistory.unshift({ x: pathHeadX, y: pathHeadY, time: performance.now() / 1000 });
        if (pathHistory.length > pathLength) pathHistory.pop();
        lastPushedX = pathHeadX;
        lastPushedY = pathHeadY;
      }
      if (pathHistory.length > 0) {
        pathHistory[0].x += (pathHeadX - pathHistory[0].x) * pathChaseEase;
        pathHistory[0].y += (pathHeadY - pathHistory[0].y) * pathChaseEase;
        for (var j = 1; j < pathHistory.length; j++) {
          pathHistory[j].x += (pathHistory[j - 1].x - pathHistory[j].x) * pathChaseEase;
          pathHistory[j].y += (pathHistory[j - 1].y - pathHistory[j].y) * pathChaseEase;
        }
      }

      var stretch = Math.min(speed * 0.012, 0.88);
      var scaleX = 1 + stretch;
      var scaleY = 1 - stretch * 0.72;
      var tx = 'translate(calc(-50% + ' + curX + 'px), calc(-50% + ' + curY + 'px))';
      var rot = 'rotate(' + curAngle + 'deg)';
      var scale = 'scale(' + scaleX + ',' + scaleY + ')';
      cursorEl.style.transform = tx + ' ' + rot + ' ' + scale;

      // 根据当前所在区域切换光标颜色：深色背景用白色，浅色/白色区域用黑色
      var elAtPoint = document.elementFromPoint(mouseX, mouseY);
      if (elAtPoint) {
        var overLight = elAtPoint.closest('.archive, .talk-section, .talk-section-wrap, .footer-studio');
        cursorEl.style.backgroundColor = overLight ? '#000' : '#fff';
      }

      drawGrid();
      requestAnimationFrame(animateCursor);
    }

    window.addEventListener('mousemove', function (e) {
      mouseX = e.clientX;
      mouseY = e.clientY;
      lastMouseMoveTime = performance.now() / 1000;
    }, { passive: true });

    document.body.classList.add('has-custom-cursor');
    animateCursor();
  }
})();
