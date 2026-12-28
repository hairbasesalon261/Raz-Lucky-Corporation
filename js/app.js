const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>\"']/g, c => `&#${c.charCodeAt(0)};`);
const num = v => Number(v) || 0;
const tk = v => v.toFixed(2);
let db = null, products = [], people = [], rows = [];

const DEF_PRODUCTS = `Coca Cola RGB 175ml|16.5|24
Sprite RGB 175ml|16.5|24
Fanta RGB 175ml|16.5|24
Coca Cola PET 250ml|22.5|24
Sprite PET 250ml|22.5|24
Fanta 250ml|22.5|24
Coca Cola CAN 250ml|71.67|24
Sprite CAN 250ml|71.67|24
Fanta CAN 250ml|71.67|24
Coca Cola Zero 250ml|18|24
Sprite Zero 250ml|18|24
Fanta Apple 250ml|22.5|24
Coca Cola 400ml|36|24
Sprite 400ml|36|24
Fanta 400ml|36|24
Coca Cola 1.75L|138.85|6
Sprite 1.75L|138.85|6
Coca Cola 1L|82.69|12
Sprite 1L|82.69|12
Fanta 1L|82.69|12
Kinley Water 500ml|12.5|24
Kinley Water 2L|28.6667|6
Kinley Soda 600ml|34.81|24
Diet CAN 250ml|71.67|24`;
const DEF_PEOPLE = "Badon|Hasan\nImran|Borat\nRana|Belal\nFaruk|Faruk\nMiju|Manik\nLabib|Munna\nMusa|Mostafijur\nSub|DB";

const IN = { co: "Case out", po: "Pcs out", cr: "Case ret", pr: "Pcs ret", rr: "Retail ret", sf: "SKU free", rf: "Return free", dm: "Damage pcs" };
const CASH = { disc: "Claimable discount", whole: "Trade wholesale", fuel: "Fuel / token", bottle: "Empty bottle", due: "Today due", coll: "Due collection" };

/* storage */
async function get(col, id) {
  if (!db) return JSON.parse(localStorage.getItem(`${col}/${id}`));
  const d = await db.collection(col).doc(id).get();
  return d.exists ? d.data() : null;
}
async function put(col, id, data) {
  if (!db) return localStorage.setItem(`${col}/${id}`, JSON.stringify(data));
  await db.collection(col).doc(id).set(data);
}
async function monthSheets(m) {
  if (!db) return Object.keys(localStorage).filter(k => k.startsWith(`sheets/${m}`)).map(k => JSON.parse(localStorage.getItem(k)));
  const [year, month] = m.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  const q = await db.collection("sheets").where("date", ">=", m + "-01").where("date", "<=", `${m}-${String(lastDay).padStart(2, "0")}`).get();
  return q.docs.map(d => d.data());
}

/* calculation */
function calc(r) {
  const issue = num(r.co) * r.size + num(r.po);
  const ret = num(r.cr) * r.size + num(r.pr) + num(r.rr);
  const free = num(r.sf) - num(r.rf);
  const sales = issue - ret - free;
  return { issue, ret, free, sales, amount: sales * r.rate, damage: num(r.dm) * r.rate };
}
const cashTotal = (items, c) => items.reduce((s, r) => s + calc(r).amount - calc(r).damage, 0)
  - num(c.disc) - num(c.whole) - num(c.fuel) - num(c.bottle) - num(c.due) + num(c.coll);

/* entry */
const parse = (text, keys) => text.split("\n").filter(l => l.trim()).map(l => {
  const p = l.split("|").map(x => x.trim());
  return Object.fromEntries(keys.map((k, i) => [k, p[i] || ""]));
});
const sheetId = () => `${$("date").value}_${$("staff").value.replace(/\//g, "-")}`;
let cash = {};

async function openSheet() {
  if (!$("date").value || !$("staff").value) return;
  $("save").disabled = true;
  const id = sheetId(), saved = await get("sheets", id);
  if (id !== sheetId()) return;
  rows = saved ? saved.items : products.map(p => ({ name: p.name, rate: num(p.rate), size: num(p.size) }));
  cash = saved ? saved.cash : {};
  $("sheet").innerHTML = `<thead><tr><th>Product</th><th>Rate</th>${Object.values(IN).map(h => `<th>${h}</th>`).join("")}<th>Sales pcs</th><th>Amount</th></tr></thead><tbody>${rows.map((r, i) =>
    `<tr><td>${esc(r.name)}</td><td>${r.rate}</td>${Object.keys(IN).map(k => `<td><input type="number" min="0" step="1" inputmode="decimal" data-i="${i}" data-k="${k}" value="${esc(r[k] ?? "")}" aria-label="${esc(r.name)} ${IN[k]}"></td>`).join("")}<td id="s${i}"></td><td id="a${i}"></td></tr>`).join("")}</tbody>`;
  $("cash").innerHTML = Object.entries(CASH).map(([k, l]) => `<label class="col-6 col-md-2">${l}<input type="number" min="0" step="0.01" inputmode="decimal" class="form-control" data-c="${k}" value="${esc(cash[k] ?? "")}"></label>`).join("");
  update();
  $("save").disabled = false;
}
function update() {
  rows.forEach((r, i) => { const c = calc(r); $("s" + i).textContent = c.sales; $("a" + i).textContent = tk(c.amount); });
  $("net").textContent = tk(cashTotal(rows, cash));
}
$("entry").addEventListener("input", e => {
  const d = e.target.dataset;
  if (d.k) rows[d.i][d.k] = e.target.value;
  else if (d.c) cash[d.c] = e.target.value;
  else return;
  update();
});
$("save").onclick = async () => {
  if (!$("date").value || !$("staff").value) return alert("Date ar staff lagbe.");
  const [mdo, dsr] = $("staff").value.split(" / ");
  $("save").disabled = true;
  try { await put("sheets", sheetId(), { date: $("date").value, mdo, dsr, items: rows, cash }); alert("Saved"); }
  catch (e) { alert("Save hoyni: " + e.message); }
  finally { $("save").disabled = false; }
};

