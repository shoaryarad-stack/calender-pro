/**
 * Triple Calendar PRO — UI Controller & PWA Manager
 */
(function () {
  'use strict';

  const E = window.CalendarEngine;
  const EV = window.CalendarEvents;

  const STORAGE_KEYS = {
    THEME: 'tc_pro_theme',
    DIGITS: 'tc_pro_digits',
    HIJRI_METHOD: 'tc_pro_hijri_method',
    HIJRI_OFFSET: 'tc_pro_hijri_offset',
    FAVORITES: 'tc_pro_favorites',
    HISTORY: 'tc_pro_history'
  };

  const state = {
    jdn: E.getTodayJdn(),
    activeCalendar: 'jalali',
    theme: localStorage.getItem(STORAGE_KEYS.THEME) ||
      (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'),
    persianDigits: localStorage.getItem(STORAGE_KEYS.DIGITS) !== 'en',
    hijriMethod: localStorage.getItem(STORAGE_KEYS.HIJRI_METHOD) || 'ummalqura',
    hijriOffset: parseInt(localStorage.getItem(STORAGE_KEYS.HIJRI_OFFSET) || '0', 10) || 0,
    favorites: loadJson(STORAGE_KEYS.FAVORITES, []),
    history: loadJson(STORAGE_KEYS.HISTORY, []),
    pickerCal: 'jalali',
    pickerYear: 1405,
    pickerMonth: 1,
    deferredInstallPrompt: null
  };

  // DOM helpers
  const $ = function (id) { return document.getElementById(id); };

  const el = {
    networkDot: $('network-dot'),
    networkLabel: $('network-label'),
    btnInstallApp: $('btn-install-app'),
    btnIosGuide: $('btn-ios-guide'),
    installBanner: $('install-banner'),
    btnBannerInstall: $('btn-banner-install'),
    btnBannerDismiss: $('btn-banner-dismiss'),
    btnOpenPicker: $('btn-open-picker'),
    btnDigits: $('btn-digits'),
    btnTests: $('btn-tests'),
    btnTheme: $('btn-theme'),
    btnToday: $('btn-today'),
    btnCycleFocus: $('btn-cycle-focus'),
    btnFavorite: $('btn-favorite'),
    btnCopyAll: $('btn-copy-all'),
    btnShare: $('btn-share'),
    btnClear: $('btn-clear'),

    todayJalali: $('today-jalali'),
    todayGregorian: $('today-gregorian'),
    todayHijri: $('today-hijri'),

    validationAlert: $('validation-alert'),
    validationText: $('validation-text'),

    jDay: $('j-day'), jMonth: $('j-month'), jYear: $('j-year'),
    gDay: $('g-day'), gMonth: $('g-month'), gYear: $('g-year'),
    hDay: $('h-day'), hMonth: $('h-month'), hYear: $('h-year'),

    dispJalaliFull: $('display-jalali-full'),
    dispJalaliWd: $('display-jalali-weekday'),
    dispJalaliMonth: $('display-jalali-month'),

    dispGregFull: $('display-gregorian-full'),
    dispGregWd: $('display-gregorian-weekday'),
    dispGregMonth: $('display-gregorian-month'),

    dispHijriFull: $('display-hijri-full'),
    dispHijriWd: $('display-hijri-weekday'),
    dispHijriMonth: $('display-hijri-month'),

    hijriMethod: $('hijri-method'),
    sightingOffsetRow: $('sighting-offset-row'),
    offsetValue: $('offset-value'),
    btnOffsetMinus: $('btn-offset-minus'),
    btnOffsetPlus: $('btn-offset-plus'),

    infoJdnBadge: $('info-jdn-badge'),
    infoWeekday: $('info-weekday'),
    infoJalali: $('info-jalali'),
    infoGregorian: $('info-gregorian'),
    infoHijri: $('info-hijri'),
    infoSeason: $('info-season'),
    infoDayProgress: $('info-day-progress'),
    infoJalaliLeap: $('info-jalali-leap'),
    infoGregorianLeap: $('info-gregorian-leap'),
    infoEvents: $('info-events'),

    favoritesList: $('favorites-list'),
    historyList: $('history-list'),
    btnClearFavorites: $('btn-clear-favorites'),
    btnClearHistory: $('btn-clear-history'),

    pickerModal: $('picker-modal'),
    btnClosePicker: $('btn-close-picker'),
    pickerDone: $('picker-done'),
    pickerPrevMonth: $('picker-prev-month'),
    pickerNextMonth: $('picker-next-month'),
    pickerMonthLabel: $('picker-month-label'),
    pickerWeekdays: $('picker-weekdays'),
    pickerDays: $('picker-days'),
    pickerGoToday: $('picker-go-today'),

    testsModal: $('tests-modal'),
    btnCloseTests: $('btn-close-tests'),
    testsSummary: $('tests-summary'),
    testsList: $('tests-list'),

    iosModal: $('ios-modal'),
    btnCloseIos: $('btn-close-ios'),
    toast: $('toast')
  };

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  // Digit conversion helpers
  const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

  function normalizeDigits(str) {
    return String(str)
      .replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function (d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
  }

  function fmtNum(val) {
    const s = String(val);
    if (!state.persianDigits) return s;
    return s.replace(/\d/g, function (d) { return PERSIAN_DIGITS[Number(d)]; });
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function formatSlash(d) {
    return fmtNum(d.year + '/' + pad2(d.month) + '/' + pad2(d.day));
  }

  let toastTimer = null;
  function showToast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.toast.classList.remove('show');
    }, 2400);
  }

  function showValidation(msg) {
    if (!msg) {
      el.validationAlert.classList.add('hidden');
      return;
    }
    el.validationText.textContent = fmtNum(msg);
    el.validationAlert.classList.remove('hidden');
  }

  function clearInvalidBorders() {
    [el.jDay, el.jYear, el.gDay, el.gYear, el.hDay, el.hYear].forEach(function (inp) {
      inp.classList.remove('invalid');
    });
  }

  // Populate month selects
  function populateMonthSelects() {
    el.jMonth.innerHTML = E.JALALI_MONTHS.map(function (name, i) {
      return '<option value="' + (i + 1) + '">' + fmtNum(pad2(i + 1)) + ' - ' + name + '</option>';
    }).join('');

    el.gMonth.innerHTML = E.GREGORIAN_MONTHS_FA.map(function (name, i) {
      return '<option value="' + (i + 1) + '">' + fmtNum(pad2(i + 1)) + ' - ' + name + ' (' + E.GREGORIAN_MONTHS_EN[i].slice(0, 3) + ')</option>';
    }).join('');

    el.hMonth.innerHTML = E.HIJRI_MONTHS.map(function (name, i) {
      return '<option value="' + (i + 1) + '">' + fmtNum(pad2(i + 1)) + ' - ' + name + '</option>';
    }).join('');
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    el.btnTheme.textContent = state.theme === 'dark' ? '☀️' : '🌙';
    localStorage.setItem(STORAGE_KEYS.THEME, state.theme);
  }

  function setActiveCalendar(cal) {
    state.activeCalendar = cal;
    ['jalali', 'gregorian', 'hijri'].forEach(function (c) {
      const card = $('card-' + c);
      if (card) card.classList.toggle('active-focus', c === cal);
    });
    document.querySelectorAll('.toolbar .switch-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.target === cal);
    });
  }

  function renderTodayBar() {
    const todayInfo = E.getDayInfo(E.getTodayJdn(), state.hijriMethod, state.hijriOffset);
    el.todayJalali.textContent = 'شمسی: ' + fmtNum(todayInfo.jalali.day) + ' ' + todayInfo.jalaliMonthName + ' ' + fmtNum(todayInfo.jalali.year);
    el.todayGregorian.textContent = 'میلادی: ' + fmtNum(todayInfo.gregorian.day) + ' ' + todayInfo.gregorianMonthFa + ' ' + fmtNum(todayInfo.gregorian.year);
    el.todayHijri.textContent = 'قمری: ' + fmtNum(todayInfo.hijri.day) + ' ' + todayInfo.hijriMonthName + ' ' + fmtNum(todayInfo.hijri.year);
  }

  function renderAll(skipInputTarget) {
    const info = E.getDayInfo(state.jdn, state.hijriMethod, state.hijriOffset);

    // Sync inputs (skipping whichever calendar user is actively typing in if requested)
    if (skipInputTarget !== 'jalali') {
      el.jDay.value = fmtNum(info.jalali.day);
      el.jMonth.value = String(info.jalali.month);
      el.jYear.value = fmtNum(info.jalali.year);
    }
    if (skipInputTarget !== 'gregorian') {
      el.gDay.value = fmtNum(info.gregorian.day);
      el.gMonth.value = String(info.gregorian.month);
      el.gYear.value = fmtNum(info.gregorian.year);
    }
    if (skipInputTarget !== 'hijri') {
      el.hDay.value = fmtNum(info.hijri.day);
      el.hMonth.value = String(info.hijri.month);
      el.hYear.value = fmtNum(info.hijri.year);
    }

    // Live displays inside cards
    el.dispJalaliFull.textContent = fmtNum(info.jalali.day) + ' ' + info.jalaliMonthName + ' ' + fmtNum(info.jalali.year);
    el.dispJalaliWd.textContent = info.weekdayFa;
    el.dispJalaliMonth.textContent = formatSlash(info.jalali);

    el.dispGregFull.textContent = fmtNum(info.gregorian.day) + ' ' + info.gregorianMonthFa + ' ' + fmtNum(info.gregorian.year);
    el.dispGregWd.textContent = info.weekdayFa + ' (' + info.weekdayEn + ')';
    el.dispGregMonth.textContent = formatSlash(info.gregorian);

    el.dispHijriFull.textContent = fmtNum(info.hijri.day) + ' ' + info.hijriMonthName + ' ' + fmtNum(info.hijri.year);
    el.dispHijriWd.textContent = info.weekdayFa;
    el.dispHijriMonth.textContent = formatSlash(info.hijri);

    // Hijri method UI
    el.hijriMethod.value = state.hijriMethod;
    el.sightingOffsetRow.classList.toggle('hidden', state.hijriMethod !== 'sighting');
    const sign = state.hijriOffset > 0 ? '+' : '';
    el.offsetValue.textContent = fmtNum(sign + state.hijriOffset) + ' روز';

    // Day Info Card
    el.infoJdnBadge.textContent = 'JDN: ' + fmtNum(info.jdn);
    el.infoWeekday.textContent = info.weekdayFa + ' — ' + info.weekdayEn;
    el.infoJalali.textContent = info.weekdayFa + '، ' + fmtNum(info.jalali.day) + ' ' + info.jalaliMonthName + ' ' + fmtNum(info.jalali.year);
    el.infoGregorian.textContent = fmtNum(info.gregorian.day) + ' ' + info.gregorianMonthFa + ' ' + fmtNum(info.gregorian.year) + ' (' + info.gregorianMonthEn + ')';
    el.infoHijri.textContent = fmtNum(info.hijri.day) + ' ' + info.hijriMonthName + ' ' + fmtNum(info.hijri.year) + ' هجری قمری';
    el.infoSeason.textContent = info.seasonFa;
    el.infoDayProgress.textContent = 'روز ' + fmtNum(info.dayOfJalaliYear) + ' از ' + fmtNum(info.totalJalaliDays) + ' (' + fmtNum(info.remainingJalaliDays) + ' روز تا پایان سال)';
    el.infoJalaliLeap.textContent = info.isJalaliLeap ? 'کبیسه (۳۶۶ روزه)' : 'عادی (۳۶۵ روزه)';
    el.infoGregorianLeap.textContent = info.isGregorianLeap ? 'کبیسه (۳۶۶ روزه)' : 'عادی (۳۶۵ روزه)';

    // Events
    const events = EV.getEventsForDate(info.jalali, info.gregorian, info.hijri);
    if (info.weekdayIndex === 6) {
      events.unshift({ title: 'جمعه (تعطیل هفتگی)', isHoliday: true, source: 'هفتگی' });
    }
    if (events.length === 0) {
      el.infoEvents.innerHTML = '<span style="font-size:0.84rem;color:var(--text-muted);">مناسبت رسمی ثبت‌شده‌ای برای این روز وجود ندارد.</span>';
    } else {
      el.infoEvents.innerHTML = events.map(function (ev) {
        const cls = ev.isHoliday ? 'event-chip holiday' : 'event-chip';
        const tag = ev.isHoliday ? 'تعطیل' : ev.source;
        return '<span class="' + cls + '">' + ev.title + ' <small style="opacity:0.78;">(' + tag + ')</small></span>';
      }).join('');
    }

    // Favorite button state
    const isFav = state.favorites.some(function (f) { return f.jdn === state.jdn; });
    el.btnFavorite.textContent = isFav ? '★ در علاقه‌مندی‌ها ذخیره شده' : '☆ ذخیره در علاقه‌مندی‌ها';

    renderTodayBar();
    renderFavorites();
    renderHistory();
  }

  // Handle live input change from any card
  let historyDebounce = null;
  function handleCardInput(calendar) {
    setActiveCalendar(calendar);
    clearInvalidBorders();

    const dayEl = calendar === 'jalali' ? el.jDay : (calendar === 'gregorian' ? el.gDay : el.hDay);
    const monthEl = calendar === 'jalali' ? el.jMonth : (calendar === 'gregorian' ? el.gMonth : el.hMonth);
    const yearEl = calendar === 'jalali' ? el.jYear : (calendar === 'gregorian' ? el.gYear : el.hYear);

    const rawD = normalizeDigits(dayEl.value).trim();
    const rawY = normalizeDigits(yearEl.value).trim();
    if (!rawD || !rawY) {
      showValidation('لطفاً روز و سال را کامل وارد کنید.');
      return;
    }

    const d = Number(rawD);
    const m = Number(monthEl.value);
    const y = Number(rawY);

    const check = E.isValidDate(calendar, y, m, d, state.hijriMethod, state.hijriOffset);
    if (!check.valid) {
      dayEl.classList.add('invalid');
      yearEl.classList.add('invalid');
      showValidation(check.reason);
      return;
    }

    showValidation('');
    let newJdn;
    if (calendar === 'jalali') {
      newJdn = E.jalaliToJdn(y, m, d);
    } else if (calendar === 'gregorian') {
      newJdn = E.gregorianToJdn(y, m, d);
    } else {
      newJdn = E.hijriToJdn(y, m, d, state.hijriMethod, state.hijriOffset);
    }

    state.jdn = newJdn;
    renderAll(calendar);

    clearTimeout(historyDebounce);
    historyDebounce = setTimeout(function () {
      pushHistory(state.jdn);
    }, 650);
  }

  function setDateByJdn(jdn, recordHistory) {
    clearInvalidBorders();
    showValidation('');
    state.jdn = jdn;
    renderAll();
    if (recordHistory) pushHistory(jdn);
  }

  function pushHistory(jdn) {
    state.history = state.history.filter(function (item) { return item.jdn !== jdn; });
    state.history.unshift({ jdn: jdn, ts: Date.now() });
    if (state.history.length > 20) state.history = state.history.slice(0, 20);
    saveJson(STORAGE_KEYS.HISTORY, state.history);
    renderHistory();
  }

  function renderFavorites() {
    if (!state.favorites.length) {
      el.favoritesList.innerHTML = '<div class="empty-state">هنوز تاریخی به علاقه‌مندی‌ها اضافه نشده است.</div>';
      return;
    }
    el.favoritesList.innerHTML = state.favorites.map(function (item) {
      const info = E.getDayInfo(item.jdn, state.hijriMethod, state.hijriOffset);
      const label = item.label ? ' — ' + item.label : '';
      return (
        '<div class="saved-item" data-jump-jdn="' + item.jdn + '">' +
          '<div class="saved-item-main">' +
            '<div class="saved-item-title">' + fmtNum(info.jalali.day) + ' ' + info.jalaliMonthName + ' ' + fmtNum(info.jalali.year) + label + '</div>' +
            '<div class="saved-item-sub">' + formatSlash(info.gregorian) + ' • ' + formatSlash(info.hijri) + '</div>' +
          '</div>' +
          '<button class="btn btn-sm btn-danger" data-del-fav="' + item.jdn + '" type="button">حذف</button>' +
        '</div>'
      );
    }).join('');
  }

  function renderHistory() {
    if (!state.history.length) {
      el.historyList.innerHTML = '<div class="empty-state">تاریخچه تبدیل‌های اخیر در اینجا نمایش داده می‌شود.</div>';
      return;
    }
    el.historyList.innerHTML = state.history.map(function (item) {
      const info = E.getDayInfo(item.jdn, state.hijriMethod, state.hijriOffset);
      return (
        '<div class="saved-item" data-jump-jdn="' + item.jdn + '">' +
          '<div class="saved-item-main">' +
            '<div class="saved-item-title">' + info.weekdayFa + ' ' + fmtNum(info.jalali.day) + ' ' + info.jalaliMonthName + ' ' + fmtNum(info.jalali.year) + '</div>' +
            '<div class="saved-item-sub">میلادی: ' + formatSlash(info.gregorian) + ' | قمری: ' + formatSlash(info.hijri) + '</div>' +
          '</div>' +
          '<span style="font-size:0.78rem;color:var(--gregorian);font-weight:700;">بازگردانی</span>' +
        '</div>'
      );
    }).join('');
  }

  // Copy & Share
  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text)
        .then(function () { showToast(successMsg); })
        .catch(function () { fallbackCopy(text, successMsg); });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('کپی انجام نشد.');
    }
    document.body.removeChild(ta);
  }

  function buildFullShareText() {
    const info = E.getDayInfo(state.jdn, state.hijriMethod, state.hijriOffset);
    return (
      '📅 تقویم سه‌گانه (' + info.weekdayFa + ')\n' +
      '• شمسی: ' + fmtNum(info.jalali.day) + ' ' + info.jalaliMonthName + ' ' + fmtNum(info.jalali.year) + ' (' + formatSlash(info.jalali) + ')\n' +
      '• میلادی: ' + fmtNum(info.gregorian.day) + ' ' + info.gregorianMonthFa + ' ' + fmtNum(info.gregorian.year) + ' (' + formatSlash(info.gregorian) + ')\n' +
      '• قمری: ' + fmtNum(info.hijri.day) + ' ' + info.hijriMonthName + ' ' + fmtNum(info.hijri.year) + ' (' + formatSlash(info.hijri) + ')'
    );
  }

  // Custom Triple Date Picker
  function openPicker(calType) {
    state.pickerCal = calType || state.activeCalendar;
    const info = E.getDayInfo(state.jdn, state.hijriMethod, state.hijriOffset);
    const cur = info[state.pickerCal];
    state.pickerYear = cur.year;
    state.pickerMonth = cur.month;
    renderPicker();
    el.pickerModal.classList.remove('hidden');
  }

  function renderPicker() {
    document.querySelectorAll('[data-picker-cal]').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.pickerCal === state.pickerCal);
    });

    el.pickerWeekdays.innerHTML = E.WEEKDAYS_SHORT_FA.map(function (w) {
      return '<span>' + w + '</span>';
    }).join('');

    let monthName, daysInMonth, firstJdn;
    if (state.pickerCal === 'jalali') {
      monthName = E.JALALI_MONTHS[state.pickerMonth - 1];
      daysInMonth = E.jalaliMonthLength(state.pickerYear, state.pickerMonth);
      firstJdn = E.jalaliToJdn(state.pickerYear, state.pickerMonth, 1);
    } else if (state.pickerCal === 'gregorian') {
      monthName = E.GREGORIAN_MONTHS_FA[state.pickerMonth - 1];
      daysInMonth = E.gregorianMonthLength(state.pickerYear, state.pickerMonth);
      firstJdn = E.gregorianToJdn(state.pickerYear, state.pickerMonth, 1);
    } else {
      monthName = E.HIJRI_MONTHS[state.pickerMonth - 1];
      daysInMonth = E.hijriMonthLength(state.pickerYear, state.pickerMonth, state.hijriMethod, state.hijriOffset);
      firstJdn = E.hijriToJdn(state.pickerYear, state.pickerMonth, 1, state.hijriMethod, state.hijriOffset);
    }

    el.pickerMonthLabel.textContent = monthName + ' ' + fmtNum(state.pickerYear);

    const startOffset = E.getWeekdayIndex(firstJdn);
    const todayJdn = E.getTodayJdn();
    let html = '';

    for (let i = 0; i < startOffset; i++) {
      html += '<button class="picker-day empty" type="button" tabindex="-1"></button>';
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cellJdn = firstJdn + (d - 1);
      const wd = E.getWeekdayIndex(cellJdn);
      const classes = ['picker-day'];
      if (wd === 6) classes.push('friday');
      if (cellJdn === todayJdn) classes.push('today');
      if (cellJdn === state.jdn) classes.push('selected');
      html += '<button class="' + classes.join(' ') + '" data-select-jdn="' + cellJdn + '" type="button">' + fmtNum(d) + '</button>';
    }

    el.pickerDays.innerHTML = html;
  }

  function shiftPickerMonth(delta) {
    state.pickerMonth += delta;
    if (state.pickerMonth > 12) {
      state.pickerMonth = 1;
      state.pickerYear += 1;
    } else if (state.pickerMonth < 1) {
      state.pickerMonth = 12;
      state.pickerYear -= 1;
    }
    renderPicker();
  }

  // Accuracy Test Modal
  function openTestsModal() {
    const report = E.runAccuracyTests();
    el.testsSummary.textContent =
      (report.allPassed ? '✅ تمام تست‌های دقت با موفقیت کامل انجام شد: ' : '⚠️ برخی تست‌ها نیاز به بررسی دارند: ') +
      fmtNum(report.passedCount) + ' از ' + fmtNum(report.totalCount) +
      (report.ummAlQuraSupported ? ' | پشتیبانی بومی ام‌القری: فعال' : ' | پشتیبانی ام‌القری: جایگزین محاسباتی');

    el.testsList.innerHTML = report.results.map(function (r) {
      return (
        '<div class="test-item ' + (r.passed ? 'pass' : 'fail') + '">' +
          '<div class="test-name">' + (r.passed ? '✔ ' : '✘ ') + r.name + '</div>' +
          '<div class="test-detail">' + fmtNum(r.detail) + '</div>' +
        '</div>'
      );
    }).join('');

    el.testsModal.classList.remove('hidden');
  }

  // PWA Service Worker & Install Handling
  function initPwa() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(function () {});
    }

    function updateNetworkUI() {
      const online = navigator.onLine;
      el.networkDot.classList.toggle('offline', !online);
      el.networkLabel.textContent = online ? 'آماده استفاده آفلاین' : 'حالت آفلاین فعال';
    }
    window.addEventListener('online', updateNetworkUI);
    window.addEventListener('offline', updateNetworkUI);
    updateNetworkUI();

    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    if (isIos && !isStandalone) {
      el.btnIosGuide.classList.remove('hidden');
    }

    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      state.deferredInstallPrompt = event;
      if (!isStandalone) {
        el.btnInstallApp.classList.remove('hidden');
        el.installBanner.classList.remove('hidden');
      }
    });

    window.addEventListener('appinstalled', function () {
      state.deferredInstallPrompt = null;
      el.btnInstallApp.classList.add('hidden');
      el.installBanner.classList.add('hidden');
      showToast('اپلیکیشن تقویم سه‌گانه با موفقیت نصب شد.');
    });

    function triggerInstall() {
      if (!state.deferredInstallPrompt) return;
      state.deferredInstallPrompt.prompt();
      state.deferredInstallPrompt.userChoice.then(function () {
        state.deferredInstallPrompt = null;
        el.installBanner.classList.add('hidden');
      });
    }

    el.btnInstallApp.addEventListener('click', triggerInstall);
    el.btnBannerInstall.addEventListener('click', triggerInstall);
    el.btnBannerDismiss.addEventListener('click', function () {
      el.installBanner.classList.add('hidden');
    });
  }

  // Event Bindings
  function bindEvents() {
    // Card inputs
    [el.jDay, el.jYear].forEach(function (i) {
      i.addEventListener('input', function () { handleCardInput('jalali'); });
      i.addEventListener('focus', function () { setActiveCalendar('jalali'); });
    });
    el.jMonth.addEventListener('change', function () { handleCardInput('jalali'); });

    [el.gDay, el.gYear].forEach(function (i) {
      i.addEventListener('input', function () { handleCardInput('gregorian'); });
      i.addEventListener('focus', function () { setActiveCalendar('gregorian'); });
    });
    el.gMonth.addEventListener('change', function () { handleCardInput('gregorian'); });

    [el.hDay, el.hYear].forEach(function (i) {
      i.addEventListener('input', function () { handleCardInput('hijri'); });
      i.addEventListener('focus', function () { setActiveCalendar('hijri'); });
    });
    el.hMonth.addEventListener('change', function () { handleCardInput('hijri'); });

    // Hijri method & sighting offset
    el.hijriMethod.addEventListener('change', function () {
      state.hijriMethod = el.hijriMethod.value;
      localStorage.setItem(STORAGE_KEYS.HIJRI_METHOD, state.hijriMethod);
      renderAll();
      showToast('روش محاسبه قمری تغییر کرد.');
    });

    el.btnOffsetMinus.addEventListener('click', function () {
      if (state.hijriOffset > -2) {
        state.hijriOffset -= 1;
        localStorage.setItem(STORAGE_KEYS.HIJRI_OFFSET, String(state.hijriOffset));
        renderAll();
      }
    });

    el.btnOffsetPlus.addEventListener('click', function () {
      if (state.hijriOffset < 2) {
        state.hijriOffset += 1;
        localStorage.setItem(STORAGE_KEYS.HIJRI_OFFSET, String(state.hijriOffset));
        renderAll();
      }
    });

    // Day steppers & copy buttons & per-card picker triggers
    document.querySelectorAll('[data-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const delta = parseInt(btn.dataset.step, 10);
        setDateByJdn(state.jdn + delta, true);
      });
    });

    document.querySelectorAll('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const info = E.getDayInfo(state.jdn, state.hijriMethod, state.hijriOffset);
        const type = btn.dataset.copy;
        let txt = '';
        if (type === 'jalali') {
          txt = info.weekdayFa + ' ' + fmtNum(info.jalali.day) + ' ' + info.jalaliMonthName + ' ' + fmtNum(info.jalali.year) + ' (' + formatSlash(info.jalali) + ')';
        } else if (type === 'gregorian') {
          txt = fmtNum(info.gregorian.day) + ' ' + info.gregorianMonthFa + ' ' + fmtNum(info.gregorian.year) + ' (' + formatSlash(info.gregorian) + ')';
        } else {
          txt = fmtNum(info.hijri.day) + ' ' + info.hijriMonthName + ' ' + fmtNum(info.hijri.year) + ' (' + formatSlash(info.hijri) + ')';
        }
        copyText(txt, 'تاریخ کپی شد.');
      });
    });

    document.querySelectorAll('[data-pick]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPicker(btn.dataset.pick);
      });
    });

    // Switcher & Focus cycle
    document.querySelectorAll('.toolbar .switch-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const target = btn.dataset.target;
        setActiveCalendar(target);
        const dayInput = target === 'jalali' ? el.jDay : (target === 'gregorian' ? el.gDay : el.hDay);
        dayInput.focus();
        dayInput.select();
      });
    });

    el.btnCycleFocus.addEventListener('click', function () {
      const order = ['jalali', 'gregorian', 'hijri'];
      const next = order[(order.indexOf(state.activeCalendar) + 1) % 3];
      setActiveCalendar(next);
      const dayInput = next === 'jalali' ? el.jDay : (next === 'gregorian' ? el.gDay : el.hDay);
      dayInput.focus();
      dayInput.select();
    });

    // Toolbar actions
    el.btnToday.addEventListener('click', function () {
      setDateByJdn(E.getTodayJdn(), true);
      showToast('تاریخ به امروز بازگردانده شد.');
    });

    el.btnCopyAll.addEventListener('click', function () {
      copyText(buildFullShareText(), 'هر سه تاریخ با موفقیت کپی شد.');
    });

    el.btnShare.addEventListener('click', function () {
      const text = buildFullShareText();
      if (navigator.share) {
        navigator.share({ title: 'تقویم سه‌گانه', text: text }).catch(function () {});
      } else {
        copyText(text, 'متن نتیجه برای اشتراک‌گذاری کپی شد.');
      }
    });

    el.btnClear.addEventListener('click', function () {
      clearInvalidBorders();
      [el.jDay, el.jYear, el.gDay, el.gYear, el.hDay, el.hYear].forEach(function (i) { i.value = ''; });
      showValidation('ورودی‌ها پاک شدند. تاریخ دلخواه را وارد کنید یا روی «بازگشت به امروز» بزنید.');
    });

    el.btnFavorite.addEventListener('click', function () {
      const exists = state.favorites.some(function (f) { return f.jdn === state.jdn; });
      if (exists) {
        state.favorites = state.favorites.filter(function (f) { return f.jdn !== state.jdn; });
        saveJson(STORAGE_KEYS.FAVORITES, state.favorites);
        renderAll();
        showToast('از علاقه‌مندی‌ها حذف شد.');
      } else {
        const label = window.prompt('عنوان دلخواه برای این تاریخ (اختیاری):', '') || '';
        state.favorites.unshift({ jdn: state.jdn, label: label.trim() });
        saveJson(STORAGE_KEYS.FAVORITES, state.favorites);
        renderAll();
        showToast('در علاقه‌مندی‌ها ذخیره شد.');
      }
    });

    el.btnClearFavorites.addEventListener('click', function () {
      if (!state.favorites.length) return;
      state.favorites = [];
      saveJson(STORAGE_KEYS.FAVORITES, []);
      renderAll();
      showToast('لیست علاقه‌مندی‌ها پاک شد.');
    });

    el.btnClearHistory.addEventListener('click', function () {
      if (!state.history.length) return;
      state.history = [];
      saveJson(STORAGE_KEYS.HISTORY, []);
      renderHistory();
      showToast('تاریخچه تبدیل‌ها پاک شد.');
    });

    // Delegated clicks for favorites & history
    document.addEventListener('click', function (e) {
      const delBtn = e.target.closest('[data-del-fav]');
      if (delBtn) {
        e.stopPropagation();
        const jdn = parseInt(delBtn.dataset.delFav, 10);
        state.favorites = state.favorites.filter(function (f) { return f.jdn !== jdn; });
        saveJson(STORAGE_KEYS.FAVORITES, state.favorites);
        renderAll();
        showToast('تاریخ حذف شد.');
        return;
      }

      const jumpItem = e.target.closest('[data-jump-jdn]');
      if (jumpItem) {
        const jdn = parseInt(jumpItem.dataset.jumpJdn, 10);
        setDateByJdn(jdn, false);
        showToast('تاریخ انتخاب‌شده بارگذاری شد.');
      }
    });

    // Header buttons
    el.btnTheme.addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
    });

    el.btnDigits.addEventListener('click', function () {
      state.persianDigits = !state.persianDigits;
      localStorage.setItem(STORAGE_KEYS.DIGITS, state.persianDigits ? 'fa' : 'en');
      populateMonthSelects();
      renderAll();
      showToast(state.persianDigits ? 'نمایش اعداد فارسی فعال شد.' : 'نمایش اعداد انگلیسی فعال شد.');
    });

    el.btnOpenPicker.addEventListener('click', function () { openPicker(state.activeCalendar); });
    el.btnTests.addEventListener('click', openTestsModal);
    el.btnIosGuide.addEventListener('click', function () { el.iosModal.classList.remove('hidden'); });

    // Picker modal controls
    el.btnClosePicker.addEventListener('click', function () { el.pickerModal.classList.add('hidden'); });
    el.pickerDone.addEventListener('click', function () { el.pickerModal.classList.add('hidden'); });
    el.pickerPrevMonth.addEventListener('click', function () { shiftPickerMonth(-1); });
    el.pickerNextMonth.addEventListener('click', function () { shiftPickerMonth(1); });

    el.pickerGoToday.addEventListener('click', function () {
      setDateByJdn(E.getTodayJdn(), true);
      openPicker(state.pickerCal);
    });

    document.querySelectorAll('[data-picker-cal]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openPicker(btn.dataset.pickerCal);
      });
    });

    el.pickerDays.addEventListener('click', function (e) {
      const dayBtn = e.target.closest('[data-select-jdn]');
      if (!dayBtn) return;
      const jdn = parseInt(dayBtn.dataset.selectJdn, 10);
      setDateByJdn(jdn, true);
      el.pickerModal.classList.add('hidden');
    });

    // Close modals
    el.btnCloseTests.addEventListener('click', function () { el.testsModal.classList.add('hidden'); });
    el.btnCloseIos.addEventListener('click', function () { el.iosModal.classList.add('hidden'); });

    [el.pickerModal, el.testsModal, el.iosModal].forEach(function (backdrop) {
      backdrop.addEventListener('click', function (e) {
        if (e.target === backdrop) backdrop.classList.add('hidden');
      });
    });
  }

  // Bootstrap
  applyTheme();
  populateMonthSelects();
  bindEvents();
  initPwa();
  renderAll();
})();
