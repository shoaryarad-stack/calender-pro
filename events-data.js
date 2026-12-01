/**
 * Verified Official Holidays & Notable Occasions Database
 * Separated cleanly from CalendarEngine math.
 */
(function (global) {
  'use strict';

  const JALALI_EVENTS = {
    '1-1': [{ title: 'آغاز نوروز و سال نو شمسی', isHoliday: true }],
    '1-2': [{ title: 'عید نوروز', isHoliday: true }],
    '1-3': [{ title: 'عید نوروز', isHoliday: true }],
    '1-4': [{ title: 'عید نوروز', isHoliday: true }],
    '1-12': [{ title: 'روز جمهوری اسلامی ایران', isHoliday: true }],
    '1-13': [{ title: 'روز طبیعت (سیزده‌به‌در)', isHoliday: true }],
    '2-12': [{ title: 'روز معلم', isHoliday: false }],
    '2-25': [{ title: 'روز بزرگداشت حکیم ابوالقاسم فردوسی', isHoliday: false }],
    '2-28': [{ title: 'روز بزرگداشت حکیم عمر خیام', isHoliday: false }],
    '3-14': [{ title: 'رحلت امام خمینی (ره)', isHoliday: true }],
    '3-15': [{ title: 'قیام ۱۵ خرداد', isHoliday: true }],
    '4-1': [{ title: 'آغاز تابستان (انقلاب تابستانی)', isHoliday: false }],
    '6-1': [{ title: 'روز پزشک (بزرگداشت ابن‌سینا)', isHoliday: false }],
    '7-1': [{ title: 'آغاز پاییز و بازگشایی مدارس', isHoliday: false }],
    '7-8': [{ title: 'روز بزرگداشت مولوی', isHoliday: false }],
    '7-16': [{ title: 'جشن مهرگان', isHoliday: false }],
    '7-20': [{ title: 'روز بزرگداشت حافظ شیرازی', isHoliday: false }],
    '9-30': [{ title: 'شب یلدا (طولانی‌ترین شب سال)', isHoliday: false }],
    '10-1': [{ title: 'آغاز زمستان (انقلاب زمستانی)', isHoliday: false }],
    '11-22': [{ title: 'پیروزی انقلاب اسلامی ایران', isHoliday: true }],
    '12-5': [{ title: 'روز مهندس (بزرگداشت خواجه‌نصیرالدین طوسی)', isHoliday: false }],
    '12-29': [{ title: 'روز ملی شدن صنعت نفت ایران', isHoliday: true }]
  };

  const HIJRI_EVENTS = {
    '1-1': [{ title: 'آغاز سال نو هجری قمری', isHoliday: false }],
    '1-9': [{ title: 'تاسوعای حسینی', isHoliday: true }],
    '1-10': [{ title: 'عاشورای حسینی', isHoliday: true }],
    '2-20': [{ title: 'اربعین حسینی', isHoliday: true }],
    '2-28': [{ title: 'رحلت پیامبر اکرم (ص) و شهادت امام حسن مجتبی (ع)', isHoliday: true }],
    '2-30': [{ title: 'شهادت امام رضا (ع)', isHoliday: true }],
    '3-8': [{ title: 'شهادت امام حسن عسکری (ع)', isHoliday: true }],
    '3-17': [{ title: 'میلاد پیامبر اکرم (ص) و امام جعفر صادق (ع)', isHoliday: true }],
    '6-3': [{ title: 'شهادت حضرت فاطمه زهرا (س)', isHoliday: true }],
    '7-13': [{ title: 'ولادت امام علی (ع) و روز پدر', isHoliday: true }],
    '7-27': [{ title: 'عید مبعث پیامبر اکرم (ص)', isHoliday: true }],
    '8-15': [{ title: 'ولادت حضرت مهدی (عج) — نیمه شعبان', isHoliday: true }],
    '9-1': [{ title: 'آغاز ماه مبارک رمضان', isHoliday: false }],
    '9-21': [{ title: 'شهادت امام علی (ع)', isHoliday: true }],
    '10-1': [{ title: 'عید سعید فطر', isHoliday: true }],
    '10-2': [{ title: 'تعطیل عید سعید فطر', isHoliday: true }],
    '10-25': [{ title: 'شهادت امام جعفر صادق (ع)', isHoliday: true }],
    '12-10': [{ title: 'عید سعید قربان', isHoliday: true }],
    '12-18': [{ title: 'عید سعید غدیر خم', isHoliday: true }]
  };

  const GREGORIAN_EVENTS = {
    '1-1': [{ title: 'آغاز سال نو میلادی (New Year)', isHoliday: false }],
    '3-8': [{ title: 'روز جهانی زن', isHoliday: false }],
    '4-22': [{ title: 'روز جهانی زمین', isHoliday: false }],
    '5-1': [{ title: 'روز جهانی کارگر', isHoliday: false }],
    '10-5': [{ title: 'روز جهانی معلم', isHoliday: false }],
    '12-25': [{ title: 'کریسمس (Christmas)', isHoliday: false }]
  };

  function getEventsForDate(jalali, gregorian, hijri) {
    const list = [];
    const jKey = jalali.month + '-' + jalali.day;
    const hKey = hijri.month + '-' + hijri.day;
    const gKey = gregorian.month + '-' + gregorian.day;

    if (JALALI_EVENTS[jKey]) {
      JALALI_EVENTS[jKey].forEach(function (ev) {
        list.push({ title: ev.title, isHoliday: ev.isHoliday, source: 'شمسی' });
      });
    }
    if (HIJRI_EVENTS[hKey]) {
      HIJRI_EVENTS[hKey].forEach(function (ev) {
        list.push({ title: ev.title, isHoliday: ev.isHoliday, source: 'قمری' });
      });
    }
    if (GREGORIAN_EVENTS[gKey]) {
      GREGORIAN_EVENTS[gKey].forEach(function (ev) {
        list.push({ title: ev.title, isHoliday: ev.isHoliday, source: 'میلادی' });
      });
    }
    return list;
  }

  global.CalendarEvents = {
    getEventsForDate: getEventsForDate
  };
})(window);
