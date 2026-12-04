/* ====================================================================
   1) FIREBASE AYARLARI  →  Firebase Console > Proje Ayarları > Uygulamanız
      bölümündeki "firebaseConfig" değerlerini buraya yapıştırın.
   ==================================================================== */
const firebaseConfig = {
  apiKey: "BURAYA_API_KEY",
  authDomain: "PROJE-ID.firebaseapp.com",
  projectId: "PROJE-ID",
  storageBucket: "PROJE-ID.appspot.com",   // yeni projelerde "PROJE-ID.firebasestorage.app" olabilir
  messagingSenderId: "000000000000",
  appId: "1:000000000000:web:xxxxxxxxxxxx"
};

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getFirestore, collection, doc, setDoc, addDoc, deleteDoc, onSnapshot, serverTimestamp }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getStorage, ref as sref, uploadBytes, getDownloadURL, deleteObject }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js";

const configured = !firebaseConfig.apiKey.startsWith("BURAYA");
let db, storage;
if (configured) { const app = initializeApp(firebaseConfig); db = getFirestore(app); storage = getStorage(app); }

/* ====================================================================
   2) SABİT VERİLER: kategoriler, markalar, Türkiye pazarı şanzımanları
   ==================================================================== */
const CAT_OTO = "Otomobil", CAT_SUV = "Arazi, SUV & Pick-up";
const BRANDS = {
  [CAT_OTO]: "Alfa Romeo,Audi,BMW,BYD,Cadillac,Chery,Chevrolet,Chrysler,Citroen,Cupra,Dacia,Daihatsu,Dodge,DS Automobiles,Ferrari,Fiat,Ford,GMC,Honda,Hummer,Hyundai,Ikco,Jaguar,Jeep,Kia,Lada,Lamborghini,Lexus,Lincoln,Maserati,Mazda,McLaren,Mercedes-Benz,Mercury,MG,Micro,Mini,Mitsubishi,Nissan,Opel,Peugeot,Plymouth,Porsche,Proton,Reliant,Renault,Rolls-Royce,Rover,Saab,Seat,Skoda,Skywell,Subaru,Suzuki,Tesla,Togg,Toyota,Volkswagen,Volvo,Wiesmann".split(","),
  [CAT_SUV]: "Alfa Romeo,Audi,Bentley,BMW,BYD,Cadillac,Chery,Chevrolet,Chrysler,Citroen,Cupra,Dacia,Daihatsu,Dodge,DS Automobiles,FAW,Ferrari,Fiat,Fisker,Ford,GMC,Honda,Hongqi,Hummer,Hyundai,Isuzu,Iveco,Jaecoo,Jaguar,Jeep,Kia,Lamborghini,Land Rover,Lexus,Lincoln,Lotus,Maserati,Mazda,Mercedes-Benz,Mercury,MG,Mini,Mitsubishi,Nissan,Oldsmobile,Omoda,Opel,Peugeot,Plymouth,Porsche,Proton,Renault,Rolls-Royce,Seat,Skywell,Smart,SsangYong,Subaru,Suzuki,SWM,Tata,Tesla,Togg,Toyota,Volkswagen,Volvo".split(",")
};
// Kısaltmalar: şanzıman listeleri (Türkiye pazarında yaygın olanlar). "|" ile ayrılmıştır.
const ZF8="ZF 8HP (8HP45/8HP70)", ZF6="ZF 6HP (6HP19/26)", PSA_AT="Aisin AWF8F35 (8 İleri)|Aisin AWF21 / AM6 (6 İleri)|EAT8 (AWF8F35)|EAT6 (AisinAWF21)|EGS6 / MCP (Robotik)|DP0 / AL4 (4 İleri)|AT8";
const TR_GB = {
  "Alfa Romeo":"TCT (Alfa 6DCT450)|ZF 8HP|ZF 6HP|Selespeed (Robotik)|Q2 / MultiAir",
  "Audi":"DL501 (7 İleri S-tronic)|DQ250 (6 İleri S-tronic)|DL382 (7 İleri S-tronic)|ZF 8HP (Tiptronic)|09L / 09E (6 İleri Tiptronic)|Multitronic 01J (CVT)|0AW (CVT)|DL800 (7 İleri)",
  "BMW":ZF6+"|"+ZF8+"|Getrag 7DCT (7DCT300/DKG)|Getrag GS7D36SG (7 İleri DKG)|Aisin 6/8 İleri|GM 6L45|ZF 5HP|ZF 6HP (Eski Seri)|Steptronic GA6F21",
  "BYD":"DM-i E-CVT (Hibrit)|Tek Vitesli Redüktör (EV)|DCT 7 İleri (7DCT)|DM-p Hibrit",
  "Cadillac":"GM 6L50|GM 6L80|GM 8L90|GM 4L60E|GM 6T70",
  "Chery":"DCT 7 İleri (Getrag)|CVT (CVT19B)|CVT25|DCT 8 İleri (DT1)",
  "Chevrolet":"GM 6T30|GM 6T40/6T45|GM 6T70|GM 6L50|GM 4T40E|GM 4L60E|GM 4L80E|AF40-6|AF33-5|AF17",
  "Chrysler":"62TE (6 İleri)|42RLE (4 İleri)|45RFE|ZF 9HP|FWD 6 İleri (6F24)",
  "Citroen":PSA_AT,
  "Cupra":"DQ200 (7 İleri Kuru DSG)|DQ250 (6 İleri Islak DSG)|DQ381 (7 İleri Islak DSG)|DQ500 (7 İleri Islak DSG)|DQ400E (Hibrit DSG)",
  "Dacia":"EDC (6DCT250 / DW5 / DW6)|X-Tronic CVT|Easy-R (AMT Robotik)|DP0 / AL4|JR5 Easy-R",
  "Daihatsu":"K310 CVT|D-CVT|4 İleri Otomatik (A4)|Dual Mode CVT",
  "Dodge":"62TE (6 İleri)|42RLE (4 İleri)|45RFE|545RFE|68RFE|8HP70 (ZF 8HP)|ZF 9HP",
  "DS Automobiles":PSA_AT,
  "Ferrari":"F1 7 İleri DCT (Getrag 7DCL)|8 İleri DCT (F1)|6 İleri F1 (Robotik)",
  "Fiat":"Dualogic (Robotik)|6 AT (Aisin C635)|DCT 6 İleri (C635)|TCT (6DCT250)|Aisin AF 8 İleri|ZF 9HP|MTA / Dualogic Plus|AL4|JF506E",
  "Ford":"Powershift (6DCT450 / 6DCT250)|6F35|8F35|10R80|6F50|6R80|AODE / 4R70W|6DCT470|DCT250 (Kuru)|MPS6|CD4E|8F57",
  "GMC":"GM 6L80|GM 8L90|GM 10L80|GM 4L60E|GM 4L80E|GM 6L50",
  "Honda":"CVT (Honda S6M / SWA)|5 İleri Otomatik (BYBA)|7 İleri DCT (i-DCD)|e-CVT (Hibrit)|BMXA / MDLA|GM 6 İleri",
  "Hummer":"GM 4L80E|GM 4L85E|GM 6L80|Allison 1000 (Hummer H1)",
  "Hyundai":"A6GF1|A6LF1|A6MF1|A4CF1|A4BF2|D7UF1 (7 İleri DCT)|D8LF1 (8 İleri DCT)|Smartstream IVT|8 İleri Otomatik (A8LF1)|W6A / M6CF3|iVT CVT|Hibrit 6 İleri DCT",
  "Ikco":"4 İleri Otomatik (AW55-50SN)|DP0 / AL4|EF7 Otomatik|AT6",
  "Jaguar":"ZF 8HP|ZF 6HP|ZF 6HP26|ZF 9HP|JF506E",
  "Jeep":"ZF 9HP (948TE)|8HP (ZF 8HP)|62TE|45RFE / 545RFE|42RLE|Aisin 6 İleri (AWF21)|DDCT 6DCT450|Magneti Marelli 6DCT250",
  "Kia":"A6GF1|A6LF1|A6MF1|A4CF1|A4BF2|D7UF1 (7 İleri DCT)|D8LF1 (8 İleri DCT)|Smartstream IVT|8 İleri Otomatik (A8LF1)|W6A / M6CF3|Hibrit 6 İleri DCT",
  "Lada":"Jatco JF414E (4 İleri)|Jatco JF015E CVT|AMT Robotik (Vesta)|Aisin AW 4 İleri",
  "Lamborghini":"Graziano 7 İleri LDF (Robotik)|ZF 8 İleri DCT|ISR E-Gear",
  "Land Rover":"ZF 6HP26|ZF 8HP70|ZF 9HP|ZF 6HP28|JF506E|GM 6L80",
  "Lexus":"Aisin AWR6F|Aisin UA80E|Direct Shift-8 (UA80)|e-CVT (Hibrit)|U660E|UB80E",
  "Lincoln":"6F35|6F50|10R80|6R80|6F15",
  "Maserati":"ZF 8HP70|ZF 6HP|ZF 8HP45|Cambiocorsa (Robotik)",
  "Mazda":"Skyactiv-Drive (6 İleri A6GF1)|Skyactiv-Drive 6 İleri (A6GF1)|FW6A-EL|FW6AX-EL|Jatco JF011E CVT|5 İleri (F5A-EL)|6 İleri (A6MF)",
  "Mercedes-Benz":"7G-Tronic (722.9)|9G-Tronic (725.0)|7G-DCT (Speedshift)|8G-DCT|5G-Tronic (722.6)|NAG1 (722.6)|4G-Tronic (722.4/722.5)|722.7 / 722.8 CVT (Autotronic)|722.3 (4 İleri)|MCT-9G / 725.0|Speedshift TCT 9G",
  "Mercury":"AODE / 4R70W|6F35|CD4E|4F27E|6R60",
  "MG":"CVT (MG ZS - 7S 17 CVT)|6 İleri DCT 7DCT|8 İleri Otomatik|CVT (Hibrit)|DHT Hybrid (e-CVT)",
  "Micro":"CVT Otomatik|Tek Vitesli Redüktör",
  "Mini":"Aisin 6 İleri (6AT)|GM 6L45|ZF 6HP|Steptronic 7DCT (Getrag)|CVT|Getrag 7DCT300",
  "Mitsubishi":"Jatco JF011E CVT|INVECS-II CVT|INVECS-III|Sports Mode 6 İleri DCT|F4A41 / V4A51|W5A/A6MF",
  "Nissan":"Jatco JF015E CVT|Jatco JF016E CVT|Jatco JF011E CVT|X-Tronic CVT|Jatco RE5R05A (5 İleri)|Jatco JF506E|Jatco JF613E (6 İleri)|DCT 6 İleri|Hybrid e-Power",
  "Opel":"AF40-6|AF17|AF13|6T40/6T45|6T30|Aisin AWF21|Aisin AF 8 İleri|6L45|Easytronic (AMT)|Aisin 8 İleri",
  "Peugeot":PSA_AT,
  "Plymouth":"A604 (41TE)|42LE|A413",
  "Porsche":"PDK (7 İleri)|Tiptronic S (ZF 8HP)|Tiptronic (6 İleri)|PDK 8 İleri|PDK Dual-Clutch (7DT-70)",
  "Proton":"CVT Otomatik|4 İleri Otomatik (Aisin)|4 İleri (Proton Gen 2)|7 İleri DCT",
  "Reliant":"Eski tip 4 İleri Otomatik|3 İleri Otomatik",
  "Renault":"EDC (6DCT250 / DW5 / DW6)|X-Tronic CVT|DP0 / AL4|DP2 (4 İleri)|JF015E CVT|EDC DC4 (7 İleri)|Easy-R|EDC DC4 (DCT)|JH3",
  "Rolls-Royce":"ZF 8HP|ZF 6HP|ZF 8 İleri",
  "Rover":"ZF 5HP|ZF 4HP|CVT Constant Variable|4 İleri Otomatik",
  "Saab":"AW55-50SN|AF40|GM 5 İleri Otomatik|ZF 6HP|6 İleri Otomatik (AF40)",
  "Seat":"DQ200 (7 İleri Kuru DSG)|DQ250 (6 İleri Islak DSG)|DQ381 (7 İleri Islak DSG)|DQ500|09G Aisin Tiptronic|09A / 01M (4 İleri)|0AM / 0CW|DQ400E",
  "Skoda":"DQ200 (7 İleri Kuru DSG)|DQ250 (6 İleri Islak DSG)|DQ381 (7 İleri Islak DSG)|DQ500|09G Aisin Tiptronic|09A / 01M (4 İleri)|0CK|DQ400E (Hibrit)|0BH",
  "Skywell":"Tek Vitesli Redüktör (EV)|Redüktör",
  "Subaru":"TR580 / TR690 (Lineartronic CVT)|TR690 CVT|Aisin 4 İleri (4EAT)|TZ1B 4 İleri|5EAT|TR580 Lineartronic",
  "Suzuki":"Jatco JF015E CVT|Aisin AW 4 İleri|AGS (Robotik)|6 İleri Otomatik (Aisin)|4 İleri Otomatik|Easy Shift AGS",
  "Tesla":"Tek Vitesli Redüktör (Model S/3/Y/X)|Çift Motor Redüktör",
  "Togg":"Tek Vitesli Redüktör (T10X EV)|Redüktör (T10F)|Çift Motor Redüktör",
  "Toyota":"Aisin AWF21 / U660E (6 İleri)|K110 / K111 CVT|Direct Shift-CVT|e-CVT (THS Hibrit)|Aisin U151E|Aisin U140E|U340E (4 İleri)|Aisin AB60E|U250E|Dynamic Force",
  "Volkswagen":"DQ200 (7 İleri Kuru DSG)|DQ250 (6 İleri Islak DSG)|DQ381 (7 İleri Islak DSG)|DQ500|09G Aisin Tiptronic|09A / 01M (4 İleri)|0AM|0AW CVT|DQ400E (Hibrit)|09K|0B5 (S-tronic)",
  "Volvo":"Aisin TF-80SC (6 İleri)|Aisin TF-81SC (6 İleri)|Aisin AWF21|Geartronic (GA6F21)|AW55-50 / AW55-51|AW50-42|Aisin 8 İleri (TG-81SC)|Powershift 6DCT450|8 İleri (Aisin)|TG-81SC",
  "Wiesmann":"ZF 6HP26|DCT 7 İleri|GM 6L80",
  "Bentley":"ZF 8HP|ZF 6HP|ZF 8 İleri DCT|Getrag 7 İleri",
  "FAW":"6AT Otomatik|AMT Robotik|CVT",
  "Fisker":"Tek Vitesli Redüktör (EV)|2 Motor Redüktör",
  "Hongqi":"7 İleri DCT|8 İleri Otomatik|CVT",
  "Isuzu":"Aisin AW 6 İleri (6 İleri A6)|Aisin A465|5 İleri Otomatik|Isuzu Aisin AA80E",
  "Iveco":"ZF 6S|ZF 8HP (Daily)|Hi-Matic (ZF 8HP)|Agile / 6 İleri AMT",
  "Jaecoo":"DCT 7 İleri|CVT|DHT Hibrit",
  "Lotus":"ZF 8HP|Getrag 6 İleri DCT|Aisin Otomatik 6 İleri|Tek Vitesli Redüktör (EV)",
  "Oldsmobile":"4T65E|4L60E|4T80E|4L80E|4T40E",
  "Omoda":"CVT (CVT25)|7 İleri DCT|DHT Hibrit|Tek Vitesli Redüktör (E5)",
  "Smart":"Softouch (Robotik)|Twinamic DCT|Getrag 6 İleri DCT|Tek Vitesli Redüktör (EV)",
  "SsangYong":"Aisin 6 İleri|Mercedes 722.6 5G-Tronic|Mercedes 722.9 7G-Tronic|Aisin AW 6 İleri|ZF 6HP26 / Aisin|Hyundai A6MF",
  "SWM":"6 İleri Otomatik|CVT|Aisin 6 İleri",
  "Tata":"Aisin 6 İleri|AMT Robotik|6 İleri Otomatik|ZF 6HP"
};
const GENERIC_GB = ["Klasik Hidrolik Otomatik (4/5/6 İleri)","8-9-10 İleri Otomatik","CVT","DCT / Çift Kavramalı","Robotik (AMT)","Tek Vitesli Redüktör (EV)"];

