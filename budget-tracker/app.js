(function () {
  var KEY = "ledger.v1";
  var CATEGORIES = ["Food", "Rent", "Transport", "Bills", "Shopping", "Health", "Fun", "Other"];

  var state = load();

  var $ = function (id) { return document.getElementById(id); };
  var monthInput = $("month");
  var form = $("entry-form");
  var catSelect = $("category");
  var catField = $("cat-field");

  var rupee = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });
  function money(n) {
    // drop ".00" for tidy whole numbers
    return rupee.format(n).replace(/\.00$/, "");
  }

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY));
      if (raw && Array.isArray(raw.entries)) return raw;
    } catch (e) {}
    return { entries: [], limits: {} };
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
  }

  function today() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function monthOf(dateStr) { return dateStr.slice(0, 7); }

  function entriesForMonth() {
    var m = monthInput.value;
    return state.entries
      .filter(function (e) { return monthOf(e.date) === m; })
      .sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id - a.id; });
  }

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function prettyDate(s) {
    var p = s.split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  }

  function renderTotals(list) {
    var inc = 0, out = 0;
    list.forEach(function (e) { if (e.kind === "income") inc += e.amount; else out += e.amount; });
    $("sum-in").textContent = money(inc);
    $("sum-out").textContent = money(out);
    var left = inc - out;
    $("sum-left").textContent = money(left);
    document.querySelector(".total.left").classList.toggle("neg", left < 0);
  }

  function renderCategories(list) {
    var spent = {};
    CATEGORIES.forEach(function (c) { spent[c] = 0; });
    list.forEach(function (e) {
      if (e.kind === "expense") spent[e.category] = (spent[e.category] || 0) + e.amount;
    });

    var html = CATEGORIES.map(function (c) {
      var limit = state.limits[c] || 0;
      var pct = limit ? Math.min(100, (spent[c] / limit) * 100) : 0;
      var cls = !limit ? "" : spent[c] > limit ? "over" : pct >= 80 ? "warn" : "";
      var limitText = limit
        ? '<button class="limit-btn" data-cat="' + c + '">of ' + money(limit) + "</button>"
        : '<button class="limit-btn" data-cat="' + c + '">set limit</button>';
      return (
        "<li>" +
        '<div class="cat-row"><span class="cat-name">' + c + "</span>" +
        '<span class="cat-nums">' + money(spent[c]) + " · " + limitText + "</span></div>" +
        '<div class="bar"><i class="' + cls + '" style="width:' + (limit ? pct : 0) + '%"></i></div>' +
        "</li>"
      );
    }).join("");

    $("cat-list").innerHTML = html;
  }

  function renderEntries(list) {
    $("empty").hidden = list.length > 0;
    $("entries").innerHTML = list.map(function (e) {
      var isIn = e.kind === "income";
      var label = e.note ? esc(e.note) : (isIn ? "Income" : esc(e.category));
      var sub = (!isIn && e.note) ? "<small>" + esc(e.category) + "</small>" : "";
      return (
        "<li>" +
        '<span class="e-date">' + prettyDate(e.date) + "</span>" +
        '<span class="e-note">' + label + sub + "</span>" +
        '<span class="e-amt ' + (isIn ? "in" : "out") + '">' + (isIn ? "+" : "−") + money(e.amount) + "</span>" +
        '<button class="del" data-id="' + e.id + '" aria-label="Delete entry" title="Delete">×</button>' +
        "</li>"
      );
    }).join("");
  }

  function render() {
    var list = entriesForMonth();
    renderTotals(list);
    renderCategories(list);
    renderEntries(list);
  }

  // setup
  catSelect.innerHTML = CATEGORIES.map(function (c) { return "<option>" + c + "</option>"; }).join("");
  $("date").value = today();
  monthInput.value = today().slice(0, 7);

  form.addEventListener("change", function (ev) {
    if (ev.target.name === "kind") {
      catField.style.display = ev.target.value === "income" ? "none" : "";
    }
  });

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var amount = parseFloat($("amount").value);
    if (!(amount > 0)) return;
    var kind = form.elements.kind.value;
    var date = $("date").value || today();

    state.entries.push({
      id: Date.now(),
      kind: kind,
      amount: Math.round(amount * 100) / 100,
      category: kind === "income" ? "Income" : catSelect.value,
      note: $("note").value.trim(),
      date: date
    });
    save();

    // jump to the month we just added to, so it never seems to vanish
    monthInput.value = monthOf(date);
    $("amount").value = "";
    $("note").value = "";
    $("amount").focus();
    render();
  });

  monthInput.addEventListener("change", render);

  $("entries").addEventListener("click", function (ev) {
    var btn = ev.target.closest(".del");
    if (!btn) return;
    var id = +btn.dataset.id;
    state.entries = state.entries.filter(function (e) { return e.id !== id; });
    save();
    render();
  });

  $("cat-list").addEventListener("click", function (ev) {
    var btn = ev.target.closest(".limit-btn");
    if (!btn) return;
    var cat = btn.dataset.cat;
    var current = state.limits[cat] || "";
    var answer = prompt("Monthly limit for " + cat + " (₹). Leave empty to remove.", current);
    if (answer === null) return;
    var n = parseFloat(answer);
    if (answer.trim() === "" || !(n > 0)) delete state.limits[cat];
    else state.limits[cat] = n;
    save();
    render();
  });

  $("clear").addEventListener("click", function () {
    var list = entriesForMonth();
    if (!list.length) return;
    if (!confirm("Delete all " + list.length + " entries for " + monthInput.value + "?")) return;
    var m = monthInput.value;
    state.entries = state.entries.filter(function (e) { return monthOf(e.date) !== m; });
    save();
    render();
  });

  $("export").addEventListener("click", function () {
    var list = entriesForMonth();
    if (!list.length) { alert("Nothing to export for this month."); return; }
    var rows = [["Date", "Type", "Category", "Note", "Amount"]].concat(
      list.map(function (e) { return [e.date, e.kind, e.category, e.note, e.amount]; })
    );
    var csv = rows.map(function (r) {
      return r.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(",");
    }).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "ledger-" + monthInput.value + ".csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  render();
})();
