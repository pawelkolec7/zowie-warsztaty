/**
 * Mock API bankowe (PL) do testowania agenta Zowie - Node.js + Express.
 * Model: klienci dorośli (z dostępem do UBE) i ich dzieci (konta Junior z limitami, bez UBE).
 * Stan jest zapisywany do pliku JSON (DATA_FILE) po każdej zmianie, więc restart go nie czyści.
 * POST /admin/reset przywraca dane początkowe.
 *
 * Zmienne środowiskowe:
 *   PORT          (domyślnie 8000)
 *   BANK_API_KEY  (domyślnie puste = brak autoryzacji); jeśli ustawione, wymagany nagłówek X-API-Key
 *   DATA_FILE     (domyślnie ./data/db.json)
 *   ENABLE_DOCS   "false" wyłącza publiczny /openapi.json
 *   RATE_LIMIT    maks. liczba zapytań na minutę na IP (domyślnie 120, 0 = bez limitu)
 */
const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT || 8000);
const API_KEY = process.env.BANK_API_KEY || ""; // pusty = brak autoryzacji
const DATA_FILE = path.resolve(process.env.DATA_FILE || path.join(__dirname, "data", "db.json"));
const ENABLE_DOCS = process.env.ENABLE_DOCS !== "false";
const RATE_LIMIT = Number(process.env.RATE_LIMIT ?? 120);

// ------------------------------------------------------------------ pomocnicze
const nowIso = (d = new Date()) => d.toISOString().replace(/\.\d{3}Z$/, "+00:00");
const round2 = (x) => Math.round((x + Number.EPSILON) * 100) / 100;
const uid = (n) => crypto.randomBytes(8).toString("hex").slice(0, n).toUpperCase();

class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}
const fail = (status, code, message) => {
  throw new ApiError(status, code, message);
};

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------------------------------------------ dane startowe
const SCHEMA_VERSION = 3;

const ascii = (str) => String(str).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L");

function ageOf(birthDate, at = new Date()) {
  const b = new Date(`${birthDate}T00:00:00Z`);
  let age = at.getUTCFullYear() - b.getUTCFullYear();
  const m = at.getUTCMonth() - b.getUTCMonth();
  if (m < 0 || (m === 0 && at.getUTCDate() < b.getUTCDate())) age--;
  return age;
}

// IBAN PL z poprawną sumą kontrolną (mod 97) z 24-cyfrowego BBAN
function makeIban(bban24) {
  const check = 98n - (BigInt(`${bban24}252100`) % 97n); // P=25, L=21, 00
  return `PL${String(check).padStart(2, "0")}${bban24}`;
}

const todayStr = () => new Date().toISOString().slice(0, 10);
const dateOffset = (days) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

// Konto Junior dziecka z ograniczeniami (używane przy starcie i przy otwieraniu rachunku)
function buildChildAccount(child, accId, iban, balance) {
  const teen = ageOf(child.birth_date) >= 13;
  return {
    id: accId, customer_id: child.id, guardian_id: child.guardian_id, holder_type: "child", type: "junior", name: "Konto Junior", iban,
    currency: "PLN", balance, status: "active", overdraft_limit: 0,
    restrictions: {
      online_banking: false, overdraft: false, foreign_currency: false, loans: false,
      transfers_only_to_guardian: true,
      max_single_transfer: teen ? 200 : 50,
      monthly_transfer_limit: teen ? 600 : 150,
      max_balance: 5000,
      card_available: teen,
    },
  };
}