// Marka logosu: Simple Icons CDN. Bulunamazsa baş harf rozeti gösterilir.
const SLUG = {"Mercedes-Benz":"mercedes","DS Automobiles":"dsautomobiles","Rolls-Royce":"rollsroyce","Alfa Romeo":"alfaromeo","Land Rover":"landrover","SsangYong":"ssangyong","McLaren":"mclaren","Mini":"mini","Seat":"seat","Skoda":"skoda","GMC":"gmc","MG":"mg","BYD":"byd","FAW":"faw","SWM":"swm","Togg":"togg","Hongqi":"hongqi","Citroen":"citroen","Chevrolet":"chevrolet","Cupra":"cupra","Hummer":"hummer","Lada":"lada","Lotus":"lotuscars","Smart":"smart","Tata":"tata","Opel":"opel","Chery":"chery","Ikco":"ikco"};
const logoUrl = b => `https://cdn.simpleicons.org/${SLUG[b] || b.toLowerCase().replace(/[^a-z0-9]/g,"")}`;

/* ====================================================================
   3) DURUM
   ==================================================================== */
let faults = [], customBrands = [], customGbs = [];
let nav = { cat: null, brand: null, gb: null };
let editing = null;            // düzenlenen kayıt
let form = { keep: [], add: [] }; // keep: mevcut görseller {url,path}; add: {blob, prev}
let lb = { list: [], i: 0 };
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const tr = (a, b) => a.localeCompare(b, "tr");
const fmtDate = d => d ? new Date(d + "T00:00:00").toLocaleDateString("tr-TR", { day:"2-digit", month:"long", year:"numeric" }) : "";
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