/* report */
const table = (heads, body) => `<table class="table table-bordered table-sm"><thead><tr>${heads.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${body.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
$("load").onclick = async () => {
  const list = (await monthSheets($("month").value)).sort((a, b) => a.date.localeCompare(b.date));
  if (!list.length) return $("result").textContent = "Ei mashe kono saved sheet nei.";
  const prod = {};
  list.forEach(s => s.items.forEach(r => {
    const c = calc(r), p = prod[r.name] ||= [0, 0, 0, 0];
    p[0] += c.sales; p[1] += c.amount; p[2] += c.damage; p[3] += c.free;
  }));
  $("result").innerHTML = "<h5>Date ar MDO wise</h5>" +
    table(["Date", "MDO", "DSR", "Sales Tk", "Cash joma"], list.map(s => [esc(s.date), esc(s.mdo), esc(s.dsr), tk(s.items.reduce((t, r) => t + calc(r).amount, 0)), tk(cashTotal(s.items, s.cash))])) +
    "<h5>Product wise</h5>" +
    table(["Product", "Sales pcs", "Sales Tk", "Damage Tk", "Free pcs"], Object.entries(prod).map(([n, p]) => [esc(n), p[0], tk(p[1]), tk(p[2]), p[3]]));
};

/* setup */
const staffOptions = () => $("staff").innerHTML = people.map(p => `<option>${esc(p.mdo)} / ${esc(p.dsr)}</option>`).join("");
$("saveSetup").onclick = async () => {
  const parsedProducts = parse($("products").value, ["name", "rate", "size"]).filter(p => p.name);
  const parsedPeople = parse($("people").value, ["mdo", "dsr"]).filter(p => p.mdo && p.dsr);
  if (!parsedProducts.length) return alert("At least ekta product add korun.");
  if (!parsedPeople.length) return alert("At least ekta MDO / DSR pair add korun.");
  const invalidProduct = parsedProducts.find(p => !Number.isFinite(num(p.rate)) || num(p.rate) <= 0 || !Number.isFinite(num(p.size)) || num(p.size) <= 0);
  if (invalidProduct) return alert(`Invalid product line: ${invalidProduct.name}`);
  products = parsedProducts.map(p => ({ name: p.name, rate: num(p.rate), size: num(p.size) }));
  people = parsedPeople;
  try { await put("settings", "main", { products: $("products").value, people: $("people").value }); }
  catch (e) { return alert("Save hoyni: " + e.message); }
  staffOptions(); await openSheet(); alert("Saved");
};

async function start() {
  const s = await get("settings", "main");
  $("products").value = s?.products || DEF_PRODUCTS;
  $("people").value = s?.people || DEF_PEOPLE;
  products = parse($("products").value, ["name", "rate", "size"]);
  people = parse($("people").value, ["mdo", "dsr"]);
  staffOptions();
  const now = new Date(), today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("date").value = today; $("month").value = today.slice(0, 7);
  await openSheet();
  $("app").classList.remove("d-none");
}
$("date").onchange = $("staff").onchange = openSheet;
$("print").onclick = () => window.print();
document.querySelectorAll("[data-tab]").forEach(b => b.onclick = () =>
  ["entry", "report", "setup"].forEach(t => $(t).classList.toggle("d-none", t !== b.dataset.tab)));

if (firebaseConfig) {
  firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  const auth = firebase.auth();
  auth.onAuthStateChanged(u => {
    $("login").classList.toggle("d-none", !!u);
    $("logout").classList.toggle("d-none", !u);
    $("app").classList.add("d-none");
    if (u) start().catch(e => alert("Data load hoyni: " + e.message));
  });
  $("login").onsubmit = e => { e.preventDefault(); auth.signInWithEmailAndPassword($("email").value, $("pass").value).catch(x => alert(x.message)); };
  $("logout").onclick = () => auth.signOut();
} else {
  $("demo").classList.remove("d-none");
  start();
}
