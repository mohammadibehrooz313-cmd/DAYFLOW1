// ===== تبدیل تاریخ شمسی (جلالی) =====
const Calendar = (() => {
  const PERSIAN_MONTHS = [
    'فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور',
    'مهر','آبان','آذر','دی','بهمن','اسفند'
  ];
  const PERSIAN_WEEKDAYS = ['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];

  function toJalali(gy, gm, gd) {
    const g_d_m = [0,31,59,90,120,151,181,212,243,273,304,334];
    let jy = (gy <= 1600) ? 0 : 979;
    gy -= (gy <= 1600) ? 621 : 1600;
    const gy2 = (gm > 2) ? (gy + 1) : gy;
    let days = (365 * gy) + Math.floor((gy2 + 3) / 4) - Math.floor((gy2 + 99) / 100)
      + Math.floor((gy2 + 399) / 400) - 80 + gd + g_d_m[gm - 1];
    jy += 33 * Math.floor(days / 12053); days %= 12053;
    jy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { jy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    const jm = (days < 186) ? 1 + Math.floor(days / 31) : 7 + Math.floor((days - 186) / 30);
    const jd = 1 + ((days < 186) ? (days % 31) : ((days - 186) % 30));
    return { jy, jm, jd };
  }

  function toGregorian(jy, jm, jd) {
    let gy = (jy <= 979) ? 621 : 1600;
    jy -= (jy <= 979) ? 0 : 979;
    let days = (365 * jy) + (Math.floor(jy / 33) * 8) + Math.floor(((jy % 33) + 3) / 4) + 78 + jd
      + ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    gy += 400 * Math.floor(days / 146097); days %= 146097;
    if (days > 36524) {
      gy += 100 * Math.floor(--days / 36524); days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    let gd = days + 1;
    const sal_a = [0,31,(gy%4===0 && gy%100!==0)||gy%400===0 ? 29 : 28,31,30,31,30,31,31,30,31,30,31];
    let gm = 0;
    for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) gd -= sal_a[gm];
    return { gy, gm, gd };
  }

  function today() {
    const now = new Date();
    const j = toJalali(now.getFullYear(), now.getMonth() + 1, now.getDate());
    return { jy: j.jy, jm: j.jm, jd: j.jd };
  }

  function toKey(jy, jm, jd) {
    return `${jy}-${String(jm).padStart(2,'0')}-${String(jd).padStart(2,'0')}`;
  }

  function todayKey() {
    const t = today();
    return toKey(t.jy, t.jm, t.jd);
  }

  function format(jy, jm, jd) {
    return `${jd} ${PERSIAN_MONTHS[jm - 1]} ${jy}`;
  }

  function formatFull() {
    const t = today();
    const now = new Date();
    const wd = PERSIAN_WEEKDAYS[(now.getDay() + 1) % 7];
    return `${wd}، ${t.jd} ${PERSIAN_MONTHS[t.jm - 1]} ${t.jy}`;
  }

  function daysInMonth(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    // اسفند: تشخیص کبیسه
    const { gy, gm, gd } = toGregorian(jy, 12, 1);
    const next = toJalali(gy + 1, 1, 1);
    return (next.jy === jy + 1 && next.jm === 1 && next.jd === 1) ? 30 : 29;
  }

  // روز هفته اول ماه (0=شنبه)
  function firstWeekday(jy, jm) {
    const { gy, gm, gd } = toGregorian(jy, jm, 1);
    const date = new Date(gy, gm - 1, gd);
    return (date.getDay() + 1) % 7;
  }

  return {
    toJalali, toGregorian, today, todayKey, toKey, format, formatFull,
    daysInMonth, firstWeekday, PERSIAN_MONTHS, PERSIAN_WEEKDAYS
  };
})();