/* ====================================================================
   4) VERİ: Firestore canlı dinleme
   ==================================================================== */
if (configured) {
  onSnapshot(collection(db, "faults"), s => { faults = s.docs.map(d => ({ id: d.id, ...d.data() })); refresh(); }, e => toast(e));
  onSnapshot(collection(db, "brands"), s => { customBrands = s.docs.map(d => d.data()); refresh(); });
  onSnapshot(collection(db, "gearboxes"), s => { customGbs = s.docs.map(d => d.data()); refresh(); });
} else $("#configWarn").hidden = false;
function toast(e) { console.error(e); alert("Hata: " + (e.message || e)); }

const brandsOf = cat => [...new Set([...BRANDS[cat], ...customBrands.filter(b => b.category === cat).map(b => b.name),
  ...faults.filter(f => f.category === cat).map(f => f.brand)])].sort(tr);
const gbsOf = brand => {
  const base = TR_GB[brand] ? TR_GB[brand].split("|") : GENERIC_GB;
  return [...new Set([...base, ...customGbs.filter(g => g.brand === brand).map(g => g.name),
    ...faults.filter(f => f.brand === brand).map(f => f.gearbox)])];
};
const faultsOf = (cat, brand, gb) => faults.filter(f => (!cat || f.category === cat) && (!brand || f.brand === brand) && (!gb || f.gearbox === gb))
  .sort((a, b) => (b.date || "").localeCompare(a.date || ""));