function seed() {
  const n = Date.now();
  const rnd = mulberry32(42);
  const ibanRnd = mulberry32(7);
  const docRnd = mulberry32(99);
  const digits = (k) => Array.from({ length: k }, () => Math.floor(ibanRnd() * 10)).join("");
  const newIban = () => makeIban(`10501214${digits(16)}`);
  const daysAgo = (d, h = 0) => nowIso(new Date(n - d * 86400000 - h * 3600000));
  const docNumber = () => `${["ABC", "DEF", "GHK", "XYZ", "MNP"][Math.floor(docRnd() * 5)]} ***${String(Math.floor(docRnd() * 1000)).padStart(3, "0")}`;
  const idDoc = (days) => ({ type: "id_card", number_masked: docNumber(), expires_at: dateOffset(days) });
  const survey = (ok) => ({ up_to_date: ok, completed_at: ok ? daysAgo(120) : daysAgo(900) });

  // ---- klienci dorośli (wszyscy z UBE). Warianty do testów ścieżek:
  //      C002 - dowód nieważny (ID Update), C003 - PESEL zastrzeżony, C004 - nieaktualna ankieta
  const adult = (id, first, last, birth, phone, pin, pesel_last4, segment, opts = {}) => ({
    id, type: "adult", first_name: first, last_name: last, birth_date: birth,
    email: opts.email ?? `${ascii(first).toLowerCase()}.${ascii(last).toLowerCase()}@example.com`,
    phone, pesel_last4, pin, segment,
    id_document: idDoc(opts.idDays ?? 1500),
    pesel_restricted: !!opts.pesel_restricted,
    survey: survey(opts.survey ?? true),
    ube: { enabled: true, status: "active", login: ascii(first[0] + last).toLowerCase(), channels: ["web", "mobile"], activated_at: daysAgo(400), last_login_at: daysAgo(2) },
  });
  const customers = {};
  for (const c of [
    adult("C001", "Anna", "Kowalska", "1985-02-11", "+48500100200", "1234", "4821", "standard"),
    adult("C002", "Jan", "Nowak", "1982-07-23", "+48600300400", "4321", "7710", "premium", { idDays: -30 }),
    adult("C003", "Ewa", "Wiśniewska", "1990-10-05", "+48700500600", "0000", "1099", "standard", { pesel_restricted: true }),
    adult("C004", "Piotr", "Zieliński", "1978-04-17", "+48501600700", "1111", "3345", "standard", { survey: false }),
    adult("C005", "Magdalena", "Lewandowska", "1992-12-02", "+48602700800", "2222", "5567", "premium"),
    adult("C006", "Tomasz", "Wójcik", "1988-06-30", "+48703800900", "3333", "9012", "standard"),
    // C908 - scenariusz TC20 (KidsApp): rodzic Oli, regulacje nie dochodzą (e-mail rodzica z testu)
    adult("C908", "Marta", "Testowa", "1986-05-14", "+48700908000", "5555", "9081", "standard", { email: "rodzic.mock@example.com" }),
  ]) customers[c.id] = c;

  // ---- konta dorosłych
  const acct = (id, customer_id, type, name, iban, currency, balance, overdraft_limit = 0) =>
    ({ id, customer_id, holder_type: "adult", type, name, iban, currency, balance, status: "active", overdraft_limit });
  const accounts = {};
  for (const a of [
    acct("A001", "C001", "checking", "Konto Osobiste", "PL61109010140000071219812874", "PLN", 5420.35, 1000),
    acct("A002", "C001", "savings", "Konto Oszczędnościowe", "PL27114020040000300201355387", "PLN", 18000),
    acct("A003", "C002", "checking", "Konto Premium", "PL10105000997603123456789123", "PLN", 120500.1, 10000),
    acct("A004", "C002", "checking", "Konto Walutowe EUR", "PL83101010230000261395100000", "EUR", 2300),
    acct("A005", "C003", "checking", "Konto Osobiste", makeIban("249000050000400030906341"), "PLN", 87.2),
    acct("A006", "C004", "checking", "Konto Osobiste", newIban(), "PLN", 12840.5, 2000),
    acct("A007", "C005", "checking", "Konto Premium", newIban(), "PLN", 64210.75, 8000),
    acct("A008", "C005", "savings", "Konto Oszczędnościowe", newIban(), "PLN", 30000),
    acct("A009", "C006", "checking", "Konto Osobiste", newIban(), "PLN", 2315.9, 500),
  ]) accounts[a.id] = a;

  // ---- dzieci (3 na każdego z C001-C003), relacja przedstawiciela ustawowego z rodzicem.
  //      Warianty: CH003 Lena - brak rachunku, CH006 Antoni - UBE już aktywne, CH008 Franciszek - nieaktualny dowód
  const kids = [
    ["CH001", "C001", "Zuzanna", "Kowalska", "2013-03-14", "daughter"],
    ["CH002", "C001", "Michał", "Kowalski", "2016-09-02", "son"],
    ["CH003", "C001", "Lena", "Kowalska", "2019-05-21", "daughter"],
    ["CH004", "C002", "Kacper", "Nowak", "2009-11-30", "son"],
    ["CH005", "C002", "Julia", "Nowak", "2012-06-18", "daughter"],
    ["CH006", "C002", "Antoni", "Nowak", "2017-01-09", "son"],
    ["CH007", "C003", "Oliwia", "Wiśniewska", "2010-08-25", "daughter"],
    ["CH008", "C003", "Franciszek", "Wiśniewski", "2014-04-03", "son"],
    ["CH009", "C003", "Maja", "Wiśniewska", "2020-12-01", "daughter"],
    ["CH010", "C908", "Ola", "Testowa", "2016-03-10", "daughter"], // dziecko z TC20 (wiek 9-10 lat)
  ];
  const kidOpts = { CH003: { noAccount: true }, CH006: { ube: true }, CH008: { idDays: -20 } };
  const children = {};
  kids.forEach(([id, guardian_id, first, last, birth, relation], i) => {
    const o = kidOpts[id] || {};
    children[id] = {
      id, type: "child", guardian_id, relation_type: "legal_guardian", guardian_relation: relation,
      first_name: first, last_name: last, birth_date: birth,
      id_document: idDoc(o.idDays ?? 900),
      survey: survey(true),
      contact: o.ube ? { phone: "+48500600700", email: "antoni.nowak@example.com" } : { phone: null, email: null },
      ube: o.ube
        ? { enabled: true, status: "active", login: "70012345", channels: ["web", "mobile"], activated_at: daysAgo(60) }
        : { enabled: false, status: "not_opened" },
      daily_limits: { mobile_transfers: 50, blik_withdrawals: 50, blik_purchases: 50 },
    };
    if (!o.noAccount) {
      const accId = `J${String(i + 1).padStart(3, "0")}`;
      accounts[accId] = buildChildAccount(children[id], accId, newIban(), round2(30 + rnd() * 400));
    }
  });

  // ---- karty
  const cards = {
    K001: { id: "K001", account_id: "A001", customer_id: "C001", type: "debit", network: "Visa", last4: "4417", status: "active", expires: "2028-09", daily_limit: 5000.0 },
    K002: { id: "K002", account_id: "A003", customer_id: "C002", type: "credit", network: "Mastercard", last4: "9032", status: "active", expires: "2027-03", daily_limit: 20000.0 },
    K003: { id: "K003", account_id: "A005", customer_id: "C003", type: "debit", network: "Mastercard", last4: "1188", status: "blocked", block_reason: "customer_request", expires: "2026-12", daily_limit: 2000.0 },
    K004: { id: "K004", account_id: "A006", customer_id: "C004", type: "debit", network: "Visa", last4: "2290", status: "active", expires: "2028-05", daily_limit: 5000.0 },
    K005: { id: "K005", account_id: "A007", customer_id: "C005", type: "debit", network: "Mastercard", last4: "7745", status: "active", expires: "2029-01", daily_limit: 10000.0 },
    K006: { id: "K006", account_id: "A009", customer_id: "C006", type: "credit", network: "Visa", last4: "3061", status: "active", expires: "2027-10", daily_limit: 8000.0 },
  };
  let k = 7;
  for (const acc of Object.values(accounts)) {
    if (acc.holder_type === "child" && acc.restrictions.card_available) {
      const id = `K${String(k++).padStart(3, "0")}`;
      cards[id] = { id, account_id: acc.id, customer_id: acc.customer_id, holder_type: "child", type: "junior_debit", network: "Mastercard", last4: digits(4), status: "active", expires: "2029-11", daily_limit: 100.0 };
    }
  }

  // ---- transakcje
  const merchants = [
    ["Biedronka", -1, 12, 180], ["Żabka", -1, 5, 40], ["Orlen", -1, 120, 350], ["Netflix", -1, 43, 60],
    ["Spotify", -1, 19, 25], ["Allegro", -1, 30, 400], ["Uber", -1, 15, 70], ["Rossmann", -1, 20, 120],
    ["Wynagrodzenie - ACME Sp. z o.o.", 1, 5200, 5400], ["Zwrot - Allegro", 1, 20, 150],
  ];
  const transactions = [];
  for (const accId of ["A001", "A003", "A005", "A006", "A007", "A009"]) {
    for (let i = 0; i < 25; i++) {
      const [name, sign, lo, hi] = merchants[Math.floor(rnd() * merchants.length)];
      transactions.push({
        id: `T${accId}-${String(i).padStart(3, "0")}`,
        account_id: accId,
        date: daysAgo(i * 1.3, Math.floor(rnd() * 20)),
        amount: round2(lo + rnd() * (hi - lo)) * sign,
        currency: "PLN",
        description: name,
        type: sign < 0 ? (name === "Netflix" || name === "Spotify" ? "direct_debit" : "card") : "incoming",
        status: "booked",
      });
    }
  }
  const shops = [["Żabka", 5, 20], ["Biedronka", 8, 35], ["Rossmann", 10, 40], ["Kino Helios", 20, 40], ["Spotify Premium Student", 9, 12]];
  for (const acc of Object.values(accounts).filter((a) => a.holder_type === "child")) {
    const teen = acc.restrictions.card_available;
    for (let m = 0; m < 3; m++) {
      transactions.push({ id: `T${acc.id}-P${m}`, account_id: acc.id, date: daysAgo(m * 30 + 3), amount: teen ? 100 : 40, currency: "PLN", description: "Kieszonkowe od rodzica", type: "incoming", status: "booked" });
    }
    if (teen) {
      for (let i = 0; i < 6; i++) {
        const [name, lo, hi] = shops[Math.floor(rnd() * shops.length)];
        transactions.push({ id: `T${acc.id}-C${i}`, account_id: acc.id, date: daysAgo(i * 4 + 1, Math.floor(rnd() * 20)), amount: -round2(lo + rnd() * (hi - lo)), currency: "PLN", description: name, type: "card", status: "booked" });
      }
    } else {
      transactions.push({ id: `T${acc.id}-G0`, account_id: acc.id, date: daysAgo(40), amount: 80, currency: "PLN", description: "Prezent od babci", type: "incoming", status: "booked" });
    }
  }
  return { schema_version: SCHEMA_VERSION, customers, children, accounts, cards, transactions, transfers: {}, applications: {}, outbox: [], tokens: {} };
}

// ------------------------------------------------------------------ trwałość
let DB;

function load() {
  try {
    DB = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if ((DB.schema_version || 1) < SCHEMA_VERSION) {
      const bak = `${DATA_FILE}.v${DB.schema_version || 1}.bak`;
      fs.copyFileSync(DATA_FILE, bak);
      console.log(`Stary format danych - kopia w ${bak}, wczytuję nowe dane początkowe (zgodne ze specyfikacją e-bankowości dziecka)`);
      DB = seed();
      save();
    } else {
      console.log(`Wczytano stan z ${DATA_FILE}`);
      if (ensureScenarioFixtures()) console.log("Dodano klienta C908 (TC20) do istniejących danych");
    }
  } catch (e) {
    if (e.code !== "ENOENT") console.warn(`Nie udało się wczytać ${DATA_FILE} (${e.message}) - start od danych początkowych`);
    DB = seed();
    save();
    console.log(`Utworzono dane początkowe w ${DATA_FILE}`);
  }
}

