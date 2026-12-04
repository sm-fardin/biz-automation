# Shop Automation — a small-business chatbot, orders, invoices & stock

A small-business automation demo in plain JavaScript. A visitor chats with the shop helper, places an order, and gets an invoice — and the stock, the order list and the daily totals update by themselves.

Live site (GitHub Pages, once enabled): https://fardin6490.github.io/biz-automation/

## What is automated here (for real)

1. **Chatbot order-taking** — the helper answers price, hours and delivery questions, then walks a customer through an order: product and quantity → confirm → name → WhatsApp number → invoice.
2. **Invoice generation** — every confirmed order gets an invoice number (ORD-001, …), line items, delivery, and a grand total in BDT.
3. **Stock deduction** — when an order is placed, the items are deducted from stock automatically. Ordering more than the stock is refused.
4. **Owner dashboard** — orders today, billed, received and outstanding totals, plus a follow-up list (unpaid orders whose follow-up date, 2 days after ordering, has arrived) and a stock table with low-stock warnings.
5. **Follow-up reminders** — the dashboard lists who to message on WhatsApp about unpaid orders.

Try it: open the Shop chat tab and type **“I want to order 2 notebooks”**, then answer yes, give a name, and a number like 01712345678. Then open the Owner dashboard — the order, the totals, and the stock (50 → 48 notebooks) are all updated.

## Honest note: this chatbot is rule-based, not AI

The chatbot in this app matches keywords and follows a fixed order flow written in `logic.js`. It is **not** a hosted AI model, it does not use ChatGPT or OpenAI, and it needs no API key. It only understands what its rules cover — prices, hours, delivery, and ordering. Anything else gets a plain answer saying so.

## What a real AI chatbot would need

To make this a genuinely intelligent chatbot, it would need:

- A **backend server** (this app is a static page — it has no server).
- An **AI API key** (for example from OpenAI or Google), which **costs money** per message.
- A human handover: when the bot cannot help, the chat should go to the shop owner on WhatsApp.

That is a real next step, not a claim. This app is the working foundation for it: the order, invoice, stock and dashboard logic would stay the same.

## How I could earn from this (honestly)

- **Sell the template** to a small shop: set it up with their real products, prices and WhatsApp number.
- **Offer setup as a service**: install it, add their products, and show them how to use the dashboard.
- No guarantee of income, and no customers yet — this is a demo shop with sample products, prices and hours, clearly labelled as such.

## The demo shop

Sample products (from my Day 1 data-entry practice file): Notebook ৳3.50, Pen pack ৳2.00, Folder ৳4.00, Stapler ৳8.00. Sample hours (9 AM – 9 PM) and delivery fee (৳60, inside Dhaka). A real shop owner edits these in `logic.js`.

## Install as an app / Play Store

This is a Progressive Web App: it has a `manifest.json`, icons, and a service worker (`sw.js`), so it can be installed from the browser and works offline after the first visit.

For the Google Play Store, see [PLAY-STORE.md](PLAY-STORE.md). It explains the real steps — a $25 one-time Play developer account (paid by the owner), wrapping the app with Capacitor or Bubblewrap, and app signing. Nothing here is on the Play Store yet, and no account has been created or paid for.

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000

All data is saved in your browser only (localStorage). The dashboard has a “Reset demo data” button.

## Tests

The chatbot flow, stock deduction, invoice, dashboard totals and follow-ups are tested in Node (no dependencies):

```bash
node tests/test-logic.js
```

## What I learned

- Building a rule-based chatbot as a state machine (idle → ordering → confirm → name → phone).
- Keeping money math and stock updates in one place (`logic.js`) so the chat and the dashboard can never disagree.
- Being honest in the product itself about what is automated and what is not.

## Find me

- Portfolio: https://fardin6490.github.io/sm_fardin/
- GitHub: https://github.com/Fardin6490