/* ====================================================================
   5) EKRANLAR
   ==================================================================== */
function refresh() { $("#searchBar").hidden ? render() : renderSearch(); }

function render() {
  const v = $("#view"), { cat, brand, gb } = nav;
  // Breadcrumb
  const trail = [["Ana Ekran", () => nav = {}]];
  if (cat) trail.push([cat === CAT_OTO ? "Otomobil" : "Arazi, SUV & Pick-up", () => nav = { cat }]);
  if (brand) trail.push([brand, () => nav = { cat, brand }]);
  if (gb) trail.push([gb, null]);
  const cr = $("#crumbs"); cr.innerHTML = "";
  trail.forEach(([t, fn], i) => {
    if (i) cr.insertAdjacentHTML("beforeend", "<i>›</i>");
    if (fn && i < trail.length - 1) { const b = document.createElement("button"); b.textContent = t; b.onclick = () => { fn(); render(); }; cr.append(b); }
    else cr.insertAdjacentHTML("beforeend", `<span class="cur">${esc(t)}</span>`);
  });

  if (!cat) { // 1. Ekran
    v.innerHTML = `<div class="grid two">
      <div class="tile big" data-cat="${CAT_OTO}"><span class="ico">🚗</span>Otomobil<span class="count">${faults.filter(f => f.category === CAT_OTO).length} kayıt</span></div>
      <div class="tile big" data-cat="${CAT_SUV}"><span class="ico">🛻</span>Arazi, SUV &amp; Pick-up<span class="count">${faults.filter(f => f.category === CAT_SUV).length} kayıt</span></div></div>`;
    v.querySelectorAll("[data-cat]").forEach(t => t.onclick = () => { nav = { cat: t.dataset.cat }; render(); });
  } else if (!brand) { // 2. Ekran
    v.innerHTML = `<div class="grid">${brandsOf(cat).map(b => {
      const n = faultsOf(cat, b).length;
      return `<div class="tile" data-b="${esc(b)}"><img class="logo" src="${logoUrl(b)}" alt="" loading="lazy"><span>${esc(b)}</span>
        <span class="count ${n ? "has" : ""}">${n} arıza</span></div>`;
    }).join("")}<div class="tile add" id="newBrand"><span class="ico">＋</span>Yeni marka ekle</div></div>`;
    fixLogos(v);
    v.querySelectorAll("[data-b]").forEach(t => t.onclick = () => { nav = { cat, brand: t.dataset.b }; render(); });
    $("#newBrand").onclick = async () => {
      const name = (prompt("Yeni marka adı:") || "").trim(); if (!name) return;
      try { await addDoc(collection(db, "brands"), { category: cat, name }); } catch (e) { toast(e); }
    };
  } else if (!gb) { // 3. Ekran
    v.innerHTML = `<div class="grid two">${gbsOf(brand).map(g => {
      const n = faultsOf(cat, brand, g).length;
      return `<div class="tile gb" data-g="${esc(g)}"><span>${esc(g)}</span><span class="count ${n ? "has" : ""}">${n} arıza kaydı</span></div>`;
    }).join("")}<div class="tile add gb" id="newGb"><span>＋ Yeni şanzıman çeşidi ekle</span></div></div>`;
    v.querySelectorAll("[data-g]").forEach(t => t.onclick = () => { nav = { cat, brand, gb: t.dataset.g }; render(); });
    $("#newGb").onclick = async () => {
      const name = (prompt(brand + " için yeni şanzıman çeşidi:") || "").trim(); if (!name) return;
      try { await addDoc(collection(db, "gearboxes"), { brand, name }); } catch (e) { toast(e); }
    };
  } else { // 4. Ekran
    const list = faultsOf(cat, brand, gb);
    v.innerHTML = list.length ? `<div class="faults">${list.map(faultCard).join("")}</div>`
      : `<div class="empty">Bu şanzıman için kayıt yok.<br>Sağ üstteki <b>+ Arıza Kodu Ekle</b> ile ilk kaydı oluşturun.</div>`;
    bindFaultCards(v);
  }
}
function fixLogos(root) { // Logo yüklenemezse baş harf rozeti
  root.querySelectorAll("img.logo").forEach(img => img.onerror = () => {
    const b = document.createElement("div"); b.className = "badge";
    b.textContent = img.closest("[data-b]").dataset.b.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 ]/g, "").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
    img.replaceWith(b);
  });
}
function faultCard(f, showPath) {
  return `<article class="fault" data-id="${f.id}" tabindex="0">
    <div class="code">${esc(f.code)}</div>
    ${showPath ? `<div class="path">${esc(f.brand)} › ${esc(f.gearbox)}</div>` : ""}
    <div class="meta">${fmtDate(f.date)}</div>
    <p>${esc(f.notes)}</p>
    ${f.images?.length ? `<div class="strip">${f.images.map(i => `<img src="${i.url}" alt="" loading="lazy">`).join("")}</div>` : ""}</article>`;
}
function bindFaultCards(root) {
  root.querySelectorAll(".fault").forEach(c => { c.onclick = () => openDetail(c.dataset.id); c.onkeydown = e => e.key === "Enter" && openDetail(c.dataset.id); });
}

