// Biz automation — pure logic, no DOM. Also loaded by tests under Node.
//
// This is a RULE-BASED chatbot: it matches keywords and follows a fixed
// order flow. It is NOT a hosted AI model and does not call any AI API.
// All data is stored in the browser (localStorage) by app.js.
//
// Demo shop: the products, prices and hours below are SAMPLE values for
// the demo. A real shop owner edits them in this file before using it.

var PRODUCTS = [
  { id: "notebook", name: "Notebook", price: 3.5, stock: 50 },
  { id: "pen-pack", name: "Pen pack", price: 2.0, stock: 100 },
  { id: "folder", name: "Folder", price: 4.0, stock: 40 },
  { id: "stapler", name: "Stapler", price: 8.0, stock: 15 },
];

var LOW_STOCK_AT = 10;
var DELIVERY_FEE = 60; // BDT, sample value for the demo shop

function seedState() {
  return {
    products: PRODUCTS.map(function (p) { return { id: p.id, name: p.name, price: p.price, stock: p.stock }; }),
    orders: [],
    seq: 1,
  };
}

function findProduct(text) {
  var lower = String(text).toLowerCase();
  var found = null;
  PRODUCTS.forEach(function (p) {
    var words = p.name.toLowerCase().split(" ");
    var idWords = p.id.split("-");
    var all = words.concat(idWords);
    for (var i = 0; i < all.length; i++) {
      if (lower.indexOf(all[i]) !== -1) { found = p; break; }
    }
  });
  return found;
}

function parseQty(text) {
  var m = String(text).match(/(\d+)/);
  if (!m) return 1;
  var q = parseInt(m[1], 10);
  return q > 0 ? q : 1;
}

