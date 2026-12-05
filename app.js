(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text != null) { e.textContent = text; }
    return e;
  }

  var setupMsg = $("setupMsg");
  var signinSection = $("signinSection");
  var appSection = $("appSection");
  var signOutBtn = $("signOutBtn");
  var signinForm = $("signinForm");
  var signinError = $("signinError");
  var cardForm = $("cardForm");
  var formMsg = $("formMsg");
  var reminderList = $("reminderList");
  var reminderEmpty = $("reminderEmpty");
  var cardList = $("cardList");
  var cardsEmpty = $("cardsEmpty");
  var closedList = $("closedList");
  var closedEmpty = $("closedEmpty");
  var searchInput = $("searchInput");
  var stampPicker = $("stampPicker");

  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  var cfg = window.FIREBASE_CONFIG;
  var loginUsers = window.LOGIN_USERS || {};

  if (!cfg || !cfg.apiKey) {
    setupMsg.textContent = "Setup needed. The Firebase settings are missing. Ask the owner to add the Firebase values in Vercel and deploy again. See SETUP.md for the steps.";
    setupMsg.classList.remove("hidden");
    signinSection.classList.add("hidden");
    return;
  }

  if (typeof firebase === "undefined") {
    setupMsg.textContent = "Firebase could not load. Check your connection and reload the page.";
    setupMsg.classList.remove("hidden");
    signinSection.classList.add("hidden");
    return;
  }

  firebase.initializeApp(cfg);
  var auth = firebase.auth();
  var db = firebase.firestore();
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(function () {});

  var cards = [];
  var editingId = null;
  var formStamps = 0;
  var unsubscribe = null;
  var settingsUnsub = null;
  var reminderDays = 7;

  function showDaysMsg(text, isError) {
    var daysMsg = $("daysMsg");
    daysMsg.textContent = text;
    daysMsg.className = isError ? "error" : "ok";
    daysMsg.classList.remove("hidden");
  }

  function startSettings() {
    if (settingsUnsub) { settingsUnsub(); }
    settingsUnsub = db.collection("settings").doc("reminders").onSnapshot(function (doc) {
      if (doc.exists && doc.data().daysBefore) {
        reminderDays = doc.data().daysBefore;
        $("reminderDays").value = reminderDays;
        renderAll();
      }
    }, function () {});
  }

  $("saveDaysBtn").addEventListener("click", function () {
    var n = parseInt($("reminderDays").value, 10);
    if (!n || n < 1 || n > 30) {
      showDaysMsg("Enter a number from 1 to 30.", true);
      return;
    }
    db.collection("settings").doc("reminders").set({ daysBefore: n }).then(function () {
      reminderDays = n;
      showDaysMsg("Saved. Reminders will show " + n + " days before expiry.", false);
      renderAll();
    }).catch(function (err) {
      showDaysMsg("Could not save. " + err.message, true);
    });
  });

  function todayStr() {
    var d = new Date();
    return isoDate(d);
  }

  function isoDate(d) {
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" + m : m) + "-" + (day < 10 ? "0" + day : day);
  }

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
    return isoDate(d);
  }

  function daysUntil(dateStr) {
    var diff = parseDate(dateStr).getTime() - parseDate(todayStr()).getTime();
    return Math.round(diff / 86400000);
  }

  function expiryOf(card) {
    return addOneMonth(card.dateGiven);
  }

  function normalizePhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");
    if (digits.length === 12 && digits.indexOf("91") === 0) { return digits; }
    if (digits.length === 11 && digits.charAt(0) === "0") { return "91" + digits.slice(1); }
    if (digits.length === 10) { return "91" + digits; }
    return null;
  }

  function displayPhone(stored) {
    if (!stored || stored.length !== 12) { return stored || ""; }
    return "+91 " + stored.slice(2, 7) + " " + stored.slice(7);
  }

  function waLink(phone, msg) {
    return "https://wa.me/" + phone + "?text=" + encodeURIComponent(msg);
  }

  function showSigninError(text) {
    signinError.textContent = text;
    signinError.classList.remove("hidden");
  }

  function showFormMsg(text, isError) {
    formMsg.textContent = text;
    formMsg.className = isError ? "error" : "ok";
    formMsg.classList.remove("hidden");
  }

  function clearFormMsg() {
    formMsg.classList.add("hidden");
    formMsg.textContent = "";
  }

  function reminderFor(card) {
    if (card.status !== "active") { return null; }
    var expiry = expiryOf(card);
    var left = daysUntil(expiry);
    if (left < 0) {
      return {
        rank: 1,
        label: "Card expired",
        text: "Hi " + card.name + ", this is Star's Cafe. Your loyalty card expired on " + fmtDate(expiry) + ". Visit us to start a new card."
      };
    }
    if (card.stamps >= 5) {
      return {
        rank: 2,
        label: "Free drink ready",
        text: "Hi " + card.name + ", this is Star's Cafe. Your free drink is ready! You have 5 stamps. Come and enjoy your free cold coffee or mojito."
      };
    }
    if (left <= reminderDays) {
      return {
        rank: 3,
        label: "Expires in " + left + (left === 1 ? " day" : " days"),
        text: "Hi " + card.name + ", this is Star's Cafe. Your loyalty card expires on " + fmtDate(expiry) + ". You have " + card.stamps + " stamps. Visit us soon to use them before they expire."
      };
    }
    if (card.stamps === 4) {
      return {
        rank: 4,
        label: "1 stamp away from a free drink",
        text: "Hi " + card.name + ", this is Star's Cafe. You are 1 stamp away from a free drink (cold coffee or mojito). Visit us soon!"
      };
    }
    return null;
  }

  function messageFor(card) {
    if (card.message) { return card.message; }
    var r = reminderFor(card);
    if (r) { return r.text; }
    return "Hi " + card.name + ", this is Star's Cafe. You have " + card.stamps + " of 5 stamps on your loyalty card. Visit us soon!";
  }

  function renderStampSlots(container, filled, onPick) {
    container.textContent = "";
    for (var i = 1; i <= 5; i++) {
      (function (n) {
        var b = el("button", "slot" + (n <= filled ? " filled" : ""), String(n));
        b.type = "button";
        b.setAttribute("aria-label", "Stamp " + n);
        b.addEventListener("click", function () { onPick(n); });
        container.appendChild(b);
      })(i);
    }
  }

  function renderPicker() {
    renderStampSlots(stampPicker, formStamps, function (n) {
      formStamps = n;
      renderPicker();
    });
  }

  function stampRow(card) {
    var wrap = el("div", "slots");
    renderStampSlots(wrap, card.stamps, function (n) { onStampPick(card, n); });
    return wrap;
  }

  function onStampPick(card, n) {
    if (card.status !== "active") { return; }
    if (n === card.stamps) { return; }
    if (n > card.stamps) {
      if (n > card.stamps + 1) {
        showFormMsg("Add only 1 stamp at a time.", true);
        return;
      }
      if (card.lastStampDate === todayStr()) {
        showFormMsg("Only 1 stamp per day. This card already got a stamp today.", true);
        return;
      }
      db.collection("cards").doc(card.id).update({
        stamps: n,
        lastStampDate: todayStr()
      }).then(function () {
        showFormMsg("Stamp saved for " + card.name + ".", false);
      }).catch(function (err) {
        showFormMsg("Could not save the stamp. " + err.message, true);
      });
    } else {
      db.collection("cards").doc(card.id).update({
        stamps: n
      }).then(function () {
        showFormMsg("Stamps updated for " + card.name + ".", false);
      }).catch(function (err) {
        showFormMsg("Could not update stamps. " + err.message, true);
      });
    }
  }

  function renderReminders() {
    reminderList.textContent = "";
    var items = [];
    cards.forEach(function (card) {
      var r = reminderFor(card);
      if (r) { items.push({ card: card, r: r }); }
    });
    items.sort(function (a, b) { return a.r.rank - b.r.rank; });
    reminderEmpty.classList.toggle("hidden", items.length > 0);
    items.forEach(function (item) {
      var card = item.card;
      var row = el("li", "cardrow");
      var head = el("div");
      head.appendChild(el("span", "name", card.name));
      head.appendChild(el("span", "badge" + (item.r.rank === 1 ? " warn" : ""), item.r.label));
      row.appendChild(head);
      row.appendChild(el("div", "meta", displayPhone(card.phone) + " | " + card.stamps + " of 5 stamps | Expires " + fmtDate(expiryOf(card))));
      var msg = messageFor(card);
      row.appendChild(el("div", "msg", msg));
      var wa = el("a", "btn", "Send on WhatsApp");
      wa.href = waLink(card.phone, msg);
      wa.target = "_blank";
      wa.rel = "noopener";
      row.appendChild(wa);
      var call = el("a", "btn secondary", "Call");
      call.href = "tel:+" + card.phone;
      row.appendChild(call);
      reminderList.appendChild(row);
    });
  }

  function renderCards() {
    var q = searchInput.value.trim().toLowerCase();
    var qDigits = q.replace(/\D/g, "");
    cardList.textContent = "";
    closedList.textContent = "";
    var activeCount = 0;
    var closedCount = 0;
    cards.forEach(function (card) {
      if (q) {
        var nameHit = card.name.toLowerCase().indexOf(q) !== -1;
        var phoneHit = qDigits.length > 0 && card.phone.indexOf(qDigits) !== -1;
        if (!nameHit && !phoneHit) { return; }
      }
      var row = el("li", "cardrow");
      var head = el("div");
      head.appendChild(el("span", "name", card.name));
      if (card.status === "active" && card.stamps >= 5) {
        head.appendChild(el("span", "badge", "Free drink ready"));
      }
      if (card.status === "closed") {
        head.appendChild(el("span", "badge", "Closed"));
      }
      row.appendChild(head);
      var meta = el("div", "meta");
      var tel = el("a", null, displayPhone(card.phone));
      tel.href = "tel:+" + card.phone;
      meta.appendChild(tel);
      meta.appendChild(document.createTextNode(" | Card given " + fmtDate(card.dateGiven) + " | Expires " + fmtDate(expiryOf(card))));
      row.appendChild(meta);
      if (card.status === "active") {
        row.appendChild(stampRow(card));
        if (card.stamps >= 5) {
          var claim = el("button", "btn", "Mark free drink claimed");
          claim.type = "button";
          claim.addEventListener("click", function () { onClaim(card); });
          row.appendChild(claim);
        }
        var edit = el("button", "btn secondary", "Edit");
        edit.type = "button";
        edit.addEventListener("click", function () { onEdit(card); });
        row.appendChild(edit);
        var close = el("button", "btn secondary", "Close card");
        close.type = "button";
        close.addEventListener("click", function () { onClose(card); });
        row.appendChild(close);
      }
      var wa = el("a", "btn", "Send on WhatsApp");
      wa.href = waLink(card.phone, messageFor(card));
      wa.target = "_blank";
      wa.rel = "noopener";
      wa.addEventListener("click", function () {
        var text = msgInput.value;
        if (text && text !== messageFor(card)) {
          db.collection("cards").doc(card.id).update({ message: text }).catch(function () {});
        }
      });
      row.appendChild(wa);
      var call = el("a", "btn secondary", "Call");
      call.href = "tel:+" + card.phone;
      row.appendChild(call);
      var msgInput = el("input");
      msgInput.type = "text";
      msgInput.value = messageFor(card);
      msgInput.setAttribute("aria-label", "WhatsApp message for " + card.name);
      msgInput.addEventListener("input", function () {
        wa.href = waLink(card.phone, msgInput.value);
      });
      row.appendChild(msgInput);
      var del = el("button", "btn secondary", "Delete");
      del.type = "button";
      del.addEventListener("click", function () { onDelete(card); });
      row.appendChild(del);
      if (card.status === "active") {
        cardList.appendChild(row);
        activeCount++;
      } else {
        closedList.appendChild(row);
        closedCount++;
      }
    });
    cardsEmpty.classList.toggle("hidden", activeCount > 0);
    closedEmpty.classList.toggle("hidden", closedCount > 0);
  }

  function renderAll() {
    renderReminders();
    renderCards();
  }

  function onClaim(card) {
    db.collection("cards").doc(card.id).update({
      stamps: 0,
      dateGiven: todayStr(),
      lastStampDate: null,
      status: "active"
    }).then(function () {
      showFormMsg("Free drink claimed for " + card.name + ". A new card starts today.", false);
    }).catch(function (err) {
      showFormMsg("Could not mark the drink claimed. " + err.message, true);
    });
  }

  function onClose(card) {
    if (!window.confirm("Close this card? It will move to closed cards.")) { return; }
    db.collection("cards").doc(card.id).update({ status: "closed" }).catch(function (err) {
      showFormMsg("Could not close the card. " + err.message, true);
    });
  }

  function onDelete(card) {
    if (!window.confirm("Delete this card for " + card.name + "? This cannot be undone.")) { return; }
    db.collection("cards").doc(card.id).delete().then(function () {
      showFormMsg("Card deleted for " + card.name + ".", false);
    }).catch(function (err) {
      showFormMsg("Could not delete the card. " + err.message, true);
    });
  }

  function onEdit(card) {
    editingId = card.id;
    formStamps = card.stamps;
    $("custName").value = card.name;
    $("custPhone").value = displayPhone(card.phone);
    $("cardDate").value = card.dateGiven;
    $("consentBox").checked = true;
    $("formTitle").textContent = "Edit card";
    $("saveBtn").textContent = "Save changes";
    $("cancelEditBtn").classList.remove("hidden");
    renderPicker();
    clearFormMsg();
    window.scrollTo(0, $("formTitle").offsetTop);
  }

  function resetForm() {
    editingId = null;
    formStamps = 0;
    cardForm.reset();
    $("formTitle").textContent = "Add a loyalty card";
    $("saveBtn").textContent = "Save card";
    $("cancelEditBtn").classList.add("hidden");
    renderPicker();
  }

  cardForm.addEventListener("submit", function (e) {
    e.preventDefault();
    clearFormMsg();
    var name = $("custName").value.trim();
    var phone = normalizePhone($("custPhone").value);
    var dateGiven = $("cardDate").value;
    var consent = $("consentBox").checked;
    if (!name) {
      showFormMsg("Enter the customer name.", true);
      return;
    }
    if (!phone) {
      showFormMsg("Enter a valid 10 digit mobile number.", true);
      return;
    }
    if (!dateGiven) {
      showFormMsg("Enter the date the card was given.", true);
      return;
    }
    if (dateGiven > todayStr()) {
      showFormMsg("Card date cannot be in the future.", true);
      return;
    }
    if (!consent) {
      showFormMsg("Ask the customer first and tick the consent box before saving.", true);
      return;
    }
    if (editingId) {
      var old = null;
      cards.forEach(function (c) { if (c.id === editingId) { old = c; } });
      var update = {
        name: name,
        phone: phone,
        dateGiven: dateGiven,
        stamps: formStamps
      };
      if (old && formStamps > old.stamps) {
        update.lastStampDate = todayStr();
      }
      db.collection("cards").doc(editingId).update(update).then(function () {
        showFormMsg("Card saved for " + name + ".", false);
        resetForm();
      }).catch(function (err) {
        showFormMsg("Could not save the card. " + err.message, true);
      });
      return;
    }
    db.collection("cards").add({
      name: name,
      phone: phone,
      dateGiven: dateGiven,
      stamps: formStamps,
      lastStampDate: formStamps > 0 ? todayStr() : null,
      consent: true,
      consentDate: todayStr(),
      status: "active",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function () {
      showFormMsg("Card saved for " + name + ".", false);
      resetForm();
    }).catch(function (err) {
      showFormMsg("Could not save the card. " + err.message, true);
    });
  });

  $("cancelEditBtn").addEventListener("click", function () {
    resetForm();
    clearFormMsg();
  });

  searchInput.addEventListener("input", function () {
    renderCards();
  });

  var LOCK_KEY = "loyaltySigninLock";
  var MAX_FAILS = 5;
  var LOCK_MS = 60000;

  function getLock() {
    try {
      var raw = localStorage.getItem(LOCK_KEY);
      if (!raw) { return { fails: 0, until: 0 }; }
      return JSON.parse(raw);
    } catch (e) { return { fails: 0, until: 0 }; }
  }

  function setLock(lock) {
    try { localStorage.setItem(LOCK_KEY, JSON.stringify(lock)); } catch (e) {}
  }

  function clearLock() {
    try { localStorage.removeItem(LOCK_KEY); } catch (e) {}
  }

  signinForm.addEventListener("submit", function (e) {
    e.preventDefault();
    signinError.classList.add("hidden");
    var lock = getLock();
    if (lock.until && lock.until > Date.now()) {
      var wait = Math.ceil((lock.until - Date.now()) / 1000);
      showSigninError("Too many wrong tries. Wait " + wait + " seconds and try again.");
      return;
    }
    var name = $("loginName").value.trim();
    var password = $("loginPassword").value;
    var email = loginUsers[name];
    if (!email) {
      showSigninError("Login name not recognised. Please check the name and try again.");
      return;
    }
    auth.signInWithEmailAndPassword(email, password).then(function () {
      clearLock();
      signinForm.reset();
    }).catch(function () {
      var next = getLock();
      next.fails = (next.fails || 0) + 1;
      if (next.fails >= MAX_FAILS) {
        next.until = Date.now() + LOCK_MS;
        next.fails = 0;
        setLock(next);
        showSigninError("Too many wrong tries. Wait 1 minute and try again.");
      } else {
        setLock(next);
        showSigninError("Wrong login name or password. Please try again.");
      }
    });
  });

  signOutBtn.addEventListener("click", function () {
    auth.signOut();
  });

  function startCards() {
    if (unsubscribe) { unsubscribe(); }
    unsubscribe = db.collection("cards").orderBy("createdAt", "desc").onSnapshot(function (snap) {
      cards = [];
      snap.forEach(function (doc) {
        var c = doc.data();
        c.id = doc.id;
        cards.push(c);
      });
      renderAll();
    }, function (err) {
      showFormMsg("Could not load cards. " + err.message, true);
    });
  }

  auth.onAuthStateChanged(function (user) {
    if (user) {
      signinSection.classList.add("hidden");
      appSection.classList.remove("hidden");
      signOutBtn.classList.remove("hidden");
      renderPicker();
      startSettings();
      startCards();
    } else {
      if (unsubscribe) { unsubscribe(); unsubscribe = null; }
      if (settingsUnsub) { settingsUnsub(); settingsUnsub = null; }
      cards = [];
      appSection.classList.add("hidden");
      signOutBtn.classList.add("hidden");
      signinSection.classList.remove("hidden");
    }
  });

  renderPicker();
})();