// Dopisuje do istniejącej bazy klientów dodanych po jej utworzeniu (bez resetowania reszty danych).
function ensureScenarioFixtures() {
  if (DB.customers.C908) return false;
  const fresh = seed();
  const childAcc = Object.values(fresh.accounts).filter((a) => a.customer_id === "CH010");
  DB.customers.C908 = fresh.customers.C908;
  DB.children.CH010 = fresh.children.CH010;
  for (const a of childAcc) DB.accounts[a.id] = a;
  DB.transactions.push(...fresh.transactions.filter((t) => childAcc.some((a) => a.id === t.account_id)));
  save();
  return true;
}

function save() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(DB, null, 2));
  fs.renameSync(tmp, DATA_FILE); // zapis atomowy - brak uszkodzonego pliku przy przerwaniu
}

// ------------------------------------------------------------------ widoki publiczne
const maskIban = (iban) => `${iban.slice(0, 4)} **** **** **** ${iban.slice(-4)}`;
const childrenOf = (customerId) => Object.values(DB.children).filter((c) => c.guardian_id === customerId && c.relation_type === "legal_guardian");
const docView = (d) => (d ? { ...d, is_valid: d.expires_at >= todayStr() } : null);
const pubCustomer = ({ pin, pesel_last4, ube, ...c }) => ({ ...c, cif: c.id, age: ageOf(c.birth_date), children_count: childrenOf(c.id).length, ube_enabled: ube.enabled, id_document: docView(c.id_document) });
const pubChild = (c) => {
  const accountIds = Object.values(DB.accounts).filter((a) => a.customer_id === c.id).map((a) => a.id);
  return { ...c, cif: c.id, age: ageOf(c.birth_date), is_minor: true, account_ids: accountIds, has_open_account: accountIds.length > 0, id_document: docView(c.id_document) };
};
const pubUbe = (c) => ({ customer_id: c.id, available: true, ...c.ube });

function monthlyTransferred(accId) {
  const ym = nowIso().slice(0, 7);
  return round2(DB.transactions.filter((t) => t.account_id === accId && t.type === "transfer" && t.amount < 0 && t.date.slice(0, 7) === ym).reduce((sum, t) => sum - t.amount, 0));
}
const pubAccount = (a) => {
  const out = { ...a, iban_masked: maskIban(a.iban), available_balance: round2(a.balance + a.overdraft_limit) };
  if (a.holder_type === "child") {
    const used = monthlyTransferred(a.id);
    out.monthly_transfer_used = used;
    out.monthly_transfer_remaining = round2(Math.max(0, a.restrictions.monthly_transfer_limit - used));
  }
  return out;
};
const pubCard = (k) => ({ ...k, number_masked: `**** **** **** ${k.last4}` });

const getCustomer = (id) => {
  if (DB.children[id]) fail(403, "CUSTOMER_IS_CHILD", `${id} to dziecko - jego dane i UBE są pod /children/${id}`);
  return DB.customers[id] || fail(404, "CUSTOMER_NOT_FOUND", `Nie znaleziono klienta ${id}`);
};
const getChild = (id) => DB.children[id] || fail(404, "CHILD_NOT_FOUND", `Nie znaleziono dziecka ${id}`);
function assertCanReceive(iban, amount, currency) {
  const dst = Object.values(DB.accounts).find((a) => a.iban === iban);
  if (dst && dst.holder_type === "child" && dst.currency === currency && dst.balance + amount > dst.restrictions.max_balance)
    fail(422, "RECIPIENT_LIMIT_EXCEEDED", `Konto odbiorcy (dziecko) ma limit salda ${dst.restrictions.max_balance} ${dst.currency} - przelew by go przekroczył`);
}
const getAccount = (id) => DB.accounts[id] || fail(404, "ACCOUNT_NOT_FOUND", `Nie znaleziono konta ${id}`);
const getCard = (id) => DB.cards[id] || fail(404, "CARD_NOT_FOUND", `Nie znaleziono karty ${id}`);

const RATES = { EUR: 4.27, USD: 3.68, GBP: 4.95, CHF: 4.58, CZK: 0.17, NOK: 0.36, SEK: 0.39 };

function num(v, name, { min = -Infinity, max = Infinity, gtZero = false, int = false } = {}) {
  const x = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof x !== "number" || !Number.isFinite(x)) fail(422, "VALIDATION_ERROR", `Pole ${name} musi być liczbą`);
  if (int && !Number.isInteger(x)) fail(422, "VALIDATION_ERROR", `Pole ${name} musi być liczbą całkowitą`);
  if (gtZero && x <= 0) fail(422, "VALIDATION_ERROR", `Pole ${name} musi być większe od 0`);
  if (x < min || x > max) fail(422, "VALIDATION_ERROR", `Pole ${name} musi mieścić się w zakresie ${min}..${max}`);
  return x;
}

// ------------------------------------------------------------------ aplikacja
const app = express();
app.set("trust proxy", 1); // za ngrok/cloudflared
app.use(express.json({ limit: "100kb" }));

// prosty limit zapytań na IP
if (RATE_LIMIT > 0) {
  const hits = new Map();
  setInterval(() => hits.clear(), 60_000).unref();
  app.use((req, res, next) => {
    const c = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, c);
    if (c > RATE_LIMIT) return res.status(429).json({ detail: { code: "RATE_LIMITED", message: "Zbyt wiele zapytań, spróbuj za minutę" } });
    next();
  });
}

app.get("/health", (req, res) => res.json({ status: "ok", time: nowIso() }));

app.get("/openapi.json", (req, res) => {
  if (!ENABLE_DOCS) return res.status(404).json({ detail: { code: "NOT_FOUND", message: "Dokumentacja wyłączona" } });
  const spec = JSON.parse(fs.readFileSync(path.join(__dirname, "openapi.json"), "utf8"));
  const host = req.get("x-forwarded-host") || req.get("host");
  const proto = req.get("x-forwarded-proto") || req.protocol;
  spec.servers = [{ url: `${proto}://${host}` }];
  res.json(spec);
});

// interaktywna dokumentacja (Swagger UI z CDN); przy włączonym kluczu otwórz /docs?key=TWOJ_KLUCZ
app.get("/docs", (req, res) => {
  if (!ENABLE_DOCS) return res.status(404).json({ detail: { code: "NOT_FOUND", message: "Dokumentacja wyłączona" } });
  res.type("html").send(`<!doctype html>
<html lang="pl"><head><meta charset="utf-8"><title>Mock Bank API</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css">
<style>body{margin:0}</style></head>
<body><div id="ui"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>
SwaggerUIBundle({
  url: "/openapi.json", dom_id: "#ui", deepLinking: true,
  requestInterceptor: (req) => { const k = new URLSearchParams(location.search).get("key"); if (k) req.headers["X-API-Key"] = k; return req; },
});
</script></body></html>`);
});

// autoryzacja tylko gdy ustawiono BANK_API_KEY
if (API_KEY) {
  app.use((req, res, next) => {
    const a = Buffer.from(req.get("x-api-key") || "");
    const b = Buffer.from(API_KEY);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) fail(401, "UNAUTHORIZED", "Brak lub nieprawidłowy X-API-Key");
    next();
  });
}

// mutacje zapisują stan po zakończeniu obsługi, o ile się powiodły
app.use((req, res, next) => {
  if (req.method !== "GET") res.on("finish", () => res.statusCode < 400 && save());
  next();
});

app.post("/admin/reset", (req, res) => {
  DB = seed();
  res.json({ status: "reset", customers: Object.keys(DB.customers) });
});

app.get("/customers", (req, res) => res.json(Object.values(DB.customers).map(pubCustomer)));

app.post("/auth/verify", (req, res) => {
  const { customer_id, pin, pesel_last4 } = req.body || {};
  if (!customer_id) fail(422, "VALIDATION_ERROR", "Pole customer_id jest wymagane");
  const c = getCustomer(customer_id);
  if (pin == null && pesel_last4 == null) fail(400, "MISSING_FACTOR", "Podaj pin lub pesel_last4");
  const ok = (pin != null && pin === c.pin) || (pesel_last4 != null && pesel_last4 === c.pesel_last4);
  if (!ok) fail(403, "VERIFICATION_FAILED", "Weryfikacja nieudana");
  const token = crypto.randomBytes(16).toString("hex");
  DB.tokens[token] = { customer_id: c.id, expires: nowIso(new Date(Date.now() + 15 * 60000)) };
  res.json({ verified: true, customer: pubCustomer(c), session_token: token, expires_in_seconds: 900 });
});

