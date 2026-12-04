var assert = require("assert");
var L = require("../logic.js");

// --- Price question ---
var state = L.seedState();
var chat = L.newChat();
var r = L.botReply(state, chat, "What is the price of a notebook?");
assert.ok(r.reply.indexOf("Notebook") !== -1, "price reply names the product");
assert.ok(r.reply.indexOf("3.50") !== -1, "price reply shows 3.50");
assert.ok(r.reply.indexOf("50 in stock") !== -1, "price reply shows stock");

// --- Full order flow: order -> confirm -> name -> phone ---
chat = L.newChat();
r = L.botReply(state, chat, "I want to order 2 notebooks");
assert.strictEqual(r.chat.step, "confirm");
assert.ok(r.reply.indexOf("2 x Notebook") !== -1);
assert.ok(r.reply.indexOf("67.00") !== -1, "total is 2*3.50 + 60 delivery = 67.00, got: " + r.reply);

r = L.botReply(state, r.chat, "yes");
assert.strictEqual(r.chat.step, "ask-name");

r = L.botReply(state, r.chat, "Ayesha");
assert.strictEqual(r.chat.step, "ask-phone");

r = L.botReply(state, r.chat, "not a number");
assert.strictEqual(r.chat.step, "ask-phone", "bad phone keeps asking");

r = L.botReply(state, r.chat, "01712345678");
assert.ok(r.order, "order created at the end of the flow");
assert.strictEqual(r.order.id, "ORD-001");
assert.strictEqual(r.order.customer, "Ayesha");
assert.strictEqual(r.order.phone, "01712345678");
assert.strictEqual(r.order.total, 7);
assert.strictEqual(r.order.grandTotal, 67);
assert.strictEqual(r.order.status, "Unpaid");
assert.ok(r.reply.indexOf("INVOICE ORD-001") !== -1, "invoice shown in chat");
assert.ok(r.reply.indexOf("Grand total: ৳67.00") !== -1);

// Stock was deducted automatically: 50 -> 48
var notebook = state.products.filter(function (p) { return p.id === "notebook"; })[0];
assert.strictEqual(notebook.stock, 48);

// --- Dashboard totals ---
var t = L.dashboardTotals(state.orders, L.addDays(r.order.date, 1));
assert.strictEqual(t.ordersToday, 0, "no orders on the day after the order date");
// use the order's own date
t = L.dashboardTotals(state.orders, r.order.date);
assert.strictEqual(t.ordersToday, 1);
assert.strictEqual(t.billedToday, 67);
assert.strictEqual(t.outstanding, 67);
assert.strictEqual(t.receivedToday, 0);

// --- Follow-ups: unpaid order is due 2 days after ordering ---
assert.deepStrictEqual(L.followUpsDue(state.orders, r.order.date), [], "not due on the order day");
assert.strictEqual(L.followUpsDue(state.orders, L.addDays(r.order.date, 2)).length, 1, "due on follow-up date");
assert.strictEqual(L.followUpsDue(state.orders, L.addDays(r.order.date, 5)).length, 1, "still due later");

// Mark paid -> no longer due
state.orders[0].status = "Paid";
assert.deepStrictEqual(L.followUpsDue(state.orders, L.addDays(r.order.date, 5)), []);

// --- Low stock ---
assert.strictEqual(L.lowStock(state.products).length, 0);
state.products.forEach(function (p) { if (p.id === "stapler") p.stock = 5; });
assert.strictEqual(L.lowStock(state.products).length, 1);
assert.strictEqual(L.lowStock(state.products)[0].id, "stapler");

// --- Over-ordering is refused ---
state = L.seedState();
chat = L.newChat();
r = L.botReply(state, chat, "order 200 staplers");
assert.ok(r.reply.indexOf("only have 15") !== -1, "over-order refused, got: " + r.reply);
assert.strictEqual(state.orders.length, 0, "no order created");

// --- Unknown product + cancel ---
r = L.botReply(state, L.newChat(), "order a bicycle");
assert.ok(r.reply.indexOf("What would you like to order") !== -1);
r = L.botReply(state, L.newChat(), "what is the weather?");
assert.ok(r.reply.indexOf("rule-based helper") !== -1, "fallback explains limits");

// --- Phone validation ---
assert.strictEqual(L.validatePhone("01712345678"), "01712345678");
assert.strictEqual(L.validatePhone("+8801712345678"), "01712345678");
assert.strictEqual(L.validatePhone("123"), null);

console.log("biz-automation logic: all tests passed");
