(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  var setupMsg = $("setupMsg");
  var signinMsg = $("signinMsg");
  var dataSection = $("dataSection");
  var signOutBtn = $("signOutBtn");
  var searchInput = $("searchInput");
  var countText = $("countText");
  var dataBody = $("dataBody");
  var dataEmpty = $("dataEmpty");

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var cfg = window.FIREBASE_CONFIG;

  if (!cfg || !cfg.apiKey) {
    setupMsg.textContent = "Setup needed. The Firebase settings are missing. Ask the owner to add the Firebase values in Vercel and deploy again. See SETUP.md for the steps.";
    setupMsg.classList.remove("hidden");
    return;
  }

  if (typeof firebase === "undefined") {
    setupMsg.textContent = "Firebase could not load. Check your connection and reload the page.";
    setupMsg.classList.remove("hidden");
    return;
  }

  firebase.initializeApp(cfg);
  var auth = firebase.auth();
  var db = firebase.firestore();
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function () {});

  var cards = [];
  var unsubscribe = null;

  function parseDate(s) {
    var p = s.split("-");
    return new Date(parseInt(p[0], 10), parseInt(p[1], 10) - 1, parseInt(p[2], 10));
  }

  function fmtDate(s) {
    if (!s) { return ""; }
    var d = parseDate(s);
    return d.getDate() + " " + MONTHS[d.getMonth()] + " " + d.getFullYear();
  }

  function addOneMonth(dateStr) {
    var d = parseDate(dateStr);
    var day = d.getDate();
    d.setDate(1);
    d.setMonth(d.getMonth() + 1);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last));
    var m = d.getMonth() + 1;
    var day2 = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" + m : m) + "-" + (day2 < 10 ? "0" + day2 : day2);
  }

  function displayPhone(stored) {
    if (!stored || stored.length !== 12) { return stored || ""; }
    return "+91 " + stored.slice(2, 7) + " " + stored.slice(7);
  }

  function td(text) {
    var c = document.createElement("td");
    c.textContent = text;
    return c;
  }

  function renderTable() {
    var q = searchInput.value.trim().toLowerCase();
    var qDigits = q.replace(/\D/g, "");
    dataBody.textContent = "";
    var shown = 0;
    cards.forEach(function (card) {
      if (q) {
        var nameHit = card.name.toLowerCase().indexOf(q) !== -1;
        var phoneHit = qDigits.length > 0 && card.phone.indexOf(qDigits) !== -1;
        if (!nameHit && !phoneHit) { return; }
      }
      var row = document.createElement("tr");
      row.appendChild(td(card.name));
      row.appendChild(td(displayPhone(card.phone)));
      row.appendChild(td(fmtDate(card.dateGiven)));
      row.appendChild(td(fmtDate(addOneMonth(card.dateGiven))));
      row.appendChild(td(card.stamps + " of 5"));
      row.appendChild(td(card.status === "active" ? "Active" : "Closed"));
      dataBody.appendChild(row);
      shown++;
    });
    countText.textContent = shown === cards.length
      ? cards.length + (cards.length === 1 ? " card" : " cards")
      : "Showing " + shown + " of " + cards.length + " cards";
    dataEmpty.classList.toggle("hidden", cards.length > 0);
  }

  searchInput.addEventListener("input", function () {
    renderTable();
  });

  signOutBtn.addEventListener("click", function () {
    auth.signOut();
  });

  auth.onAuthStateChanged(function (user) {
    if (user) {
      signinMsg.classList.add("hidden");
      dataSection.classList.remove("hidden");
      signOutBtn.classList.remove("hidden");
      if (unsubscribe) { unsubscribe(); }
      unsubscribe = db.collection("cards").orderBy("createdAt", "desc").onSnapshot(function (snap) {
        cards = [];
        snap.forEach(function (doc) {
          var c = doc.data();
          c.id = doc.id;
          cards.push(c);
        });
        renderTable();
      });
    } else {
      if (unsubscribe) { unsubscribe(); unsubscribe = null; }
      cards = [];
      dataSection.classList.add("hidden");
      signOutBtn.classList.add("hidden");
      signinMsg.classList.remove("hidden");
    }
  });
})();