app.get("/customers/:id", (req, res) => res.json(pubCustomer(getCustomer(req.params.id))));
app.get("/customers/:id/accounts", (req, res) => {
  getCustomer(req.params.id);
  res.json(Object.values(DB.accounts).filter((a) => a.customer_id === req.params.id).map(pubAccount));
});
app.get("/customers/:id/cards", (req, res) => {
  getCustomer(req.params.id);
  res.json(Object.values(DB.cards).filter((k) => k.customer_id === req.params.id).map(pubCard));
});

// ---- dzieci
app.get("/customers/:id/children", (req, res) => {
  getCustomer(req.params.id);
  const list = childrenOf(req.params.id).map(pubChild);
  res.json({ customer_id: req.params.id, count: list.length, children: list });
});
app.get("/children", (req, res) => {
  let list = Object.values(DB.children);
  if (req.query.guardian_id) list = list.filter((c) => c.guardian_id === req.query.guardian_id);
  res.json(list.map(pubChild));
});
app.get("/children/:id", (req, res) => res.json(pubChild(getChild(req.params.id))));
app.get("/children/:id/accounts", (req, res) => {
  getChild(req.params.id);
  res.json(Object.values(DB.accounts).filter((a) => a.customer_id === req.params.id).map(pubAccount));
});
app.get("/children/:id/cards", (req, res) => {
  getChild(req.params.id);
  res.json(Object.values(DB.cards).filter((k) => k.customer_id === req.params.id).map(pubCard));
});

// ---- UBE (usługi bankowości elektronicznej) - tylko dorośli
app.get("/customers/:id/ube", (req, res) => {
  res.json(pubUbe(getCustomer(req.params.id)));
});
app.post("/customers/:id/ube/enable", (req, res) => {
  const c = getCustomer(req.params.id);
  if (c.ube.enabled) fail(409, "UBE_ALREADY_ENABLED", "UBE jest już włączone dla tego klienta");
  const channels = (req.body || {}).channels ?? ["web", "mobile"];
  if (!Array.isArray(channels) || !channels.length || channels.some((x) => !["web", "mobile"].includes(x)))
    fail(422, "VALIDATION_ERROR", "channels musi być niepustą tablicą z wartości: web, mobile");
  delete c.ube.disabled_at;
  delete c.ube.disabled_reason;
  Object.assign(c.ube, { enabled: true, status: "active", channels, activated_at: nowIso() });
  res.json(pubUbe(c));
});
app.post("/customers/:id/ube/disable", (req, res) => {
  const c = getCustomer(req.params.id);
  if (!c.ube.enabled) fail(409, "UBE_NOT_ENABLED", "UBE nie jest włączone dla tego klienta");
  const reason = String((req.body || {}).reason ?? "customer_request");
  if (reason.length > 140) fail(422, "VALIDATION_ERROR", "reason może mieć maks. 140 znaków");
  Object.assign(c.ube, { enabled: false, status: "disabled", disabled_at: nowIso(), disabled_reason: reason });
  res.json(pubUbe(c));
});

app.get("/accounts/:id", (req, res) => res.json(pubAccount(getAccount(req.params.id))));
app.get("/accounts/:id/balance", (req, res) => {
  const a = getAccount(req.params.id);
  res.json({ account_id: a.id, currency: a.currency, balance: a.balance, available_balance: round2(a.balance + a.overdraft_limit), as_of: nowIso() });
});

app.get("/accounts/:id/transactions", (req, res) => {
  const a = getAccount(req.params.id);
  const q = req.query;
  const limit = q.limit === undefined ? 10 : num(q.limit, "limit", { min: 1, max: 100, int: true });
  if (q.direction !== undefined && !["in", "out"].includes(q.direction)) fail(422, "VALIDATION_ERROR", "direction musi być 'in' lub 'out'");
  let items = DB.transactions.filter((t) => t.account_id === a.id);
  if (q.date_from) items = items.filter((t) => t.date.slice(0, 10) >= q.date_from);
  if (q.date_to) items = items.filter((t) => t.date.slice(0, 10) <= q.date_to);
  if (q.direction === "in") items = items.filter((t) => t.amount > 0);
  if (q.direction === "out") items = items.filter((t) => t.amount < 0);
  if (q.search) items = items.filter((t) => t.description.toLowerCase().includes(String(q.search).toLowerCase()));
  items.sort((x, y) => (x.date < y.date ? 1 : x.date > y.date ? -1 : 0));
  items = items.slice(0, limit);
  res.json({ account_id: a.id, count: items.length, transactions: items });
});

app.get("/transactions/:id", (req, res) => {
  const t = DB.transactions.find((x) => x.id === req.params.id);
  if (!t) fail(404, "TRANSACTION_NOT_FOUND", `Nie znaleziono transakcji ${req.params.id}`);
  res.json(t);
});

// ---- przelewy
function executeTransfer(tr) {
  const src = DB.accounts[tr.from_account_id];
  src.balance = round2(src.balance - tr.amount);
  const ts = nowIso();
  DB.transactions.push({ id: `T${tr.id}`, account_id: src.id, date: ts, amount: -tr.amount, currency: tr.currency, description: `Przelew: ${tr.title}`, type: "transfer", status: "booked" });
  const dst = Object.values(DB.accounts).find((a) => a.iban === tr.to_iban);
  if (dst && dst.currency === tr.currency) {
    dst.balance = round2(dst.balance + tr.amount);
    DB.transactions.push({ id: `TI${tr.id}`, account_id: dst.id, date: ts, amount: tr.amount, currency: tr.currency, description: `Przelew przychodzący: ${tr.title}`, type: "incoming", status: "booked" });
  }
  tr.status = "completed";
  tr.completed_at = ts;
}

app.post("/transfers", (req, res) => {
  const b = req.body || {};
  for (const f of ["from_account_id", "to_iban", "amount"]) if (b[f] == null) fail(422, "VALIDATION_ERROR", `Pole ${f} jest wymagane`);
  const amount = num(b.amount, "amount", { gtZero: true });
  const currency = b.currency || "PLN";
  const title = String(b.title ?? "Przelew");
  if (title.length > 140) fail(422, "VALIDATION_ERROR", "title może mieć maks. 140 znaków");
  const src = getAccount(b.from_account_id);
  if (src.status !== "active") fail(409, "ACCOUNT_NOT_ACTIVE", "Konto źródłowe nie jest aktywne");
  if (currency !== src.currency) fail(422, "CURRENCY_MISMATCH", `Waluta przelewu (${currency}) różni się od waluty konta (${src.currency})`);
  if (amount > src.balance + src.overdraft_limit) fail(422, "INSUFFICIENT_FUNDS", "Niewystarczające środki na koncie");
  const iban = String(b.to_iban).replace(/\s/g, "").toUpperCase();
  if (!/^PL\d{26}$/.test(iban)) fail(422, "INVALID_IBAN", "Nieprawidłowy numer IBAN (oczekiwany format PL + 26 cyfr)");
  if (iban === src.iban) fail(422, "SAME_ACCOUNT", "Konto źródłowe i docelowe są takie same");
  if (src.holder_type === "child") {
    const r = src.restrictions;
    const guardianIbans = Object.values(DB.accounts).filter((a) => a.customer_id === src.guardian_id).map((a) => a.iban);
    if (!guardianIbans.includes(iban)) fail(403, "CHILD_ACCOUNT_RESTRICTED", "Z konta dziecka można robić przelewy wyłącznie na rachunki opiekuna");
    if (amount > r.max_single_transfer) fail(422, "CHILD_LIMIT_EXCEEDED", `Maksymalna kwota pojedynczego przelewu z konta dziecka to ${r.max_single_transfer} ${src.currency}`);
    const used = monthlyTransferred(src.id);
    if (used + amount > r.monthly_transfer_limit) fail(422, "CHILD_MONTHLY_LIMIT_EXCEEDED", `Przekroczony miesięczny limit przelewów ${r.monthly_transfer_limit} ${src.currency} (wykorzystano ${used})`);
  }
  assertCanReceive(iban, amount, currency);
  const needsConfirm = amount >= 5000;
  const tr = {
    id: `TR${uid(10)}`, from_account_id: src.id, to_iban: iban, amount, currency, title,
    recipient_name: b.recipient_name ?? null, created_at: nowIso(), status: needsConfirm ? "pending_confirmation" : "completed",
  };
  DB.transfers[tr.id] = tr;
  if (!needsConfirm) executeTransfer(tr);
  res.status(201).json(tr);
});

