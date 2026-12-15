(function () {
  "use strict";
  var root = document.getElementById("uRoot");
  if (!root) return;
  var G = {
    length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
    mass: { kg: 1, g: 0.001, mg: 0.000001, t: 1000, lb: 0.45359237, oz: 0.028349523125 },
    area: { "m2": 1, km2: 1000000, "cm2": 0.0001, ha: 10000, acre: 4046.8564224, "ft2": 0.09290304, "yd2": 0.83612736 },
    volume: { l: 1, ml: 0.001, "m3": 1000, gal: 3.785411784, qt: 0.946352946, pt: 0.473176473, cup: 0.2365882365, floz: 0.0295735295625 },
    speed: { mps: 1, kph: 0.2777777778, mph: 0.44704, knot: 0.5144444444 },
    time: { s: 1, min: 60, h: 3600, day: 86400, week: 604800 },
    data: { byte: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 }
  };
  var cat = document.getElementById("uCat"), val = document.getElementById("uVal"),
      from = document.getElementById("uFrom"), to = document.getElementById("uTo"),
      out = document.getElementById("uOut");
  function fill() {
    var g = G[cat.value] || {};
    var keys = Object.keys(g);
    var keepF = from.value, keepT = to.value;
    [from, to].forEach(function (sel) {
      sel.innerHTML = "";
      keys.forEach(function (k) {
        var o = document.createElement("option");
        o.value = k; o.textContent = k;
        sel.appendChild(o);
      });
    });
    from.value = (keepF && g[keepF] !== undefined) ? keepF : keys[0];
    to.value = (keepT && g[keepT] !== undefined) ? keepT : (keys[1] || keys[0]);
    calc();
  }
  function temp(v, a, b) {
    var c = a === "c" ? v : a === "f" ? (v - 32) * 5 / 9 : v - 273.15;
    return b === "c" ? c : b === "f" ? c * 9 / 5 + 32 : c + 273.15;
  }
  function calc() {
    var v = parseFloat(val.value);
    if (!isFinite(v)) { out.textContent = "—"; return; }
    var r;
    if (cat.value === "temperature") { r = temp(v, from.value, to.value); }
    else {
      var g = G[cat.value];
      if (!g || g[from.value] === undefined || g[to.value] === undefined) { out.textContent = "—"; return; }
      r = v * g[from.value] / g[to.value];
    }
    var s = Math.abs(r) >= 1e12 || (Math.abs(r) < 1e-6 && r !== 0) ? r.toExponential(6) : String(Math.round(r * 1e8) / 1e8);
    out.textContent = s + " " + to.value;
  }
  if (cat) {
    cat.addEventListener("change", fill);
    [val, from, to].forEach(function (el) { if (el) { el.addEventListener("input", calc); el.addEventListener("change", calc); } });
    var t = document.createElement("option");
    t.value = "temperature"; t.textContent = "temperature";
    cat.appendChild(t);
    G.temperature = { c: 1, f: 1, k: 1 };
    fill();
  }
})();
