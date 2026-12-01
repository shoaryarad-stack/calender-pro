/**
 * Triple Calendar PRO — Pure Mathematical Calendar Engine
 * Single source of truth: Julian Day Number (JDN)
 * - Jalali (Persian): Borkowski 33-year break-table algorithm (exact match with Iranian calendar)
 * - Gregorian: Exact astronomical algorithm
 * - Hijri: Umm al-Qura (native ICU), Tabular Civil Hijri, and Crescent Sighting (offset)
 */
(function (global) {
  'use strict';

  const BREAKS = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210,
    1635, 2060, 2097, 2192, 2262, 2324, 2394, 2456, 3178
  ];

  const JALALI_MONTHS = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];

  const GREGORIAN_MONTHS_FA = [
    'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
    'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'
  ];

  const GREGORIAN_MONTHS_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const HIJRI_MONTHS = [
    'محرم', 'صفر', 'ربیع‌الاول', 'ربیع‌الثانی', 'جمادی‌الاول', 'جمادی‌الثانی',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذیقعده', 'ذیحجه'
  ];

  // Index 0 = شنبه (Saturday) ... 6 = جمعه (Friday)
  const WEEKDAYS_FA = [
    'شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه'
  ];

  const WEEKDAYS_SHORT_FA = ['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'];

  const WEEKDAYS_EN = [
    'Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'
  ];

  const SEASONS_FA = ['بهار', 'تابستان', 'پاییز', 'زمستان'];

  function div(a, b) {
    return ~~(a / b);
  }

  function mod(a, b) {
    return a - ~~(a / b) * b;
  }

  // ---------- Gregorian <-> JDN ----------
  function isGregorianLeap(gy) {
    return (gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0);
  }

  function gregorianMonthLength(gy, gm) {
    if (gm === 2) return isGregorianLeap(gy) ? 29 : 28;
    if (gm === 4 || gm === 6 || gm === 9 || gm === 11) return 30;
    return 31;
  }

  function gregorianToJdn(gy, gm, gd) {
    let d =
      div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
      div(153 * mod(gm + 9, 12) + 2, 5) +
      gd -
      34840408;
    d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
    return d;
  }

  function jdnToGregorian(jdn) {
    let j = 4 * jdn + 139361631;
    j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
    const i = div(mod(j, 1461), 4) * 5 + 308;
    const gd = div(mod(i, 153), 5) + 1;
    const gm = mod(div(i, 153), 12) + 1;
    const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
    return { year: gy, month: gm, day: gd };
  }

  // ---------- Jalali (Persian) <-> JDN ----------
  function jalCal(jy) {
    const bl = BREAKS.length;
    const gy = jy + 621;
    let leapJ = -14;
    let jp = BREAKS[0];
    let jump = 0;

    if (jy < jp || jy >= BREAKS[bl - 1]) {
      throw new RangeError('سال شمسی خارج از بازه پشتیبانی‌شده است (' + jy + ')');
    }

    for (let i = 1; i < bl; i++) {
      const jm = BREAKS[i];
      jump = jm - jp;
      if (jy < jm) break;
      leapJ = leapJ + div(jump, 33) * 8 + div(mod(jump, 33), 4);
      jp = jm;
    }

    let n = jy - jp;
    leapJ = leapJ + div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
    if (mod(jump, 33) === 4 && jump - n === 4) {
      leapJ += 1;
    }

    const leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
    const march = 20 + leapJ - leapG;

    if (jump - n < 6) {
      n = n - jump + div(jump + 4, 33) * 33;
    }

    let leap = mod(mod(n + 1, 33) - 1, 4);
    if (leap === -1) leap = 4;

    return { leap: leap, gy: gy, march: march };
  }

  function jalaliToJdn(jy, jm, jd) {
    const r = jalCal(jy);
    return gregorianToJdn(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
  }

  function jdnToJalali(jdn) {
    const g = jdnToGregorian(jdn);
    let jy = g.year - 621;
    const r = jalCal(jy);
    const jdn1f = gregorianToJdn(g.year, 3, r.march);
    let k = jdn - jdn1f;

    if (k >= 0) {
      if (k <= 185) {
        const jm = 1 + div(k, 31);
        const jd = mod(k, 31) + 1;
        return { year: jy, month: jm, day: jd };
      } else {
        k -= 186;
      }
    } else {
      jy -= 1;
      k += 179;
      if (r.leap === 1) k += 1;
    }

    const jm = 7 + div(k, 30);
    const jd = mod(k, 30) + 1;
    return { year: jy, month: jm, day: jd };
  }

  function isJalaliLeap(jy) {
    if (jy < 1 || jy >= 3177) return false;
    return jalaliToJdn(jy + 1, 1, 1) - jalaliToJdn(jy, 1, 1) === 366;
  }

  function jalaliMonthLength(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return isJalaliLeap(jy) ? 30 : 29;
  }

  // ---------- Tabular Hijri (Civil Arithmetic) <-> JDN ----------
  function isTabularHijriLeap(hy) {
    return ((11 * hy + 14) % 30) < 11;
  }

  function tabularHijriToJdn(hy, hm, hd) {
    return (
      hd +
      Math.ceil(29.5 * (hm - 1)) +
      (hy - 1) * 354 +
      Math.floor((3 + 11 * hy) / 30) +
      1948440 -
      1
    );
  }

  function jdnToTabularHijri(jdn) {
    let l = jdn - 1948440 + 10632;
    const n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    const j =
      Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
      Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l =
      l -
      Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
      29;
    const hm = Math.floor((24 * l) / 709);
    const hd = l - Math.floor((709 * hm) / 24);
    const hy = 30 * n + j - 30;
    return { year: hy, month: hm, day: hd };
  }

  // ---------- Umm al-Qura Hijri (Exact via Browser ICU) ----------
  let ummAlQuraFormatter = null;
  let ummAlQuraSupported = false;

  try {
    if (typeof Intl !== 'undefined' && typeof Intl.DateTimeFormat === 'function') {
      const fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        timeZone: 'UTC'
      });
      const resolved = fmt.resolvedOptions();
      if (resolved && resolved.calendar && resolved.calendar.indexOf('umalqura') !== -1) {
        ummAlQuraFormatter = fmt;
        ummAlQuraSupported = true;
      }
    }
  } catch (e) {
    ummAlQuraSupported = false;
  }

  function jdnToUmmAlQura(jdn) {
    if (!ummAlQuraSupported || !ummAlQuraFormatter) {
      return jdnToTabularHijri(jdn);
    }
    const g = jdnToGregorian(jdn);
    // Umm al-Qura official table covers roughly 1900 to 2077 CE (1318-1500 AH)
    if (g.year < 1900 || g.year > 2076) {
      return jdnToTabularHijri(jdn);
    }
    const utcDate = new Date(Date.UTC(g.year, g.month - 1, g.day, 12, 0, 0));
    const parts = ummAlQuraFormatter.formatToParts(utcDate);
    let year = 0, month = 0, day = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.type === 'year') year = parseInt(p.value, 10);
      else if (p.type === 'month') month = parseInt(p.value, 10);
      else if (p.type === 'day') day = parseInt(p.value, 10);
    }
    if (!year || !month || !day) {
      return jdnToTabularHijri(jdn);
    }
    return { year: year, month: month, day: day };
  }

  function compareDateTuple(a, b) {
    if (a.year !== b.year) return a.year - b.year;
    if (a.month !== b.month) return a.month - b.month;
    return a.day - b.day;
  }

  function ummAlQuraToJdn(hy, hm, hd) {
    const approx = tabularHijriToJdn(hy, hm, hd);
    if (!ummAlQuraSupported) return approx;
    if (hy < 1319 || hy > 1499) return approx;

    const target = { year: hy, month: hm, day: hd };
    // Local search around tabular estimate (Umm al-Qura never differs by more than ±3 days)
    for (let delta = 0; delta <= 5; delta++) {
      const candidates = delta === 0 ? [approx] : [approx + delta, approx - delta];
      for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        const h = jdnToUmmAlQura(cand);
        if (compareDateTuple(h, target) === 0) {
          return cand;
        }
      }
    }
    return approx;
  }

  // ---------- Unified Hijri API ----------
  function jdnToHijri(jdn, method, offset) {
    const m = method || 'ummalqura';
    const off = m === 'sighting' ? (parseInt(offset, 10) || 0) : 0;
    if (m === 'tabular') {
      return jdnToTabularHijri(jdn);
    }
    return jdnToUmmAlQura(jdn + off);
  }

  function hijriToJdn(hy, hm, hd, method, offset) {
    const m = method || 'ummalqura';
    const off = m === 'sighting' ? (parseInt(offset, 10) || 0) : 0;
    if (m === 'tabular') {
      return tabularHijriToJdn(hy, hm, hd);
    }
    return ummAlQuraToJdn(hy, hm, hd) - off;
  }

  function hijriMonthLength(hy, hm, method, offset) {
    const m = method || 'ummalqura';
    if (m === 'tabular') {
      if (hm === 12) return isTabularHijriLeap(hy) ? 30 : 29;
      return hm % 2 === 1 ? 30 : 29;
    }
    const nextY = hm === 12 ? hy + 1 : hy;
    const nextM = hm === 12 ? 1 : hm + 1;
    const d1 = hijriToJdn(hy, hm, 1, m, offset);
    const d2 = hijriToJdn(nextY, nextM, 1, m, offset);
    const len = d2 - d1;
    if (len === 29 || len === 30) return len;
    return hm % 2 === 1 ? 30 : 29;
  }

  // ---------- Validation & Helpers ----------
  function isValidDate(calendar, year, month, day, hijriMethod, hijriOffset) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
      return { valid: false, reason: 'اعداد تاریخ باید صحیح باشند.' };
    }
    if (month < 1 || month > 12) {
      return { valid: false, reason: 'ماه باید بین ۱ تا ۱۲ باشد.' };
    }

    if (calendar === 'jalali') {
      if (year < 1 || year > 3176) {
        return { valid: false, reason: 'سال شمسی باید بین ۱ تا ۳۱۷۶ باشد.' };
      }
      const maxD = jalaliMonthLength(year, month);
      if (day < 1 || day > maxD) {
        return {
          valid: false,
          reason: JALALI_MONTHS[month - 1] + ' سال ' + year + ' حداکثر ' + maxD + ' روز دارد.'
        };
      }
      return { valid: true };
    }

    if (calendar === 'gregorian') {
      if (year < 622 || year > 3797) {
        return { valid: false, reason: 'سال میلادی باید بین ۶۲۲ تا ۳۷۹۷ باشد.' };
      }
      const maxD = gregorianMonthLength(year, month);
      if (day < 1 || day > maxD) {
        return {
          valid: false,
          reason: GREGORIAN_MONTHS_FA[month - 1] + ' ' + year + ' حداکثر ' + maxD + ' روز دارد.'
        };
      }
      return { valid: true };
    }

    if (calendar === 'hijri') {
      if (year < 1 || year > 2500) {
        return { valid: false, reason: 'سال قمری باید بین ۱ تا ۲۵۰۰ باشد.' };
      }
      const maxD = hijriMonthLength(year, month, hijriMethod, hijriOffset);
      if (day < 1 || day > maxD) {
        return {
          valid: false,
          reason: HIJRI_MONTHS[month - 1] + ' ' + year + ' در این روش محاسبه ' + maxD + ' روز دارد.'
        };
      }
      return { valid: true };
    }

    return { valid: false, reason: 'نوع تقویم نامعتبر است.' };
  }

  // Returns 0 = Saturday (شنبه) ... 6 = Friday (جمعه)
  function getWeekdayIndex(jdn) {
    // JDN 0 = Monday; (jdn + 2) % 7 -> 0 = Saturday
    return ((jdn + 2) % 7 + 7) % 7;
  }

  function getTodayJdn() {
    const now = new Date();
    return gregorianToJdn(now.getFullYear(), now.getMonth() + 1, now.getDate());
  }

  function getDayInfo(jdn, hijriMethod, hijriOffset) {
    const jalali = jdnToJalali(jdn);
    const gregorian = jdnToGregorian(jdn);
    const hijri = jdnToHijri(jdn, hijriMethod, hijriOffset);
    const weekdayIndex = getWeekdayIndex(jdn);
    const jalaliLeap = isJalaliLeap(jalali.year);
    const gregorianLeap = isGregorianLeap(gregorian.year);
    const totalJalaliDays = jalaliLeap ? 366 : 365;
    const dayOfJalaliYear = jdn - jalaliToJdn(jalali.year, 1, 1) + 1;
    const remainingJalaliDays = totalJalaliDays - dayOfJalaliYear;
    const seasonIndex = Math.floor((jalali.month - 1) / 3);

    return {
      jdn: jdn,
      jalali: jalali,
      gregorian: gregorian,
      hijri: hijri,
      weekdayIndex: weekdayIndex,
      weekdayFa: WEEKDAYS_FA[weekdayIndex],
      weekdayEn: WEEKDAYS_EN[weekdayIndex],
      jalaliMonthName: JALALI_MONTHS[jalali.month - 1],
      gregorianMonthFa: GREGORIAN_MONTHS_FA[gregorian.month - 1],
      gregorianMonthEn: GREGORIAN_MONTHS_EN[gregorian.month - 1],
      hijriMonthName: HIJRI_MONTHS[hijri.month - 1],
      seasonFa: SEASONS_FA[seasonIndex],
      dayOfJalaliYear: dayOfJalaliYear,
      remainingJalaliDays: remainingJalaliDays,
      totalJalaliDays: totalJalaliDays,
      isJalaliLeap: jalaliLeap,
      isGregorianLeap: gregorianLeap
    };
  }

  // ---------- Automated Verification & Reference Test Suite ----------
  function runAccuracyTests() {
    const results = [];

    function check(name, condition, detail) {
      results.push({ name: name, passed: Boolean(condition), detail: detail || '' });
    }

    // 1. Reference vector: 1405/09/10 <-> 2026/12/01 (سه‌شنبه)
    const jdn1 = jalaliToJdn(1405, 9, 10);
    const g1 = jdnToGregorian(jdn1);
    const wd1 = WEEKDAYS_FA[getWeekdayIndex(jdn1)];
    check(
      'تبدیل مرجع ۱۴۰۵/۰۹/۱۰ به میلادی',
      g1.year === 2026 && g1.month === 12 && g1.day === 1 && wd1 === 'سه‌شنبه',
      'نتیجه: ' + g1.year + '/' + g1.month + '/' + g1.day + ' (' + wd1 + ')'
    );

    // 2. Leap year 1403 (30 Esfand 1403 <-> 2025/03/20, Nowruz 1404 <-> 2025/03/21)
    const g1403End = jdnToGregorian(jalaliToJdn(1403, 12, 30));
    const g1404Start = jdnToGregorian(jalaliToJdn(1404, 1, 1));
    check(
      'سال کبیسه ۱۴۰۳ و مرز نوروز ۱۴۰۴',
      isJalaliLeap(1403) === true &&
        isJalaliLeap(1404) === false &&
        g1403End.year === 2025 && g1403End.month === 3 && g1403End.day === 20 &&
        g1404Start.year === 2025 && g1404Start.month === 3 && g1404Start.day === 21,
      '۳۰ اسفند ۱۴۰۳ = ۲۰۲۵/۰۳/۲۰ | ۱ فروردین ۱۴۰۴ = ۲۰۲۵/۰۳/۲۱'
    );

    // 3. 5-year leap interval: 1408 is leap
    check(
      'تشخیص دقیق سال کبیسه ۱۴۰۸ (دوره ۵ ساله)',
      isJalaliLeap(1407) === false && isJalaliLeap(1408) === true && isJalaliLeap(1409) === false,
      '۱۴۰۷: عادی | ۱۴۰۸: کبیسه | ۱۴۰۹: عادی'
    );

    // 4. Gregorian leap day: 2024/02/29 <-> 1402/12/10
    const jFeb29 = jdnToJalali(gregorianToJdn(2024, 2, 29));
    check(
      'روز کبیسه میلادی ۲۹ فوریه ۲۰۲۴',
      jFeb29.year === 1402 && jFeb29.month === 12 && jFeb29.day === 10,
      '۲۰۲۴/۰۲/۲۹ = ' + jFeb29.year + '/' + jFeb29.month + '/' + jFeb29.day
    );

    // 5. Invalid date rejection
    const inv1 = isValidDate('jalali', 1404, 12, 30);
    const inv2 = isValidDate('gregorian', 2025, 2, 29);
    const inv3 = isValidDate('jalali', 1405, 7, 31);
    check(
      'رد کردن تاریخ‌های نامعتبر (۳۰ اسفند غیرکبیسه، ۲۹ فوریه غیرکبیسه، ۳۱ مهر)',
      !inv1.valid && !inv2.valid && !inv3.valid,
      'همه ورودی‌های نامعتبر با پیام خطا متوقف شدند'
    );

    // 6. 2,000-day continuous round-trip test across all 3 calendars
    let driftCount = 0;
    const startJdn = gregorianToJdn(2022, 1, 1);
    for (let i = 0; i < 2000; i++) {
      const d = startJdn + i;
      const g = jdnToGregorian(d);
      const j = jdnToJalali(d);
      const ht = jdnToHijri(d, 'tabular', 0);
      const hu = jdnToHijri(d, 'ummalqura', 0);

      if (gregorianToJdn(g.year, g.month, g.day) !== d) driftCount++;
      if (jalaliToJdn(j.year, j.month, j.day) !== d) driftCount++;
      if (hijriToJdn(ht.year, ht.month, ht.day, 'tabular', 0) !== d) driftCount++;
      if (hijriToJdn(hu.year, hu.month, hu.day, 'ummalqura', 0) !== d) driftCount++;
    }
    check(
      'تست رفت‌وبرگشت ۲۰۰۰ روز متوالی در هر ۳ تقویم (بدون جابه‌جایی ۱ روزه)',
      driftCount === 0,
      'تعداد خطای اختلاف روز: ' + driftCount + ' از ۸۰۰۰ تبدیل'
    );

    // 7. Sighting offset round-trip check
    const sTest = jdnToHijri(jdn1, 'sighting', -1);
    const sBack = hijriToJdn(sTest.year, sTest.month, sTest.day, 'sighting', -1);
    check(
      'تبدیل رفت‌وبرگشت حالت رؤیت هلال (با اختلاف دستی ۱- روز)',
      sBack === jdn1,
      'بازگشت دقیق به شماره روز ژولینی ' + jdn1
    );

    const passedCount = results.filter(function (r) { return r.passed; }).length;
    return {
      allPassed: passedCount === results.length,
      passedCount: passedCount,
      totalCount: results.length,
      ummAlQuraSupported: ummAlQuraSupported,
      results: results
    };
  }

  global.CalendarEngine = {
    JALALI_MONTHS: JALALI_MONTHS,
    GREGORIAN_MONTHS_FA: GREGORIAN_MONTHS_FA,
    GREGORIAN_MONTHS_EN: GREGORIAN_MONTHS_EN,
    HIJRI_MONTHS: HIJRI_MONTHS,
    WEEKDAYS_FA: WEEKDAYS_FA,
    WEEKDAYS_SHORT_FA: WEEKDAYS_SHORT_FA,
    WEEKDAYS_EN: WEEKDAYS_EN,
    SEASONS_FA: SEASONS_FA,
    ummAlQuraSupported: ummAlQuraSupported,
    isGregorianLeap: isGregorianLeap,
    gregorianMonthLength: gregorianMonthLength,
    gregorianToJdn: gregorianToJdn,
    jdnToGregorian: jdnToGregorian,
    isJalaliLeap: isJalaliLeap,
    jalaliMonthLength: jalaliMonthLength,
    jalaliToJdn: jalaliToJdn,
    jdnToJalali: jdnToJalali,
    isTabularHijriLeap: isTabularHijriLeap,
    hijriMonthLength: hijriMonthLength,
    hijriToJdn: hijriToJdn,
    jdnToHijri: jdnToHijri,
    isValidDate: isValidDate,
    getWeekdayIndex: getWeekdayIndex,
    getTodayJdn: getTodayJdn,
    getDayInfo: getDayInfo,
    runAccuracyTests: runAccuracyTests
  };
})(window);