/* ---- Canlı arama (segment/marka seçmeden tüm kayıtlarda) ---- */
function renderSearch() {
  const q = $("#searchInput").value.trim().toLocaleLowerCase("tr");
  const v = $("#view"); $("#crumbs").innerHTML = "";
  if (!q) { v.innerHTML = `<div class="empty">Arıza kodu veya belirti yazın; tüm kayıtlar anında filtrelenir.</div>`; return; }
  const words = q.split(/\s+/);
  const res = faults.filter(f => { const hay = [f.code, f.notes, f.brand, f.gearbox].join(" ").toLocaleLowerCase("tr"); return words.every(w => hay.includes(w)); })
    .sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  v.innerHTML = res.length ? `<h2 class="sec-title">${res.length} kayıt bulundu</h2><div class="faults">${res.map(f => faultCard(f, true)).join("")}</div>`
    : `<div class="empty">“${esc(q)}” için kayıt bulunamadı.</div>`;
  bindFaultCards(v);
}
function openSearch() { $("#searchBar").hidden = false; $("#searchInput").focus(); renderSearch(); }
function closeSearch() { $("#searchBar").hidden = true; $("#searchInput").value = ""; render(); }
$("#btnSearch").onclick = () => $("#searchBar").hidden ? openSearch() : $("#searchInput").focus();
$("#searchClose").onclick = closeSearch;
$("#searchInput").oninput = renderSearch;
$("#brandHome").onclick = () => { nav = {}; if (!$("#searchBar").hidden) { $("#searchBar").hidden = true; $("#searchInput").value = ""; } render(); scrollTo(0, 0); };