const getTransfer = (id) => DB.transfers[id] || fail(404, "TRANSFER_NOT_FOUND", `Nie znaleziono przelewu ${id}`);

app.post("/transfers/:id/confirm", (req, res) => {
  const tr = getTransfer(req.params.id);
  if (req.query.sms_code === undefined) fail(422, "VALIDATION_ERROR", "Parametr sms_code jest wymagany");
  if (tr.status !== "pending_confirmation") fail(409, "INVALID_STATE", `Przelew ma status ${tr.status}`);
  if (req.query.sms_code !== "123456") fail(403, "INVALID_SMS_CODE", "Nieprawidłowy kod SMS");
  const src = DB.accounts[tr.from_account_id];
  if (tr.amount > src.balance + src.overdraft_limit) {
    tr.status = "rejected";
    save(); // odpowiedź jest błędem, a status 'rejected' ma zostać zapamiętany
    fail(422, "INSUFFICIENT_FUNDS", "Niewystarczające środki na koncie");
  }
  try {
    assertCanReceive(tr.to_iban, tr.amount, tr.currency);
  } catch (e) {
    tr.status = "rejected";
    save();
    throw e;
  }
  executeTransfer(tr);
  res.json(tr);
});

app.post("/transfers/:id/cancel", (req, res) => {
  const tr = getTransfer(req.params.id);
  if (tr.status !== "pending_confirmation") fail(409, "INVALID_STATE", `Nie można anulować przelewu o statusie ${tr.status}`);
  tr.status = "cancelled";
  res.json(tr);
});

app.get("/transfers/:id", (req, res) => res.json(getTransfer(req.params.id)));

// ---- karty
app.get("/cards/:id", (req, res) => res.json(pubCard(getCard(req.params.id))));

app.post("/cards/:id/block", (req, res) => {
  const k = getCard(req.params.id);
  const reason = req.query.reason || "customer_request";
  if (!["lost", "stolen", "suspicious", "customer_request"].includes(reason)) fail(422, "VALIDATION_ERROR", "Nieprawidłowy reason (lost, stolen, suspicious, customer_request)");
  if (k.status === "blocked") fail(409, "ALREADY_BLOCKED", "Karta jest już zablokowana");
  k.status = "blocked";
  k.block_reason = reason;
  k.blocked_at = nowIso();
  res.json(pubCard(k));
});

app.post("/cards/:id/unblock", (req, res) => {
  const k = getCard(req.params.id);
  if (k.status !== "blocked") fail(409, "NOT_BLOCKED", "Karta nie jest zablokowana");
  if (["lost", "stolen"].includes(k.block_reason)) fail(422, "REISSUE_REQUIRED", "Karta zgłoszona jako zgubiona/skradziona - wymaga wydania nowej");
  k.status = "active";
  delete k.block_reason;
  res.json(pubCard(k));
});

app.put("/cards/:id/limit", (req, res) => {
  const k = getCard(req.params.id);
  const limit = num((req.body || {}).daily_limit, "daily_limit", { gtZero: true, max: 50000 });
  if (k.type === "junior_debit" && limit > 200) fail(422, "CHILD_LIMIT_EXCEEDED", "Maksymalny dzienny limit karty dziecka to 200");
  k.daily_limit = limit;
  res.json(pubCard(k));
});

// ---- waluty, kredyt, placówki
app.get("/exchange-rates", (req, res) =>
  res.json({
    base: "PLN", as_of: nowIso(),
    rates: Object.entries(RATES).map(([currency, mid]) => ({ currency, mid, buy: +(mid * 0.985).toFixed(4), sell: +(mid * 1.015).toFixed(4) })),
  }));

app.get("/exchange-rates/convert", (req, res) => {
  const amount = num(req.query.amount, "amount", { gtZero: true });
  if (!req.query.from || !req.query.to) fail(422, "VALIDATION_ERROR", "Parametry from i to są wymagane");
  const f = String(req.query.from).toUpperCase(), t = String(req.query.to).toUpperCase();
  for (const c of [f, t]) if (c !== "PLN" && !RATES[c]) fail(422, "UNSUPPORTED_CURRENCY", `Nieobsługiwana waluta ${c}. Dostępne: PLN, ${Object.keys(RATES).join(", ")}`);
  const pln = f === "PLN" ? amount : amount * RATES[f] * 0.985; // bank kupuje walutę po kursie kupna
  const result = t === "PLN" ? pln : pln / (RATES[t] * 1.015);
  res.json({ amount, from: f, to: t, result: round2(result) });
});

app.post("/loans/simulate", (req, res) => {
  const b = req.body || {};
  const amount = num(b.amount, "amount", { gtZero: true, max: 500000 });
  const months = num(b.months, "months", { min: 6, max: 120, int: true });
  let rate = amount <= 30000 ? 0.0899 : 0.0999;
  if (b.customer_id && getCustomer(b.customer_id).segment === "premium") rate -= 0.01;
  const r = rate / 12;
  const payment = r === 0 ? amount / months : (amount * r) / (1 - Math.pow(1 + r, -months));
  const fee = round2(amount * 0.025);
  const monthly = round2(payment);
  const total = round2(monthly * months + fee);
  res.json({ amount, months, annual_rate: +rate.toFixed(4), commission: fee, monthly_payment: monthly, total_cost: total, total_interest: round2(total - amount - fee), note: "Symulacja poglądowa, nie stanowi oferty." });
});

app.get("/branches", (req, res) => {
  const data = [
    { id: "B01", city: "Warszawa", address: "ul. Marszałkowska 10", hours: "pn-pt 9:00-17:00" },
    { id: "B02", city: "Kraków", address: "Rynek Główny 5", hours: "pn-pt 9:00-17:00, sb 10:00-14:00" },
    { id: "B03", city: "Gdańsk", address: "ul. Długa 22", hours: "pn-pt 9:00-16:00" },
  ];
  const norm = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/gi, "l").toLowerCase();
  const city = req.query.city;
  res.json(data.filter((b) => !city || norm(b.city) === norm(city)));
});

// ------------------------------------------------------------------ e-bankowość dla dziecka (wg specyfikacji z repo zowie-warsztaty)
const EB_MIN_AGE = 7;
const EB_MAX_AGE = 12;
const MAX_REG_ATTEMPTS = 2;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^\+?\d{9,15}$/;

const PESEL_MESSAGE =
  "Masz zastrzeżony PESEL, nie możemy otworzyć usług Erste Online dla dziecka.\n\nCo możesz zrobić?\n1. Cofnij zastrzeżenie na stronie internetowej mobywatel.gov.pl, w aplikacji mObywatel lub w urzędzie gminy.\n2. Wróć do nas i złóż wniosek ponownie.";
