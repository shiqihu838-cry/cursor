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
  var edgeFooterBar = document.querySelector('.edge-footer-bar');
  if (navBar) {
    var blurLayer = null;

    function updateNavBarTheme() {
      var y = 50;
      var x = window.innerWidth / 2;
      navBar.style.pointerEvents = 'none';
      var el = document.elementFromPoint(x, y);
      navBar.style.pointerEvents = '';
      if (!el) return;
      var overLight = el.closest('.archive, .talk-section, .talk-section-wrap, .footer-studio');
      var isOverLight = !!overLight;
      navBar.classList.toggle('is-over-light', isOverLight);

      // 同步模糊层的配色：深色背景时用灰白渐变，白底时用浅灰渐变
      if (blurLayer) {
        blurLayer.classList.toggle('nav-blur-layer--light-bg', isOverLight);
        blurLayer.classList.toggle('nav-blur-layer--dark-bg', !isOverLight);
      }

      // 同步底部悬浮尾栏的配色（根据当前视口中心偏下区域是深还是浅）
      if (edgeFooterBar) {
        var bx = window.innerWidth / 2;
        var by = window.innerHeight - 10;
        // 临时禁用顶部导航和尾栏的点击，以便正确探测底下的内容区域
        var prevNavPtr = navBar.style.pointerEvents;
        var prevFooterPtr = edgeFooterBar.style.pointerEvents;
        navBar.style.pointerEvents = 'none';
        edgeFooterBar.style.pointerEvents = 'none';
        var elBottom = document.elementFromPoint(bx, by);
        navBar.style.pointerEvents = prevNavPtr || '';
        edgeFooterBar.style.pointerEvents = prevFooterPtr || '';
        var overLightBottom = elBottom && elBottom.closest('.archive, .talk-section, .talk-section-wrap, .footer-studio');
        edgeFooterBar.classList.toggle('edge-footer-bar--over-light', !!overLightBottom);
      }
    }

    // 顶部模糊层：只做模糊，从上到下渐弱，不限制在顶栏高度内
    blurLayer = document.createElement('div');
    blurLayer.className = 'nav-blur-layer nav-blur-layer--dark-bg';
    document.body.appendChild(blurLayer);

    var lastScrollY = window.pageYOffset || document.documentElement.scrollTop || 0;
    var lastTime = performance.now();
    var blurAmount = 0; // px（当前应用的模糊）
    var blurHeight = 0; // px（当前应用的高度）
    var targetBlur = 0;
    var targetHeight = 0;
    var minBlur = 5;
    var maxBlur = 20;
    var minHeight = 80;
    var maxHeight = 190;
    var decay = 0.55;

    function updateBlurTargets() {
      var currentY = window.pageYOffset || document.documentElement.scrollTop || 0;
      var now = performance.now();
      var dy = currentY - lastScrollY;
      var dt = Math.max(16, now - lastTime);

      // 仅在向上滚动时（dy < 0）根据速度增加模糊范围
      if (dy < 0 && currentY > 20) {
        var velocity = (-dy) / dt; // 向上滚动速度，单位：px/ms
        // 轻微滑动几乎不触发，只有明显且快速的上滑才触发
        var intensity = Math.min(1, Math.max(0, velocity * 34 - 0.16));
        targetBlur = minBlur + intensity * (maxBlur - minBlur);
        targetHeight = minHeight + intensity * (maxHeight - minHeight);
      } else {
        // 向下滚动时立即开始衰减
        if (dy > 0) {
          targetBlur *= decay;
          targetHeight *= decay;
        }
      }

      lastScrollY = currentY;
      lastTime = now;
    }

    function applyBlurStyles() {
      // 时间维度的衰减：即使不滚动，也在 ~0.5s 内收回
      targetBlur *= 0.9;
      targetHeight *= 0.9;

      // 简单的缓动，让模糊变化更顺滑
      blurAmount += (targetBlur - blurAmount) * 0.18;
      blurHeight += (targetHeight - blurHeight) * 0.18;

      if (blurAmount < 0.5 || blurHeight < 10) {
        blurLayer.classList.remove('is-active');
        blurLayer.style.setProperty('--nav-blur-radius', '0px');
        blurLayer.style.setProperty('--nav-blur-height', minHeight + 'px');
      } else {
        blurLayer.classList.add('is-active');
        blurLayer.style.setProperty('--nav-blur-radius', blurAmount.toFixed(1) + 'px');
        blurLayer.style.setProperty('--nav-blur-height', Math.max(minHeight, Math.min(maxHeight, blurHeight)).toFixed(0) + 'px');
      }

      requestAnimationFrame(applyBlurStyles);
    }

    window.addEventListener('scroll', function () {
      requestAnimationFrame(function () {
        updateNavBarTheme();
        updateBlurTargets();
      });
    }, { passive: true });

    window.addEventListener('resize', function () {
      updateNavBarTheme();
    });

    // 初始一帧
    updateNavBarTheme();
    updateBlurTargets();
    applyBlurStyles();
  }

  // 整屏滚动吸附（会导致“选择回弹/锁定”那种感觉）
  // 这里关闭它，保留你最后一页 footer 的回弹逻辑不动
  (function () {
    var ENABLE_SECTION_SNAP = false;
    var allCards = document.querySelectorAll('.page-home .project-card');
    var snapSections = [];
    if (!ENABLE_SECTION_SNAP) return;
    for (var i = 1; i < allCards.length; i++) snapSections.push(allCards[i]);
    if (!snapSections.length) return;

    var snapTimer = null;
    var isSnapping = false;
    var lastSnapped = null;
    var lastSnapTime = 0;
    var SNAP_DELAY = 30;
    var SNAP_DURATION_MS = 950;

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function scheduleSnap() {
      if (isSnapping) return;
      if (snapTimer) clearTimeout(snapTimer);
      snapTimer = setTimeout(doSnap, SNAP_DELAY);
    }

    function doSnap() {
      snapTimer = null;
      var viewportH = window.innerHeight;
      var bestSection = null;
      var bestVisible = 0;

      for (var j = 0; j < snapSections.length; j++) {
        var rect = snapSections[j].getBoundingClientRect();
        var visibleTop = Math.max(rect.top, 0);
        var visibleBottom = Math.min(rect.bottom, viewportH);
        var visibleHeight = visibleBottom - visibleTop;
        if (visibleHeight > bestVisible) {
          bestVisible = visibleHeight;
          bestSection = snapSections[j];
        }
      }

      if (!bestSection || bestVisible < viewportH * 0.4) return;

      var targetTop = window.pageYOffset + bestSection.getBoundingClientRect().top;
      var startY = window.pageYOffset || document.documentElement.scrollTop || 0;
      var distance = Math.abs(targetTop - startY);

      // 距离太小：说明用户在做细微微调，不要强制吸附，避免左右来回抖动
      if (distance < viewportH * 0.18) return;

      // 同一个区块在短时间内已经吸附过一次，不要立刻再吸一次（减小来回吸附）
      var now = performance.now();
      if (lastSnapped === bestSection && (now - lastSnapTime) < 700) return;

      isSnapping = true;
      lastSnapped = bestSection;
      lastSnapTime = now;
      var startTime = performance.now();

      function tick() {
        var elapsed = performance.now() - startTime;
        var t = Math.min(1, elapsed / SNAP_DURATION_MS);
        var eased = easeOutCubic(t);
        var y = startY + (targetTop - startY) * eased;
        window.scrollTo(0, y);
        if (t < 1) requestAnimationFrame(tick);
        else isSnapping = false;
      }
      requestAnimationFrame(tick);
    }

    window.addEventListener('scroll', function () {
      if (isSnapping) return;
      scheduleSnap();
    }, { passive: true });
  })();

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

  // Archive：根据 assets/images/archive/{n}.* 自动匹配图片扩展名（png/jpg/webp/svg 等）
  (function () {
    var archiveImgs = document.querySelectorAll('.archive-item-img[data-archive-index]');
    if (!archiveImgs || !archiveImgs.length) return;

    var exts = ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'];
    // 如果有特殊命名（比如 11-1.png），在这里做编号到文件名的映射
    var archiveNameMap = {
      '11': '11-1'
    };
    var archiveTallTrimPx = 40; // 长图框高度额外缩短 40px（更矮一些，仍保持 cover 不留白）

    function hidePlaceholder(imgEl) {
      var placeholder = imgEl && imgEl.parentElement ? imgEl.parentElement.querySelector('.placeholder') : null;
      if (placeholder) placeholder.style.display = 'none';
    }

    function applyArchiveItemHeight(itemEl) {
      if (!itemEl) return;
      var w = itemEl.clientWidth || 0;
      if (!w) return;
      // short: 4/3 => h = 0.75w
      // tall: 2/3  => h = 1.5w - trimPx
      if (itemEl.classList.contains('archive-item--tall')) {
        itemEl.style.height = Math.max(0, (w * 1.5) - archiveTallTrimPx) + 'px';
      } else if (itemEl.classList.contains('archive-item--short')) {
        itemEl.style.height = (w * 0.75) + 'px';
      } else {
        itemEl.style.height = '';
      }
    }

    function relayoutArchiveGrid() {
      var items = document.querySelectorAll('.archive-item.archive-item--short, .archive-item.archive-item--tall');
      items.forEach(function (item) { applyArchiveItemHeight(item); });
    }

    function tryNext(imgEl, index, extIndex) {
      if (!imgEl) return;
      if (extIndex >= exts.length) {
        // 没找到任何后缀：直接隐藏这一格，避免出现一堆占位数字
        var item = imgEl.parentElement;
        if (item) item.style.display = 'none';
        return;
      }
      var ext = exts[extIndex];
      var base = archiveNameMap[index] || index;
      var src = 'assets/images/archive/' + base + '.' + ext;

      var pre = new Image();
      pre.onload = function () {
        imgEl.src = src;
        imgEl.style.display = 'block';
        hidePlaceholder(imgEl);
        // 两种框框：长图用高框，且允许 cover 去掉两侧白边；其它图用矮框且 contain 不裁剪
        try {
          var ratio = pre.naturalHeight / pre.naturalWidth;
          var item = imgEl.parentElement;
          if (item) {
            item.classList.remove('archive-item--short', 'archive-item--tall');
            if (ratio > 1.25) item.classList.add('archive-item--tall');
            else item.classList.add('archive-item--short');
            applyArchiveItemHeight(item);
          }
        } catch (e) {}
      };
      pre.onerror = function () {
        tryNext(imgEl, index, extIndex + 1);
      };
      pre.src = src;
    }

    archiveImgs.forEach(function (imgEl) {
      var idx = imgEl.getAttribute('data-archive-index');
      if (!idx) return;
      // 给一个初始隐藏状态，避免坏图闪烁
      imgEl.style.display = 'none';
      tryNext(imgEl, idx, 0);
    });

    // 窗口变化时重算每个格子高度（保持 7 列布局下的比例一致）
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayoutArchiveGrid, 80);
    }, { passive: true });
  })();

  // Archive：在滚动时给缩略图一点“弹性延迟感”
  (function () {
    var items = Array.prototype.slice.call(document.querySelectorAll('.archive .archive-item'));
    if (!items.length) return;

    var offsets = items.map(function () { return 0; });
    var ticking = false;

    function updateArchiveParallax() {
      ticking = false;
      var viewH = window.innerHeight || document.documentElement.clientHeight;
      var baseStrength = 42; // 最大位移像素（中心附近），提高可见度

      items.forEach(function (item, i) {
        if (!item.offsetParent) return; // 被隐藏的直接跳过
        var rect = item.getBoundingClientRect();
        var center = rect.top + rect.height / 2;
        var progress = (center - viewH / 2) / viewH; // [-1, 1]
        if (progress < -1) progress = -1;
        if (progress > 1) progress = 1;

        // 每列稍微不同步一点，形成“错层”的延迟感
        var col = i % 7;
        var strength = baseStrength * (0.5 + col * 0.06);
        var target = -progress * strength;

        // 轻微弹性：用 lerp 产生跟手但有延迟的感觉
        var current = offsets[i];
        var eased = current + (target - current) * 0.16;
        offsets[i] = eased;
        item.style.setProperty('--archive-shift', eased.toFixed(1) + 'px');
      });
    }

    function onScrollArchive() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateArchiveParallax);
      }
    }

    window.addEventListener('scroll', onScrollArchive, { passive: true });
    window.addEventListener('resize', onScrollArchive, { passive: true });
    updateArchiveParallax();
  })();

  // Play Showreel 按钮：悬停时带一定距离的鼠标跟随
  var showreelBlock = document.querySelector('.page-home .showreel-block');
  var playShowreelBtn = document.querySelector('.page-home .play-showreel-btn');
  var showreelOverlay = document.getElementById('showreelOverlay');
  var showreelOverlayClose = document.getElementById('showreelCloseBtn');
  var showreelOverlayVideo = document.getElementById('showreelOverlayVideo');

  if (showreelBlock && playShowreelBtn) {
    var followX = 0, followY = 0;
    var targetFollowX = 0, targetFollowY = 0;
    var followEase = 0.16;
    var followStrength = 2;
    var isOverBlock = false;

    function updateFollow() {
      followX += (targetFollowX - followX) * followEase;
      followY += (targetFollowY - followY) * followEase;
      playShowreelBtn.style.setProperty('--follow-x', followX + 'px');
      playShowreelBtn.style.setProperty('--follow-y', followY + 'px');
      requestAnimationFrame(updateFollow);
    }
    requestAnimationFrame(updateFollow);

    showreelBlock.addEventListener('mousemove', function (e) {
      isOverBlock = true;
      var blockRect = showreelBlock.getBoundingClientRect();
      var btnRect = playShowreelBtn.getBoundingClientRect();
      var btnCenterX = btnRect.left + btnRect.width / 2;
      var btnCenterY = btnRect.top + btnRect.height / 2;
      var dx = e.clientX - btnCenterX;
      var dy = e.clientY - btnCenterY;
      targetFollowX = dx * followStrength;
      targetFollowY = dy * followStrength;
    });
    showreelBlock.addEventListener('mouseleave', function () {
      isOverBlock = false;
      targetFollowX = 0;
      targetFollowY = 0;
    });

    // 点击 PLAY SHOWREEL：打开覆盖层，在页面内播放作品集视频（不使用浏览器原生全屏）
    playShowreelBtn.addEventListener('click', function (e) {
      e.preventDefault();
      if (!showreelOverlay || !showreelOverlayVideo) return;

      showreelOverlay.classList.add('is-active');
      document.body.style.overflow = 'hidden';

      try {
        showreelOverlayVideo.currentTime = 0;
        showreelOverlayVideo.muted = false;
        var playPromise = showreelOverlayVideo.play && showreelOverlayVideo.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(function () {});
        }
      } catch (err) {}
    });
  }

  // Showreel 覆盖层：关闭逻辑（按钮 / 点击背景 / ESC）
  if (showreelOverlay && showreelOverlayVideo) {
    function closeShowreelOverlay() {
      showreelOverlay.classList.remove('is-active');
      document.body.style.overflow = '';
      try {
        showreelOverlayVideo.pause();
      } catch (err) {}
    }

    if (showreelOverlayClose) {
      showreelOverlayClose.addEventListener('click', function () {
        closeShowreelOverlay();
      });
    }

    showreelOverlay.addEventListener('click', function (e) {
      if (e.target === showreelOverlay) {
        closeShowreelOverlay();
      }
    });

    // CLOSE 按钮：轻微的鼠标跟随效果（在覆盖层范围内）
    if (showreelOverlayClose) {
      var closeFollowX = 0, closeFollowY = 0;
      var closeTargetX = 0, closeTargetY = 0;
      // 提高 ease + strength，让它几乎贴着鼠标移动（仍有限制最大位移）
      var closeEase = 0.7;
      var closeStrength = 0.16;
      var closeMaxOffset = 40; // 按钮最多偏移约 40px
      var closeActiveRadius = 140; // 只有鼠标在按钮附近这一半径内才开始响应

      function updateCloseFollow() {
        closeFollowX += (closeTargetX - closeFollowX) * closeEase;
        closeFollowY += (closeTargetY - closeFollowY) * closeEase;
        showreelOverlayClose.style.setProperty('--follow-x', closeFollowX + 'px');
        showreelOverlayClose.style.setProperty('--follow-y', closeFollowY + 'px');
        requestAnimationFrame(updateCloseFollow);
      }
      requestAnimationFrame(updateCloseFollow);

      showreelOverlay.addEventListener('mousemove', function (e) {
        var btnRect = showreelOverlayClose.getBoundingClientRect();
        var btnCenterX = btnRect.left + btnRect.width / 2;
        var btnCenterY = btnRect.top + btnRect.height / 2;
        var dx = e.clientX - btnCenterX;
        var dy = e.clientY - btnCenterY;
        var distSq = dx * dx + dy * dy;

        // 鼠标在按钮较远处时不跟随，按钮回到原位
        if (distSq > closeActiveRadius * closeActiveRadius) {
          closeTargetX = 0;
          closeTargetY = 0;
          return;
        }

        var rawX = dx * closeStrength;
        var rawY = dy * closeStrength;
        // 将最终偏移限制在 [-closeMaxOffset, closeMaxOffset] 范围内
        closeTargetX = Math.max(-closeMaxOffset, Math.min(closeMaxOffset, rawX));
        closeTargetY = Math.max(-closeMaxOffset, Math.min(closeMaxOffset, rawY));
      });

      showreelOverlay.addEventListener('mouseleave', function () {
        closeTargetX = 0;
        closeTargetY = 0;
      });
    }

    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && showreelOverlay.classList.contains('is-active')) {
        closeShowreelOverlay();
      }
    });
  }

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

  if (contactForm && formFields && thanksMsg && btnSend) {
    contactForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var accessKeyEl = document.getElementById('web3formsAccessKey');
      var accessKey = accessKeyEl ? String(accessKeyEl.value).trim() : '';
      var needsKey =
        !accessKey ||
        accessKey === 'YOUR_WEB3FORMS_ACCESS_KEY' ||
        accessKey.indexOf('YOUR_') === 0;

      var nameInput = contactForm.querySelector('[name="name"]');
      var emailInput = contactForm.querySelector('[name="email"]');
      var messageInput = contactForm.querySelector('[name="message"]');
      var name = nameInput ? nameInput.value.trim() : '';
      var email = emailInput ? emailInput.value.trim() : '';
      var message = messageInput ? messageInput.value.trim() : '';
      var typeInput = document.querySelector('.page-contact .radio-group input[name="type"]:checked') ||
        document.querySelector('.modal .radio-group input[name="type"]:checked');
      var typeVal = typeInput ? typeInput.value : 'other';
      var typeLabelMap = { suggestion: '建议', collaboration: '合作', other: '其他' };
      var typeLabel = typeLabelMap[typeVal] || typeVal;

      function showSuccessUi() {
        formFields.classList.add('hide');
        thanksMsg.classList.add('show');
        btnSend.textContent = '发送';
        contactForm.reset();
        setTimeout(function () {
          closeModal();
          formFields.classList.remove('hide');
          thanksMsg.classList.remove('show');
        }, 2000);
      }

      function showContactError(msg) {
        btnSend.textContent = '发送';
        btnSend.disabled = false;
        window.alert(msg);
      }

      if (needsKey) {
        showContactError(
          '请先在 contact.html 里把 Web3Forms 的 access_key 换成你的密钥。\n' +
            '免费注册：https://web3forms.com → Get Access Key → 粘贴到页面 hidden 的 value。'
        );
        return;
      }

      btnSend.textContent = '发送中…';
      btnSend.disabled = true;

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json'
        },
        body: JSON.stringify({
          access_key: accessKey,
          subject: '[作品集联系] ' + typeLabel + ' — ' + name,
          name: name,
          email: email,
          replyto: email,
          message: '类型：' + typeLabel + '\n\n' + message
        })
      })
        .then(function (res) {
          return res.json();
        })
        .then(function (data) {
          btnSend.disabled = false;
          if (data && data.success) {
            showSuccessUi();
          } else {
            showContactError(
              (data && data.message) || '发送失败，请稍后再试，或直接发邮件联系。'
            );
          }
        })
        .catch(function () {
          btnSend.disabled = false;
          btnSend.textContent = '发送';
          showContactError('网络错误，请检查网络后重试。');
        });
    });
  }

  // Project Quick Breakdown overlay（多图纵向自动匀速滚动 + 无缝循环，无滚动条）
  var projectDetailAutoScrollRaf = null;
  var projectDetailAutoScrollLastT = 0;
  /** translate 累计偏移（Safari 等对 overflow:hidden 容器改 scrollTop 不可靠，改用 transform） */
  var projectDetailScrollOffset = 0;
  /** 像素/秒，数值越大滚得越快 */
  var PROJECT_DETAIL_AUTOSCROLL_PX_PER_SEC = 80;
  var projectDetail = document.getElementById('projectDetail');
  var projectDetailBody = document.getElementById('projectDetailBody');
  var projectDetailClose = document.getElementById('projectDetailClose');
  var quickButtons = document.querySelectorAll('.quick-breakdown-btn');

  function stopProjectDetailAutoScroll() {
    if (projectDetailAutoScrollRaf !== null) {
      cancelAnimationFrame(projectDetailAutoScrollRaf);
      projectDetailAutoScrollRaf = null;
    }
  }

  function resetProjectDetailScrollVisual() {
    projectDetailScrollOffset = 0;
    if (!projectDetailBody) return;
    var inner = projectDetailBody.querySelector('.project-detail-autoscroll');
    if (inner) inner.style.transform = '';
    projectDetailBody.scrollTop = 0;
  }

  function getProjectDetailLoopHeight() {
    if (!projectDetailBody) return 0;
    var root = projectDetailBody.querySelector('.project-detail-autoscroll');
    if (!root) return 0;
    /* 用第一叠栈的真实高度，避免部分浏览器里 dup.offsetTop 相对 offsetParent 算错 → loopH 恒为 0 → 永远不滚 */
    var first = root.querySelector('.project-detail-stack:not(.project-detail-stack--dup)');
    if (first) {
      var h = first.offsetHeight || first.getBoundingClientRect().height || 0;
      if (h >= 1) return Math.max(1, Math.round(h));
    }
    var dup = root.querySelector('.project-detail-stack--dup');
    return dup ? dup.offsetTop : 0;
  }

  function projectDetailAutoScrollFrame(time) {
    if (!projectDetail || !projectDetail.classList.contains('active') || !projectDetailBody) {
      stopProjectDetailAutoScroll();
      return;
    }
    if (!projectDetailBody.classList.contains('project-detail-content--autoscroll')) {
      stopProjectDetailAutoScroll();
      return;
    }
    var inner = projectDetailBody.querySelector('.project-detail-autoscroll');
    if (!inner) {
      stopProjectDetailAutoScroll();
      return;
    }
    var loopH = getProjectDetailLoopHeight();
    if (loopH < 8) {
      projectDetailAutoScrollRaf = requestAnimationFrame(projectDetailAutoScrollFrame);
      return;
    }
    if (!projectDetailAutoScrollLastT) projectDetailAutoScrollLastT = time;
    var dt = (time - projectDetailAutoScrollLastT) / 1000;
    if (dt > 0.25) dt = 0.25;
    projectDetailAutoScrollLastT = time;
    projectDetailScrollOffset += PROJECT_DETAIL_AUTOSCROLL_PX_PER_SEC * dt;
    if (projectDetailScrollOffset >= loopH) {
      projectDetailScrollOffset -= loopH;
    }
    inner.style.transform = 'translate3d(0,' + -projectDetailScrollOffset + 'px,0)';
    projectDetailAutoScrollRaf = requestAnimationFrame(projectDetailAutoScrollFrame);
  }

  function startProjectDetailAutoScroll() {
    stopProjectDetailAutoScroll();
    if (!projectDetailBody || !projectDetailBody.querySelector('.project-detail-autoscroll')) return;
    if (!projectDetail || !projectDetail.classList.contains('active')) return;
    void projectDetailBody.offsetHeight;
    projectDetailAutoScrollLastT = 0;
    resetProjectDetailScrollVisual();
    var inner = projectDetailBody.querySelector('.project-detail-autoscroll');
    if (inner) inner.style.transform = 'translate3d(0,0,0)';
    projectDetailAutoScrollRaf = requestAnimationFrame(projectDetailAutoScrollFrame);
  }

  /** 已在滚动时不要 reset；仅当 RAF 未跑且高度已就绪时补启动（给 Mac Safari 等晚布局用） */
  function nudgeProjectDetailAutoScroll() {
    if (!projectDetailBody || !projectDetail || !projectDetail.classList.contains('active')) return;
    if (!projectDetailBody.classList.contains('project-detail-content--autoscroll')) return;
    void projectDetailBody.offsetHeight;
    if (getProjectDetailLoopHeight() < 8) return;
    if (projectDetailAutoScrollRaf !== null) return;
    projectDetailAutoScrollLastT = 0;
    projectDetailAutoScrollRaf = requestAnimationFrame(projectDetailAutoScrollFrame);
  }

  function scheduleProjectDetailAutoScrollAfterImages() {
    if (!projectDetailBody) return;
    var imgs = projectDetailBody.querySelectorAll('.project-detail-autoscroll img');
    var pending = imgs.length;
    if (pending === 0) {
      startProjectDetailAutoScroll();
      return;
    }
    function done() {
      pending -= 1;
      if (pending <= 0) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            void projectDetailBody.offsetHeight;
            startProjectDetailAutoScroll();
            setTimeout(nudgeProjectDetailAutoScroll, 150);
            setTimeout(nudgeProjectDetailAutoScroll, 450);
          });
        });
      }
    }
    for (var i = 0; i < imgs.length; i++) {
      if (imgs[i].complete) {
        done();
      } else {
        imgs[i].addEventListener('load', done, { once: true });
        imgs[i].addEventListener('error', done, { once: true });
      }
    }
  }

  if (projectDetailBody) {
    projectDetailBody.addEventListener(
      'wheel',
      function (e) {
        if (projectDetailBody.classList.contains('project-detail-content--autoscroll')) {
          e.preventDefault();
        }
      },
      { passive: false }
    );
  }

  function closeProjectDetailOverlay() {
    stopProjectDetailAutoScroll();
    var pd = document.getElementById('projectDetail');
    if (pd) {
      pd.classList.remove('active');
      document.body.style.overflow = '';
    }
    if (projectDetailBody) {
      projectDetailBody.classList.remove('project-detail-content--autoscroll');
      resetProjectDetailScrollVisual();
    }
  }

  var projectBreakdownImages = {
    /* 纯 ASCII 路径，避免 Mac Safari 等对中文文件名编码不一致 → 图裂 → 高度 0 → 不滚动 */
    finkee: [
      'assets/images/project1/qb-05.png',
      'assets/images/project1/qb-06.png',
      'assets/images/project1/qb-07.png',
      'assets/images/project1/qb-08.png',
      'assets/images/project1/qb-09.png',
      'assets/images/project1/qb-10.png'
    ]
  };

  var projectDetailDefaultHTML =
    '<div class="project-detail-placeholder">Project detail placeholder</div>' +
    '<p class="project-detail-intro">Project content area — replace with your own images and copy.</p>';

  function buildProjectDetailStackHtml(list, isDup) {
    var cls = 'project-detail-stack' + (isDup ? ' project-detail-stack--dup' : '');
    var html =
      '<div class="' +
      cls +
      '"' +
      (isDup ? ' aria-hidden="true"' : '') +
      '>';
    for (var i = 0; i < list.length; i++) {
      var src = list[i];
      var n = i + 1;
      /* 弹层内全部 eager：lazy 在 fixed 层里部分浏览器不触发加载 → 内容高度为 0 */
      html +=
        '<figure class="project-detail-figure">' +
        '<img src="' +
        src +
        '" alt="Quick breakdown ' +
        n +
        '" loading="eager" fetchpriority="' +
        (i < 2 ? 'high' : 'low') +
        '" decoding="async">' +
        '</figure>';
    }
    html += '</div>';
    return html;
  }

  function renderProjectDetailBody(projectId) {
    if (!projectDetailBody) return;
    stopProjectDetailAutoScroll();
    var list = projectBreakdownImages[projectId];
    if (list && list.length) {
      projectDetailBody.classList.add('project-detail-content--autoscroll');
      projectDetailBody.innerHTML =
        '<div class="project-detail-autoscroll">' +
        buildProjectDetailStackHtml(list, false) +
        buildProjectDetailStackHtml(list, true) +
        '</div>';
      resetProjectDetailScrollVisual();
      scheduleProjectDetailAutoScrollAfterImages();
      return;
    }
    projectDetailBody.classList.remove('project-detail-content--autoscroll');
    projectDetailBody.innerHTML = projectDetailDefaultHTML;
  }

  quickButtons.forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      if (!projectDetail) return;
      var pid = btn.getAttribute('data-project') || '';
      renderProjectDetailBody(pid);
      projectDetail.classList.add('active');
      document.body.style.overflow = 'hidden';
    });
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeModal();
      closeProjectDetailOverlay();
    }
  });

  if (projectDetailClose && projectDetail) {
    projectDetailClose.addEventListener('click', function () {
      closeProjectDetailOverlay();
    });
    projectDetail.addEventListener('click', function (e) {
      if (e.target === projectDetail) {
        closeProjectDetailOverlay();
      }
    });
  }

  // Projects：模仿 grilledpixels，滚动时卡片背景轻微上下移动（小范围视差）
  (function () {
    var cards = document.querySelectorAll('.project-card');
    if (!cards.length) return;

    var ticking = false;

    function updateProjectParallax() {
      ticking = false;
      var viewH = window.innerHeight || document.documentElement.clientHeight;

      cards.forEach(function (card) {
        // 直接移动内部媒体元素，保证有 scale 余量可以上下滑动
        var media = card.querySelector('.project-bg video, .project-bg img, .project-bg .placeholder');
        if (!media) return;

        var rect = card.getBoundingClientRect();
        var cardCenter = rect.top + rect.height / 2;
        var viewportCenter = viewH / 2;
        var progress = (cardCenter - viewportCenter) / viewH; // [-1, 1]
        if (progress < -1) progress = -1;
        if (progress > 1) progress = 1;

        var maxOffset = 32; // 最大偏移（px），保持“轻微但可见的移动”
        var offset = -progress * maxOffset;
        // 对于带 project-bg-no-scale 的媒体，只做位移不做缩放，避免被左右裁剪
        if (media.classList.contains('project-bg-no-scale')) {
          media.style.transform = 'translateY(' + offset.toFixed(2) + 'px)';
        } else {
          media.style.transform = 'translateY(' + offset.toFixed(2) + 'px) scale(1.16)';
        }
      });
    }

    function onScrollParallax() {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(updateProjectParallax);
      }
    }

    // 只在滚动时更新，避免浏览器缩放/拖动窗口尺寸时触发大量重算造成卡顿
    window.addEventListener('scroll', onScrollParallax, { passive: true });
    updateProjectParallax();
  })();

  // Projects：让滚动文字“像素速度”一致，避免因字数不同导致感觉快慢不一
  (function () {
    var inners = document.querySelectorAll('.project-scroll-inner');
    if (!inners || !inners.length) return;

    var baseDurationSec = 72; // 稍微再慢一点（CSS 里原本是 60s）

    function computeScrollDurations() {
      // 以第一个滚动条作为基准：保证所有条都是相同的 px/s
      var first = inners[0];
      if (!first) return;

      var w0 = first.getBoundingClientRect().width || first.offsetWidth;
      if (!w0) return;

      var distance0 = w0 * 0.5; // keyframes：0 -> -50%
      var speedPxPerSec = distance0 / baseDurationSec; // px/s
      if (!speedPxPerSec || !isFinite(speedPxPerSec)) return;

      inners.forEach(function (inner) {
        var w = inner.getBoundingClientRect().width || inner.offsetWidth;
        if (!w) return;
        var distance = w * 0.5;
        var duration = distance / speedPxPerSec;
        // 写回动画时长（单位秒）
        inner.style.animationDuration = duration + 's';
      });
    }

    var resizeTimer = null;
    window.addEventListener('resize', function () {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        computeScrollDurations();
      }, 150);
    }, { passive: true });

    // 字体加载后再算一次，避免初次宽度不准
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () {
        requestAnimationFrame(computeScrollDurations);
      });
    } else {
      requestAnimationFrame(computeScrollDurations);
    }
  })();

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
  var talkTranslateYPx = -48; // 白色区域上移约 48px，避免红色面积过大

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
    // 注意：JS 会覆盖 CSS transform，所以这里把 translateY 一起加进去
    talkSection.style.transform = 'translateY(' + talkTranslateYPx + 'px) rotate(-' + angle + 'deg)';

    // 同步底部悬浮尾栏的淡出：滑到最后一段（talkWrap 底部到达视口底部）时自动消失
    if (edgeFooterBar) {
      var talkEnd = wrapTop + wrapHeight - viewHeight; // talkWrap 刚好顶到视口底部的时刻
      if (scrollY >= talkEnd) {
        edgeFooterBar.classList.add('edge-footer-bar--hidden');
      } else {
        edgeFooterBar.classList.remove('edge-footer-bar--hidden');
      }
    }
  }

  function onScrollTalkTilt() {
    requestAnimationFrame(updateTalkTilt);
  }
  window.addEventListener('scroll', onScrollTalkTilt, { passive: true });
  updateTalkTilt();

  // 底部“硬停止 + 弹性回弹”：滚到距底部 40px 后继续下滚就回弹，避免露出 body 黑底
  var footerStudio = document.querySelector('.footer-studio');
  var clampRaf = 0;
  var clampTargetY = null;
  var isClamping = false;
  var footerClampBottomGap = 8; // 回弹距离：离页面底部保留 38px
  var clampIdleDelayMs = 160; // 用户停止滚动后再回弹（不打断滚动手感）
  var clampIdleTimer = 0;
  var lastUserScrollTs = 0;
  var clampVel = 0;
  var clampLastT = 0;

  function getClampMaxScrollY() {
    // 页面最大可滚动值（不带 gap）
    var doc = document.documentElement;
    var maxY = doc.scrollHeight - window.innerHeight;
    return Math.max(0, maxY);
  }

  function getFooterBoundaryScrollY() {
    // 你要的是：停在“距离页面底部还差 40px”的位置，只回弹 40px
    return Math.max(0, getClampMaxScrollY() - footerClampBottomGap);
  }

  function getFooterClampTargetY() {
    // 用固定边界值：只要超过就回到边界，稳定且不会“算不到”
    var boundaryY = getFooterBoundaryScrollY();
    if (boundaryY != null && window.scrollY > boundaryY) return boundaryY;

    // 兜底：没有 footer 时，用全局 maxScrollY
    var maxY = getClampMaxScrollY();
    if (window.scrollY > maxY) return maxY;
    return null;
  }

  function stepClamp(now) {
    clampRaf = 0;
    if (clampTargetY == null) {
      isClamping = false;
      return;
    }
    isClamping = true;
    var cur = window.scrollY;
    var diff = clampTargetY - cur;

    // 弹簧参数：更丝滑的“弹性回弹”
    // 更温柔：弹性小一点、阻尼大一点
    var k = 0.032; // 弹性（越大越快）
    var damping = 0.86; // 阻尼（越小越弹）

    var t = typeof now === 'number' ? now : performance.now();
    var dt = clampLastT ? Math.min(32, t - clampLastT) : 16;
    clampLastT = t;
    var dtN = dt / 16.67; // 归一化到 ~60fps

    // v += k * x; v *= damping; y += v
    clampVel += diff * k * dtN;
    clampVel *= Math.pow(damping, dtN);
    var next = cur + clampVel * 60 * dtN;

    // 收敛条件：非常接近目标且速度很小
    if (Math.abs(diff) < 0.75 && Math.abs(clampVel) < 0.02) {
      window.scrollTo(0, clampTargetY);
      clampTargetY = null;
      isClamping = false;
      clampVel = 0;
      clampLastT = 0;
      return;
    }
    window.scrollTo(0, next);
    clampRaf = requestAnimationFrame(stepClamp);
  }

  function cancelClampMotion() {
    if (clampRaf) cancelAnimationFrame(clampRaf);
    clampRaf = 0;
    clampTargetY = null;
    isClamping = false;
    clampVel = 0;
    clampLastT = 0;
  }

  function scheduleClampAfterIdle() {
    if (clampIdleTimer) clearTimeout(clampIdleTimer);
    clampIdleTimer = setTimeout(function () {
      // 若用户又滚动了，就不回弹
      if (Date.now() - lastUserScrollTs < clampIdleDelayMs - 10) return;
      var target = getFooterClampTargetY();
      if (target == null) return;
      clampTargetY = target;
      if (!clampRaf) clampRaf = requestAnimationFrame(stepClamp);
    }, clampIdleDelayMs);
  }

  function requestClampIfNeeded() {
    var target = getFooterClampTargetY();
    if (target == null) return;
    // 不在滚动过程中打断：只在“停下”后回弹
    scheduleClampAfterIdle();
  }

  window.addEventListener(
    'scroll',
    function () {
      lastUserScrollTs = Date.now();
      // 用户在操作时，先停止任何回弹动画，避免“跟手被抢”
      cancelClampMotion();
      requestClampIfNeeded();
    },
    { passive: true }
  );
  window.addEventListener(
    'wheel',
    function () {
      lastUserScrollTs = Date.now();
      cancelClampMotion();
      scheduleClampAfterIdle();
    },
    { passive: true }
  );
  window.addEventListener(
    'touchmove',
    function () {
      lastUserScrollTs = Date.now();
      cancelClampMotion();
      scheduleClampAfterIdle();
    },
    { passive: true }
  );
  window.addEventListener(
    'resize',
    function () {
      cancelClampMotion();
      scheduleClampAfterIdle();
    },
    { passive: true }
  );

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