/* ====================================================================
   6) DETAY + LIGHTBOX
   ==================================================================== */
function openDetail(id) {
  const f = faults.find(x => x.id === id); if (!f) return;
  $("#detailBody").innerHTML = `
    <div class="sheet-head"><div class="path">${esc(f.category)} › ${esc(f.brand)} › ${esc(f.gearbox)}</div><button class="btn ghost" data-close>✕</button></div>
    <p class="d-code">${esc(f.code)}</p><div class="meta">${fmtDate(f.date)}</div>
    <div class="d-notes">${esc(f.notes) || "Not girilmemiş."}</div>
    ${f.images?.length ? `<div class="d-photos">${f.images.map((i, n) => `<img src="${i.url}" data-n="${n}" alt="Parça fotoğrafı ${n + 1}">`).join("")}</div>` : ""}
    <div class="d-actions"><button class="btn" id="dEdit">✏️ Düzenle</button><button class="btn danger" id="dDel">🗑️ Sil</button></div>`;
  $("#detailModal").hidden = false;
  $("#detailBody").querySelectorAll("img").forEach(im => im.onclick = () => openLb(f.images.map(i => i.url), +im.dataset.n));
  $("#dEdit").onclick = () => { $("#detailModal").hidden = true; openForm(f); };
  $("#dDel").onclick = async () => {
    if (!confirm(`${f.code} kaydı ve fotoğrafları kalıcı olarak silinsin mi?`)) return;
    try {
      await Promise.all((f.images || []).map(i => deleteObject(sref(storage, i.path)).catch(() => {}))); // Storage'dan görselleri sil
      await deleteDoc(doc(db, "faults", f.id));
      $("#detailModal").hidden = true;
    } catch (e) { toast(e); }
  };
}
function openLb(list, i) { lb = { list, i }; $("#lightbox").hidden = false; showLb(); }
function showLb() { const st = document.querySelector(".lb-stage"); st.classList.remove("zoom"); $("#lbImg").src = lb.list[lb.i]; }
$("#lightbox").addEventListener("click", e => {
  if (e.target.closest("[data-lbclose]")) $("#lightbox").hidden = true;
  const n = e.target.closest("[data-lb]"); if (n) { lb.i = (lb.i + +n.dataset.lb + lb.list.length) % lb.list.length; showLb(); }
  if (e.target.id === "lbImg") document.querySelector(".lb-stage").classList.toggle("zoom");
});
document.addEventListener("keydown", e => { if (e.key === "Escape") { $("#lightbox").hidden = true; $("#formModal").hidden = true; $("#detailModal").hidden = true; } });
document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m || e.target.closest("[data-close]")) m.hidden = true; }));