function formatBDT(n) {
  return "৳" + Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function productListText(products) {
  return products.map(function (p) {
    return "- " + p.name + ": " + formatBDT(p.price) + (p.stock <= 0 ? " (out of stock)" : " (" + p.stock + " in stock)");
  }).join("\n");
}

function validatePhone(phone) {
  var digits = String(phone).replace(/[^0-9]/g, "");
  if (digits.length === 11 && digits.indexOf("01") === 0) return digits;
  if (digits.length === 13 && digits.indexOf("8801") === 0) return "0" + digits.slice(3);
  return null;
}

function todayStr(date) {
  var d = date || new Date();
  return d.toISOString().slice(0, 10);
}

function addDays(dateStr, days) {
  var d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// --- Orders ---------------------------------------------------------------

function createOrder(state, customer, phone, items, dateStr) {
  // items: [{productId, qty}] — validates stock first, then deducts.
  var lines = [];
  var total = 0;
  items.forEach(function (it) {
    var p = null;
    state.products.forEach(function (x) { if (x.id === it.productId) p = x; });
    if (!p) throw new Error("unknown product: " + it.productId);
    if (it.qty > p.stock) throw new Error("only " + p.stock + " " + p.name + "(s) left in stock");
    lines.push({ productId: p.id, name: p.name, qty: it.qty, price: p.price, total: Math.round(it.qty * p.price * 100) / 100 });
    total += it.qty * p.price;
  });
  total = Math.round(total * 100) / 100;
  var date = dateStr || todayStr();
  var order = {
    id: "ORD-" + String(state.seq).padStart(3, "0"),
    date: date,
    customer: customer,
    phone: phone,
    items: lines,
    total: total,
    delivery: DELIVERY_FEE,
    grandTotal: Math.round((total + DELIVERY_FEE) * 100) / 100,
    status: "Unpaid",
    followUpDate: addDays(date, 2),
  };
  state.seq += 1;
  lines.forEach(function (line) {
    state.products.forEach(function (p) { if (p.id === line.productId) p.stock -= line.qty; });
  });
  state.orders.push(order);
  return order;
}

function invoiceText(order) {
  var lines = [
    "INVOICE " + order.id + " — " + order.date,
    "Customer: " + order.customer + " (" + order.phone + ")",
    "----------------------------------------",
  ];
  order.items.forEach(function (it) {
    lines.push(it.qty + " x " + it.name + " @ " + formatBDT(it.price) + " = " + formatBDT(it.total));
  });
  lines.push("----------------------------------------");
  lines.push("Items total: " + formatBDT(order.total));
  lines.push("Delivery: " + formatBDT(order.delivery));
  lines.push("Grand total: " + formatBDT(order.grandTotal));
  lines.push("Status: " + order.status);
  return lines.join("\n");
}

function dashboardTotals(orders, dateStr) {
  var day = (dateStr || todayStr());
  var t = { ordersToday: 0, billedToday: 0, receivedToday: 0, outstanding: 0, billedAll: 0 };
  orders.forEach(function (o) {
    t.billedAll = Math.round((t.billedAll + o.grandTotal) * 100) / 100;
    if (o.status === "Paid") t.receivedToday += (o.date === day ? o.grandTotal : 0);
    else t.outstanding = Math.round((t.outstanding + o.grandTotal) * 100) / 100;
    if (o.date === day) {
      t.ordersToday += 1;
      t.billedToday = Math.round((t.billedToday + o.grandTotal) * 100) / 100;
    }
  });
  t.receivedToday = Math.round(t.receivedToday * 100) / 100;
  return t;
}

function followUpsDue(orders, dateStr) {
  var day = dateStr || todayStr();
  return orders.filter(function (o) {
    return o.status !== "Paid" && o.followUpDate <= day;
  });
}

function lowStock(products) {
  return products.filter(function (p) { return p.stock <= LOW_STOCK_AT; });
}

// --- Chatbot (rule-based) -------------------------------------------------
//
// Conversation steps: "idle" -> "ordering" (asked which product)
// -> "confirm" (asked to confirm) -> "ask-name" -> "ask-phone" -> done.
// `chat` is { step, pending: {productId, qty} | null, name: string | null }.

function newChat() { return { step: "idle", pending: null, name: null }; }

function botReply(state, chat, message) {
  var text = String(message || "").trim();
  var lower = text.toLowerCase();

  if (/(^|\s)(hi|hello|hey|assalamu alaikum|salam)(\s|$|!)/.test(lower) || lower === "hi" || lower === "hello") {
    return { reply: "Hello! I'm the shop helper — a rule-based chatbot, not a person and not an AI model. I can tell you prices, opening hours, and delivery, or take your order. Try “price of notebook” or “I want to order”.", chat: chat };
  }
  if (lower.indexOf("price") !== -1 || lower.indexOf("cost") !== -1 || lower.indexOf("how much") !== -1) {
    var p = findProduct(lower);
    if (p) {
      var live = null;
      state.products.forEach(function (x) { if (x.id === p.id) live = x; });
      return { reply: "The " + p.name + " is " + formatBDT(p.price) + ". We have " + live.stock + " in stock." + (live.stock <= 0 ? " Sorry, it is out of stock right now." : " Want to order? Say “order” and tell me how many."), chat: chat };
    }
    return { reply: "Here are our prices:\n" + productListText(state.products) + "\nAsk me about one, e.g. “price of stapler”.", chat: chat };
  }
  if (lower.indexOf("hour") !== -1 || lower.indexOf("open") !== -1 || lower.indexOf("close") !== -1) {
    return { reply: "The demo shop is open every day, 9:00 AM – 9:00 PM. (Sample hours — the shop owner can change them.)", chat: chat };
  }
  if (lower.indexOf("deliver") !== -1) {
    return { reply: "Delivery inside Dhaka is " + formatBDT(DELIVERY_FEE) + " per order, usually the same day. (Sample delivery fee for the demo shop.)", chat: chat };
  }
  if (lower.indexOf("cancel") !== -1) {
    var cleared = newChat();
    return { reply: "No problem — I cancelled that order. Anything else? Ask for a price or say “order” to start again.", chat: cleared };
  }

  if (chat.step === "ask-phone") {
    var phone = validatePhone(text);
    if (!phone) {
      return { reply: "That number doesn't look right. Please send your WhatsApp number like 01XXXXXXXXX (11 digits).", chat: chat };
    }
    var order;
    try {
      order = createOrder(state, chat.name, phone, [chat.pending]);
    } catch (e) {
      return { reply: "Sorry — " + e.message + ". Please start again with “order”.", chat: newChat() };
    }
    var done = newChat();
    return {
      reply: "Done! Your order is placed.\n\n" + invoiceText(order) +
        "\n\nWe will message you on WhatsApp (" + phone + ") to confirm delivery. Your invoice number is " + order.id + ". Thank you!",
      chat: done, order: order,
    };
  }

  if (chat.step === "ask-name") {
    if (text.length < 2) return { reply: "Please tell me your name so I can put it on the invoice.", chat: chat };
    chat.name = text;
    chat.step = "ask-phone";
    return { reply: "Thanks, " + text + ". What is your WhatsApp number? (11 digits, starting with 01)", chat: chat };
  }

  if (chat.step === "confirm") {
    if (/^(yes|ok|confirm|yep|sure)/.test(lower)) {
      chat.step = "ask-name";
      return { reply: "Great. What is your name?", chat: chat };
    }
    if (/^(no|nope|change)/.test(lower)) {
      return { reply: "No problem. Which product would you like instead? We have:\n" + productListText(state.products), chat: { step: "ordering", pending: null, name: null } };
    }
    return { reply: "Please reply “yes” to confirm, or “no” to change the order.", chat: chat };
  }

  if (chat.step === "ordering" || lower.indexOf("order") !== -1 || lower.indexOf("buy") !== -1 || lower.indexOf("want") !== -1) {
    var product = findProduct(lower);
    if (!product) {
      return { reply: "What would you like to order? We have:\n" + productListText(state.products), chat: { step: "ordering", pending: null, name: null } };
    }
    var qty = parseQty(lower);
    var live2 = null;
    state.products.forEach(function (x) { if (x.id === product.id) live2 = x; });
    if (live2.stock <= 0) return { reply: "Sorry, the " + product.name + " is out of stock right now.", chat: newChat() };
    if (qty > live2.stock) return { reply: "Sorry, we only have " + live2.stock + " " + product.name + "(s) left. How many would you like (up to " + live2.stock + ")?", chat: { step: "ordering", pending: null, name: null } };
    chat.pending = { productId: product.id, qty: qty };
    chat.step = "confirm";
    return { reply: "You want " + qty + " x " + product.name + " — that's " + formatBDT(qty * product.price) + " plus " + formatBDT(DELIVERY_FEE) + " delivery, total " + formatBDT(qty * product.price + DELIVERY_FEE) + ". Reply “yes” to confirm, or “no” to change it.", chat: chat };
  }

  return { reply: "I'm a simple rule-based helper, so I only understand a few things. Try:\n- “price of notebook”\n- “what are your hours?”\n- “delivery”\n- “I want to order”", chat: chat };
}

if (typeof module !== "undefined") {
  module.exports = {
    PRODUCTS, LOW_STOCK_AT, DELIVERY_FEE, seedState, findProduct, parseQty,
    formatBDT, productListText, validatePhone, todayStr, addDays,
    createOrder, invoiceText, dashboardTotals, followUpsDue, lowStock,
    newChat, botReply,
  };
}
