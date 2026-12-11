(function () {
  "use strict";
  var ta = document.getElementById("tArea");
  if (!ta) return;
  var out = document.getElementById("tStats");
  function stats() {
    var s = ta.value;
    var chars = s.length;
    var noSpace = s.replace(/\s/g, "").length;
    var words = s.trim() ? s.trim().split(/\s+/).length : 0;
    var lines = s ? s.split(/\n/).length : 0;
    var sentences = (s.match(/[.!?؟。]+/g) || []).length;
    out.innerHTML = "<span>حروف: <b>" + chars + "</b></span><span>بدون مسافات: <b>" + noSpace +
      "</b></span><span>كلمات: <b>" + words + "</b></span><span>سطور: <b>" + lines +
      "</b></span><span>جمل: <b>" + sentences + "</b></span>";
  }
  function apply(fn) { ta.value = fn(ta.value); stats(); }
  var b = {
    tDiac: function (s) { return s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, ""); },
    tSpace: function (s) { return s.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim(); },
    tUpper: function (s) { return s.toUpperCase(); },
    tLower: function (s) { return s.toLowerCase(); },
    tCopy: function (s) {
      if (navigator.clipboard) navigator.clipboard.writeText(s).catch(function () {});
      return s;
    }
  };
  Object.keys(b).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener("click", function () { apply(b[id]); });
  });
  ta.addEventListener("input", stats);
  stats();
})();