/* ====================================================================
   7) EKLEME / DÜZENLEME FORMU
   ==================================================================== */
function fillLists() {
  const cat = $("#fCat").value, b = $("#fBrand").value.trim();
  $("#brandList").innerHTML = brandsOf(cat).map(x => `<option value="${esc(x)}">`).join("");
  $("#gbList").innerHTML = (b ? gbsOf(b) : []).map(x => `<option value="${esc(x)}">`).join("");
}
$("#fCat").onchange = fillLists; $("#fBrand").oninput = fillLists;
$("#fCode").oninput = e => e.target.value = e.target.value.toUpperCase();

function openForm(f = null) {
  editing = f; form = { keep: f?.images ? [...f.images] : [], add: [] };
  $("#formTitle").textContent = f ? "Arıza Kaydını Düzenle" : "Arıza Kodu Ekle";
  $("#fCat").value = f?.category || nav.cat || CAT_OTO;               // kategorinin içindeyse otomatik seçili
  $("#fBrand").value = f?.brand || nav.brand || "";
  fillLists();
  $("#fGb").value = f?.gearbox || nav.gb || "";
  $("#fCode").value = f?.code || ""; $("#fDate").value = f?.date || today(); $("#fNotes").value = f?.notes || "";
  $("#formMsg").textContent = ""; $("#formMsg").className = "msg";
  renderThumbs(); $("#formModal").hidden = false;
}
$("#btnAdd").onclick = () => openForm();

