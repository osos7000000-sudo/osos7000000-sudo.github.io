(function () {
  "use strict";
  var list = document.getElementById("savedList");
  if (!list) return;
  var ar = document.documentElement.lang === "ar";
  var KEY = "og-saved";
  var marks;
  try { marks = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { marks = []; }
  if (!Array.isArray(marks)) marks = [];
  function render() {
    list.innerHTML = "";
    if (!marks.length) {
      var p = document.createElement("p");
      p.className = "search-empty";
      p.textContent = ar
        ? "لسه مفيش صفحات محفوظة. افتح أي صفحة ودوس «احفظ الصفحة» وهتلاقيها هنا."
        : "No saved pages yet. Open any page and tap \"Save page\" and it will appear here.";
      list.appendChild(p);
      return;
    }
    marks.forEach(function (m, i) {
      var li = document.createElement("li");
      li.className = "saved-item";
      var a = document.createElement("a");
      a.href = m.u;
      var b = document.createElement("b");
      b.textContent = m.t || m.u;
      var s = document.createElement("span");
      s.textContent = m.u;
      a.appendChild(b);
      a.appendChild(s);
      var rm = document.createElement("button");
      rm.type = "button";
      rm.className = "saved-rm";
      rm.textContent = ar ? "احذف" : "Remove";
      rm.addEventListener("click", function () {
        marks.splice(i, 1);
        try { localStorage.setItem(KEY, JSON.stringify(marks)); } catch (e) {}
        render();
      });
      li.appendChild(a);
      li.appendChild(rm);
      list.appendChild(li);
    });
  }
  render();
})();