const OUTCOME_TEXT = {
  id_update_required: "Dowód osobisty rodzica jest nieważny - wymagany proces ID Update",
  pesel_restricted: PESEL_MESSAGE,
  survey_required: "Ankieta nie jest aktualna - wymagane wypełnienie ankiety",
  not_legal_guardian: "Rodzic nie jest przedstawicielem ustawowym tego dziecka",
  age_out_of_range: `Dziecko musi mieć od ${EB_MIN_AGE} do ${EB_MAX_AGE} lat`,
  account_not_open: "Dziecko nie ma otwartego rachunku - wymagane otwarcie rachunku dla dziecka",
  no_id_document: "Dziecko nie ma dowodu tożsamości - nie można otworzyć usług bankowości elektronicznej",
  id_document_outdated: "Dowód tożsamości dziecka jest nieaktualny - wymagana aktualizacja dowodu dziecka",
  ube_already_active: "Usługi bankowości elektronicznej dla tego dziecka są już otwarte",
};
const LIMIT_DEFS = [
  { key: "transfers_with_extra_auth", label: "Przelewy z dodatkową autoryzacją", changeable_in: "never", message: "Tego limitu nie można zmienić." },
  { key: "transfers_without_extra_auth", label: "Przelewy bez dodatkowej autoryzacji", changeable_in: "never", message: "Tego limitu nie można zmienić." },
  { key: "mobile_transfers", label: "Przelewy w aplikacji Erste Mobile", changeable_in: "application", min: 50, max: 100, message: "Już teraz możesz podwyższyć ten limit maksymalnie do 100 zł." },
  { key: "blik_withdrawals", label: "Wypłaty BLIK", changeable_in: "after_activation", max: 100, message: "Przedstawiciel ustawowy może zmienić ten limit do 100 zł po otwarciu usług." },
  { key: "blik_purchases", label: "Zakupy BLIK", changeable_in: "after_activation", max: 100, message: "Przedstawiciel ustawowy może zmienić ten limit do 100 zł po otwarciu usług." },
];
const FIXED_LIMIT_VALUES = { transfers_with_extra_auth: 100, transfers_without_extra_auth: 50 };

const docOk = (d) => !!d && d.expires_at >= todayStr();
const maskPhone = (p) => `${p.slice(0, 3)}***${p.slice(-3)}`;
const childAccounts = (childId) => Object.values(DB.accounts).filter((a) => a.customer_id === childId);
const isLegalGuardian = (child, customerId) => child.guardian_id === customerId && child.relation_type === "legal_guardian";
const requireGuardian = (child, guardianId) => {
  if (!guardianId) fail(422, "VALIDATION_ERROR", "Pole guardian_id jest wymagane");
  getCustomer(guardianId);
  if (!isLegalGuardian(child, guardianId)) fail(403, "NOT_LEGAL_GUARDIAN", OUTCOME_TEXT.not_legal_guardian);
};
const resultParam = (req) => {
  const result = (req.body || {}).result ?? "positive";
  if (!["positive", "negative"].includes(result)) fail(422, "VALIDATION_ERROR", "result musi być 'positive' lub 'negative'");
  return result;
};

function nextChildAccountId() {
  const used = new Set(Object.keys(DB.accounts));
  for (let i = 1; ; i++) {
    const id = `J${String(i).padStart(3, "0")}`;
    if (!used.has(id)) return id;
  }
}
function openChildAccount(child) {
  const iban = makeIban(`10501214${Array.from({ length: 16 }, () => crypto.randomInt(10)).join("")}`);
  const acc = buildChildAccount(child, nextChildAccountId(), iban, 0);
  DB.accounts[acc.id] = acc;
  return acc;
}

// ---- weryfikacje (kolejność jak w specyfikacji; wynik 200 z polem outcome, żeby proces mógł rozgałęziać bez obsługi błędów)
function parentChecks(c) {
  const idOk = docOk(c.id_document);
  const checks = {
    id_document: { ok: idOk, expires_at: c.id_document ? c.id_document.expires_at : null, reason: idOk ? null : "EXPIRED" },
    pesel: { ok: !c.pesel_restricted, reason: c.pesel_restricted ? "RESTRICTED" : null },
    survey: { ok: c.survey.up_to_date, reason: c.survey.up_to_date ? null : "OUTDATED" },
  };
  const order = [["id_document", "id_update_required", "id_update"], ["pesel", "pesel_restricted", null], ["survey", "survey_required", "survey"]];
  const failed = order.find(([key]) => !checks[key].ok);
  const outcome = failed ? failed[1] : "ok";
  return { customer_id: c.id, cif: c.id, eligible: !failed, outcome, redirect: failed ? failed[2] : null, message: failed ? OUTCOME_TEXT[outcome] : null, checks };
}

function childChecks(child, guardianId) {
  const age = ageOf(child.birth_date);
  const accountIds = childAccounts(child.id).map((a) => a.id);
  const doc = child.id_document;
  const docReason = !doc ? "MISSING" : doc.expires_at < todayStr() ? "OUTDATED" : null;
  const checks = {
    legal_guardian: { ok: isLegalGuardian(child, guardianId) },
    age: { ok: age >= EB_MIN_AGE && age <= EB_MAX_AGE, age, min: EB_MIN_AGE, max: EB_MAX_AGE },
    account: { ok: accountIds.length > 0, account_ids: accountIds },
    id_document: { ok: docReason === null, reason: docReason, expires_at: doc ? doc.expires_at : null },
    survey: { ok: child.survey.up_to_date, reason: child.survey.up_to_date ? null : "OUTDATED" },
    ube_not_active: { ok: !child.ube.enabled },
  };
  const order = [
    ["legal_guardian", "not_legal_guardian", null],
    ["age", "age_out_of_range", null],
    ["account", "account_not_open", "open_child_account"],
    ["id_document", docReason === "MISSING" ? "no_id_document" : "id_document_outdated", docReason === "OUTDATED" ? "child_id_update" : null],
    ["survey", "survey_required", "survey"],
    ["ube_not_active", "ube_already_active", null],
  ];
  const failed = order.find(([key]) => !checks[key].ok);
  const outcome = failed ? failed[1] : "ok";
  const out = { child_id: child.id, cif: child.id, guardian_id: guardianId, eligible: !failed, outcome, redirect: failed ? failed[2] : null, message: failed ? OUTCOME_TEXT[outcome] : null, checks };
  if (outcome === "ube_already_active") {
    out.other_eligible_children = childrenOf(guardianId)
      .filter((c) => c.id !== child.id && !c.ube.enabled && ageOf(c.birth_date) >= EB_MIN_AGE && ageOf(c.birth_date) <= EB_MAX_AGE)
      .map((c) => ({ id: c.id, first_name: c.first_name, age: ageOf(c.birth_date), has_open_account: childAccounts(c.id).length > 0 }));
  }
  return out;
}
const refuse = (r) => fail(r.outcome === "not_legal_guardian" ? 403 : 422, r.outcome.toUpperCase(), OUTCOME_TEXT[r.outcome]);

app.get("/customers/:id/ebanking-eligibility", (req, res) => res.json(parentChecks(getCustomer(req.params.id))));
app.get("/children/:id/ebanking-eligibility", (req, res) => {
  const child = getChild(req.params.id);
  const guardianId = req.query.guardian_id;
  if (!guardianId) fail(422, "VALIDATION_ERROR", "Parametr guardian_id jest wymagany");
  getCustomer(guardianId);
  res.json(childChecks(child, guardianId));
});