function renderThumbs() {
  const t = $("#thumbs"); t.innerHTML = "";
  const mk = (src, rm) => { const d = document.createElement("div"); d.className = "th"; d.innerHTML = `<img src="${src}" alt=""><button type="button" aria-label="Sil">✕</button>`; d.querySelector("button").onclick = rm; t.append(d); };
  form.keep.forEach((im, i) => mk(im.url, () => { form.keep.splice(i, 1); renderThumbs(); }));
  form.add.forEach((im, i) => mk(im.prev, () => { URL.revokeObjectURL(im.prev); form.add.splice(i, 1); renderThumbs(); }));
}
async function addFiles(files) {
  for (const file of files) {
    try { const blob = await compress(file); form.add.push({ blob, prev: URL.createObjectURL(blob) }); }
    catch { $("#formMsg").textContent = "Bir fotoğraf okunamadı."; $("#formMsg").className = "msg err"; }
  }
  renderThumbs();
}
$("#fCam").onchange = async e => { await addFiles(e.target.files); e.target.value = ""; };
$("#fGal").onchange = async e => { await addFiles(e.target.files); e.target.value = ""; };

// Yüklemeden önce: maks. 1024px genişlik, JPEG %75
function compress(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const w = Math.min(1024, img.width), h = Math.round(img.height * (w / img.width));
      const c = document.createElement("canvas"); c.width = w; c.height = h;
      const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url);
      c.toBlob(b => b ? res(b) : rej(), "image/jpeg", 0.75);
    };
    img.onerror = rej; img.src = url;
  });
}

$("#faultForm").onsubmit = async e => {
  e.preventDefault();
  const msg = $("#formMsg"), btn = $("#btnSave");
  if (!configured) { msg.textContent = "Önce app.js içine Firebase ayarlarını girin."; msg.className = "msg err"; return; }
  const data = { category: $("#fCat").value, brand: $("#fBrand").value.trim(), gearbox: $("#fGb").value.trim(),
    code: $("#fCode").value.trim().toUpperCase(), date: $("#fDate").value, notes: $("#fNotes").value.trim() };
  if (!data.brand || !data.gearbox || !data.code) { msg.textContent = "Marka, şanzıman ve arıza kodu zorunludur."; msg.className = "msg err"; return; }
  btn.disabled = true; msg.className = "msg"; msg.textContent = "Kaydediliyor…";
  try {
    const dref = editing ? doc(db, "faults", editing.id) : doc(collection(db, "faults"));
    // Silinen mevcut görselleri Storage'dan kaldır
    const removed = (editing?.images || []).filter(o => !form.keep.some(k => k.path === o.path));
    await Promise.all(removed.map(i => deleteObject(sref(storage, i.path)).catch(() => {})));
    // Yeni görselleri yükle
    const up = [];
    for (let i = 0; i < form.add.length; i++) {
      msg.textContent = `Fotoğraf yükleniyor (${i + 1}/${form.add.length})…`;
      const path = `faults/${dref.id}/${Date.now()}_${i}.jpg`, r = sref(storage, path);
      await uploadBytes(r, form.add[i].blob, { contentType: "image/jpeg" });
      up.push({ url: await getDownloadURL(r), path });
    }
    await setDoc(dref, { ...data, images: [...form.keep, ...up], updatedAt: serverTimestamp(), ...(editing ? {} : { createdAt: serverTimestamp() }) }, { merge: true });
    // Yeni marka / şanzıman yazıldıysa listeye kalıcı ekle
    if (!brandsOf(data.category).includes(data.brand)) await addDoc(collection(db, "brands"), { category: data.category, name: data.brand });
    if (!gbsOf(data.brand).includes(data.gearbox)) await addDoc(collection(db, "gearboxes"), { brand: data.brand, name: data.gearbox });
    form.add.forEach(a => URL.revokeObjectURL(a.prev));
    $("#formModal").hidden = true;
  } catch (err) { msg.textContent = "Kaydedilemedi: " + (err.message || err); msg.className = "msg err"; }
  btn.disabled = false;
};

render();
