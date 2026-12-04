// Biz automation — DOM wiring. Data lives in localStorage, on this device only.
var KEY = "biz-automation-state-v1";
var CHAT_KEY = "biz-automation-chat-v1";
var state = loadState();
var chat = loadChat();

function loadState() {
  try {
    var s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.products && s.orders) return s;
  } catch (e) {}
  return seedState();
}
function loadChat() {
  try {
    var c = JSON.parse(localStorage.getItem(CHAT_KEY));
    if (c && c.step) return c;
  } catch (e) {}
  return newChat();
}
function save() {
  localStorage.setItem(KEY, JSON.stringify(state));
  localStorage.setItem(CHAT_KEY, JSON.stringify(chat));
}

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// --- Tabs ---
document.querySelectorAll(".tab").forEach(function (btn) {
  btn.addEventListener("click", function () {
    document.querySelectorAll(".tab").forEach(function (b) { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");
    document.querySelectorAll(".panel").forEach(function (p) { p.hidden = true; });
    document.getElementById("panel-" + btn.dataset.tab).hidden = false;
    if (btn.dataset.tab === "dashboard") renderDashboard();
  });
});

// --- Chat ---
var log = document.getElementById("chat-log");
function addMsg(who, text) {
  var div = document.createElement("div");
  div.className = "msg " + who;
  div.innerHTML = "<strong>" + (who === "bot" ? "Shop helper" : "You") + "</strong><p></p>";
  div.querySelector("p").textContent = text;
  log.appendChild(div);
  log.scrollTop = log.scrollHeight;
}
if (!log.children.length) {
  addMsg("bot", "Hello! I'm the shop helper — a rule-based chatbot, not a person and not an AI model. I can tell you prices, opening hours, and delivery, or take your order. Try “price of notebook” or “I want to order”.");
}

function sendChat(text) {
  addMsg("user", text);
  var before = state.orders.length;
  var res = botReply(state, chat, text);
  chat = res.chat;
  save();
  addMsg("bot", res.reply);
  if (res.order) renderDashboard();
  return res;
}

document.getElementById("chat-form").addEventListener("submit", function (e) {
  e.preventDefault();
  var input = document.getElementById("chat-input");
  var text = input.value.trim();
  if (!text) return;
  input.value = "";
  sendChat(text);
});
document.querySelectorAll("[data-say]").forEach(function (btn) {
  btn.addEventListener("click", function () { sendChat(btn.dataset.say); });
});

// --- Dashboard ---
function renderDashboard() {
  var t = dashboardTotals(state.orders);
  document.getElementById("d-orders").textContent = t.ordersToday;
  document.getElementById("d-billed").textContent = formatBDT(t.billedToday);
  document.getElementById("d-received").textContent = formatBDT(t.receivedToday);
  document.getElementById("d-outstanding").textContent = formatBDT(t.outstanding);

  var due = followUpsDue(state.orders);
  var fu = document.getElementById("followups");
  fu.innerHTML = "";
  if (!due.length) fu.innerHTML = "<li>No follow-ups due today.</li>";
  due.forEach(function (o) {
    var li = document.createElement("li");
    li.textContent = o.customer + " (" + o.phone + ") — " + o.id + ", " + formatBDT(o.grandTotal) + ", unpaid since " + o.date + ". Message them on WhatsApp to confirm payment.";
    fu.appendChild(li);
  });

  var tbody = document.getElementById("order-rows");
  tbody.innerHTML = "";
  state.orders.slice().reverse().forEach(function (o) {
    var tr = document.createElement("tr");
    tr.innerHTML = "<td>" + o.id + "</td><td>" + o.date + "</td><td>" + esc(o.customer) + "</td><td>" + esc(o.phone) + "</td><td>" +
      o.items.map(function (i) { return i.qty + " x " + esc(i.name); }).join(", ") + "</td><td>" + formatBDT(o.grandTotal) + "</td><td>" + o.status + "</td>";
    var td = document.createElement("td");
    if (o.status !== "Paid") {
      var b = document.createElement("button");
      b.textContent = "Mark paid";
      b.addEventListener("click", function () {
        state.orders.forEach(function (x) { if (x.id === o.id) x.status = "Paid"; });
        save(); renderDashboard();
      });
      td.appendChild(b);
    }
    var inv = document.createElement("button");
    inv.textContent = "Invoice";
    inv.addEventListener("click", function () { alert(invoiceText(o)); });
    td.appendChild(inv);
    tr.appendChild(td);
    tbody.appendChild(tr);
  });
  document.getElementById("no-orders").hidden = state.orders.length > 0;

  var inv = document.getElementById("stock-rows");
  inv.innerHTML = "";
  state.products.forEach(function (p) {
    var tr = document.createElement("tr");
    tr.innerHTML = "<td>" + esc(p.name) + "</td><td>" + formatBDT(p.price) + "</td><td>" + p.stock + "</td><td>" +
      (p.stock <= LOW_STOCK_AT ? "Low — restock" : "OK") + "</td>";
    if (p.stock <= LOW_STOCK_AT) tr.className = "low";
    inv.appendChild(tr);
  });

  // Product list on the shop tab
  var shop = document.getElementById("shop-products");
  shop.innerHTML = "";
  state.products.forEach(function (p) {
    var li = document.createElement("li");
    li.textContent = p.name + " — " + formatBDT(p.price) + " (" + p.stock + " in stock)";
    shop.appendChild(li);
  });
}

document.getElementById("reset-demo").addEventListener("click", function () {
  if (confirm("Reset the demo? All demo orders will be deleted and stock restored.")) {
    state = seedState();
    chat = newChat();
    save();
    log.innerHTML = "";
    addMsg("bot", "Hello! I'm the shop helper — a rule-based chatbot, not a person and not an AI model. I can tell you prices, opening hours, and delivery, or take your order.");
    renderDashboard();
  }
});

renderDashboard();
