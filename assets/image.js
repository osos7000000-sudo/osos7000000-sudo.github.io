(function () {
  "use strict";
  var file = document.getElementById("iFile");
  if (!file) return;
  var maxW = document.getElementById("iW"), q = document.getElementById("iQ"),
      out = document.getElementById("iOut"), img = document.getElementById("iPrev"),
      dl = document.getElementById("iDl"), info = document.getElementById("iInfo");
  var src = null, name = "image";
  function kb(n) { return (n / 1024).toFixed(1) + " KB"; }
  function run() {
    if (!src) return;
    var w = src.width, h = src.height, mw = parseInt(maxW.value, 10) || w;
    var scale = Math.min(1, mw / w);
    var cw = Math.round(w * scale), ch = Math.round(h * scale);
    var c = document.createElement("canvas");
    c.width = cw; c.height = ch;
    c.getContext("2d").drawImage(src, 0, 0, cw, ch);
    c.toBlob(function (blob) {
      if (!blob) { out.textContent = "—"; return; }
      if (dl.href) URL.revokeObjectURL(dl.href);
      dl.href = URL.createObjectURL(blob);
      dl.download = name.replace(/\.[^.]+$/, "") + "-" + cw + "x" + ch + ".jpg";
      dl.hidden = false;
      img.src = dl.href; img.hidden = false;
      info.innerHTML = "<span>الأبعاد: <b>" + cw + " × " + ch + "</b></span><span>الحجم: <b>" + kb(blob.size) + "</b></span>";
      out.textContent = "";
    }, "image/jpeg", (parseInt(q.value, 10) || 82) / 100);
  }
  file.addEventListener("change", function () {
    var f = file.files && file.files[0];
    if (!f) return;
    name = f.name || "image";
    var url = URL.createObjectURL(f);
    var im = new Image();
    im.onload = function () { src = im; out.textContent = ""; run(); };
    im.onerror = function () { out.textContent = "مش قادر أقرا الصورة دي."; };
    im.src = url;
  });
  var qv = document.getElementById("iQv");
  if (q && qv) q.addEventListener("input", function () { qv.textContent = q.value; });
  [maxW, q].forEach(function (el) { if (el) el.addEventListener("input", run); });
})();
