/* Prayer times, Qibla and Hijri date — client-side, free Aladhan API.
   All text comes from the page (data-* attributes) so the same file serves both languages. */
(function () {
  'use strict';
  var root = document.querySelector('[data-prayer]');
  if (!root) return;
  var L = root.getAttribute('data-lang') || 'ar';
  var t = function (ar, en) { return L === 'ar' ? ar : en; };
  var $ = function (s) { return root.querySelector(s); };
  var cityInput = $('#ptCity'), countryInput = $('#ptCountry'), methodSel = $('#ptMethod');
  var out = $('#ptOut'), status = $('#ptStatus');
  var STORE = 'pt:v1';

  function save() {
    try {
      localStorage.setItem(STORE, JSON.stringify({
        city: cityInput.value, country: countryInput.value, method: methodSel.value
      }));
    } catch (e) {}
  }
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (v) {
        if (v.city) cityInput.value = v.city;
        if (v.country) countryInput.value = v.country;
        if (v.method) methodSel.value = v.method;
      }
    } catch (e) {}
  }

  function fmtTime(s) {
    var parts = (s || '').split(':');
    if (parts.length < 2) return s;
    var h = parseInt(parts[0], 10), m = parts[1];
    if (L === 'ar') return (h < 12 ? h : (h === 12 ? 12 : h - 12)) + ':' + m + '\u00a0' + (h < 12 ? 'ص' : 'م');
    var ap = h < 12 ? 'AM' : 'PM';
    h = h % 12; if (h === 0) h = 12;
    return h + ':' + m + ' ' + ap;
  }

  var AR_CITIES = {'Cairo':'القاهرة','Giza':'الجيزة','Alexandria':'الإسكندرية','Makkah':'مكة المكرمة','Madinah':'المدينة المنورة','Riyadh':'الرياض','Dubai':'دبي','Doha':'الدوحة','Kuwait City':'الكويت','Amman':'عمّان','Istanbul':'إسطنبول','London':'لندن','Paris':'باريس','Berlin':'برلين','New York':'نيويورك','Toronto':'تورونتو','Kuala Lumpur':'كوالالمبور','Jakarta':'جاكرتا','Karachi':'كراتشي','Dhaka':'دكا'};

  var NAMES = {
    ar: { Fajr: 'الفجر', Sunrise: 'الشروق', Dhuhr: 'الظهر', Asr: 'العصر', Maghrib: 'المغرب', Isha: 'العشاء' },
    en: { Fajr: 'Fajr', Sunrise: 'Sunrise', Dhuhr: 'Dhuhr', Asr: 'Asr', Maghrib: 'Maghrib', Isha: 'Isha' }
  };

  function qibla(lat, lng) {
    var kaabaLat = 21.4225 * Math.PI / 180, kaabaLng = 39.8262 * Math.PI / 180;
    var phi1 = lat * Math.PI / 180, phi2 = kaabaLat, dLng = kaabaLng - lng * Math.PI / 180;
    var y = Math.sin(dLng) * Math.cos(phi2);
    var x = Math.cos(phi1) * Math.sin(phi2) - Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLng);
    var brng = Math.atan2(y, x) * 180 / Math.PI;
    return (brng + 360) % 360;
  }

  function render(d) {
    var data = d.data, tim = data.timings, meta = data.meta;
    var order = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
    var rows = order.map(function (k) {
      return '<div class="pt__row"><span>' + NAMES[L][k] + '</span><b>' + fmtTime(tim[k]) + '</b></div>';
    }).join('');

    var now = new Date();
    var next = null;
    order.forEach(function (k) {
      if (k === 'Sunrise') return;
      var p = (tim[k] || '00:00').split(':');
      var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate(), +p[0], +p[1], 0);
      if (dt > now && (!next || dt < next.dt)) next = { k: k, dt: dt };
    });
    var nextLine = '';
    if (next) {
      var mins = Math.round((next.dt - now) / 60000);
      var hh = Math.floor(mins / 60), mm = mins % 60;
      nextLine = '<p class="pt__next">' + t('الصلاة القادمة', 'Next prayer') + ': <b>' +
        NAMES[L][next.k] + '</b> — ' + fmtTime(tim[next.k]) +
        ' (' + t('بعد', 'in') + ' ' + (hh ? hh + t(' س ', ' h ') : '') + mm + t(' دقيقة', ' min') + ')</p>';
    }

    var hij = data.date.hijri;
    var hijri = hij.day + ' ' + hij.month[L === 'ar' ? 'ar' : 'en'] + ' ' + hij.year + ' ' + t('هـ', 'AH');
    var greg = data.date.readable + (data.date.gregorian ? '' : '');

    var lat = meta.latitude, lng = meta.longitude;
    var bear = qibla(lat, lng);
    var qiblaBlock = '<div class="pt__qibla"><p>' + t('اتجاه القبلة من موقعك', 'Qibla direction from here') +
      ': <b>' + bear.toFixed(1) + '°</b> ' + t('من الشمال، باتجاه عقارب الساعة', 'from north, clockwise') + '.</p>' +
      '<p class="note">' + t('الدرجة محسوبة من إحداثيات المدينة المختارة، وليست من حساس الموبايل. لو هتستخدم البوصلة، قرّب الموبايل من الشمال الحقيقي.',
        'The bearing is calculated from the coordinates of the selected city, not from your phone sensor. If you use a compass, align it to true north first.') + '</p></div>';

    out.innerHTML =
      '<div class="pt__head"><h2>' + ((L === 'ar' && AR_CITIES[meta.city]) ? AR_CITIES[meta.city] : (meta.city || cityInput.value)) + (meta.country && L !== 'ar' ? ' — ' + meta.country : '') + '</h2>' +
      '<p class="src-line">' + t('التاريخ الهجري', 'Hijri date') + ': ' + hijri + ' · ' + greg + '</p></div>' +
      '<div class="pt__grid">' + rows + '</div>' + nextLine + qiblaBlock +
      '<p class="src-line">' + t('المصدر: Aladhan API (مجاني) — طريقة الحساب: ', 'Source: Aladhan API (free) — calculation method: ') +
      (methodSel.options[methodSel.selectedIndex].text) + '</p>';
    out.hidden = false;
    status.textContent = '';
  }

  function run() {
    status.textContent = t('بيتم التحميل…', 'Loading…');
    var m = methodSel.value || '5';
    var url = 'https://api.aladhan.com/v1/timingsByCity?city=' + encodeURIComponent(cityInput.value.trim() || 'Cairo') +
      '&country=' + encodeURIComponent(countryInput.value.trim() || 'Egypt') + '&method=' + m;
    fetch(url).then(function (r) { return r.json(); }).then(function (d) {
      if (!d || d.code !== 200) throw new Error('bad response');
      save(); render(d);
    }).catch(function () {
      status.textContent = t('مش قادر أجيب المواقيت دلوقتي. جرّب تاني، أو اكتب اسم المدينة بالإنجليزي.',
        'Could not load the times right now. Try again, or write the city name in English.');
    });
  }

  function here() {
    if (!navigator.geolocation) { status.textContent = t('الموبايل مش بيدعم تحديد الموقع.', 'This device does not support location.'); return; }
    status.textContent = t('بيحدد موقعك…', 'Locating…');
    navigator.geolocation.getCurrentPosition(function (pos) {
      var lat = pos.coords.latitude, lng = pos.coords.longitude;
      var today = new Date();
      var ds = String(today.getDate()).padStart(2, '0') + '-' + String(today.getMonth() + 1).padStart(2, '0') + '-' + today.getFullYear();
      fetch('https://api.aladhan.com/v1/timings/' + ds + '?latitude=' + lat + '&longitude=' + lng + '&method=' + (methodSel.value || '5'))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (!d || d.code !== 200) throw new Error('bad');
          d.data.meta.city = t('موقعك الحالي', 'your current location');
          d.data.meta.country = '';
          render(d);
        })
        .catch(function () { status.textContent = t('مش قادر أجيب المواقيت لموقعك.', 'Could not load the times for your location.'); });
    }, function () {
      status.textContent = t('مفيش إذن للموقع. اختار المدينة من فوق.', 'Location permission was not given. Pick a city above.');
    }, { timeout: 10000 });
  }

  // Hijri converter
  var convForm = $('#convForm'), convOut = $('#convOut');
  if (convForm) {
    convForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = $('#convDate').value;
      if (!v) return;
      var parts = v.split('-');
      var ds = parts[2] + '-' + parts[1] + '-' + parts[0];
      convOut.textContent = t('بيتم التحويل…', 'Converting…');
      fetch('https://api.aladhan.com/v1/gToH?date=' + ds).then(function (r) { return r.json(); }).then(function (d) {
        if (!d || d.code !== 200) throw new Error('bad');
        var h = d.data.hijri;
        convOut.textContent = h.day + ' ' + h.month[L === 'ar' ? 'ar' : 'en'] + ' ' + h.year + ' ' + t('هـ', 'AH') +
          ' — ' + h.weekday[L === 'ar' ? 'ar' : 'en'];
      }).catch(function () { convOut.textContent = t('التحويل مش متاح دلوقتي.', 'Conversion is not available right now.'); });
    });
  }

  root.querySelectorAll('[data-go]').forEach(function (b) { b.addEventListener('click', run); });
  root.querySelectorAll('[data-city]').forEach(function (b) {
    b.addEventListener('click', function () {
      cityInput.value = b.getAttribute('data-city');
      countryInput.value = b.getAttribute('data-country') || '';
      run();
    });
  });
  var hereBtn = $('#ptHere'); if (hereBtn) hereBtn.addEventListener('click', here);
  load();
  if (root.getAttribute('data-autorun') === '1') run();
})();
