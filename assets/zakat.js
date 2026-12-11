/* Zakat calculator — plain arithmetic, no storage, no network. */
(function () {
  "use strict";
  var form = document.getElementById("zakatForm");
  if (!form) return;
  var out = document.getElementById("zakatOut");
  var lang = (document.documentElement.lang || "ar").slice(0, 2) === "en" ? "en" : "ar";

  var T = {
    ar: {
      needPrice: "اكتب سعر جرام الذهب أو الفضة عشان نحسب النصاب.",
      total: "إجمالي المال الخاضع للزكاة",
      nisab: "النصاب",
      due: "الزكاة الواجبة (٢٫٥٪)",
      below: "المال أقل من النصاب، فمفيش زكاة واجبة عليه.",
      short: "الفارق للنصاب",
      basis: "أساس النصاب",
      goldBasis: "(٨٥ جرام ذهب)",
      silverBasis: "(٥٩٥ جرام فضة)",
      money: "العملة"
    },
    en: {
      needPrice: "Enter the price of a gram of gold or silver so the threshold can be worked out.",
      total: "Total wealth subject to zakat",
      nisab: "Threshold (nisab)",
      due: "Zakat due (2.5%)",
      below: "The wealth is below the threshold, so no zakat is due on it.",
      short: "Amount short of the threshold",
      basis: "Threshold basis",
      goldBasis: "(85 g gold)",
      silverBasis: "(595 g silver)",
      money: ""
    }
  }[lang];

  function n(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var v = parseFloat(String(el.value).replace(/[^\d.\-]/g, ""));
    return isFinite(v) && v > 0 ? v : 0;
  }

  function money(v) {
    var cur = (document.getElementById("zakatCurrency") || {}).value || "";
    var rounded = Math.round(v * 100) / 100;
    return rounded.toLocaleString(lang === "ar" ? "ar-EG" : "en-US", { maximumFractionDigits: 2 }) + " " + cur;
  }

  function row(label, value, strong) {
    return '<div class="zk__row' + (strong ? " zk__row--strong" : "") + '"><span>' + label + "</span><b>" + value + "</b></div>";
  }

  function calc() {
    var cash = n("zkCash");
    var goldG = n("zkGoldG"), goldP = n("zkGoldP");
    var silverG = n("zkSilverG"), silverP = n("zkSilverP");
    var trade = n("zkTrade"), debts = n("zkDebts");
    var basis = (document.getElementById("zkBasis") || {}).value || "silver";

    var goldVal = goldG * goldP, silverVal = silverG * silverP;
    var total = cash + goldVal + silverVal + trade - debts;
    if (total < 0) total = 0;

    var nisabGold = 85 * goldP;
    var nisabSilver = 595 * silverP;
    var nisab = basis === "gold" ? nisabGold : nisabSilver;

    if (!nisab) {
      out.innerHTML = '<p class="zk__warn">' + T.needPrice + "</p>";
      return;
    }

    var html = row(T.total, money(total));
    html += row(T.nisab + " " + (basis === "gold" ? T.goldBasis : T.silverBasis), money(nisab));
    if (total >= nisab) {
      html += row(T.due, money(total * 0.025), true);
    } else {
      html += row(T.below, "", true);
      html += row(T.short, money(nisab - total));
    }
    out.innerHTML = html;
  }

  form.addEventListener("input", calc);
  form.addEventListener("change", calc);
  form.addEventListener("submit", function (e) { e.preventDefault(); calc(); });
  calc();
})();