// ---- procesy pomocnicze (symulacja wyniku procesów, do których przekierowuje specyfikacja)
app.post("/customers/:id/id-update", (req, res) => {
  const c = getCustomer(req.params.id);
  if (resultParam(req) === "negative") fail(422, "ID_UPDATE_FAILED", "Aktualizacja dowodu zakończyła się wynikiem negatywnym");
  c.id_document = { ...c.id_document, expires_at: dateOffset(3650) };
  res.json({ customer_id: c.id, result: "positive", id_document: docView(c.id_document) });
});
app.post("/children/:id/id-update", (req, res) => {
  const child = getChild(req.params.id);
  if (!child.id_document) fail(409, "CHILD_HAS_NO_ID_DOCUMENT", OUTCOME_TEXT.no_id_document);
  if (resultParam(req) === "negative") fail(422, "ID_UPDATE_FAILED", "Aktualizacja dowodu zakończyła się wynikiem negatywnym");
  child.id_document = { ...child.id_document, expires_at: dateOffset(3650) };
  res.json({ child_id: child.id, result: "positive", id_document: docView(child.id_document) });
});
app.post("/customers/:id/survey", (req, res) => {
  const c = getCustomer(req.params.id);
  if (resultParam(req) === "negative") fail(422, "SURVEY_FAILED", "Ankieta nie została wypełniona");
  c.survey = { up_to_date: true, completed_at: nowIso() };
  res.json({ customer_id: c.id, result: "positive", survey: c.survey });
});
app.post("/children/:id/survey", (req, res) => {
  const child = getChild(req.params.id);
  if (resultParam(req) === "negative") fail(422, "SURVEY_FAILED", "Ankieta nie została wypełniona");
  child.survey = { up_to_date: true, completed_at: nowIso() };
  res.json({ child_id: child.id, result: "positive", survey: child.survey });
});
app.post("/children/:id/accounts", (req, res) => {
  const child = getChild(req.params.id);
  requireGuardian(child, (req.body || {}).guardian_id);
  if (childAccounts(child.id).length) fail(409, "ACCOUNT_ALREADY_OPEN", "Dziecko ma już otwarty rachunek");
  res.status(201).json(pubAccount(openChildAccount(child)));
});

// ---- UBE dziecka i limity
app.get("/children/:id/ube", (req, res) => {
  const child = getChild(req.params.id);
  res.json({ child_id: child.id, available: true, ...child.ube, contact: child.contact });
});

const limitsView = (child) => ({
  child_id: child.id,
  ube_active: child.ube.enabled,
  limits: LIMIT_DEFS.map((d) => ({ ...d, unit: "PLN", value: FIXED_LIMIT_VALUES[d.key] ?? child.daily_limits[d.key] })),
});
app.get("/children/:id/limits", (req, res) => res.json(limitsView(getChild(req.params.id))));
app.put("/children/:id/limits", (req, res) => {
  const child = getChild(req.params.id);
  const b = req.body || {};
  requireGuardian(child, b.guardian_id);
  const { guardian_id, ...changes } = b;
  if (!Object.keys(changes).length) fail(422, "VALIDATION_ERROR", "Podaj blik_withdrawals i/lub blik_purchases");
  for (const key of Object.keys(changes)) {
    const def = LIMIT_DEFS.find((d) => d.key === key);
    if (!def) fail(422, "VALIDATION_ERROR", `Nieznany limit ${key}`);
    if (def.changeable_in !== "after_activation") fail(422, "LIMIT_NOT_CHANGEABLE", def.changeable_in === "never" ? def.message : "Limit przelewów w aplikacji mobilnej ustawia się we wniosku");
  }
  if (!child.ube.enabled) fail(409, "UBE_NOT_ACTIVE", "Limity BLIK można zmienić po otwarciu usług bankowości elektronicznej");
  for (const [key, value] of Object.entries(changes)) {
    const v = num(value, key, { gtZero: true });
    if (v > 100) fail(422, "LIMIT_OUT_OF_RANGE", `Limit ${key} może wynosić maksymalnie 100 zł`);
    child.daily_limits[key] = v;
  }
  res.json(limitsView(child));
});

// ---- wniosek o uruchomienie UBE dla dziecka
const getApp = (id) => DB.applications[id] || fail(404, "APPLICATION_NOT_FOUND", `Nie znaleziono wniosku ${id}`);
const lastAttempt = (a) => a.attempts[a.attempts.length - 1];
const pubApp = (a) => ({ ...a, attempts: a.attempts.map(({ behavior, ...rest }) => rest) });

function syncAppStatus(a) {
  if (a.status === "completed") return;
  const att = lastAttempt(a);
  if (att.status === "sent" || att.confirmed_by_guardian === true) a.status = "regulations_delivered";
  else if (att.status === "failed" || att.confirmed_by_guardian === false) a.status = a.attempts.length >= MAX_REG_ATTEMPTS ? "regulations_failed_final" : "regulations_failed";
  else a.status = "regulations_pending";
}
// Zachowanie wysyłki zależy od części lokalnej adresu e-mail rodzica:
//  zawiera "fail"            -> status failed przy pierwszym sprawdzeniu
//  zawiera "unknown"/"slow"  -> status in_progress bez końca (stan unknown po 20 sprawdzeniach)
//  inny adres                -> in_progress przez 2 sprawdzenia, od 3. sprawdzenia sent
function sendRegulations(a) {
  const local = a.guardian_email.split("@")[0].toLowerCase();
  const behavior = local.includes("fail") ? "fail" : /unknown|slow/.test(local) ? "stuck" : "normal";
  a.attempts.push({ n: a.attempts.length + 1, email: a.guardian_email, sent_at: nowIso(), behavior, polls: 0, status: "in_progress", confirmed_by_guardian: null });
  DB.outbox.push({ id: `MSG${uid(8)}`, type: "email", to: a.guardian_email, subject: "Regulacje związane z wnioskiem o bankowość elektroniczną dla dziecka", application_id: a.id, at: nowIso() });
  syncAppStatus(a);
}

app.post("/ebanking-applications", (req, res) => {
  const b = req.body || {};
  for (const f of ["guardian_id", "child_id", "child_phone", "child_email", "guardian_email", "account_id"]) if (!b[f]) fail(422, "VALIDATION_ERROR", `Pole ${f} jest wymagane`);
  if (!PHONE_RE.test(String(b.child_phone).replace(/\s/g, ""))) fail(422, "INVALID_PHONE", "Nieprawidłowy numer telefonu dziecka");
  if (!EMAIL_RE.test(b.child_email)) fail(422, "INVALID_EMAIL", "Nieprawidłowy adres e-mail dziecka");
  if (!EMAIL_RE.test(b.guardian_email)) fail(422, "INVALID_EMAIL", "Nieprawidłowy adres e-mail rodzica");
  const mobile = b.daily_transfer_limit === undefined ? 50 : num(b.daily_transfer_limit, "daily_transfer_limit");
  if (mobile < 50 || mobile > 100) fail(422, "LIMIT_OUT_OF_RANGE", "Dzienny limit przelewów w aplikacji Erste Mobile musi mieścić się w przedziale 50-100 zł");
  const guardian = getCustomer(b.guardian_id);
  const child = getChild(b.child_id);
  const pc = parentChecks(guardian);
  if (!pc.eligible) refuse(pc);
  const cc = childChecks(child, guardian.id);
  if (!cc.eligible) refuse(cc);
  const acc = DB.accounts[b.account_id];
  if (!acc || acc.customer_id !== child.id) fail(422, "ACCOUNT_NOT_CHILDS", "Wybrany rachunek nie należy do tego dziecka");
  const a = {
    id: `APP${uid(8)}`, guardian_id: guardian.id, child_id: child.id, account_id: acc.id,
    child_phone: b.child_phone, child_email: b.child_email, guardian_email: b.guardian_email,
    limits: { mobile_transfers: mobile },
    fees: "Korzystanie z usług bankowości elektronicznej jest bezpłatne; rachunek służy do pobierania opłat za dodatkowe usługi.",
    status: "regulations_pending", created_at: nowIso(), attempts: [],
  };
  DB.applications[a.id] = a;
  sendRegulations(a);
  res.status(201).json(pubApp(a));
});
app.get("/ebanking-applications/:id", (req, res) => res.json(pubApp(getApp(req.params.id))));

// sprawdzanie statusu doręczenia regulacji (każde wywołanie to jedno "sprawdzenie"; wg specyfikacji do 20 razy co 1 s)
app.get("/ebanking-applications/:id/regulations", (req, res) => {
  const a = getApp(req.params.id);
  const att = lastAttempt(a);
  if (att.status === "in_progress" && att.confirmed_by_guardian === null) {
    att.polls += 1;
    if (att.behavior === "fail") att.status = "failed";
    else if (att.behavior === "normal" && att.polls >= 3) att.status = "sent";
    syncAppStatus(a);
    save();
  }
  res.json({ application_id: a.id, attempt: att.n, attempts_total: a.attempts.length, email: att.email, status: att.status, poll_count: att.polls, confirmed_by_guardian: att.confirmed_by_guardian, application_status: a.status });
});
app.post("/ebanking-applications/:id/regulations/confirm", (req, res) => {
  const a = getApp(req.params.id);
  const received = (req.body || {}).received;
  if (typeof received !== "boolean") fail(422, "VALIDATION_ERROR", "Pole received musi być wartością true/false");
  const att = lastAttempt(a);
  if (a.status === "completed" || att.status !== "in_progress" || att.confirmed_by_guardian !== null) fail(409, "INVALID_STATE", `Ostatnia wysyłka regulacji ma status ${att.status}`);
  att.confirmed_by_guardian = received;
  syncAppStatus(a);
  res.json(pubApp(a));
});
app.post("/ebanking-applications/:id/regulations/resend", (req, res) => {
  const a = getApp(req.params.id);
  if (a.status === "regulations_failed_final") fail(409, "MAX_ATTEMPTS_REACHED", "Nie możemy zweryfikować, czy rodzic otrzymał regulacje - poproś, żeby wrócił za jakiś czas");
  if (a.status !== "regulations_failed") fail(409, "INVALID_STATE", `Wniosek ma status ${a.status}`);
  const before = a.guardian_email;
  const email = (req.body || {}).guardian_email;
  if (email !== undefined) {
    if (!EMAIL_RE.test(email)) fail(422, "INVALID_EMAIL", "Nieprawidłowy adres e-mail rodzica");
    a.guardian_email = email;
  }
  sendRegulations(a);
  const att = lastAttempt(a);
  res.json({ application_id: a.id, attempt: att.n, email: att.email, email_changed: before !== a.guardian_email, application_status: a.status });
});

app.post("/ebanking-applications/:id/complete", (req, res) => {
  const a = getApp(req.params.id);
  if (a.status === "completed") fail(409, "ALREADY_COMPLETED", "Wniosek został już zrealizowany");
  if (a.status !== "regulations_delivered") fail(409, "REGULATIONS_NOT_DELIVERED", "Nie można otworzyć usług bez pewności, że rodzic otrzymał regulacje");
  const guardian = getCustomer(a.guardian_id);
  const child = getChild(a.child_id);
  const pc = parentChecks(guardian);
  if (!pc.eligible) refuse(pc);
  const cc = childChecks(child, guardian.id);
  if (!cc.eligible) refuse(cc);
  const login = `7${String(crypto.randomInt(0, 10_000_000)).padStart(7, "0")}`;
  const ts = nowIso();
  child.ube = { enabled: true, status: "active", login, channels: ["web", "mobile"], account_id: a.account_id, application_id: a.id, activated_at: ts };
  child.contact = { phone: a.child_phone, email: a.child_email };
  child.daily_limits.mobile_transfers = a.limits.mobile_transfers;
  a.status = "completed";
  a.completed_at = ts;
  DB.outbox.push({ id: `MSG${uid(8)}`, type: "email", to: a.guardian_email, subject: "Umowa o otwarcie usług bankowości elektronicznej dla dziecka", body: `Umowa w załączniku. Numer login dziecka: ${login}`, application_id: a.id, at: ts });
  DB.outbox.push({ id: `MSG${uid(8)}`, type: "sms", to: a.child_phone, body: `Haslo do pierwszego logowania: ${crypto.randomInt(10000000, 99999999)}`, application_id: a.id, at: ts });
  res.json({
    application: pubApp(a), child_login: login,
    contract_email: { to: a.guardian_email, sent: true, includes_login: true },
    first_login_sms: { to: maskPhone(a.child_phone), sent: true },
  });
});

// ---- narzędzia testowe: ustawianie stanu (do wymuszania ścieżek) i podgląd wysłanych e-maili/SMS
app.patch("/admin/customers/:id", (req, res) => {
  const c = getCustomer(req.params.id);
  const b = req.body || {};
  if (b.id_document !== undefined) {
    if (!["valid", "expired"].includes(b.id_document)) fail(422, "VALIDATION_ERROR", "id_document: valid | expired");
    c.id_document.expires_at = dateOffset(b.id_document === "valid" ? 1500 : -30);
  }
  if (b.pesel_restricted !== undefined) {
    if (typeof b.pesel_restricted !== "boolean") fail(422, "VALIDATION_ERROR", "pesel_restricted: true | false");
    c.pesel_restricted = b.pesel_restricted;
  }
  if (b.survey_up_to_date !== undefined) {
    if (typeof b.survey_up_to_date !== "boolean") fail(422, "VALIDATION_ERROR", "survey_up_to_date: true | false");
    c.survey = { up_to_date: b.survey_up_to_date, completed_at: nowIso() };
  }
  res.json(pubCustomer(c));
});
app.patch("/admin/children/:id", (req, res) => {
  const child = getChild(req.params.id);
  const b = req.body || {};
  if (b.id_document !== undefined) {
    if (!["none", "valid", "expired"].includes(b.id_document)) fail(422, "VALIDATION_ERROR", "id_document: none | valid | expired");
    child.id_document = b.id_document === "none" ? null : { type: "id_card", number_masked: child.id_document ? child.id_document.number_masked : "ABC ***000", expires_at: dateOffset(b.id_document === "valid" ? 900 : -20) };
  }
  if (b.survey_up_to_date !== undefined) {
    if (typeof b.survey_up_to_date !== "boolean") fail(422, "VALIDATION_ERROR", "survey_up_to_date: true | false");
    child.survey = { up_to_date: b.survey_up_to_date, completed_at: nowIso() };
  }
  if (b.ube !== undefined) {
    if (!["active", "none"].includes(b.ube)) fail(422, "VALIDATION_ERROR", "ube: active | none");
    child.ube = b.ube === "active"
      ? { enabled: true, status: "active", login: `7${String(crypto.randomInt(0, 10_000_000)).padStart(7, "0")}`, channels: ["web", "mobile"], activated_at: nowIso() }
      : { enabled: false, status: "not_opened" };
  }
  if (b.birth_date !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.birth_date) || Number.isNaN(Date.parse(b.birth_date))) fail(422, "VALIDATION_ERROR", "birth_date: YYYY-MM-DD");
    child.birth_date = b.birth_date;
  }
  if (b.account !== undefined) {
    if (!["open", "none"].includes(b.account)) fail(422, "VALIDATION_ERROR", "account: open | none");
    if (b.account === "none") {
      const ids = childAccounts(child.id).map((x) => x.id);
      ids.forEach((id) => delete DB.accounts[id]);
      DB.cards = Object.fromEntries(Object.entries(DB.cards).filter(([, k]) => !ids.includes(k.account_id)));
    } else if (!childAccounts(child.id).length) openChildAccount(child);
  }
  res.json(pubChild(child));
});
app.get("/admin/outbox", (req, res) => {
  let list = [...DB.outbox].reverse();
  if (req.query.to) list = list.filter((m) => m.to === req.query.to);
  if (req.query.type) list = list.filter((m) => m.type === req.query.type);
  res.json({ count: list.length, messages: list.slice(0, 50) });
});

// ------------------------------------------------------------------ błędy
app.use((req, res) => res.status(404).json({ detail: { code: "NOT_FOUND", message: `Brak endpointu ${req.method} ${req.path}` } }));
app.use((err, req, res, next) => {
  if (err instanceof ApiError) return res.status(err.status).json({ detail: { code: err.code, message: err.message } });
  if (err.type === "entity.parse.failed") return res.status(422).json({ detail: { code: "VALIDATION_ERROR", message: "Nieprawidłowy JSON w treści zapytania" } });
  console.error(err);
  res.status(500).json({ detail: { code: "INTERNAL_ERROR", message: "Błąd wewnętrzny serwera" } });
});

load();
app.listen(PORT, () => console.log(`Mock Bank API nasłuchuje na :${PORT} (docs: ${ENABLE_DOCS ? "/openapi.json" : "wyłączone"}, limit: ${RATE_LIMIT || "brak"}/min)`));
