// Organizador de Despensa — app.js
// Sem IA: voz pelo reconhecimento do próprio navegador e comandos interpretados por regras.
// Segurança: todo texto que vem do banco (de outros membros ou do agente) passa por esc()/safeUrl().
import { CATALOGO, CATEGORIAS, EMB, RECEITAS_BASE } from "./catalogo.js";

// A apiKey do Firebase não é segredo: quem protege os dados são as regras do Firestore (firestore.rules).
const firebaseConfig = {
  apiKey: "AIzaSyCstQnzclXYAt4lZC-QHUWqPqCyrmGt-LQ",
  authDomain: "planejamento-despensa.firebaseapp.com",
  projectId: "planejamento-despensa",
  storageBucket: "planejamento-despensa.firebasestorage.app",
  messagingSenderId: "785937846651",
  appId: "1:785937846651:web:3cc22440933293f2bdadde"
};
const FB_VERSION = "10.12.5";
// Chave pública de Web Push (Firebase › Project settings › Cloud Messaging › Web Push certificates). Não é segredo.
const VAPID_KEY = "";

// ============================================================================
// UTILITÁRIOS
// ============================================================================
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => {
  try {
    const x = new URL(String(u));
    return x.protocol === "https:" ? x.href : "";
  } catch {
    return "";
  }
};
const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const clamp = (s, n) => String(s ?? "").trim().slice(0, n);
const num = (v, def = 0) => {
  if (v === null || v === undefined || String(v).trim() === "") return def;
  const n = Number(String(v).replace(",", "."));
  return Number.isFinite(n) ? n : def;
};
const round2 = (n) => Math.round(n * 100) / 100;
const nowISO = () => new Date().toISOString();
const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const addDaysISO = (days, fromISO) => {
  const d = fromISO ? new Date(fromISO + "T12:00:00") : new Date();
  d.setDate(d.getDate() + Math.round(days));
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};
const daysUntil = (iso) => {
  if (!iso) return Infinity;
  const t = new Date(); t.setHours(0, 0, 0, 0);
  return Math.round((new Date(iso + "T00:00:00") - t) / 86400000);
};
const fmtDate = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
};
const fmtDateTime = (iso) => {
  const d = new Date(iso);
  return isNaN(d) ? "—" : d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
};
const brl = (v) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? "—" : Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
const fmtNum = (n) => Number(n || 0).toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const randomCode = (len = 20) => {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"; // sem 0/o/1/l/i
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
};
const clone = (o) => (o === undefined ? undefined : JSON.parse(JSON.stringify(o)));

function toast(msg, isError = false) {
  const el = $("#toast");
  el.textContent = msg;
  el.className = "toast" + (isError ? " error" : "");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.add("hidden"), isError ? 6000 : 3500);
}
function reportErr(err) {
  console.warn(err);
  const code = err?.code || "";
  const msg = code === "permission-denied"
    ? "Sem permissão para isso nesta despensa."
    : err?.message && err.message.length < 140 ? err.message : "Algo deu errado. Tente de novo.";
  toast(msg, true);
}

// ============================================================================
// REGRAS DE NEGÓCIO
// ============================================================================
const LOCAIS_PADRAO = [
  { nome: "Mercado", desconto: 0, beneficio: "" },
  { nome: "Swift", desconto: 0, beneficio: "" },
  { nome: "Amazon", desconto: 0, beneficio: "" },
  { nome: "Mercado Livre", desconto: 0, beneficio: "" },
  { nome: "Feira / Hortifrúti", desconto: 0, beneficio: "" }
];
const locaisDaCasa = () => (Array.isArray(state.pantry?.locais) && state.pantry.locais.length ? state.pantry.locais : LOCAIS_PADRAO);
const locaisDe = (it) => (Array.isArray(it.locais) && it.locais.length ? it.locais : [it.ondeComprar || "Mercado"]);

// Preço por medida: embalagem em g/kg/ml/L/unid -> compara sempre em R$/kg, R$/L ou R$/unid.
const MEDIDAS = ["g", "kg", "ml", "L", "unid"];
const BASE_DE = { g: "kg", kg: "kg", ml: "L", L: "L", unid: "unid" };
const FATOR = { g: 0.001, kg: 1, ml: 0.001, L: 1, unid: 1 };
const baseDe = (it) => BASE_DE[it.embMedida] || "unid";
function precoPorBase(preco, embQtd, embMedida) {
  const q = num(embQtd) * (FATOR[embMedida] ?? 1);
  return preco > 0 && q > 0 ? round2(preco / q) : null;
}
const fmtBase = (v, base) => (v === null || v === undefined ? "—" : `${brl(v)}/${base}`);
function registroPreco(it, preco, extra = {}) {
  const embQtd = num(extra.embQtd, num(it.embQtd, 1)) || 1;
  const embMedida = extra.embMedida || it.embMedida || "unid";
  return {
    itemId: it.id, nome: it.nome, preco: round2(preco), embQtd, embMedida,
    precoBase: precoPorBase(preco, embQtd, embMedida), base: BASE_DE[embMedida] || "unid",
    mercado: clamp(extra.mercado, 40), marca: clamp(extra.marca, 40), data: extra.data || todayISO(), origem: extra.origem || "manual", por: quem(), criadoEm: nowISO()
  };
}

function tipoAuto(item) {
  if (item.armazenamento === "geladeira") return "recorrente";
  return num(item.validadeDias) >= 60 ? "despensa" : "recorrente";
}
const tipoDe = (item) => (item.tipo === "despensa" || item.tipo === "recorrente" ? item.tipo : tipoAuto(item));

function semanasMeta(item) {
  if (item.metaModo === "semanas") return num(item.metaSemanas);
  return num(state.pantry?.metaPadraoSemanas, 12);
}
function metaDe(item) {
  if (item.metaModo === "fixa") return Math.ceil(num(item.metaFixa) - 1e-9);
  // sempre um número inteiro de unidades (pacote, lata, caixa…): nunca "meia" unidade
  return Math.ceil(num(item.consumoSemanal) * semanasMeta(item) - 1e-9);
}

function statusDe(item) {
  if (item.categoria === "Buff de Felicidade") {
    if (tipoDe(item) === "recorrente" ? item.estado === "acabou" : num(item.estoque) <= 0) return { code: "promo", label: "Opcional" };
    return { code: "ok", label: "Tem" };
  }
  if (tipoDe(item) === "recorrente") {
    if (item.estado === "acabou") return { code: "comprar", label: "Acabou" };
    if (item.naLista) return { code: "lista", label: "Na lista" };
    if (item.estado === "acabando") return { code: "promo", label: "Acabando" };
    return { code: "ok", label: "Tem" };
  }
  if (!item.conferido) return { code: "conferir", label: "Conferir estoque" };
  const e = num(item.estoque);
  const meta = metaDe(item);
  if (meta <= 0) {
    if (e <= 0) return { code: "comprar", label: "Precisa comprar" };
    return item.naLista ? { code: "lista", label: "Na lista" } : { code: "ok", label: "Tem" };
  }
  if (e <= meta / 3) return { code: "comprar", label: "Precisa comprar" };
  if (item.naLista) return { code: "lista", label: "Na lista" };
  if (e <= meta / 2) return { code: "promo", label: "Esperar promoção" };
  return { code: "ok", label: "Abastecido" };
}
const noCarrinho = (item) => ["comprar", "lista"].includes(statusDe(item).code);
function qtdSugerida(item) {
  if (tipoDe(item) === "recorrente") return 1;
  const falta = metaDe(item) - num(item.estoque);
  return Math.max(1, Math.ceil(falta));
}

function consumirLotes(lotes, qtd) {
  let resto = qtd;
  const ord = (lotes || []).map((l) => ({ ...l })).sort((a, b) => (a.validade || "9999").localeCompare(b.validade || "9999"));
  for (const l of ord) {
    if (resto <= 0) break;
    const tira = Math.min(num(l.qtd), resto);
    l.qtd = round2(num(l.qtd) - tira);
    resto = round2(resto - tira);
  }
  return ord.filter((l) => num(l.qtd) > 0);
}
const loteMaisProximo = (item) => (item.lotes || []).filter((l) => l.validade && num(l.qtd) > 0).sort((a, b) => a.validade.localeCompare(b.validade))[0] || null;

function ultimoPreco(itemId) {
  return state.historico.find((h) => h.itemId === itemId) || null; // histórico vem ordenado do mais novo
}

const quem = () => state.user?.displayName || "Alguém";
const carimbo = () => ({ atualizadoEm: nowISO(), atualizadoPor: quem() });

// Monta um item novo (do catálogo ou em branco) com o formato padrão do banco.
function novoItem(base = {}) {
  return {
    nome: clamp(base.nome || "Item", 80),
    categoria: base.categoria || "Outros",
    tipo: base.tipo || "auto",
    armazenamento: base.armazenamento || "ambiente",
    validadeDias: num(base.validadeDias, 30),
    unidade: clamp(base.unidade || "unid", 20),
    consumoSemanal: num(base.consumoSemanal, 0),
    metaModo: base.metaModo || "padrao",
    metaSemanas: base.metaSemanas ?? null,
    metaFixa: base.metaFixa ?? null,
    estoque: num(base.estoque, 0),
    conferido: !!base.conferido,
    lotes: base.lotes || [],
    estado: base.estado || "tem",
    naLista: !!base.naLista,
    marcaFixa: clamp(base.marcaFixa, 60),
    criterio: clamp(base.criterio, 300),
    locais: Array.isArray(base.locais) && base.locais.length ? base.locais : [base.ondeComprar || "Mercado"],
    embQtd: num(base.embQtd ?? (base.emb || EMB[base.catalogoId] || [])[0], 1) || 1,
    embMedida: base.embMedida || (base.emb || EMB[base.catalogoId] || [])[1] || "unid",
    precoAlvo: base.precoAlvo ?? null,
    dica: clamp(base.dica, 300),
    catalogoId: base.catalogoId || null,
    criadoEm: nowISO(),
    ...carimbo()
  };
}

// ============================================================================
// CAMADA DE DADOS — Firebase (nuvem) ou memória (demonstração)
// ============================================================================
let fb = null;
async function loadFirebase() {
  if (fb) return fb;
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
  const [appMod, a, fs] = await Promise.all([
    import(`${base}/firebase-app.js`),
    import(`${base}/firebase-auth.js`),
    import(`${base}/firebase-firestore.js`)
  ]);
  const app = appMod.initializeApp(firebaseConfig);
  fb = { app, auth: a.getAuth(app), db: fs.getFirestore(app), a, fs };
  return fb;
}

function createFirebaseStore(fbUser) {
  const { db, fs } = fb;
  const P = (pid) => fs.doc(db, "despensas", pid);
  const C = (pid, col) => fs.collection(db, "despensas", pid, col);
  const D = (pid, col, id) => fs.doc(db, "despensas", pid, col, id);
  const user = { uid: fbUser.uid, displayName: fbUser.displayName || (fbUser.email || "").split("@")[0] || "Membro" };
  return {
    mode: "cloud",
    user,
    watchMyPantries(cb) {
      const q = fs.query(fs.collection(db, "despensas"), fs.where("membros", "array-contains", user.uid));
      return fs.onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), reportErr);
    },
    async createPantry(doc) {
      const ref = fs.doc(fs.collection(db, "despensas"));
      await fs.setDoc(ref, doc);
      return ref.id;
    },
    watchPantry(pid, cb) {
      return fs.onSnapshot(P(pid), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), (e) => { reportErr(e); cb(null); });
    },
    updatePantry: (pid, patch) => fs.updateDoc(P(pid), patch),
    watchCol(pid, col, cb, opts = {}) {
      let q = C(pid, col);
      if (opts.orderBy) q = fs.query(q, fs.orderBy(opts.orderBy, opts.dir || "asc"), fs.limit(opts.limit || 500));
      return fs.onSnapshot(q, (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), reportErr);
    },
    watchDoc(pid, col, id, cb) {
      return fs.onSnapshot(D(pid, col, id), (s) => cb(s.exists() ? s.data() : null), () => cb(null));
    },
    async add(pid, col, obj) { return (await fs.addDoc(C(pid, col), obj)).id; },
    set: (pid, col, id, obj) => fs.setDoc(D(pid, col, id), obj),
    update: (pid, col, id, patch) => fs.updateDoc(D(pid, col, id), patch),
    remove: (pid, col, id) => fs.deleteDoc(D(pid, col, id)),
    transact(pid, col, id, fn) {
      const ref = D(pid, col, id);
      return fs.runTransaction(db, async (tx) => {
        const s = await tx.get(ref);
        if (!s.exists()) throw new Error("Esse registro não existe mais.");
        const next = fn(s.data());
        if (next === null) tx.delete(ref);
        else tx.set(ref, next);
      });
    },
    async createInvite(pid, acessoDias = 0) {
      const code = randomCode(20);
      await fs.setDoc(fs.doc(db, "convites", code), {
        despensaId: pid,
        criadoPor: user.uid,
        usado: false,
        expiraEm: fs.Timestamp.fromDate(new Date(Date.now() + 7 * 86400000)),
        // 0 = morador (acesso permanente); senão, o acesso termina nesse dia
        acessoAte: acessoDias > 0 ? fs.Timestamp.fromDate(new Date(Date.now() + acessoDias * 86400000)) : null
      });
      return code;
    },
    async joinWithInvite(code, nome) {
      const cRef = fs.doc(db, "convites", code);
      const snap = await fs.getDoc(cRef);
      if (!snap.exists()) throw new Error("Convite não encontrado.");
      const inv = snap.data();
      if (inv.usado) throw new Error("Esse convite já foi usado.");
      if (inv.expiraEm?.toDate && inv.expiraEm.toDate() < new Date()) throw new Error("Esse convite expirou. Peça um novo.");
      const b = fs.writeBatch(db);
      b.update(P(inv.despensaId), {
        membros: fs.arrayUnion(user.uid),
        [`membrosInfo.${user.uid}`]: { nome: clamp(nome, 40), acessoAte: inv.acessoAte || null },
        ultimoConvite: code
      });
      b.update(cRef, { usado: true, usadoPor: user.uid });
      await b.commit();
      return inv.despensaId;
    },
    logAtividade(pid, texto, extra = {}) {
      return fs.addDoc(C(pid, "atividades"), { ...extra, uid: user.uid, por: user.displayName, texto: clamp(texto, 160), em: nowISO() }).catch(() => {});
    },
    leavePantry: (pid) => fs.updateDoc(P(pid), { membros: fs.arrayRemove(user.uid), [`membrosInfo.${user.uid}`]: fs.deleteField() }),
    removeMember: (pid, uid) => fs.updateDoc(P(pid), { membros: fs.arrayRemove(uid), [`membrosInfo.${uid}`]: fs.deleteField() }),
    signOut: () => fb.a.signOut(fb.auth)
  };
}

function createMemoryStore() {
  const user = { uid: "demo-" + randomCode(8), displayName: "Você (demo)" };
  const pantries = {}; // id -> { doc, cols: { col: { id: obj } } }
  const invites = {};
  const listeners = new Set();
  const notify = () => queueMicrotask(() => listeners.forEach((f) => f()));
  const listen = (f) => { listeners.add(f); f(); return () => listeners.delete(f); };
  const colOf = (pid, col) => ((pantries[pid].cols[col] ||= {}));
  return {
    mode: "demo",
    user,
    watchMyPantries: (cb) => listen(() => cb(Object.entries(pantries).filter(([, p]) => p.doc.membros.includes(user.uid)).map(([id, p]) => ({ id, ...clone(p.doc) })))),
    async createPantry(doc) { const id = randomCode(20); pantries[id] = { doc: clone(doc), cols: {} }; notify(); return id; },
    watchPantry: (pid, cb) => listen(() => cb(pantries[pid] ? { id: pid, ...clone(pantries[pid].doc) } : null)),
    async updatePantry(pid, patch) { Object.assign(pantries[pid].doc, clone(patch)); notify(); },
    watchCol(pid, col, cb, opts = {}) {
      return listen(() => {
        if (!pantries[pid]) return cb([]);
        let arr = Object.entries(colOf(pid, col)).map(([id, o]) => ({ id, ...clone(o) }));
        if (opts.orderBy) {
          arr.sort((a, b) => String(a[opts.orderBy]).localeCompare(String(b[opts.orderBy])));
          if (opts.dir === "desc") arr.reverse();
          arr = arr.slice(0, opts.limit || 500);
        }
        cb(arr);
      });
    },
    watchDoc: (pid, col, id, cb) => listen(() => cb(pantries[pid] ? clone(colOf(pid, col)[id]) ?? null : null)),
    async add(pid, col, obj) { const id = randomCode(16); colOf(pid, col)[id] = clone(obj); notify(); return id; },
    async set(pid, col, id, obj) { colOf(pid, col)[id] = clone(obj); notify(); },
    async update(pid, col, id, patch) { Object.assign(colOf(pid, col)[id], clone(patch)); notify(); },
    async remove(pid, col, id) { delete colOf(pid, col)[id]; notify(); },
    async transact(pid, col, id, fn) {
      const cur = colOf(pid, col)[id];
      if (!cur) throw new Error("Esse registro não existe mais.");
      const next = fn(clone(cur));
      if (next === null) delete colOf(pid, col)[id]; else colOf(pid, col)[id] = clone(next);
      notify();
    },
    async createInvite(pid) { const code = randomCode(20); invites[code] = { despensaId: pid, usado: false }; return code; },
    logAtividade(pid, texto, extra = {}) { return this.add(pid, "atividades", { ...extra, uid: user.uid, por: user.displayName, texto: clamp(texto, 160), em: nowISO() }); },
    async joinWithInvite(code) {
      const inv = invites[code];
      if (!inv) throw new Error("No modo demonstração os convites só funcionam dentro desta aba.");
      throw new Error("Você já é membro desta despensa (demonstração).");
    },
    async leavePantry() { throw new Error("No modo demonstração não dá para sair."); },
    async removeMember(pid, uid) { pantries[pid].doc.membros = pantries[pid].doc.membros.filter((m) => m !== uid); notify(); },
    async signOut() {}
  };
}

// ============================================================================
// ESTADO
// ============================================================================
const state = {
  store: null,
  user: null,
  authMode: "login",
  pantries: [],
  pantryId: null,
  pantry: null,
  itens: [],
  prontos: [],
  receitas: [],
  rotulos: [],
  historico: [],
  dashboard: null,
  tab: "estoque",
  filtroTipo: "todos",
  filtroCats: [],
  ordem: "alfa",
  catOpen: false,
  busca: "",
  unsub: [],
  unsubPantries: null
};

function show(screen) {
  for (const id of ["authScreen", "pantryScreen", "appShell"]) $("#" + id).classList.toggle("hidden", id !== screen);
}

// ============================================================================
// AUTENTICAÇÃO
// ============================================================================
async function boot() {
  const params = new URLSearchParams(location.search);
  const convite = params.get("convite");
  if (convite && /^[a-z0-9]{16,40}$/.test(convite)) {
    try { sessionStorage.setItem("convitePendente", convite); } catch {}
    history.replaceState(null, "", location.pathname);
  }
  try {
    await loadFirebase();
    $("#connPill").textContent = "Pronto";
    fb.a.onAuthStateChanged(fb.auth, (u) => {
      if (u && !state.store) startSession(createFirebaseStore(u));
    });
  } catch (e) {
    console.warn("Firebase indisponível", e);
    $("#connPill").textContent = "Sem conexão";
  }
}

function authMsg(text) {
  const el = $("#authMsg");
  el.textContent = text;
  el.classList.toggle("hidden", !text);
}
function authErrorText(err) {
  const c = err?.code || "";
  if (c.includes("invalid-credential") || c.includes("wrong-password") || c.includes("user-not-found")) return "E-mail ou senha incorretos.";
  if (c.includes("email-already-in-use")) return "Esse e-mail já tem conta. Use Entrar.";
  if (c.includes("weak-password")) return "Senha fraca: use pelo menos 8 caracteres.";
  if (c.includes("unauthorized-domain")) return "Este endereço ainda não está autorizado no Firebase (Authentication › Settings › Authorized domains).";
  if (c.includes("operation-not-allowed")) return "Esse tipo de login não está ativado no Firebase.";
  if (c.includes("popup-closed")) return "";
  if (c.includes("too-many-requests")) return "Muitas tentativas. Espere alguns minutos.";
  return "Não foi possível entrar agora.";
}

async function loginGoogle() {
  authMsg("");
  if (!fb) return authMsg("Login indisponível agora (sem conexão com o Firebase).");
  try {
    await fb.a.signInWithPopup(fb.auth, new fb.a.GoogleAuthProvider());
  } catch (e) {
    authMsg(authErrorText(e));
  }
}

async function loginEmail(ev) {
  ev.preventDefault();
  authMsg("");
  if (!fb) return authMsg("Login indisponível agora (sem conexão com o Firebase).");
  const email = $("#authEmail").value.trim();
  const senha = $("#authPassword").value;
  try {
    if (state.authMode === "register") {
      const nome = clamp($("#authName").value, 40);
      if (!nome) return authMsg("Diga seu nome para a casa saber quem mexeu.");
      const cred = await fb.a.createUserWithEmailAndPassword(fb.auth, email, senha);
      await fb.a.updateProfile(cred.user, { displayName: nome });
      if (state.store) state.store.user.displayName = nome;
      if (state.user) state.user.displayName = nome;
      $("#helloName").textContent = nome;
    } else {
      await fb.a.signInWithEmailAndPassword(fb.auth, email, senha);
    }
  } catch (e) {
    authMsg(authErrorText(e));
  }
}

function setAuthMode(mode) {
  state.authMode = mode;
  $$("[data-act=auth-mode]").forEach((b) => b.classList.toggle("active", b.dataset.mode === mode));
  $("#authSubmit").textContent = mode === "register" ? "Criar conta" : "Entrar";
  $("#authName").classList.toggle("hidden", mode !== "register");
  $("#authPassword").setAttribute("autocomplete", mode === "register" ? "new-password" : "current-password");
}

function startSession(store) {
  state.store = store;
  state.user = store.user;
  $("#helloName").textContent = state.user.displayName;
  show("pantryScreen");
  state.unsubPantries?.();
  state.unsubPantries = store.watchMyPantries((list) => {
    state.pantries = list;
    renderPantryList();
  });
  let pend = null;
  try { pend = sessionStorage.getItem("convitePendente"); } catch {}
  if (pend) $("#joinCode").value = pend;
  let last = null;
  try { last = localStorage.getItem("despensa_ultima"); } catch {}
  if (last && store.mode === "cloud" && !pend) setTimeout(() => { if (state.pantries.some((p) => p.id === last)) openPantry(last); }, 600);
}

async function logout() {
  try { await state.store?.signOut(); } catch {}
  try {
    localStorage.removeItem("despensa_ultima");
    sessionStorage.clear();
  } catch {}
  location.reload(); // descarta tudo que está em memória
}

// ============================================================================
// DESPENSAS
// ============================================================================
function renderPantryList() {
  const el = $("#pantryList");
  if (!state.pantries.length) {
    el.innerHTML = `<p class="muted small">Você ainda não participa de nenhuma despensa. Crie uma ou entre com um convite.</p>`;
    return;
  }
  el.innerHTML = state.pantries.map((p) => `
    <div class="pantry-row">
      <div>
        <div class="strong">${esc(p.nome)}</div>
        <div class="muted small">${esc([p.perfil?.bairro, p.perfil?.cidade_uf].filter(Boolean).join(" • "))} · ${(p.membros || []).length} membro(s)</div>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-act="open-pantry" data-id="${esc(p.id)}">Abrir</button>
    </div>`).join("");
}

async function createPantry(ev) {
  ev.preventDefault();
  const nome = clamp($("#cNome").value, 40);
  if (!nome) return;
  const doc = {
    nome,
    dono: state.user.uid,
    membros: [state.user.uid],
    membrosInfo: { [state.user.uid]: { nome: clamp(state.user.displayName, 40) } },
    perfil: { bairro: clamp($("#cBairro").value, 40), cidade_uf: clamp($("#cCidade").value, 40), cep: clamp($("#cCep").value, 9) },
    metaPadraoSemanas: 12,
    locais: LOCAIS_PADRAO,
    agente: null,
    criadoEm: nowISO()
  };
  try {
    const id = await state.store.createPantry(doc);
    // regras de rótulo genéricas (sem afirmar nada sobre marcas específicas)
    await state.store.add(id, "guia_rotulos", { nome: "Requeijão 'especialidade láctea' ou 'mistura'", tier: "evitar", nota: "Costuma levar amido e gordura vegetal.", origem: "padrão", ...carimbo() });
    await state.store.add(id, "guia_rotulos", { nome: "Molho de tomate com amido modificado ou espessante", tier: "evitar", nota: "Prefira só tomate, sal e açúcar.", origem: "padrão", ...carimbo() });
    $("#createForm").reset();
    await openPantry(id);
    openCatalogModal(true);
  } catch (e) {
    reportErr(e);
  }
}

async function joinPantry(ev) {
  ev.preventDefault();
  const code = norm($("#joinCode").value).replace(/[^a-z0-9]/g, "");
  if (code.length < 16) return toast("Código de convite inválido.", true);
  try {
    const id = await state.store.joinWithInvite(code, state.user.displayName);
    try { sessionStorage.removeItem("convitePendente"); } catch {}
    $("#joinCode").value = "";
    toast("Pronto! Você entrou na despensa.");
    await openPantry(id);
  } catch (e) {
    reportErr(e);
  }
}

async function openPantry(pid) {
  closePantry();
  state.pantryId = pid;
  try { localStorage.setItem("despensa_ultima", pid); } catch {}
  const s = state.store;
  state.unsub.push(
    s.watchPantry(pid, (p) => {
      const ate = p?.membrosInfo?.[state.user.uid]?.acessoAte;
      const venceu = ate && (ate.toDate ? ate.toDate() : new Date(ate)) < new Date();
      if (!p || !(p.membros || []).includes(state.user.uid) || venceu) {
        if (state.pantryId === pid) { toast("Você não tem mais acesso a essa despensa.", true); goPantries(); }
        return;
      }
      state.pantry = p;
      renderHeader();
      renderTab();
    }),
    s.watchCol(pid, "itens", (a) => { state.itens = a.sort((x, y) => x.nome.localeCompare(y.nome)); renderHeader(); renderTab(); }),
    s.watchCol(pid, "prontos", (a) => { state.prontos = a; renderHeader(); renderTab(); }),
    s.watchCol(pid, "receitas", (a) => { state.receitas = a.sort((x, y) => x.nome.localeCompare(y.nome)); renderTab(); }),
    s.watchCol(pid, "guia_rotulos", (a) => { state.rotulos = a; renderTab(); }),
    s.watchCol(pid, "atividades", (a) => { state.atividades = a; mostrarNovidades(pid, a); renderTab(); }, { orderBy: "em", dir: "desc", limit: 2000 }),
    s.watchCol(pid, "historico_precos", (a) => { state.historico = a; renderTab(); }, { orderBy: "data", dir: "desc", limit: 300 }),
    s.watchDoc(pid, "dashboard_diario", "hoje", (d) => {
      state.dashboard = d;
      const chave = "despensa_visto_" + pid;
      let visto = null;
      try { visto = localStorage.getItem(chave); } catch {}
      if (d?.atualizadoEm && d.atualizadoEm !== visto) {
        if (visto !== null) toast("Preços atualizados — veja a aba Compras.");
        try { localStorage.setItem(chave, d.atualizadoEm); } catch {}
      }
      renderTab();
    })
  );
  show("appShell");
  setTab(state.tab);
}

// Pop-up "enquanto você esteve fora": o que os outros membros fizeram desde a sua última visita.
function mostrarNovidades(pid, atividades) {
  if (state._novidadesVistas === pid) return; // só na entrada
  state._novidadesVistas = pid;
  const chave = `despensa_visita_${pid}_${state.user.uid}`;
  let ultima = null;
  try { ultima = localStorage.getItem(chave); localStorage.setItem(chave, nowISO()); } catch {}
  if (!ultima) return;
  const novas = atividades.filter((a) => a.em > ultima && a.uid !== state.user.uid).slice(0, 40);
  if (!novas.length) return;
  const porPessoa = {};
  for (const a of novas) (porPessoa[a.por || "Alguém"] ||= []).push(a);
  openModal(`${modalHead("Enquanto você esteve fora")}
    <div class="stack">${Object.entries(porPessoa).map(([quemFez, arr]) => `<div class="card"><h3>${esc(quemFez)}</h3>
      ${arr.map((a) => `<div class="list-row"><span>${esc(a.texto)}</span><span class="muted tiny">${esc(fmtDateTime(a.em))}</span></div>`).join("")}</div>`).join("")}
      <div class="modal-foot"><span></span><button type="button" class="btn btn-primary" data-act="modal-close">Entendi</button></div></div>`);
}
const registrar = (texto, extra = {}) => { try { S().logAtividade?.(P(), texto, extra); } catch {} };

function closePantry() {
  state._novidadesVistas = null;
  state.unsub.forEach((u) => { try { u(); } catch {} });
  state.unsub = [];
  Object.assign(state, { pantryId: null, pantry: null, itens: [], prontos: [], receitas: [], rotulos: [], historico: [], atividades: [], dashboard: null });
}
function goPantries() {
  closePantry();
  closeModal();
  show("pantryScreen");
}

// ============================================================================
// CABEÇALHO E ABAS
// ============================================================================
function renderHeader() {
  if (!state.pantry) return;
  const p = state.pantry;
  $("#pantryTitle").textContent = p.nome;
  const meta = num(p.metaPadraoSemanas, 12);
  $("#pantrySub").textContent = [p.perfil?.bairro, p.perfil?.cidade_uf].filter(Boolean).join(" • ") +
    ` · Reserva padrão: ${meta ? meta + " semanas" : "sem reserva"}` + (state.store.mode === "demo" ? " · DEMONSTRAÇÃO (nada é salvo)" : "");
  $("#cartBadge").textContent = state.itens.filter(noCarrinho).length;

  const alertas = [];
  for (const it of state.itens) {
    const l = loteMaisProximo(it);
    if (l && daysUntil(l.validade) <= 7) alertas.push(`${it.nome} (${fmtDate(l.validade)})`);
  }
  for (const pr of state.prontos) {
    if (num(pr.porcoes) > 0 && daysUntil(pr.validadeAte) <= 7) alertas.push(`${pr.nome} — marmita (${fmtDate(pr.validadeAte)})`);
  }
  const b = $("#fifoBanner");
  b.classList.toggle("hidden", !alertas.length);
  b.innerHTML = alertas.length ? `<strong>Usar primeiro (vence em até 7 dias):</strong> ${esc(alertas.join(" • "))}` : "";
}

function setTab(tab) {
  state.tab = tab;
  $$(".tab").forEach((t) => t.classList.toggle("active", t.dataset.tab === tab));
  renderTab();
}

function renderTab() {
  if (!state.pantry) return;
  // não redesenha enquanto alguém digita num campo da aba (evita perder o foco)
  const ae = document.activeElement;
  if (ae && $("#tabContent").contains(ae) && ["INPUT", "SELECT", "TEXTAREA"].includes(ae.tagName)) {
    state._pendingRender = true;
    return;
  }
  state._pendingRender = false;
  const fn = { estoque: renderEstoque, compras: renderCompras, prontos: renderProntos, receitas: renderReceitas, historico: renderHistorico, painel: renderPainel, guia: renderGuia }[state.tab];
  $("#tabContent").innerHTML = fn ? fn() : "";
}
document.addEventListener("focusout", () => setTimeout(() => { if (state._pendingRender) renderTab(); }, 0));

const pillHtml = (st) => `<span class="pill pill-${esc(st.code)}">${esc(st.label)}</span>`;

// ---------------------------------------------------------------- ESTOQUE
// ---------------------------------------------------------------- MOTIVAÇÃO (usar a despensa, fugir do delivery)
const sorteia = (arr, semente) => arr[Math.abs(semente) % arr.length];
function mensagemDoDia() {
  const agora = new Date(), dia = agora.getDay(), hora = agora.getHours();
  const fimDeSemana = dia === 6 || dia === 0 || (dia === 5 && hora >= 16);
  const semente = Number(todayISO().replace(/-/g, "")) + hora;
  const pronto = state.prontos.filter((p) => num(p.porcoes) > 0).sort((a, b) => String(a.validadeAte).localeCompare(String(b.validadeAte)))[0];
  const receita = state.receitas.find((r) => !analisaReceita(r).length);
  const vencendo = state.itens.map((i) => ({ i, l: loteMaisProximo(i) })).filter((x) => x.l && daysUntil(x.l.validade) >= 0 && daysUntil(x.l.validade) <= 10)
    .sort((a, b) => a.l.validade.localeCompare(b.l.validade))[0];
  const opcoes = [];
  if (pronto) opcoes.push(fimDeSemana
    ? `Bateu a vontade de pedir comida? Tem ${fmtNum(pronto.porcoes)} porção(ões) de ${pronto.nome} no freezer: em 10 minutos o jantar está pronto 🍱`
    : `${pronto.nome} te esperando no freezer (${fmtNum(pronto.porcoes)} porção(ões)). Almoço resolvido! 🍱`);
  if (receita) opcoes.push(`Vocês têm tudo para fazer ${receita.nome} hoje. Que tal? 👩‍🍳`);
  if (vencendo) opcoes.push(`${vencendo.i.nome} vence em ${fmtDate(vencendo.l.validade)}. Bora usar primeiro? ⏳`);
  const gerais = fimDeSemana
    ? ["Fim de semana é ótimo para cozinhar juntos e encher o freezer para a semana 💚", "O delivery de hoje pode virar a reserva de amanhã. Que tal cozinhar com o que já tem? 🏠",
       "Pipoca com tempero da despensa + filme em casa = sábado perfeito 🍿", "Uma panela de escondidinho hoje rende marmitas para a semana inteira 🥘"]
    : ["Despensa cuidada é dinheiro que fica em casa 💚", "Cozinhar em casa hoje é um presente para o seu eu de amanhã ✨", "Que tal separar as marmitas da semana? Seu eu cansado do plantão agradece 🙌"];
  return sorteia([...opcoes, ...opcoes, ...gerais], semente); // as sugestões da casa aparecem com mais frequência
}
function bannerMotivacao() {
  const mes = todayISO().slice(0, 7);
  const casa = (state.atividades || []).filter((a) => a.tipo === "casa" && String(a.em).slice(0, 7) === mes);
  const economia = casa.reduce((s, a) => s + num(a.economia), 0);
  return `<div class="card card-soft row-between" style="margin-bottom:14px">
    <div style="flex:1;min-width:220px"><div class="strong">${esc(mensagemDoDia())}</div>
      <div class="muted tiny">${casa.length ? `${casa.length} refeição(ões) em casa este mês · ~${esc(brl(economia))} que não foram para o delivery` : "Cada refeição em casa conta: toque no botão quando comerem em casa."}</div></div>
    <button type="button" class="btn btn-primary btn-sm" data-act="comemos-em-casa">Hoje comemos em casa 🏠</button>
  </div>`;
}
async function comemosEmCasa() {
  const valor = num(state.pantry?.deliveryMedio, 60);
  await S().logAtividade(P(), `Comeu em casa em vez de pedir delivery`, { tipo: "casa", economia: valor });
  toast(sorteia(["Isso! 💚", "Mandou bem! 🏠", "Mais uma para a conta da casa ✨", "O bolso agradece 💸"], Date.now()) + ` ~${brl(valor)} economizados.`);
}

function renderEstoque() {
  const q = norm(state.busca);
  const lista = state.itens.filter((it) => {
    if (state.filtroTipo !== "todos" && tipoDe(it) !== state.filtroTipo) return false;
    if (state.filtroCats.length && !state.filtroCats.includes(it.categoria)) return false;
    if (q && !norm(`${it.nome} ${it.marcaFixa}`).includes(q)) return false;
    return true;
  });
  const recorrentes = lista.filter((i) => tipoDe(i) === "recorrente");
  const despensa = lista.filter((i) => tipoDe(i) === "despensa");

  const filtros = `
    <div class="filters">
      ${["todos", "despensa", "recorrente"].map((t) => `<button type="button" class="chip ${state.filtroTipo === t ? "active" : ""}" data-act="filtro-tipo" data-v="${t}">${{ todos: "Todos", despensa: "Despensa", recorrente: "Recorrentes" }[t]}</button>`).join("")}
      ${dropdownCategorias()}
      <div class="seg"><button type="button" class="seg-btn ${state.ordem === "alfa" ? "active" : ""}" data-act="ordem" data-v="alfa">A–Z</button><button type="button" class="seg-btn ${state.ordem === "categoria" ? "active" : ""}" data-act="ordem" data-v="categoria">Categoria</button></div>
      <input type="search" data-input="busca" placeholder="Buscar item ou marca…" value="${esc(state.busca)}" />
    </div>`;

  if (!state.itens.length) {
    return `<div class="card empty stack">
      <p>Sua despensa ainda está vazia.</p>
      <div class="row" style="justify-content:center"><button type="button" class="btn btn-primary" data-act="catalog">Escolher itens do catálogo</button>
      <button type="button" class="btn btn-outline" data-act="item-new-blank">Criar item à mão</button></div></div>`;
  }

  const recCard = (it) => {
    const st = statusDe(it);
    const qtdLotes = (it.lotes || []).reduce((s, l) => s + num(l.qtd), 0);
    const lote = loteMaisProximo(it);
    const dl = lote ? daysUntil(lote.validade) : Infinity;
    return `<div class="card item-card">
      <div class="top"><div><div class="item-name">${esc(it.nome)}</div><div class="muted tiny">${esc(it.categoria)} · ${esc(it.armazenamento)}</div></div>${pillHtml(st)}</div>
      ${qtdLotes > 0 ? `<div class="row-between small"><span><span class="strong">${fmtNum(qtdLotes)}</span> ${esc(it.unidade)}${lote?.marca ? " · " + esc(lote.marca) : ""}</span>
        <span class="${dl <= 7 ? "danger-text" : "muted"}">${lote ? "Vence: " + esc(fmtDate(lote.validade)) : ""}</span>
        <button type="button" class="btn btn-outline btn-sm" data-act="ajustar" data-id="${esc(it.id)}" data-v="-1">Usei 1</button></div>` : ""}
      <div class="state-btns">
        ${["tem", "acabando", "acabou"].map((s) => `<button type="button" class="state-btn ${it.estado === s ? "on-" + s : ""}" data-act="estado" data-id="${esc(it.id)}" data-v="${s}">${{ tem: "Tem", acabando: "Acabando", acabou: "Acabou" }[s]}</button>`).join("")}
      </div>
      <div class="row-between"><span class="muted tiny">${it.atualizadoPor ? "por " + esc(it.atualizadoPor) + " · " + esc(fmtDateTime(it.atualizadoEm)) : ""}</span><button type="button" class="link small" data-act="item-edit" data-id="${esc(it.id)}">Editar</button></div>
    </div>`;
  };

  const despCard = (it) => {
    const st = statusDe(it);
    const meta = metaDe(it);
    const pct = meta > 0 ? Math.min(100, Math.round((num(it.estoque) / meta) * 100)) : 100;
    const lote = loteMaisProximo(it);
    const dl = lote ? daysUntil(lote.validade) : Infinity;
    return `<div class="card item-card">
      <div class="top"><div><div class="item-name">${esc(it.nome)}</div><div class="muted tiny">${esc(it.categoria)}${it.marcaFixa ? " · marca: " + esc(it.marcaFixa) : ""}</div></div>${pillHtml(st)}</div>
      <div class="row-between">
        <div class="row">
          <button type="button" class="icon-btn" data-act="ajustar" data-id="${esc(it.id)}" data-v="-1" aria-label="Usei 1">−</button>
          <div><span class="qty">${fmtNum(it.estoque)}</span> <span class="muted small">/ ${fmtNum(meta)} ${esc(it.unidade)}</span></div>
          <button type="button" class="icon-btn" data-act="ajustar" data-id="${esc(it.id)}" data-v="1" aria-label="Comprei 1">+</button>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-act="acabou" data-id="${esc(it.id)}">Acabou</button>
      </div>
      <div class="meter"><div style="width:${pct}%"></div></div>
      <div class="row-between small">
        <span class="${dl <= 7 ? "danger-text" : "muted"}">${lote ? "Vence primeiro: " + esc(fmtDate(lote.validade)) : "Sem validade registrada"}</span>
        <button type="button" class="link small" data-act="item-edit" data-id="${esc(it.id)}">Editar</button>
      </div>
    </div>`;
  };

  return bannerMotivacao() + filtros + `
    ${recorrentes.length ? `<div class="section-title"><h2>Recorrentes</h2><span class="muted small">Geladeira e itens que duram pouco</span></div>${agrupar(recorrentes, recCard)}` : ""}
    ${despensa.length ? `<div class="section-title"><h2>Despensa</h2><span class="muted small">Estoque com meta e validade (FIFO)</span></div>${agrupar(despensa, despCard)}` : ""}
    ${!lista.length ? `<div class="card empty">Nenhum item com esses filtros.</div>` : ""}
    <div class="row" style="margin-top:18px"><button type="button" class="btn btn-outline" data-act="catalog">+ Do catálogo</button></div>`;
}

const categoriasDaCasa = () => (Array.isArray(state.pantry?.categorias) && state.pantry.categorias.length ? state.pantry.categorias : CATEGORIAS);
function agrupar(arr, cardFn) {
  if (state.ordem !== "categoria") return `<div class="cards">${arr.map(cardFn).join("")}</div>`;
  const cats = [...new Set([...categoriasDaCasa(), ...arr.map((i) => i.categoria)])].filter((c) => arr.some((i) => i.categoria === c));
  return cats.map((c) => `<div class="cat-head">${esc(c)}</div><div class="cards">${arr.filter((i) => i.categoria === c).map(cardFn).join("")}</div>`).join("");
}
function dropdownCategorias() {
  const n = state.filtroCats.length;
  const conta = (c) => state.itens.filter((i) => i.categoria === c).length;
  const cats = [...new Set([...categoriasDaCasa(), ...state.itens.map((i) => i.categoria)])];
  return `<div class="dd">
    <button type="button" class="chip ${n ? "active" : ""}" data-act="cat-toggle" aria-expanded="${state.catOpen}">${n ? `Categorias (${n})` : "Todas as categorias"} ▾</button>
    ${state.catOpen ? `<div class="dd-panel">
      <input type="search" data-input="cat-busca" placeholder="Buscar categoria…" autocomplete="off" />
      <div class="dd-list">${cats.map((c) => `<label class="check dd-opt" data-nome="${esc(norm(c))}"><input type="checkbox" data-change="cat" value="${esc(c)}" ${state.filtroCats.includes(c) ? "checked" : ""} /> <span>${esc(c)} <span class="muted tiny">${conta(c)}</span></span></label>`).join("")}</div>
      <div class="row-between"><button type="button" class="link small" data-act="cat-clear">Limpar</button><button type="button" class="btn btn-primary btn-sm" data-act="cat-toggle">Pronto</button></div>
    </div>` : ""}
  </div>`;
}

// ---------------------------------------------------------------- COMPRAS
function renderCompras() {
  const carrinho = state.itens.filter(noCarrinho);
  const promo = state.itens.filter((i) => statusDe(i).code === "promo");
  const grupos = {};
  for (const it of carrinho) (grupos[locaisDe(it)[0]] ||= []).push(it);

  const linhaItem = (it, comQtd = true) => {
    const up = ultimoPreco(it.id);
    return `<div class="list-row">
      <div><div class="strong">${esc(it.nome)} ${pillHtml(statusDe(it))}</div>
        <div class="muted tiny">${it.marcaFixa ? "Marca: " + esc(it.marcaFixa) + " · " : ""}${it.criterio ? esc(it.criterio) + " · " : ""}${up ? "Último: " + esc(brl(up.preco)) + (up.precoBase ? " (" + esc(fmtBase(up.precoBase, up.base)) + ")" : "") + " em " + esc(up.mercado || "?") + " (" + esc(fmtDate(up.data)) + ")" : "Sem preço registrado"}${it.precoAlvo ? " · Alvo: " + esc(fmtBase(it.precoAlvo, baseDe(it))) : ""}${up?.precoBase && it.precoAlvo && up.precoBase <= it.precoAlvo ? ' <span class="pill pill-ok">abaixo do alvo</span>' : ""}
        <br>Comprar em: ${esc(locaisDe(it).join(", "))}</div></div>
      ${comQtd ? `<div class="row"><input type="number" min="0" step="0.5" value="${qtdSugerida(it)}" data-qtd-for="${esc(it.id)}" aria-label="Quantidade" /><span class="muted small">${esc(it.unidade)}</span>
        <button type="button" class="btn btn-primary btn-sm" data-act="comprei" data-id="${esc(it.id)}">Comprei</button></div>`
      : `<button type="button" class="btn btn-outline btn-sm" data-act="lista-add" data-id="${esc(it.id)}">Pôr na lista</button>`}
    </div>`;
  };

  const d = state.dashboard;
  let agente = `<div class="card card-soft"><h3>Sugestão do dia</h3><p class="muted small">O agente de preços ainda não gravou nada para esta despensa. Quando ele rodar, o pedido sugerido e as promoções aparecem aqui.</p></div>`;
  if (d) {
    const ped = d.pedidoSugerido || {};
    const itensPed = Array.isArray(ped.itens) ? ped.itens.slice(0, 60) : [];
    const ofertas = Array.isArray(d.ofertas) ? d.ofertas.slice(0, 30) : [];
    const avisos = Array.isArray(d.avisos) ? d.avisos.slice(0, 10) : [];
    const link = (u, txt = "Abrir ↗") => { const s = safeUrl(u); return s ? `<a href="${esc(s)}" target="_blank" rel="noopener noreferrer nofollow" class="small">${esc(txt)}</a>` : ""; };
    agente = `<div class="card card-soft stack-sm">
      <div class="row-between"><h3>Sugestão do dia</h3><span class="muted tiny">Atualizado ${esc(fmtDateTime(d.atualizadoEm))}</span></div>
      ${ped.mercado ? `<div><span class="strong">Pedido principal: ${esc(ped.mercado)}</span> <span class="muted small">· ${esc(brl(ped.totalEstimado))}${ped.frete !== undefined ? " (frete " + esc(brl(ped.frete)) + ")" : ""}</span>
        ${ped.observacao ? `<div class="muted small">${esc(clamp(ped.observacao, 300))}</div>` : ""}</div>` : ""}
      ${itensPed.map((x) => `<div class="list-row"><div><div>${esc(clamp(x.nome, 100))}</div><div class="muted tiny">${esc(clamp(x.marca, 60))} · ${esc(clamp(x.mercado, 40))} · ${esc(brl(x.preco))}${x.unidadePreco ? " " + esc(clamp(x.unidadePreco, 20)) : ""}</div></div>${link(x.link)}</div>`).join("")}
      ${ofertas.length ? `<div class="strong small" style="margin-top:8px">Promoções que valem a pena</div>` + ofertas.map((o) => `<div class="list-row"><div><div>${esc(clamp(o.nome, 100))} — <span class="strong">${esc(brl(o.preco))}</span> <span class="muted small">(alvo ${esc(brl(o.precoAlvo))})</span></div><div class="muted tiny">${esc(clamp(o.mercado, 40))}${o.motivo ? " · " + esc(clamp(o.motivo, 160)) : ""}</div></div>${link(o.link)}</div>`).join("") : ""}
      ${avisos.map((a) => `<div class="note">${esc(clamp(a, 200))}</div>`).join("")}
    </div>`;
  }

  return `
    ${agente}
    <div class="section-title"><h2>Para comprar</h2><span class="muted small">${carrinho.length} item(ns)</span></div>
    ${carrinho.length ? Object.entries(grupos).map(([onde, arr]) => `<div class="card" style="margin-bottom:12px"><h3>${esc(onde)}</h3>${arr.map((i) => linhaItem(i)).join("")}</div>`).join("") : `<div class="card empty">Nada urgente. 🎉</div>`}
    <div class="section-title"><h2>Se aparecer promoção</h2><span class="muted small">Entre 1/3 e 1/2 da meta, ou acabando</span></div>
    <div class="card">${promo.length ? promo.map((i) => linhaItem(i, false)).join("") : `<p class="muted small">Nenhum item nessa faixa.</p>`}</div>
    <div class="row wrap-row" style="margin-top:18px">
      <button type="button" class="btn btn-outline" data-act="nota">Lançar nota de compra</button>
      <button type="button" class="btn btn-outline" data-act="preco-novo">Registrar preço visto</button>
    </div>`;
}

// ---------------------------------------------------------------- PRONTOS
function renderProntos() {
  const lista = [...state.prontos].sort((a, b) => (num(b.porcoes) > 0) - (num(a.porcoes) > 0) || String(a.validadeAte).localeCompare(String(b.validadeAte)));
  const cards = lista.map((p) => {
    const dl = daysUntil(p.validadeAte);
    return `<div class="card item-card">
      <div class="top"><div><div class="item-name">${esc(p.nome)}</div><div class="muted tiny">${esc(p.armazenamento || "freezer")}${p.pesoPorcao ? " · " + esc(p.pesoPorcao) + " por porção" : ""}</div></div>
        <span class="pill ${num(p.porcoes) <= 0 ? "pill-comprar" : dl <= 7 ? "pill-promo" : "pill-ok"}">${num(p.porcoes) <= 0 ? "Acabou" : fmtNum(p.porcoes) + " porç."}</span></div>
      <div class="row-between">
        <div class="row">
          <button type="button" class="icon-btn" data-act="pronto-ajustar" data-id="${esc(p.id)}" data-v="-1" aria-label="Usei 1">−</button>
          <span class="qty">${fmtNum(p.porcoes)}</span>
          <button type="button" class="icon-btn" data-act="pronto-ajustar" data-id="${esc(p.id)}" data-v="1" aria-label="Mais 1">+</button>
        </div>
        <button type="button" class="btn btn-outline btn-sm" data-act="pronto-ajustar" data-id="${esc(p.id)}" data-v="-1">Usei 1</button>
      </div>
      <div class="row-between small"><span class="${dl <= 7 ? "danger-text" : "muted"}">Feito ${esc(fmtDate(p.preparadoEm))} · até ${esc(fmtDate(p.validadeAte))}</span>
      <button type="button" class="link small" data-act="pronto-edit" data-id="${esc(p.id)}">Editar</button></div>
    </div>`;
  }).join("");
  const total = state.prontos.reduce((s, p) => s + Math.max(0, num(p.porcoes)), 0);
  return `<div class="section-title"><h2>Marmitas e prontos</h2><button type="button" class="btn btn-primary" data-act="pronto-new">+ Novo preparo</button></div>
    <p class="muted small">${fmtNum(total)} porções no total. Os que vencem primeiro aparecem antes.</p>
    ${lista.length ? `<div class="cards">${cards}</div>` : `<div class="card empty">Nenhum preparo registrado. Ex.: "Carne moída pronta, cubos de 100 g, 9 porções".</div>`}`;
}

// ---------------------------------------------------------------- RECEITAS
function analisaReceita(r) {
  const faltam = [];
  for (const ing of r.ingredientes || []) {
    const it = state.itens.find((i) => i.id === ing.itemId);
    if (!it) { faltam.push({ nome: ing.nome || "ingrediente removido", itemId: null }); continue; }
    const ok = tipoDe(it) === "recorrente" ? it.estado !== "acabou" : num(it.estoque) >= num(ing.qtd, 0);
    if (!ok) faltam.push({ nome: it.nome, itemId: it.id });
  }
  return faltam;
}
function renderReceitas() {
  const analisadas = state.receitas.map((r) => ({ r, faltam: analisaReceita(r) }));
  analisadas.sort((a, b) => a.faltam.length - b.faltam.length);
  const cards = analisadas.map(({ r, faltam }) => `<div class="card item-card">
    <div class="top"><div><div class="item-name">${esc(r.nome)}</div><div class="muted tiny">Rende ${fmtNum(r.rendimento)} porç. · ${(r.ingredientes || []).length} ingredientes</div></div>
      ${faltam.length ? `<span class="pill pill-promo">Falta ${faltam.length}</span>` : `<span class="pill pill-ok">Dá pra fazer</span>`}</div>
    ${faltam.length ? `<div class="small muted">Falta: ${esc(faltam.map((f) => f.nome).join(", "))}</div>` : ""}
    <div class="row wrap-row">
      <button type="button" class="btn btn-primary btn-sm" data-act="receita-fiz" data-id="${esc(r.id)}">Fiz</button>
      ${faltam.some((f) => f.itemId) ? `<button type="button" class="btn btn-outline btn-sm" data-act="receita-faltantes" data-id="${esc(r.id)}">Faltantes p/ lista</button>` : ""}
      <button type="button" class="link small" data-act="receita-edit" data-id="${esc(r.id)}">Editar</button>
    </div>
  </div>`).join("");
  return `<div class="section-title"><h2>Receitas da casa</h2><div class="row"><button type="button" class="btn btn-outline" data-act="receitas-base">+ Receitas prontas</button><button type="button" class="btn btn-primary" data-act="receita-new">+ Receita</button></div></div>
    <p class="muted small">Ao marcar "Fiz", os ingredientes saem da despensa e, se a receita rende porções, elas entram em Prontos.</p>
    ${state.receitas.length ? `<div class="cards">${cards}</div>` : `<div class="card empty">Cadastre as receitas que vocês fazem (escondidinho, lasanha, onigiri…) ligando aos itens da despensa.</div>`}`;
}

// ---------------------------------------------------------------- PAINEL (análise sem IA + conquistas)
const PERIODOS = [[30, "Mês"], [90, "Trimestre"], [180, "Semestre"], [365, "Ano"]];
const barra = (pct, cor = "var(--pine-600)") => `<div class="meter" style="height:8px"><div style="width:${Math.max(2, Math.min(100, pct))}%;background:${cor}"></div></div>`;
function saudeDespensa() {
  const avaliados = state.itens.filter((i) => statusDe(i).code !== "conferir");
  if (!avaliados.length) return null;
  const ok = avaliados.filter((i) => ["ok", "promo"].includes(statusDe(i).code)).length;
  return Math.round((ok / avaliados.length) * 100);
}
// semanas seguidas (segunda a domingo) com algum cuidado com a despensa; a semana atual conta se já tiver algo
function sequenciaSemanas() {
  const semanaDe = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.getTime(); };
  const semanas = new Set((state.atividades || []).map((a) => semanaDe(a.em)));
  let atual = semanaDe(new Date());
  if (!semanas.has(atual)) atual -= 7 * 864e5;
  let n = 0;
  while (semanas.has(atual)) { n++; atual -= 7 * 864e5; }
  return n;
}
function conquistas() {
  const at = state.atividades || [];
  const compras = at.filter((a) => a.tipo === "compra").length;
  const vencidos = state.itens.reduce((s, i) => s + (i.lotes || []).filter((l) => l.validade && daysUntil(l.validade) < 0).length, 0);
  const desp = state.itens.filter((i) => tipoDe(i) === "despensa" && i.conferido);
  const reservaOk = desp.length >= 5 && desp.every((i) => num(i.estoque) >= metaDe(i));
  const economia = at.filter((a) => a.tipo !== "casa").reduce((s, a) => s + num(a.economia), 0);
  return [
    ["🧺", "Despensa montada", "Cadastrou 20 itens", state.itens.length >= 20],
    ["🧾", "Compradora organizada", "Lançou 10 compras", compras >= 10],
    ["📒", "Contadora oficial", "Lançou 50 compras", compras >= 50],
    ["🍱", "Chef das marmitas", "Tem 10 porções prontas no freezer", state.prontos.reduce((s, p) => s + num(p.porcoes), 0) >= 10],
    ["👩‍🍳", "Mão na massa", "Fez 5 receitas", at.filter((a) => /^Fez a receita/.test(a.texto || "")).length >= 5],
    ["🛡️", "Reserva completa", "Todos os itens de despensa na meta", reservaOk],
    ["✨", "Nada vencido", "Nenhum lote vencido no estoque", state.itens.length > 0 && vencidos === 0],
    ["💸", "Caçadora de promoção", "Economizou R$ 50 abaixo do preço-alvo", economia >= 50],
    ["🔥", "Um mês no ritmo", "4 semanas seguidas cuidando da despensa", sequenciaSemanas() >= 4],
    ["🏠", "Fim de semana caseiro", "3 refeições em casa num mesmo fim de semana", (() => {
      const fds = {};
      for (const a of at.filter((x) => x.tipo === "casa")) {
        const d = new Date(a.em);
        if (d.getDay() !== 0 && d.getDay() !== 6) continue;
        const sab = new Date(d); sab.setDate(d.getDate() - (d.getDay() === 0 ? 1 : 0));
        const k = sab.toISOString().slice(0, 10);
        fds[k] = (fds[k] || 0) + 1;
      }
      return Object.values(fds).some((n) => n >= 3);
    })()],
    ["🥇", "Adeus, delivery", "20 refeições em casa", at.filter((a) => a.tipo === "casa").length >= 20]
  ];
}
function renderPainel() {
  const dias = state.periodo || 30;
  const agora = Date.now(), ini = agora - dias * 864e5, iniAnt = ini - dias * 864e5;
  const at = (state.atividades || []).map((a) => ({ ...a, t: Date.parse(a.em) }));
  const doPer = at.filter((a) => a.t >= ini), doAnt = at.filter((a) => a.t >= iniAnt && a.t < ini);
  const compras = (arr) => arr.filter((a) => a.tipo === "compra");
  const gasto = (arr) => compras(arr).reduce((s, a) => s + num(a.valor), 0);
  const g = gasto(doPer), gAnt = gasto(doAnt);
  const variacao = gAnt > 0 ? Math.round(((g - gAnt) / gAnt) * 100) : null;
  const economia = doPer.filter((a) => a.tipo !== "casa").reduce((s, a) => s + num(a.economia), 0);
  const semDelivery = doPer.filter((a) => a.tipo === "casa");
  const primeiro = at.length ? Math.min(...at.map((a) => a.t)) : agora;
  const diasDeDados = Math.max(1, Math.round((agora - primeiro) / 864e5));

  const porCat = {}, porItem = {};
  for (const a of compras(doPer)) {
    const it = itemById(a.itemId);
    const cat = it?.categoria || "Outros", nome = it?.nome || "Item removido";
    porCat[cat] = (porCat[cat] || 0) + num(a.valor);
    const x = (porItem[nome] ||= { valor: 0, qtd: 0, un: it?.unidade || "" });
    x.valor += num(a.valor);
    x.qtd += num(a.qtd);
  }
  const cats = Object.entries(porCat).sort((a, b) => b[1] - a[1]);
  const maxCat = cats[0]?.[1] || 1;
  const topValor = Object.entries(porItem).sort((a, b) => b[1].valor - a[1].valor).slice(0, 5);
  const topQtd = Object.entries(porItem).sort((a, b) => b[1].qtd - a[1].qtd).slice(0, 5);

  // vai acabar em breve, pelo consumo por semana cadastrado no item
  const acabando = state.itens
    .filter((i) => tipoDe(i) === "despensa" && i.conferido && num(i.consumoSemanal) > 0 && num(i.estoque) > 0)
    .map((i) => ({ i, d: Math.round((num(i.estoque) / num(i.consumoSemanal)) * 7) }))
    .filter((x) => x.d <= 14).sort((a, b) => a.d - b.d).slice(0, 8);
  // consumo real x cadastrado (com 8 semanas de compras)
  const sugestoes = [];
  if (diasDeDados >= 56) {
    const janela = agora - 56 * 864e5;
    for (const it of state.itens) {
      const q = compras(at).filter((a) => a.itemId === it.id && a.t >= janela).reduce((s, a) => s + num(a.qtd), 0);
      const real = round2(q / 8), conf = num(it.consumoSemanal);
      if (real > 0 && (conf === 0 || Math.abs(real - conf) / conf > 0.3)) sugestoes.push({ it, real, conf });
    }
  }
  // preços que subiram: último registro mais de 10% acima da mediana dos anteriores
  const subiram = [], porItemPreco = {};
  for (const h of [...state.historico].reverse()) if (h.precoBase) (porItemPreco[h.itemId] ||= []).push(h);
  for (const arr of Object.values(porItemPreco)) {
    if (arr.length < 3) continue;
    const ult = arr[arr.length - 1];
    const ant = arr.slice(0, -1).map((h) => h.precoBase).sort((a, b) => a - b);
    const med = ant[Math.floor(ant.length / 2)];
    if (ult.precoBase > med * 1.1) subiram.push({ nome: ult.nome, de: med, para: ult.precoBase, base: ult.base });
  }
  const vencidos = state.itens.flatMap((i) => (i.lotes || []).filter((l) => l.validade && daysUntil(l.validade) < 0).map((l) => `${i.nome} (${fmtDate(l.validade)})`));
  const saude = saudeDespensa(), seq = sequenciaSemanas(), cq = conquistas();
  const ganhas = cq.filter((c) => c[3]).length;
  const corSaude = saude >= 70 ? "var(--moss-600)" : saude >= 40 ? "var(--amber-600)" : "var(--terra-600)";

  return `
    <div class="cards">
      <div class="card stack-sm"><span class="muted small">Saúde da despensa</span>
        <div class="row"><span class="qty" style="font-size:28px">${saude === null ? "—" : saude + "%"}</span><span class="muted small">dos itens abastecidos</span></div>
        ${saude !== null ? barra(saude, corSaude) : ""}</div>
      <div class="card stack-sm"><span class="muted small">Sequência</span>
        <div class="row"><span class="qty" style="font-size:28px">${seq} ${seq >= 3 ? "🔥" : ""}</span><span class="muted small">semana(s) seguidas cuidando da despensa</span></div></div>
      <div class="card stack-sm"><span class="muted small">Economia no período</span>
        <div class="row"><span class="qty" style="font-size:28px">${esc(brl(economia))}</span><span class="muted small">abaixo do preço-alvo</span></div>
        <div class="muted small">🏠 ${semDelivery.length} refeição(ões) em casa · ~${esc(brl(semDelivery.reduce((s, a) => s + num(a.economia), 0)))} sem delivery</div></div>
    </div>

    <div class="section-title"><h2>Análise</h2><div class="seg">${PERIODOS.map(([d, l]) => `<button type="button" class="seg-btn ${dias === d ? "active" : ""}" data-act="periodo" data-v="${d}">${l}</button>`).join("")}</div></div>
    ${diasDeDados < dias ? `<div class="note" style="margin-bottom:12px">Ainda há só ${diasDeDados} dia(s) de registros: a análise fica mais certeira com o tempo. O inventário não entra nos gastos.</div>` : ""}
    <div class="cards">
      <div class="card"><h3>Gasto</h3><div class="qty" style="font-size:24px">${esc(brl(g))}</div>
        <div class="muted small">${variacao === null ? "Sem período anterior para comparar" : `${variacao > 0 ? "▲" : variacao < 0 ? "▼" : "="} ${Math.abs(variacao)}% vs período anterior (${esc(brl(gAnt))})`}</div>
        <div class="muted tiny">${compras(doPer).length} compra(s) · média por mês ${esc(brl(g / (dias / 30)))}</div></div>
      <div class="card"><h3>Por categoria</h3>${cats.length ? cats.map(([c, v]) => `<div class="small" style="margin-top:6px"><div class="row-between"><span>${esc(c)}</span><span>${esc(brl(v))}</span></div>${barra((v / maxCat) * 100)}</div>`).join("") : `<p class="muted small">Sem compras com preço no período.</p>`}</div>
      <div class="card"><h3>Onde vai o dinheiro</h3>${topValor.length ? topValor.map(([n, x]) => `<div class="list-row small"><span>${esc(n)}</span><span>${esc(brl(x.valor))}</span></div>`).join("") : `<p class="muted small">—</p>`}</div>
      <div class="card"><h3>Mais comprados</h3>${topQtd.length ? topQtd.map(([n, x]) => `<div class="list-row small"><span>${esc(n)}</span><span>${fmtNum(x.qtd)} ${esc(x.un)}</span></div>`).join("") : `<p class="muted small">—</p>`}</div>
    </div>

    <div class="section-title"><h2>Atenção</h2></div>
    <div class="cards">
      <div class="card"><h3>Acaba nas próximas 2 semanas</h3>${acabando.length ? acabando.map((x) => `<div class="list-row small"><span>${esc(x.i.nome)}</span><span class="${x.d <= 5 ? "danger-text" : "muted"}">~${x.d} dia(s)</span></div>`).join("") : `<p class="muted small">Nada, pelo consumo cadastrado. 👌</p>`}</div>
      <div class="card"><h3>Vencidos no estoque</h3>${vencidos.length ? vencidos.slice(0, 10).map((v) => `<div class="small danger-text">${esc(v)}</div>`).join("") : `<p class="muted small">Nenhum. ✨</p>`}</div>
      <div class="card"><h3>Preços que subiram</h3>${subiram.length ? subiram.slice(0, 6).map((x) => `<div class="list-row small"><span>${esc(x.nome)}</span><span>${esc(fmtBase(x.de, x.base))} → <span class="danger-text">${esc(fmtBase(x.para, x.base))}</span></span></div>`).join("") : `<p class="muted small">Nada fora do normal.</p>`}</div>
      <div class="card"><h3>Ajustar consumo?</h3>${diasDeDados < 56 ? `<p class="muted small">Com 8 semanas de compras, o app compara o consumo real com o cadastrado e sugere ajustes.</p>`
        : sugestoes.length ? sugestoes.slice(0, 6).map((x) => `<div class="list-row small"><span>${esc(x.it.nome)}: real ~${fmtNum(x.real)}/sem (cadastrado ${fmtNum(x.conf)})</span><button type="button" class="btn btn-outline btn-sm" data-act="usar-consumo" data-id="${esc(x.it.id)}" data-v="${x.real}">Usar ${fmtNum(x.real)}</button></div>`).join("")
        : `<p class="muted small">O consumo cadastrado bate com o real. 👏</p>`}</div>
    </div>

    <div class="section-title"><h2>Conquistas</h2><span class="muted small">${ganhas} de ${cq.length}</span></div>
    <div class="cards">${cq.map(([ic, t, d, ok]) => `<div class="card" style="${ok ? "" : "opacity:.45"}"><div class="row"><span style="font-size:26px">${ic}</span><div><div class="strong">${esc(t)}</div><div class="muted tiny">${esc(d)}</div></div></div>${ok ? '<span class="pill pill-ok" style="margin-top:6px">Conquistada</span>' : ""}</div>`).join("")}</div>`;
}

// ---------------------------------------------------------------- HISTÓRICO
function renderHistorico() {
  const q = norm(state.busca);
  const lista = (state.atividades || []).filter((a) => !q || norm(`${a.texto} ${a.por}`).includes(q));
  const porDia = {};
  for (const a of lista) (porDia[String(a.em).slice(0, 10)] ||= []).push(a);
  return `<div class="section-title"><h2>Histórico</h2><span class="muted small">Últimos ${lista.length} registros</span></div>
    <div class="filters"><input type="search" data-input="busca" placeholder="Buscar (ex.: requeijão) para ver se já lançou…" value="${esc(state.busca)}" /></div>
    ${Object.entries(porDia).map(([dia, arr]) => `<div class="cat-head">${esc(fmtDate(dia))}</div><div class="card">
      ${arr.map((a) => `<div class="list-row"><div><div>${esc(a.texto)}</div><div class="muted tiny">${esc(a.por || "")} · ${esc(fmtDateTime(a.em))}</div></div>
        <div class="row">${(a.tipo === "compra" || a.tipo === "inventario") && a.itemId ? `<button type="button" class="btn btn-outline btn-sm" data-act="ativ-desfazer" data-id="${esc(a.id)}">Desfazer</button>` : ""}
        <button type="button" class="btn btn-ghost btn-sm" data-act="ativ-del" data-id="${esc(a.id)}" aria-label="Excluir registro">×</button></div></div>`).join("")}
    </div>`).join("") || `<div class="card empty">Nada registrado ainda.</div>`}
    <p class="muted tiny">"Desfazer" tira do estoque o lote daquela compra (e o preço registrado junto). O × só apaga a linha do histórico.</p>`;
}
async function desfazerCompra(ativId) {
  const a = (state.atividades || []).find((x) => x.id === ativId);
  if (!a || !confirm(`Desfazer "${a.texto}"? Isso tira do estoque o que foi lançado nessa compra.`)) return;
  try {
    if (itemById(a.itemId)) {
      await S().transact(P(), "itens", a.itemId, (it) => {
        const lotes = it.lotes || [];
        let tirar = num(a.qtd);
        let novos = lotes;
        if (a.loteId && lotes.some((l) => l.id === a.loteId)) {
          tirar = num(lotes.find((l) => l.id === a.loteId).qtd);
          novos = lotes.filter((l) => l.id !== a.loteId);
        } else {
          novos = consumirLotes(lotes, tirar); // compra antiga, sem id de lote: tira a quantidade
        }
        const total = round2(novos.reduce((s, l) => s + num(l.qtd), 0));
        const out = { ...it, lotes: novos, estoque: tipoDe(it) === "recorrente" ? total : round2(Math.max(0, num(it.estoque) - tirar)), ...carimbo() };
        if (tipoDe(it) === "recorrente" && total <= 0) out.estado = "acabou";
        return out;
      });
    }
    if (a.precoId) { try { await S().remove(P(), "historico_precos", a.precoId); } catch {} }
    await S().remove(P(), "atividades", a.id);
    toast("Compra desfeita.");
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- GUIA
function renderGuia() {
  const q = norm(state.busca);
  const doCatalogo = CATALOGO.filter((c) => !q || norm(c.nome).includes(q));
  const congelaTxt = { sim: "Congela", nao: "Não congela", cuidado: "Congela com ressalvas" };
  const proprios = state.itens.filter((i) => i.dica && !i.catalogoId && (!q || norm(i.nome).includes(q)));
  const tiers = [["aprovadas", "Aprovadas"], ["atencao", "Atenção"], ["evitar", "Evitar"], ["sugerida", "Sugeridas pelo agente"]];
  return `
    <div class="filters"><input type="search" data-input="busca" placeholder="Buscar no guia…" value="${esc(state.busca)}" /></div>
    <div class="section-title"><h2>Conservação</h2><span class="muted small">Valores médios — confira sempre a embalagem</span></div>
    <div class="cards">
      ${doCatalogo.map((c) => `<div class="card"><div class="row-between"><span class="item-name">${esc(c.nome)}</span><span class="pill ${c.congela === "sim" ? "pill-ok" : c.congela === "nao" ? "pill-comprar" : "pill-promo"}">${congelaTxt[c.congela]}</span></div>
        <dl class="kv" style="margin-top:8px"><dt>Guardar</dt><dd>${esc(c.armazenamento)}</dd><dt>Fechado</dt><dd>~${fmtNum(c.validadeDias)} dias</dd>${c.aberto ? `<dt>Depois de aberto</dt><dd>${esc(c.aberto)}</dd>` : ""}${c.dica ? `<dt>Dica</dt><dd>${esc(c.dica)}</dd>` : ""}</dl></div>`).join("")}
      ${proprios.map((i) => `<div class="card"><span class="item-name">${esc(i.nome)}</span><p class="small">${esc(i.dica)}</p></div>`).join("")}
    </div>
    <div class="section-title"><h2>Guia de rótulos</h2><button type="button" class="btn btn-outline btn-sm" data-act="rotulo-new">+ Marca / regra</button></div>
    <div class="cards">
      ${tiers.map(([t, nome]) => {
        const arr = state.rotulos.filter((r) => r.tier === t);
        if (t === "sugerida" && !arr.length) return "";
        return `<div class="card"><h3>${esc(nome)} <span class="muted small">${arr.length}</span></h3>
          ${arr.length ? arr.map((r) => `<div class="list-row"><div><div>${esc(r.nome)}</div>${r.nota ? `<div class="muted tiny">${esc(r.nota)}</div>` : ""}</div>
            <div class="row">${t === "sugerida" ? `<button type="button" class="btn btn-outline btn-sm" data-act="rotulo-aprovar" data-id="${esc(r.id)}">Aprovar</button>` : ""}
            <button type="button" class="btn btn-ghost btn-sm" data-act="rotulo-del" data-id="${esc(r.id)}" aria-label="Remover">×</button></div></div>`).join("") : `<p class="muted small">Nada aqui.</p>`}
        </div>`;
      }).join("")}
    </div>`;
}

// ============================================================================
// AÇÕES SOBRE ITENS
// ============================================================================
const S = () => state.store;
const P = () => state.pantryId;
const itemById = (id) => state.itens.find((i) => i.id === id);

async function setEstado(id, estado) {
  registrar(`${itemById(id)?.nome || "Item"}: marcou "${{ tem: "tem", acabando: "acabando", acabou: "acabou" }[estado] || estado}"`);
  try {
    await S().update(P(), "itens", id, { estado, naLista: estado === "tem" ? false : itemById(id)?.naLista || false, conferido: true, ...carimbo() });
  } catch (e) { reportErr(e); }
}

// delta > 0 = comprei; delta < 0 = usei (FIFO). Usa transação para não perder edições simultâneas.
async function ajustarEstoque(id, delta, validadeISO, marca = "", tamanho = "", opts = {}) {
  const nomeIt = itemById(id)?.nome || "Item";
  const loteId = randomCode(10);
  if (!opts.semRegistro) {
    if (delta > 0) registrar(`Comprou ${fmtNum(delta)} ${nomeIt}${marca ? " (" + marca + ")" : ""}`, { tipo: "compra", itemId: id, qtd: delta, loteId });
    else registrar(`Usou ${fmtNum(-delta)} ${nomeIt}`, { tipo: "uso", itemId: id, qtd: -delta });
  }
  try {
    await S().transact(P(), "itens", id, (it) => {
      if (tipoDe(it) === "recorrente") {
        // recorrente também guarda lotes (quantidade, validade e marca), sem meta
        const tinha = (it.lotes || []).reduce((s, l) => s + num(l.qtd), 0);
        if (delta > 0) {
          const val = validadeISO || (num(it.validadeDias) > 0 ? addDaysISO(num(it.validadeDias)) : "");
          it.lotes = [...(it.lotes || []), { id: loteId, qtd: delta, validade: val, marca: clamp(marca, 40), tamanho: clamp(tamanho, 20) }];
          Object.assign(it, { estado: "tem", naLista: false });
        } else if (tinha > 0) {
          it.lotes = consumirLotes(it.lotes, Math.min(tinha, -delta));
          if (!it.lotes.length) it.estado = "acabou";
        }
        it.estoque = round2((it.lotes || []).reduce((s, l) => s + num(l.qtd), 0));
        return { ...it, ...carimbo() };
      }
      const atual = num(it.estoque);
      if (delta > 0) {
        const val = validadeISO || (num(it.validadeDias) > 0 ? addDaysISO(num(it.validadeDias)) : "");
        it.lotes = [...(it.lotes || []), { id: loteId, qtd: delta, validade: val, marca: clamp(marca, 40), tamanho: clamp(tamanho, 20) }];
        it.estoque = round2(atual + delta);
        it.naLista = false;
      } else {
        const usar = Math.min(atual, -delta);
        it.lotes = consumirLotes(it.lotes, usar);
        it.estoque = round2(atual - usar);
      }
      it.conferido = true;
      return { ...it, ...carimbo() };
    });
    return loteId;
  } catch (e) { reportErr(e); }
}

async function marcarAcabou(id) {
  registrar(`${itemById(id)?.nome || "Item"}: acabou`);
  try {
    await S().transact(P(), "itens", id, (it) => {
      if (tipoDe(it) === "recorrente") return { ...it, estado: "acabou", lotes: [], estoque: 0, ...carimbo() };
      return { ...it, estoque: 0, lotes: [], conferido: true, ...carimbo() };
    });
  } catch (e) { reportErr(e); }
}

async function porNaLista(id, valor = true) {
  try { await S().update(P(), "itens", id, { naLista: valor, ...carimbo() }); } catch (e) { reportErr(e); }
}

async function registrarCompra(id, qtd, preco, mercado, validadeISO) {
  if (qtd > 0) await ajustarEstoque(id, qtd, validadeISO);
  const it = itemById(id);
  if (preco > 0 && it) {
    await S().add(P(), "historico_precos", registroPreco(it, preco, { mercado, origem: "compra" }));
  }
}

async function ajustarPronto(id, delta) {
  try {
    await S().transact(P(), "prontos", id, (p) => ({ ...p, porcoes: Math.max(0, round2(num(p.porcoes) + delta)), ...carimbo() }));
  } catch (e) { reportErr(e); }
}

// ============================================================================
// MODAIS
// ============================================================================
// Botão "voltar" do celular fecha o modal sem salvar, em vez de sair da página.
let modalNoHistorico = false;
window.addEventListener("popstate", () => { if (modalNoHistorico) { modalNoHistorico = false; closeModal(true); } });
function openModal(html) {
  if (!modalNoHistorico) { history.pushState({ modal: true }, ""); modalNoHistorico = true; }
  $("#modalBox").innerHTML = html;
  $("#modal").classList.remove("hidden");
  const first = $("#modalBox input:not([type=hidden]), #modalBox select, #modalBox textarea");
  if (first) setTimeout(() => first.focus(), 30);
}
function closeModal(vindoDoVoltar = false) {
  if (state._modalSujo && !confirm("Descartar o que você preencheu?")) {
    if (vindoDoVoltar) { history.pushState({ modal: true }, ""); modalNoHistorico = true; }
    return;
  }
  state._modalSujo = false;
  if (!vindoDoVoltar && modalNoHistorico) { modalNoHistorico = false; history.back(); }
  stopVoice();
  $("#modal").classList.add("hidden");
  $("#modalBox").innerHTML = "";
  if (state._pendingRender) renderTab();
}
const modalHead = (t) => `<div class="modal-head"><h2>${esc(t)}</h2><button type="button" class="btn btn-ghost btn-sm" data-act="modal-close">Fechar</button></div>`;
const opt = (v, label, sel) => `<option value="${esc(v)}" ${sel ? "selected" : ""}>${esc(label ?? v)}</option>`;
const fval = (id) => $("#" + id)?.value ?? "";

// ---------------------------------------------------------------- ITEM
function openItemModal(id) {
  const it = id ? itemById(id) : novoItem({ nome: "" });
  if (!it) return;
  const lotes = (it.lotes || []).length ? it.lotes : [];
  openModal(`${modalHead(id ? "Editar item" : "Novo item")}
  <form id="itemForm" class="stack" data-id="${esc(id || "")}">
    <div class="grid-2">
      <div><label class="label">Nome</label><input id="fNome" required maxlength="80" value="${esc(it.nome)}" /></div>
      <div><label class="label">Categoria</label><select id="fCat">${[...new Set([...categoriasDaCasa(), it.categoria].filter(Boolean))].map((c) => opt(c, c, c === it.categoria)).join("")}</select></div>
    </div>
    <div class="grid-3">
      <div><label class="label">Onde guardar</label><select id="fArm">${["ambiente", "geladeira", "freezer"].map((a) => opt(a, a, a === it.armazenamento)).join("")}</select></div>
      <div><label class="label">Validade média (dias)</label><input id="fVal" type="number" min="0" step="1" value="${esc(it.validadeDias)}" /></div>
      <div><label class="label">Unidade</label><input id="fUn" maxlength="20" value="${esc(it.unidade)}" /></div>
    </div>
    <fieldset><legend>Tipo</legend>
      <div class="row wrap-row">
        ${[["auto", `Automático (${tipoAuto(it) === "despensa" ? "despensa" : "recorrente"})`], ["despensa", "Despensa (estoque e meta)"], ["recorrente", "Recorrente (tem / acabou)"]].map(([v, l]) => `<label class="radio"><input type="radio" name="fTipo" value="${v}" ${(it.tipo || "auto") === v ? "checked" : ""}/> ${esc(l)}</label>`).join("")}
      </div>
      <p class="muted tiny">Automático: geladeira ou validade abaixo de 60 dias = recorrente; o resto = despensa.</p>
    </fieldset>
    <fieldset><legend>Meta de estoque</legend>
      <div class="grid-2">
        <div><label class="label">Consumo por semana (${esc(it.unidade)})</label><input id="fCons" type="number" min="0" step="0.05" value="${esc(it.consumoSemanal)}" /></div>
        <div><label class="label">Meta</label><select id="fMetaModo">
          ${opt("padrao", `Padrão da casa (${num(state.pantry?.metaPadraoSemanas, 12)} semanas)`, it.metaModo === "padrao")}
          ${opt("semanas", "Semanas próprias", it.metaModo === "semanas")}
          ${opt("fixa", "Quantidade fixa", it.metaModo === "fixa")}
        </select></div>
      </div>
      <div class="grid-2" style="margin-top:8px">
        <div><label class="label">Semanas (se próprias)</label><input id="fMetaSem" type="number" min="0" step="1" value="${esc(it.metaSemanas ?? "")}" /></div>
        <div><label class="label">Quantidade (se fixa)</label><input id="fMetaFixa" type="number" min="0" step="1" value="${esc(it.metaFixa ?? "")}" /></div>
      </div>
      <p class="muted tiny">Meta atual: ${fmtNum(metaDe(it))} ${esc(it.unidade)}. Precisa comprar ≤ 1/3 da meta · Esperar promoção ≤ 1/2.</p>
    </fieldset>
    <fieldset><legend>Preço</legend>
      <div class="grid-3">
        <div><label class="label">1 ${esc(it.unidade)} contém</label><input id="fEmbQtd" type="number" min="0" step="0.01" value="${esc(it.embQtd ?? 1)}" /></div>
        <div><label class="label">Medida</label><select id="fEmbMed">${MEDIDAS.map((m) => opt(m, m, m === (it.embMedida || "unid"))).join("")}</select></div>
        <div><label class="label">Preço-alvo (R$ por kg, L ou unid)</label><input id="fAlvo" type="number" min="0" step="0.01" value="${esc(it.precoAlvo ?? "")}" placeholder="por ${esc(baseDe(it))}" /></div>
      </div>
      <p class="muted tiny">Ex.: atum lata de 120 g → 120 + g, e o alvo fica em R$/kg. Ração de 10 kg → 10 + kg. Todos os preços são comparados por kg, litro ou unidade.</p>
    </fieldset>
    <div><label class="label">Marca fixa</label><input id="fMarca" maxlength="60" value="${esc(it.marcaFixa)}" placeholder="vazio = qualquer" /></div>
    <fieldset><legend>Onde comprar (o primeiro marcado é o principal)</legend>
      <div class="row wrap-row">${[...new Set([...locaisDaCasa().map((l) => l.nome), ...locaisDe(it)])].map((n) => `<label class="radio"><input type="checkbox" name="fLocal" value="${esc(n)}" ${locaisDe(it).includes(n) ? "checked" : ""}/> ${esc(n)}</label>`).join("")}</div>
      <p class="muted tiny">Para criar locais novos (Petz, Petlove…), use Ajustes.</p>
    </fieldset>
    <div><label class="label">Critério / preferência (o agente segue isso)</label><textarea id="fCrit" rows="2" maxlength="300">${esc(it.criterio)}</textarea></div>
    <div><label class="label">Dica de conservação</label><textarea id="fDica" rows="2" maxlength="300">${esc(it.dica)}</textarea></div>
    <fieldset><legend>Estoque e lotes (validade e marca)</legend>
      <div id="lotesBox" class="stack-sm">${lotes.map((l) => loteRow(l.qtd, l.validade, l.marca)).join("")}</div>
      <div class="row-between" style="margin-top:8px"><button type="button" class="link small" data-act="lote-add">+ Adicionar lote</button><span class="muted tiny">O estoque é a soma dos lotes.</span></div>
    </fieldset>
    ${id ? historicoDoItem(id) : ""}
    <div class="modal-foot">
      ${id ? `<button type="button" class="btn btn-danger" data-act="item-del" data-id="${esc(id)}">Excluir</button>` : "<span></span>"}
      <div class="row"><button type="button" class="btn btn-outline" data-act="modal-close">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div>
    </div>
  </form>`);
}
const loteRow = (qtd = 1, validade = "", marca = "") => `<div class="row lote-row"><input type="number" min="0" step="0.5" class="lote-qtd" value="${esc(qtd)}" aria-label="Quantidade" style="width:80px" /><input type="date" class="lote-val" value="${esc(validade)}" aria-label="Validade" /><input class="lote-marca" maxlength="40" value="${esc(marca || "")}" placeholder="Marca" aria-label="Marca" /><button type="button" class="btn btn-ghost btn-sm" data-act="lote-del">×</button></div>`;
function historicoDoItem(id) {
  const h = state.historico.filter((x) => x.itemId === id).slice(0, 6);
  if (!h.length) return "";
  return `<div><span class="label">Últimos preços</span>${h.map((x) => `<div class="small">${esc(fmtDate(x.data))} · ${esc(brl(x.preco))}${x.precoBase ? " (" + esc(fmtBase(x.precoBase, x.base)) + ")" : ""} · ${esc(x.mercado || "?")} <span class="muted tiny">(${esc(x.origem || "")}${x.por ? ", " + esc(x.por) : ""})${x.corrigidoPor ? ` · corrigido por ${esc(x.corrigidoPor)}${x.precoOriginal !== undefined ? " (era " + esc(brl(x.precoOriginal)) + ")" : ""}${x.motivoCorrecao ? ": " + esc(clamp(x.motivoCorrecao, 120)) : ""}` : ""}</span></div>`).join("")}</div>`;
}

async function saveItem(form) {
  const id = form.dataset.id;
  const lotes = $$(".lote-row", form).map((r) => ({ qtd: round2(num($(".lote-qtd", r).value)), validade: $(".lote-val", r).value || "", marca: clamp($(".lote-marca", r).value, 40) })).filter((l) => l.qtd > 0);
  const old = id ? itemById(id) : null;
  const tipo = (form.querySelector("input[name=fTipo]:checked") || {}).value || "auto";
  const base = {
    nome: clamp(fval("fNome"), 80) || "Item",
    categoria: fval("fCat"),
    armazenamento: fval("fArm"),
    validadeDias: Math.max(0, Math.round(num(fval("fVal")))),
    unidade: clamp(fval("fUn"), 20) || "unid",
    tipo,
    consumoSemanal: Math.max(0, num(fval("fCons"))),
    metaModo: fval("fMetaModo"),
    metaSemanas: fval("fMetaSem") === "" ? null : Math.max(0, num(fval("fMetaSem"))),
    metaFixa: fval("fMetaFixa") === "" ? null : Math.max(0, num(fval("fMetaFixa"))),
    marcaFixa: clamp(fval("fMarca"), 60),
    locais: $$("input[name=fLocal]:checked", form).map((c) => c.value).slice(0, 10),
    embQtd: Math.max(0, num(fval("fEmbQtd"), 1)) || 1,
    embMedida: MEDIDAS.includes(fval("fEmbMed")) ? fval("fEmbMed") : "unid",
    precoAlvo: fval("fAlvo") === "" ? null : round2(Math.max(0, num(fval("fAlvo")))),
    criterio: clamp(fval("fCrit"), 300),
    dica: clamp(fval("fDica"), 300),
    lotes
  };
  const lotesMudaram = !old || JSON.stringify(old.lotes || []) !== JSON.stringify(lotes);
  if (lotesMudaram) {
    base.estoque = round2(lotes.reduce((s, l) => s + l.qtd, 0));
    base.conferido = true;
  }
  if (!base.locais.length) base.locais = [locaisDaCasa()[0].nome];
  try {
    if (id) await S().update(P(), "itens", id, { ...base, ...carimbo() });
    else await S().add(P(), "itens", { ...novoItem(base), ...base });
    closeModal();
    toast("Item salvo.");
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- CATÁLOGO
function openCatalogModal(primeiraVez = false) {
  const existentes = new Set(state.itens.map((i) => i.catalogoId).filter(Boolean));
  const porCat = {};
  for (const c of CATALOGO) (porCat[c.categoria] ||= []).push(c);
  openModal(`${modalHead(primeiraVez ? "Monte sua despensa" : "Adicionar do catálogo")}
    <p class="muted small">Marque o que a casa usa. Validade, forma de guardar e consumo sugerido já vêm preenchidos — dá para ajustar depois em cada item. Os itens da despensa entram como "Conferir estoque" até você informar quanto tem.</p>
    <form id="catalogForm" class="stack">
      ${Object.entries(porCat).map(([cat, arr]) => `<fieldset><legend>${esc(cat)}</legend>
        ${[...arr].sort((a, b) => existentes.has(a.id) - existentes.has(b.id)).map((c) => `<label class="check"><input type="checkbox" value="${esc(c.id)}" ${existentes.has(c.id) ? "disabled checked" : ""} />
          <span>${esc(c.nome)} ${existentes.has(c.id) ? '<span class="pill pill-soft">já na despensa</span>' : `<span class="muted tiny">· ${esc(c.armazenamento)} · ~${fmtNum(c.validadeDias)} dias · ${tipoAuto(c) === "despensa" ? "despensa" : "recorrente"}</span>`}</span></label>`).join("")}
      </fieldset>`).join("")}
      <div class="modal-foot"><button type="button" class="btn btn-outline" data-act="modal-close">Depois</button><button type="submit" class="btn btn-primary">Adicionar selecionados</button></div>
    </form>`);
}
async function saveCatalog(form) {
  const ids = $$("input[type=checkbox]:checked:not(:disabled)", form).map((c) => c.value);
  if (!ids.length) return closeModal();
  try {
    for (const id of ids) {
      const c = CATALOGO.find((x) => x.id === id);
      if (c) await S().add(P(), "itens", novoItem({ ...c, catalogoId: c.id, dica: c.dica, locais: [c.categoria === "Pets" ? "Amazon" : "Mercado"] }));
    }
    closeModal();
    toast(`${ids.length} item(ns) adicionados.`);
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- PRONTOS
function openProntoModal(id) {
  const p = id ? state.prontos.find((x) => x.id === id) : { nome: "", porcoes: 1, pesoPorcao: "", preparadoEm: todayISO(), validadeAte: addDaysISO(90), armazenamento: "freezer", notas: "" };
  if (!p) return;
  openModal(`${modalHead(id ? "Editar preparo" : "Novo preparo")}
  <form id="prontoForm" class="stack" data-id="${esc(id || "")}">
    <div><label class="label">O que é</label><input id="pNome" required maxlength="80" value="${esc(p.nome)}" placeholder="Ex.: Carne moída pronta em cubos" /></div>
    <div class="grid-3">
      <div><label class="label">Porções</label><input id="pPorc" type="number" min="0" step="1" value="${esc(p.porcoes)}" /></div>
      <div><label class="label">Peso / porção</label><input id="pPeso" maxlength="20" value="${esc(p.pesoPorcao)}" placeholder="100 g" /></div>
      <div><label class="label">Onde</label><select id="pArm">${["freezer", "geladeira"].map((a) => opt(a, a, a === p.armazenamento)).join("")}</select></div>
    </div>
    <div class="grid-2">
      <div><label class="label">Feito em</label><input id="pFeito" type="date" value="${esc(p.preparadoEm)}" /></div>
      <div><label class="label">Consumir até</label><input id="pAte" type="date" value="${esc(p.validadeAte)}" /></div>
    </div>
    <p class="muted tiny">Referência: preparos cozidos duram ~3 meses no freezer e 3 dias na geladeira.</p>
    <div><label class="label">Notas</label><textarea id="pNotas" rows="2" maxlength="300">${esc(p.notas)}</textarea></div>
    <div class="modal-foot">
      ${id ? `<button type="button" class="btn btn-danger" data-act="pronto-del" data-id="${esc(id)}">Excluir</button>` : "<span></span>"}
      <div class="row"><button type="button" class="btn btn-outline" data-act="modal-close">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div>
    </div>
  </form>`);
}
async function savePronto(form) {
  const id = form.dataset.id;
  const data = {
    nome: clamp(fval("pNome"), 80) || "Preparo",
    porcoes: Math.max(0, num(fval("pPorc"))),
    pesoPorcao: clamp(fval("pPeso"), 20),
    armazenamento: fval("pArm"),
    preparadoEm: fval("pFeito") || todayISO(),
    validadeAte: fval("pAte") || addDaysISO(fval("pArm") === "freezer" ? 90 : 3),
    notas: clamp(fval("pNotas"), 300),
    ...carimbo()
  };
  try {
    if (id) await S().update(P(), "prontos", id, data);
    else await S().add(P(), "prontos", { ...data, criadoEm: nowISO() });
    closeModal();
    toast("Preparo salvo.");
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- RECEITAS
function ingRow(ing = {}) {
  return `<div class="row ing-row">
    <select class="ing-item" aria-label="Ingrediente"><option value="">— item da despensa —</option>${state.itens.map((i) => opt(i.id, `${i.nome} (${i.unidade})`, i.id === ing.itemId)).join("")}</select>
    <input type="number" class="ing-qtd" min="0" step="0.05" value="${esc(ing.qtd ?? 1)}" style="width:90px" aria-label="Quantidade" />
    <button type="button" class="btn btn-ghost btn-sm" data-act="ing-del">×</button></div>`;
}
function openReceitaModal(id) {
  const r = id ? state.receitas.find((x) => x.id === id) : { nome: "", rendimento: 0, pesoPorcao: "", validadeDias: 90, ingredientes: [], preparo: "" };
  if (!r) return;
  openModal(`${modalHead(id ? "Editar receita" : "Nova receita")}
  <form id="receitaForm" class="stack" data-id="${esc(id || "")}">
    <div><label class="label">Nome</label><input id="rNome" required maxlength="80" value="${esc(r.nome)}" placeholder="Ex.: Escondidinho de mandioca" /></div>
    <div class="grid-3">
      <div><label class="label">Rende (porções)</label><input id="rRend" type="number" min="0" step="1" value="${esc(r.rendimento)}" /></div>
      <div><label class="label">Peso / porção</label><input id="rPeso" maxlength="20" value="${esc(r.pesoPorcao)}" /></div>
      <div><label class="label">Dura no freezer (dias)</label><input id="rVal" type="number" min="0" step="1" value="${esc(r.validadeDias)}" /></div>
    </div>
    <p class="muted tiny">Rendimento 0 = não vira marmita (é só para comer na hora).</p>
    <fieldset><legend>Ingredientes (na unidade do item)</legend>
      <div id="ingBox" class="stack-sm">${(r.ingredientes || []).map(ingRow).join("") || ingRow()}</div>
      <button type="button" class="link small" data-act="ing-add" style="margin-top:8px">+ Ingrediente</button>
    </fieldset>
    <div><label class="label">Modo de preparo / notas</label><textarea id="rPrep" rows="4" maxlength="3000">${esc(r.preparo)}</textarea></div>
    <div class="modal-foot">
      ${id ? `<button type="button" class="btn btn-danger" data-act="receita-del" data-id="${esc(id)}">Excluir</button>` : "<span></span>"}
      <div class="row"><button type="button" class="btn btn-outline" data-act="modal-close">Cancelar</button><button type="submit" class="btn btn-primary">Salvar</button></div>
    </div>
  </form>`);
}
async function saveReceita(form) {
  const id = form.dataset.id;
  const ingredientes = $$(".ing-row", form).map((r) => {
    const itemId = $(".ing-item", r).value;
    const it = itemById(itemId);
    return { itemId, nome: it?.nome || "", qtd: Math.max(0, num($(".ing-qtd", r).value)) };
  }).filter((x) => x.itemId);
  const data = {
    nome: clamp(fval("rNome"), 80) || "Receita",
    rendimento: Math.max(0, Math.round(num(fval("rRend")))),
    pesoPorcao: clamp(fval("rPeso"), 20),
    validadeDias: Math.max(0, Math.round(num(fval("rVal"), 90))),
    ingredientes,
    preparo: clamp(fval("rPrep"), 3000),
    ...carimbo()
  };
  try {
    if (id) await S().update(P(), "receitas", id, data);
    else await S().add(P(), "receitas", { ...data, criadoEm: nowISO() });
    closeModal();
    toast("Receita salva.");
  } catch (e) { reportErr(e); }
}
function openReceitasBase() {
  const ja = new Set(state.receitas.map((r) => r.receitaBaseId).filter(Boolean));
  const grupos = {};
  for (const r of RECEITAS_BASE) (grupos[r.grupo] ||= []).push(r);
  openModal(`${modalHead("Receitas prontas")}
    <p class="muted small">Escolha as que vocês fazem. Os ingredientes que ainda não estão na despensa entram como itens novos (em "Conferir estoque"). Depois dá para editar quantidades e modo de preparo.</p>
    <form id="receitasBaseForm" class="stack">
      ${Object.entries(grupos).map(([g, arr]) => `<fieldset><legend>${esc(g)}</legend>${arr.map((r) => `<label class="check"><input type="checkbox" value="${esc(r.id)}" ${ja.has(r.id) ? "disabled checked" : ""} />
        <span>${esc(r.nome)} <span class="muted tiny">${r.rendimento ? `· rende ${r.rendimento} porç. de ${esc(r.pesoPorcao)}` : "· para comer na hora"}${ja.has(r.id) ? " · já adicionada" : ""}</span></span></label>`).join("")}</fieldset>`).join("")}
      <div class="modal-foot"><span></span><button type="submit" class="btn btn-primary">Adicionar selecionadas</button></div>
    </form>`);
}
async function saveReceitasBase(form) {
  const ids = $$("input[type=checkbox]:checked:not(:disabled)", form).map((c) => c.value);
  try {
    for (const rid of ids) {
      const rb = RECEITAS_BASE.find((x) => x.id === rid);
      if (!rb) continue;
      const ingredientes = [];
      for (const [catId, qtd] of rb.ingredientes) {
        const c = CATALOGO.find((x) => x.id === catId);
        // usa o item da casa: pelo catálogo ou por nome (ex.: "Queijo Mussarela Fatiado" serve para "Mussarela fatiada")
        const opcional = new Set(["cremoso", "congelado", "congelada", "seco", "branco", "lata", "po", "fresco", "pronto", "pronta"]);
        const pref = (w) => w.slice(0, 5);
        const tc = c ? tokens(c.nome.replace(/\(.*?\)/g, "")).filter((t) => !opcional.has(t)) : [];
        let it = state.itens.find((i) => i.catalogoId === catId)
          || (tc.length ? state.itens.find((i) => { const ti = tokens(i.nome).map(pref); return tc.every((t) => ti.includes(pref(t))); }) : null);
        if (!it && c) {
          const novoId = await S().add(P(), "itens", novoItem({ ...c, catalogoId: c.id, dica: c.dica, locais: ["Mercado"] }));
          it = { id: novoId, nome: c.nome };
          state.itens.push({ ...novoItem({ ...c, catalogoId: c.id }), id: novoId }); // evita duplicar na mesma importação
        }
        if (it) ingredientes.push({ itemId: it.id, nome: it.nome, qtd });
      }
      await S().add(P(), "receitas", { nome: rb.nome, rendimento: rb.rendimento, pesoPorcao: rb.pesoPorcao, validadeDias: rb.validadeDias,
        ingredientes, preparo: rb.preparo, receitaBaseId: rb.id, criadoEm: nowISO(), ...carimbo() });
    }
    state._modalSujo = false;
    closeModal();
    toast(`${ids.length} receita(s) adicionada(s).`);
  } catch (e) { reportErr(e); }
}
function openFizModal(id) {
  const r = state.receitas.find((x) => x.id === id);
  if (!r) return;
  const faltam = analisaReceita(r);
  openModal(`${modalHead("Fiz: " + r.nome)}
  <form id="fizForm" class="stack" data-id="${esc(id)}">
    ${faltam.length ? `<div class="note">Pelo estoque, faltaria: ${esc(faltam.map((f) => f.nome).join(", "))}. Se fez mesmo assim, o estoque desses itens fica em zero.</div>` : ""}
    <p class="small">Vai descontar da despensa:</p>
    <ul class="small">${(r.ingredientes || []).map((i) => { const it = itemById(i.itemId); return it && tipoDe(it) === "despensa" ? `<li>${esc(it.nome)}: ${fmtNum(i.qtd)} ${esc(it.unidade)}</li>` : ""; }).join("") || "<li class='muted'>Nenhum item de despensa (recorrentes não são descontados).</li>"}</ul>
    <div class="grid-2">
      <div><label class="label">Porções que foram pro freezer</label><input id="fzPorc" type="number" min="0" step="1" value="${esc(r.rendimento || 0)}" /></div>
      <div><label class="label">Consumir até</label><input id="fzAte" type="date" value="${esc(addDaysISO(num(r.validadeDias, 90)))}" /></div>
    </div>
    <div class="modal-foot"><span></span><div class="row"><button type="button" class="btn btn-outline" data-act="modal-close">Cancelar</button><button type="submit" class="btn btn-primary">Confirmar</button></div></div>
  </form>`);
}
async function saveFiz(form) {
  const r = state.receitas.find((x) => x.id === form.dataset.id);
  if (!r) return;
  registrar(`Fez a receita ${r.nome}`);
  try {
    for (const ing of r.ingredientes || []) {
      const it = itemById(ing.itemId);
      if (it && tipoDe(it) === "despensa" && num(ing.qtd) > 0) await ajustarEstoque(it.id, -num(ing.qtd));
    }
    const porc = Math.max(0, Math.round(num(fval("fzPorc"))));
    if (porc > 0) {
      await S().add(P(), "prontos", {
        nome: r.nome, porcoes: porc, pesoPorcao: r.pesoPorcao || "", armazenamento: "freezer",
        preparadoEm: todayISO(), validadeAte: fval("fzAte") || addDaysISO(90), receitaId: r.id, notas: "", criadoEm: nowISO(), ...carimbo()
      });
    }
    closeModal();
    toast(porc > 0 ? `Feito! ${porc} porções em Prontos.` : "Feito! Estoque atualizado.");
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- NOTA / PREÇO
function openNotaModal() {
  openModal(`${modalHead("Lançar nota de compra")}
  <div class="stack">
    <p class="muted small">Digite ou cole uma linha por produto: <code>nome | quantidade | preço de 1 unidade | validade (opcional)</code> — o R$/kg ou R$/L sai do tamanho de embalagem cadastrado no item. Ex.: <code>Atum sólido | 4 | 7,39 | 2027-08-15</code>.<br><strong>Lista de outra IA:</strong> uma linha por produto, como "Requeijão Catupiry 200g: 3 unidades | Validade: 03/03/2027 | Preço: R$ 6,89/un.".<br><strong>Nota de loja física:</strong> aponte a câmera do celular para o QR Code da nota, abra a página da Fazenda, selecione todo o texto, copie e cole aqui. O app reconhece os itens sozinho.</p>
    <div class="grid-2"><div><label class="label">Mercado</label><input id="nMercado" maxlength="40" placeholder="Ex.: Carrefour Brooklin" /></div><div><label class="label">Data</label><input id="nData" type="date" value="${esc(todayISO())}" /></div></div>
    <label class="check"><input type="checkbox" id="nInventario" /> <span>É inventário (o que já tinha em casa): não conta como gasto nem consumo no Painel</span></label>
    <textarea id="nTexto" rows="5" maxlength="20000" placeholder="Leite UHT integral | 12 | 4,79"></textarea>
    <button type="button" class="btn btn-outline" data-act="nota-parse">Conferir linhas</button>
    <div id="notaPreview" class="stack-sm"></div>
  </div>`);
}
// Lê o texto copiado da página da NFC-e (consulta pelo QR Code da nota) — ex.:
// "LEITE UHT INTEGRAL 1L (Código: 7891234) Qtde.:2 UN: UN Vl. Unit.: 4,99 Vl. Total 9,98"
function lerTextoNfce(texto) {
  const t = texto.replace(/\s+/g, " ");
  const re = /([^()]{3,120}?)\s*\(\s*C[óo]digo:?[^)]*\)\s*Qtde\.?:?\s*([\d.,]+)\s*UN:?\s*\S+\s*Vl\.?\s*Unit\.?:?\s*([\d.,]+)/gi;
  const out = [];
  let m;
  while ((m = re.exec(t)) && out.length < 80) {
    const nome = clamp(m[1].replace(/^.*?\d+[.,]\d{2}\s+/, "").trim(), 80);
    const brNum = (v) => num(v.replace(/\.(?=\d{3}(\D|$))/g, ""));
    out.push({ nome, qtd: brNum(m[2]), preco: brNum(m[3]) });
  }
  return out;
}
// Tamanho da embalagem escrito no nome ("180g", "1L", "12x1L") -> { embQtd, embMedida }
function tamanhoDoNome(nome) {
  const m = String(nome || "").match(/(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|lt|litros?)\b/i);
  if (!m) return null;
  const un = { gr: "g", lt: "L", l: "L", litro: "L", litros: "L" }[m[3].toLowerCase()] || m[3].toLowerCase();
  return { embQtd: num(m[1], 1) * num(m[2]), embMedida: un === "l" ? "L" : un };
}
const brNumero = (v) => num(String(v ?? "").replace(/\.(?=\d{3}(\D|$))/g, ""));
const dataBrParaIso = (d) => {
  const m = String(d || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const mm = String(d || "").match(/(\d{1,2})\/(\d{4})/); // só mês/ano: último dia do mês
  if (!mm) return "";
  const ult = new Date(Number(mm[2]), Number(mm[1]), 0).getDate();
  return `${mm[2]}-${mm[1].padStart(2, "0")}-${String(ult).padStart(2, "0")}`;
};

// Lista ditada / organizada por outra IA, uma linha por produto. Ex.:
// "Requeijão Light Catupiry 200g: 3 unidades | Validade: 03/03/2027 | Preço: R$ 6,89/un. (R$ 34,46/kg)"
function lerListaCompra(texto) {
  const out = [];
  for (const bruta of String(texto || "").split(/\n+/)) {
    const l = bruta.replace(/[\u200B-\u200D\uFEFF]/g, "").replace(/^[\s•\-*\d.)]+(?=\D)/, "").trim();
    const m = l.match(/^(.{2,160}?)\s*:\s*(\d+(?:[.,]\d+)?)?/);
    if (!m) continue;
    const preco = l.match(/pre[çc]o[^R\d]*R?\$?\s*([\d.,]+)/i);
    const val = (l.match(/validade[^\d]*(\d{1,2}\/\d{1,2}\/\d{4}|\d{1,2}\/\d{4})/i) || [])[1];
    out.push({ nome: clamp(m[1], 120), qtd: m[2] ? brNumero(m[2]) : 1, preco: preco ? brNumero(preco[1]) : 0, validade: dataBrParaIso(val) });
    if (out.length >= 200) break;
  }
  return out;
}
// Marcas conhecidas + as que a casa já usou (marca fixa dos itens e marca dos lotes).
const MARCAS = ["Sadia", "Perdigão", "Seara", "Aurora", "Swift", "Friboi", "Catupiry", "Itambé", "Italac", "Piracanjuba", "Nestlé", "Ninho", "Molico", "Elegê", "Parmalat", "Tirolez", "Président", "Vigor", "Danone", "Polenghi", "Scala", "Quatá", "Barilla", "Adria", "Renata", "Galo", "Divella", "Camil", "Tio João", "Prato Fino", "Kicaldo", "Yoki", "Kitano", "Sazón", "Sazon", "BR Spices", "Knorr", "Maggi", "Ajinomoto", "Fugini", "Quero", "Heinz", "Hellmann's", "Pomarola", "Elefante", "Gomes da Costa", "Coqueiro", "Pescador", "Liza", "Soya", "Gallo", "Andorinha", "Borges", "Qualy", "Doriana", "Aviação", "Fleischmann", "Dona Benta", "Pilão", "Melitta", "3 Corações", "Tamanduá Bandeira", "Coca-Cola", "Guaraná Antarctica", "Del Valle", "Natural One", "Ypê", "Omo", "Comfort", "Downy", "Veja", "Pinho Sol", "Finish", "Neve", "Personal", "Scott", "Bombril", "Fiat Lux", "Whiskas", "Royal Canin", "Premier", "GranPlus", "Golden", "Guabi", "Pipicat", "Minuano", "Bauducco", "Wickbold", "Pullman", "Seven Boys", "Visconti", "Predilecta", "Jussara", "Maratá", "Robinson Crusoe", "Limpol", "Havanna", "Montevergine", "Dia", "Qualitá", "Taeq", "Great Value", "Carrefour", "Bom Preço", "Kimberly", "Frimesa", "Batavo", "Nescau", "Toddy", "Pepsi", "Fanta", "Sprite", "Schweppes", "Crystal", "Lindt", "Garoto", "Lacta", "Hershey's", "Arcor", "Marilan", "Piraquê", "Vitarella", "Triunfo", "Tostines", "Club Social", "Sabor Natural", "Mãe Terra", "Jasmine", "Vitao"];
function marcasConhecidas() {
  const daCasa = state.itens.flatMap((i) => [i.marcaFixa, ...(i.lotes || []).map((l) => l.marca)]).filter(Boolean);
  return [...new Set([...daCasa, ...MARCAS])].sort((a, b) => b.length - a.length); // nomes longos primeiro ("BR Spices" antes de "BR")
}
// Separa a marca e o tamanho do nome: "Requeijão Light Catupiry 200g" -> { generico: "Requeijão Light", marca: "Catupiry" }
function separarMarca(nome) {
  let txt = String(nome || "").replace(/\(.*?\)/g, " ");
  let marca = "";
  for (const m of marcasConhecidas()) {
    const re = new RegExp(`(^|[^\\p{L}])${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?=$|[^\\p{L}])`, "iu");
    if (re.test(txt)) { marca = m; txt = txt.replace(re, "$1"); break; }
  }
  const generico = txt
    .replace(/\s*[—–-]\s*pe[çc]a\s*\d+/gi, " ")
    .replace(/(?:\d+\s*[x×]\s*)?\d+(?:[.,]\d+)?\s*(kg|g|gr|ml|l|lt|litros?)\b/gi, " ")
    .replace(/\s+/g, " ").replace(/^[\s,–-]+|[\s,–-]+$/g, "").trim();
  return { marca, generico: clamp(generico || nome, 80) };
}
const pareceLista = (texto) => lerListaCompra(texto).some((x) => x.preco > 0 || x.validade);

function parseNota() {
  const txt = fval("nTexto");
  const nfce = lerTextoNfce(txt);
  const listaToda = nfce.length ? [] : lerListaCompra(txt);
  const lista = listaToda.some((x) => x.preco > 0 || x.validade) ? listaToda : []; // sem preço/validade em algumas linhas também vale
  const base = nfce.length ? nfce : lista.length ? lista : txt.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 200).map((l) => {
    const p = l.split(/\s*[|;]\s*/);
    return { nome: clamp(p[0], 80), qtd: num(p[1], 1), preco: num(p[2], 0), validade: /^\d{4}-\d{2}-\d{2}$/.test(p[3] || "") ? p[3] : "" };
  });
  const rows = base.map((r) => {
    const { marca, generico } = separarMarca(r.nome);
    return { ...r, original: r.nome, marca, nome: generico, tam: tamanhoDoNome(r.nome), validade: r.validade || "", itemId: (melhorItem(generico) || melhorItem(r.nome))?.id || "" };
  });
  $("#notaPreview").innerHTML = rows.length ? `
    ${rows.map((r) => `<div class="card nota-row" style="padding:10px">
      <div class="muted tiny">${esc(r.original)}</div>
      ${r.itemId && (state.atividades || []).some((a) => a.tipo === "compra" && a.itemId === r.itemId && daysUntil(String(a.em).slice(0, 10)) >= -1) ? `<div class="note" style="margin-top:4px">Já tem compra deste item lançada hoje ou ontem — veja o Histórico para não duplicar.</div>` : ""}
      <div class="grid-2" style="margin-top:6px">
        <div><label class="label">Nome do item</label><input class="n-nome" maxlength="80" value="${esc(r.nome)}" /></div>
        <div><label class="label">Marca (vai para o lote)</label><input class="n-marca" maxlength="40" value="${esc(r.marca)}" /></div>
      </div>
      <div class="grid-3" style="margin-top:6px">
        <select class="n-item" aria-label="Item"><option value="">Ignorar esta linha</option><option value="__novo" ${r.itemId ? "" : "selected"}>+ Criar item novo</option>${state.itens.map((i) => opt(i.id, i.nome, i.id === r.itemId)).join("")}</select>
        <input class="n-qtd" type="number" min="0" step="0.5" value="${esc(r.qtd)}" aria-label="Quantidade" />
        <input class="n-preco" type="number" min="0" step="0.01" value="${esc(r.preco)}" aria-label="Preço unitário" />
      </div>
      <div class="grid-3" style="margin-top:6px">
        <div><label class="label">Tamanho de 1 unidade</label><input class="n-tam" type="number" min="0" step="0.001" value="${esc(r.tam?.embQtd ?? "")}" placeholder="ex.: 300" /></div>
        <div><label class="label">Medida</label><select class="n-med">${["g", "kg", "ml", "L", "unid"].map((m) => opt(m, m, m === (r.tam?.embMedida || "g"))).join("")}</select></div>
        <div><label class="label">Validade</label><input class="n-val" type="date" value="${esc(r.validade)}" aria-label="Validade" /></div>
      </div>
      <p class="muted tiny" style="margin:4px 0 0">Peso variável (fatiado na hora)? Quantidade 1, o peso que veio no tamanho e o preço total no preço.</p>
      <input class="n-orig" type="hidden" value="${esc(r.original)}" />
    </div>`).join("")}
    <div class="modal-foot"><span class="muted tiny">Confira o item de destino de cada linha.</span><button type="button" class="btn btn-primary" data-act="nota-save">Lançar no estoque</button></div>` : `<p class="muted small">Nenhuma linha reconhecida.</p>`;
}
async function saveNota() {
  const mercado = clamp(fval("nMercado"), 40);
  const data = fval("nData") || todayISO();
  let n = 0;
  try {
    for (const row of $$(".nota-row")) {
      let itemId = $(".n-item", row).value;
      const qtd = Math.max(0, num($(".n-qtd", row).value));
      const preco = Math.max(0, num($(".n-preco", row).value));
      const val = $(".n-val", row).value;
      const nome = clamp($(".n-nome", row).value, 80) || "Item";
      const marca = clamp($(".n-marca", row).value, 40);
      if (!itemId) continue;
      const tamQ = num($(".n-tam", row).value, 0);
      const tam = tamQ > 0 ? { embQtd: tamQ, embMedida: $(".n-med", row).value } : null;
      if (itemId === "__novo") {
        // mesmo nome de um item que já existe (ex.: outra marca)? usa o existente em vez de duplicar
        const igual = state.itens.find((i) => norm(i.nome) === norm(nome));
        const dias = val ? Math.max(1, daysUntil(val)) : 30; // validade do rótulo define se é despensa (>= 60 dias) ou recorrente
        itemId = igual ? igual.id : await S().add(P(), "itens", novoItem({ nome, conferido: true, validadeDias: dias, ...(tam || {}) }));
      }
      const loteId = qtd > 0 ? await ajustarEstoque(itemId, qtd, val || undefined, marca, tam ? `${fmtNum(tam.embQtd)} ${tam.embMedida}` : "", { semRegistro: true }) : null;
      const itx = itemById(itemId) || { id: itemId, nome };
      const reg = preco > 0 ? registroPreco(itx, preco, { mercado, data, origem: "nota", marca, ...(tam || {}) }) : null;
      const precoId = reg ? await S().add(P(), "historico_precos", reg) : null;
      const inventario = $("#nInventario")?.checked;
      // economia = quanto ficou abaixo do preço-alvo (R$/kg, R$/L ou R$/unid) nessa compra
      const alvo = num(itx.precoAlvo, 0);
      const qtdBase = reg ? num(reg.embQtd, 1) * (FATOR[reg.embMedida] ?? 1) * qtd : 0;
      const economia = reg && alvo > 0 && reg.precoBase && reg.precoBase < alvo ? round2((alvo - reg.precoBase) * qtdBase) : 0;
      registrar(`${inventario ? "Inventário" : "Comprou"} ${fmtNum(qtd)} ${itx.nome || nome}${marca ? " (" + marca + ")" : ""}${preco > 0 ? " · " + brl(preco) : ""}${val ? " · val. " + fmtDate(val) : ""}`,
        { tipo: inventario ? "inventario" : "compra", itemId, qtd, loteId: loteId || null, precoId: precoId || null, valor: round2(preco * qtd), economia });
      n++;
    }
    closeModal();
    toast(`${n} linha(s) lançadas.`);
  } catch (e) { reportErr(e); }
}
function openPrecoModal() {
  openModal(`${modalHead("Registrar preço visto")}
  <form id="precoForm" class="stack">
    <div><label class="label">Item</label><select id="prItem" required>${state.itens.map((i) => opt(i.id, `${i.nome} (${i.unidade})`)).join("")}</select></div>
    <div class="grid-3">
      <div><label class="label">Preço da embalagem (R$)</label><input id="prPreco" type="number" min="0" step="0.01" required /></div>
      <div><label class="label">Tamanho</label><input id="prEmbQtd" type="number" min="0" step="0.01" placeholder="igual ao item" /></div>
      <div><label class="label">Medida</label><select id="prEmbMed"><option value="">igual ao item</option>${MEDIDAS.map((m) => opt(m, m)).join("")}</select></div>
    </div>
    <div class="grid-2">
      <div><label class="label">Onde</label><select id="prMerc">${locaisDaCasa().map((l) => opt(l.nome, l.nome)).join("")}<option value="Outro">Outro</option></select></div>
      <div><label class="label">Data</label><input id="prData" type="date" value="${esc(todayISO())}" /></div>
    </div>
    <div class="modal-foot"><span></span><button type="submit" class="btn btn-primary">Salvar</button></div>
  </form>`);
}
async function savePreco() {
  const it = itemById(fval("prItem"));
  const preco = num(fval("prPreco"));
  if (!it || preco <= 0) return toast("Informe item e preço.", true);
  try {
    const reg = registroPreco(it, preco, { embQtd: fval("prEmbQtd") || undefined, embMedida: fval("prEmbMed") || undefined, mercado: fval("prMerc"), data: fval("prData"), origem: "manual" });
    await S().add(P(), "historico_precos", reg);
    closeModal();
    toast(reg.precoBase ? `Preço registrado: ${fmtBase(reg.precoBase, reg.base)}.` : "Preço registrado.");
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- RÓTULOS
function openRotuloModal() {
  openModal(`${modalHead("Guia de rótulos")}
  <form id="rotuloForm" class="stack">
    <div><label class="label">Marca, produto ou regra</label><input id="roNome" required maxlength="80" placeholder="Ex.: Passata marca X" /></div>
    <div class="grid-2"><div><label class="label">Classificação</label><select id="roTier">${opt("aprovadas", "Aprovada")}${opt("atencao", "Atenção")}${opt("evitar", "Evitar")}</select></div>
    <div><label class="label">O que diz o rótulo</label><input id="roNota" maxlength="160" placeholder="Ex.: só tomate e sal" /></div></div>
    <div class="modal-foot"><span></span><button type="submit" class="btn btn-primary">Adicionar</button></div>
  </form>`);
}
async function saveRotulo() {
  try {
    await S().add(P(), "guia_rotulos", { nome: clamp(fval("roNome"), 80), tier: fval("roTier"), nota: clamp(fval("roNota"), 160), origem: "manual", ...carimbo() });
    closeModal();
  } catch (e) { reportErr(e); }
}

// ---------------------------------------------------------------- AJUSTES
function openSettings() {
  const p = state.pantry;
  const souDono = p.dono === state.user.uid;
  const isoDe = (t) => (t ? (t.toDate ? t.toDate() : new Date(t)).toISOString().slice(0, 10) : null);
  const membros = (p.membros || []).map((uid) => ({ uid, nome: p.membrosInfo?.[uid]?.nome || "Membro", acessoAte: isoDe(p.membrosInfo?.[uid]?.acessoAte) }));
  openModal(`${modalHead("Ajustes da despensa")}
  <form id="settingsForm" class="stack">
    <div><label class="label">Nome</label><input id="sNome" maxlength="40" required value="${esc(p.nome)}" /></div>
    <div class="grid-3">
      <div><label class="label">Bairro</label><input id="sBairro" maxlength="40" value="${esc(p.perfil?.bairro)}" /></div>
      <div><label class="label">Cidade / UF</label><input id="sCidade" maxlength="40" value="${esc(p.perfil?.cidade_uf)}" /></div>
      <div><label class="label">CEP (para o agente)</label><input id="sCep" maxlength="9" value="${esc(p.perfil?.cep)}" /></div>
    </div>
    <div><label class="label">Quanto custa, em média, um delivery para vocês (R$)</label><input id="sDelivery" type="number" min="0" step="1" value="${esc(p.deliveryMedio ?? 60)}" /><p class="muted tiny">Usado para mostrar quanto vocês economizam comendo em casa.</p></div>
    <div><label class="label">Reserva padrão da casa</label><select id="sMeta">
      ${[[0, "Sem reserva (só repor o que acabar)"], [2, "2 semanas"], [4, "1 mês"], [8, "2 meses"], [12, "3 meses"], [26, "6 meses"]].map(([v, l]) => opt(v, l, num(p.metaPadraoSemanas, 12) === v)).join("")}
    </select><p class="muted tiny">Vale para todos os itens de despensa que usam o padrão da casa.</p></div>
    <div class="modal-foot"><span></span><button type="submit" class="btn btn-primary">Salvar</button></div>
  </form>
  <div class="divider" style="margin:18px 0"></div>
  <form id="monitorForm" class="stack-sm">
    <h3>Monitor de preços</h3>
    <label class="check"><input type="checkbox" id="mAtivo" ${p.monitor?.ativo === false ? "" : "checked"} /> <span>Buscar preços automaticamente</span></label>
    <div class="grid-2">
      <div><label class="label">Horário</label><input type="time" id="mHora" value="${esc(p.monitor?.horario || "19:30")}" /></div>
      <div><label class="label">Dias</label><div class="row wrap-row">${["D", "S", "T", "Q", "Q", "S", "S"].map((d, i) => `<label class="radio"><input type="checkbox" name="mDia" value="${i}" ${(p.monitor?.dias || [0, 1, 2, 3, 4, 5, 6]).includes(i) ? "checked" : ""} />${d}</label>`).join("")}</div></div>
    </div>
    <p class="muted tiny">Roda no computador onde o monitor está instalado. Se ele estiver desligado no horário, busca quando ligar, no mesmo dia. Última busca: ${esc(state.dashboard?.atualizadoEm ? fmtDateTime(state.dashboard.atualizadoEm) : "nunca")}.</p>
    <div class="row wrap-row"><button type="submit" class="btn btn-primary btn-sm">Salvar horário</button><button type="button" class="btn btn-outline btn-sm" data-act="notif-ativar">Ativar notificações neste aparelho</button></div>
  </form>
  <div class="divider" style="margin:18px 0"></div>
  <div class="stack-sm">
    <h3>Membros</h3>
    ${membros.map((m) => `<div class="list-row"><span>${esc(m.nome)}${m.uid === p.dono ? ' <span class="pill pill-soft">dono</span>' : ""}${m.acessoAte ? ` <span class="pill pill-promo">até ${esc(fmtDate(m.acessoAte))}</span>` : m.uid !== p.dono ? ' <span class="pill pill-ok">morador</span>' : ""}${m.uid === state.user.uid ? ' <span class="muted tiny">(você)</span>' : ""}</span>
      ${souDono && m.uid !== p.dono ? `<button type="button" class="btn btn-danger btn-sm" data-act="member-remove" data-id="${esc(m.uid)}">Remover</button>` : ""}</div>`).join("")}
    <h3 style="margin-top:14px">Categorias</h3>
    <div class="row wrap-row">${categoriasDaCasa().map((c, i) => `<span class="chip">${esc(c)} <button type="button" class="link small" data-act="cat-del" data-v="${i}" aria-label="Apagar ${esc(c)}">×</button></span>`).join("")}</div>
    <form id="catForm" class="row"><input id="catNova" maxlength="30" required placeholder="Nova categoria (ex.: Lanches)" /><button type="submit" class="btn btn-outline btn-sm">+ Criar</button></form>
    <h3 style="margin-top:14px">Onde vocês compram</h3>
    ${locaisDaCasa().map((l, i) => `<div class="list-row"><span>${esc(l.nome)}${num(l.desconto) ? ` <span class="pill pill-ok">-${fmtNum(l.desconto)}%</span>` : ""}${l.beneficio ? ` <span class="muted tiny">${esc(l.beneficio)}</span>` : ""}</span>
      <button type="button" class="btn btn-ghost btn-sm" data-act="local-del" data-v="${i}" aria-label="Remover">×</button></div>`).join("")}
    <form id="localForm" class="grid-3">
      <input id="lNome" maxlength="30" required placeholder="Ex.: Petz" />
      <input id="lDesc" type="number" min="0" max="90" step="1" placeholder="Desconto %" />
      <input id="lBen" maxlength="60" placeholder="Benefício (ex.: Prime, frete grátis)" />
      <button type="submit" class="btn btn-outline btn-sm">+ Adicionar local</button>
    </form>
    <h3 style="margin-top:14px">Convites</h3>
    <p class="muted tiny">Quem entra fica na despensa até você remover. O link do convite é que vale 7 dias para ser usado.</p>
    <div class="row wrap-row"><select id="convAcesso" style="width:auto">${[[0, "Morador (acesso permanente)"], [1, "Visita: 1 dia"], [7, "1 semana"], [30, "1 mês"], [90, "3 meses"]].map(([v, l]) => opt(v, l)).join("")}</select>
    <button type="button" class="btn btn-outline" data-act="invite">Gerar convite</button></div>
    <div id="inviteBox"></div>
    ${!souDono ? `<button type="button" class="btn btn-danger btn-sm" data-act="leave">Sair desta despensa</button>` : ""}
  </div>
  ${souDono ? `<div class="divider" style="margin:18px 0"></div>
  <form id="agentForm" class="stack-sm">
    <h3>Agente de preços</h3>
    <p class="muted small">Cole aqui o UID da conta própria do agente (Firebase › Authentication). Ele só lê a lista e grava preços e a sugestão do dia — não mexe no estoque nem nos membros.</p>
    <div class="row"><input id="sAgente" maxlength="128" autocomplete="off" spellcheck="false" value="${esc(p.agente || "")}" placeholder="UID do agente (vazio = sem agente)" /><button type="submit" class="btn btn-dark">Salvar</button></div>
    <p class="muted tiny">ID desta despensa (para o comando do agente): <code>${esc(state.pantryId)}</code></p>
  </form>` : ""}`);
}
async function saveSettings() {
  try {
    await S().updatePantry(P(), {
      nome: clamp(fval("sNome"), 40) || state.pantry.nome,
      perfil: { bairro: clamp(fval("sBairro"), 40), cidade_uf: clamp(fval("sCidade"), 40), cep: clamp(fval("sCep"), 9) },
      metaPadraoSemanas: num(fval("sMeta"), 12),
      deliveryMedio: Math.max(0, num(fval("sDelivery"), 60))
    });
    closeModal();
    toast("Ajustes salvos.");
  } catch (e) { reportErr(e); }
}
async function saveLocal() {
  const nome = clamp(fval("lNome"), 30);
  if (!nome) return;
  const atual = locaisDaCasa();
  if (atual.some((l) => norm(l.nome) === norm(nome))) return toast("Esse local já existe.", true);
  try {
    await S().updatePantry(P(), { locais: [...atual, { nome, desconto: Math.min(90, Math.max(0, num(fval("lDesc")))), beneficio: clamp(fval("lBen"), 60) }].slice(0, 30) });
    openSettings();
  } catch (e) { reportErr(e); }
}
async function delLocal(i) {
  const atual = locaisDaCasa();
  if (atual.length <= 1) return toast("Mantenha pelo menos um local.", true);
  try { await S().updatePantry(P(), { locais: atual.filter((_, k) => k !== i) }); openSettings(); } catch (e) { reportErr(e); }
}
async function saveMonitor() {
  const dias = $$("input[name=mDia]:checked").map((c) => num(c.value));
  const horario = /^\d{2}:\d{2}$/.test(fval("mHora")) ? fval("mHora") : "19:30";
  try {
    await S().updatePantry(P(), { monitor: { ativo: $("#mAtivo").checked, horario, dias } });
    toast(dias.length ? "Horário do monitor salvo." : "Nenhum dia marcado: o monitor não vai buscar.");
  } catch (e) { reportErr(e); }
}
async function ativarNotificacoes() {
  if (state.store?.mode !== "cloud") return toast("Notificações só funcionam com login (fora do modo demonstração).", true);
  if (!("Notification" in window) || !("serviceWorker" in navigator)) return toast("Este navegador não aceita notificações. No iPhone, adicione o app à Tela de Início e abra por lá.", true);
  if (!VAPID_KEY) return toast("Falta configurar a chave VAPID no app.js (veja monitor/LEIA-ME.md).", true);
  try {
    if ((await Notification.requestPermission()) !== "granted") return toast("Permissão de notificação negada.", true);
    const reg = await navigator.serviceWorker.register("firebase-messaging-sw.js");
    const m = await import(`https://www.gstatic.com/firebasejs/${FB_VERSION}/firebase-messaging.js`);
    const messaging = m.getMessaging(fb.app);
    const token = await m.getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: reg });
    await fb.fs.setDoc(fb.fs.doc(fb.db, "despensas", P(), "notificacoes", state.user.uid), { token, nome: clamp(state.user.displayName, 40), atualizadoEm: nowISO() });
    m.onMessage(messaging, (msg) => toast(msg.notification?.body || "Novidades nos preços."));
    toast("Notificações ativadas neste aparelho.");
  } catch (e) { reportErr(e); }
}
async function saveCategoria() {
  const nome = clamp(fval("catNova"), 30);
  const atual = categoriasDaCasa();
  if (!nome) return;
  if (atual.some((c) => norm(c) === norm(nome))) return toast("Essa categoria já existe.", true);
  try { await S().updatePantry(P(), { categorias: [...atual, nome].slice(0, 60) }); openSettings(); } catch (e) { reportErr(e); }
}
async function delCategoria(i) {
  const atual = categoriasDaCasa();
  const cat = atual[i];
  if (!cat) return;
  const usando = state.itens.filter((it) => it.categoria === cat);
  if (!confirm(usando.length ? `Apagar "${cat}"? ${usando.length} item(ns) vão para "Outros".` : `Apagar a categoria "${cat}"?`)) return;
  try {
    const nova = atual.filter((_, k) => k !== i);
    if (!nova.includes("Outros")) nova.push("Outros");
    await S().updatePantry(P(), { categorias: nova });
    for (const it of usando) await S().update(P(), "itens", it.id, { categoria: "Outros", ...carimbo() });
    state.filtroCats = state.filtroCats.filter((c) => c !== cat);
    openSettings();
  } catch (e) { reportErr(e); }
}
async function saveAgent() {
  const v = fval("sAgente").trim();
  if (v && !/^[A-Za-z0-9_-]{10,128}$/.test(v)) return toast("UID inválido.", true);
  try {
    await S().updatePantry(P(), { agente: v || null });
    toast(v ? "Agente vinculado." : "Agente removido.");
  } catch (e) { reportErr(e); }
}
async function makeInvite() {
  try {
    const dias = num(fval("convAcesso"), 0);
    const code = await S().createInvite(P(), dias);
    const link = `${location.origin}${location.pathname}?convite=${code}`;
    $("#inviteBox").innerHTML = `<div class="card card-soft stack-sm"><div class="small">Mande para a pessoa. O link funciona uma vez, por 7 dias. Acesso: <strong>${dias ? `até ${fmtDate(addDaysISO(dias))}` : "permanente, até você remover"}</strong>.</div>
      <input readonly value="${esc(link)}" id="inviteLink" /><div class="row"><button type="button" class="btn btn-primary btn-sm" data-act="copy-invite">Copiar link</button><span class="muted tiny">Código: ${esc(code)}</span></div></div>`;
  } catch (e) { reportErr(e); }
}

// ============================================================================
// VOZ — reconhecimento do navegador + regras (sem IA)
// ============================================================================
const NUMEROS = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, quinze: 15, vinte: 20, meia: 0.5, meio: 0.5 };
const UNIDADES = new Set("lata latas pacote pacotes pct caixa caixas caixinha caixinhas unidade unidades unid kg quilo quilos kilo kilos g grama gramas litro litros l pote potes bandeja bandejas cubo cubos porcao porcoes marmita marmitas garrafa garrafas saco sacos vidro vidros duzia duzias fatia fatias rolo rolos".split(" "));
const PALAVRAS_VAZIAS = new Set("o a os as de do da dos das um uma uns umas em no na nos nas com pra para ai la aqui mais todo toda todos todas tudo que ja tambem hoje agora casa nosso nossa meu minha ta esta estao tao ainda so eu nos gente ele ela agente".split(" "));
const VERBOS = [
  { kind: "acabando", re: /\b(quase acabando|(?:ta|esta|estao|tao) acabando|acabando|(?:ta|esta) no fim|terminando)\b/ },
  { kind: "acabou", re: /\b(acabou|acabaram|terminou|terminaram|nao tem mais|zerou|zeraram)\b/ },
  { kind: "comprei", re: /\b(comprei|compramos|chegou|chegaram|repus|repusemos|ganhei|ganhamos)\b/ },
  { kind: "usei", re: /\b(usei|usamos|gastei|gastamos|consumi|consumimos|comi|comemos|tirei|tiramos|descongelei|descongelamos|abri|abrimos)\b/ },
  { kind: "lista", re: /\b(coloca|coloque|adiciona|adicione|bota|bote|poe|ponha|inclui|inclua)\b|\bprecisa comprar\b|\bpra comprar\b|\bfalta\b|\bfaltando\b/ },
  { kind: "tem", re: /\b(tem de novo|reabasteci|reabastecemos)\b/ }
];
const ROTULO_ACAO = { acabou: "Acabou", acabando: "Acabando", comprei: "Comprei", usei: "Usei", lista: "Pôr na lista", tem: "Tem de novo" };
const radical = (w) => w.replace(/(oes|aes)$/, "ao").replace(/(ns)$/, "m").replace(/s$/, "");
const tokens = (s) => norm(s).replace(/[^a-z0-9 ]/g, " ").split(" ").filter((w) => w && !PALAVRAS_VAZIAS.has(w) && !UNIDADES.has(w)).map(radical);

function melhorAlvo(frase, segOriginal, kind) {
  const pt = tokens(frase);
  if (!pt.length) return null;
  const querPronto = /\b(marmita|marmitas|cubo|cubos|porcao|porcoes|pronta|pronto)\b/.test(segOriginal);
  const cands = [
    ...state.itens.map((i) => ({ col: "itens", id: i.id, nome: i.nome })),
    ...(["usei", "acabou", "comprei"].includes(kind) ? state.prontos.map((p) => ({ col: "prontos", id: p.id, nome: p.nome })) : [])
  ];
  let best = null;
  for (const c of cands) {
    const ct = tokens(c.nome);
    if (!ct.length) continue;
    const hits = ct.filter((t) => pt.includes(t)).length;
    if (!hits) continue;
    let score = hits / ct.length + 0.3 * (hits / pt.length);
    if (c.col === "prontos" && querPronto) score += 0.5;
    if (c.col === "itens" && querPronto) score -= 0.2;
    if (!best || score > best.score) best = { ...c, score };
  }
  return best && best.score >= 0.45 ? best : null;
}
function melhorItem(nome) {
  const r = melhorAlvo(nome, "", "lista");
  return r && r.col === "itens" ? itemById(r.id) : null;
}

function interpretarFala(texto) {
  const t = norm(texto).replace(/[.;!?]/g, ",");
  const segs = t.split(/,|\be\b|\btambem\b|\bdepois\b/).map((s) => s.trim()).filter(Boolean);
  const acoes = [], naoEntendi = [];
  let ultimoVerbo = null;
  for (const seg of segs) {
    let kind = null, resto = seg;
    for (const v of VERBOS) {
      const m = resto.match(v.re);
      if (m) { kind = v.kind; resto = resto.slice(0, m.index) + " " + resto.slice(m.index + m[0].length); break; }
    }
    if (kind === "lista") resto = resto.replace(/\b(na|a)?\s*lista( de compras)?\b/g, " ");
    if (!kind) kind = ultimoVerbo;
    if (!kind) { naoEntendi.push(seg); continue; }
    ultimoVerbo = kind;
    let qtd = null;
    const keep = [];
    for (const w of resto.split(/\s+/).filter(Boolean)) {
      if (qtd === null && /^\d+([.,]\d+)?$/.test(w)) { qtd = num(w); continue; }
      if (qtd === null && NUMEROS[w] !== undefined) { qtd = NUMEROS[w]; continue; }
      keep.push(w);
    }
    const alvo = melhorAlvo(keep.join(" "), seg, kind);
    if (!alvo) { naoEntendi.push(seg); continue; }
    acoes.push({ kind, col: alvo.col, id: alvo.id, nome: alvo.nome, qtd: qtd ?? 1 });
  }
  return { acoes, naoEntendi };
}

let recog = null;
function openVoiceModal() {
  const temVoz = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  openModal(`${modalHead("Falar com a despensa")}
  <div class="stack" style="text-align:center">
    ${temVoz ? `<button type="button" class="mic" id="micBtn" data-act="mic" aria-label="Gravar">🎤</button><div class="muted small" id="micHint">Toque e fale. Ex.: "acabou o leite e o requeijão, comprei 4 latas de milho, usei 2 cubos de carne moída"</div>`
    : `<div class="note">Este navegador não tem reconhecimento de voz. Digite o comando abaixo (no celular, o microfone do teclado também funciona).</div>`}
    <textarea id="vozTexto" rows="3" maxlength="20000" placeholder="O que mudou na despensa?" style="text-align:left"></textarea>
    <button type="button" class="btn btn-outline" data-act="voz-interpretar">Interpretar</button>
    <div id="vozPreview" style="text-align:left"></div>
  </div>`);
}
function startVoice() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;
  if (recog) return stopVoice();
  recog = new SR();
  recog.lang = "pt-BR";
  recog.interimResults = true;
  recog.continuous = false;
  let finalTxt = $("#vozTexto").value ? $("#vozTexto").value + ", " : "";
  recog.onresult = (ev) => {
    let interim = "";
    for (let i = ev.resultIndex; i < ev.results.length; i++) {
      const r = ev.results[i];
      if (r.isFinal) finalTxt += r[0].transcript + " "; else interim += r[0].transcript;
    }
    const box = $("#vozTexto");
    if (box) box.value = (finalTxt + interim).trim();
  };
  recog.onerror = (e) => { if (e.error === "not-allowed") toast("Permita o uso do microfone para este site.", true); };
  recog.onend = () => {
    recog = null;
    $("#micBtn")?.classList.remove("listening");
    if ($("#vozTexto")?.value.trim()) previewVoz();
  };
  $("#micBtn")?.classList.add("listening");
  recog.start();
}
function stopVoice() { try { recog?.stop(); } catch {} recog = null; }
function previewVoz() {
  const texto = fval("vozTexto");
  if (pareceLista(texto)) { // lista de compras com preço/validade: vai para o lançamento de nota
    openNotaModal();
    $("#nTexto").value = texto;
    parseNota();
    return toast("Reconheci uma lista de compras — confira e toque em Lançar no estoque.");
  }
  const { acoes, naoEntendi } = interpretarFala(texto);
  state._vozAcoes = acoes;
  $("#vozPreview").innerHTML = `
    ${acoes.length ? `<div class="card stack-sm"><div class="strong small">Entendi assim — desmarque o que estiver errado:</div>
      ${acoes.map((a, i) => `<label class="check"><input type="checkbox" class="voz-ok" data-i="${i}" checked /><span><span class="strong">${esc(ROTULO_ACAO[a.kind])}</span>${["comprei", "usei"].includes(a.kind) ? " " + fmtNum(a.qtd) : ""} · ${esc(a.nome)}${a.col === "prontos" ? ' <span class="muted tiny">(pronto)</span>' : ""}</span></label>`).join("")}
      <button type="button" class="btn btn-primary" data-act="voz-aplicar">Aplicar</button></div>` : ""}
    ${naoEntendi.length ? `<div class="note" style="margin-top:8px">Não entendi: ${esc(naoEntendi.join(" / "))}. Tente "acabou X", "comprei 2 X", "usei 1 X", "põe X na lista".</div>` : ""}`;
}
async function aplicarVoz() {
  const marcadas = $$(".voz-ok").filter((c) => c.checked).map((c) => state._vozAcoes[num(c.dataset.i)]).filter(Boolean);
  for (const a of marcadas) {
    if (a.col === "prontos") {
      if (a.kind === "usei") await ajustarPronto(a.id, -a.qtd);
      else if (a.kind === "acabou") await ajustarPronto(a.id, -9999);
      else if (a.kind === "comprei") await ajustarPronto(a.id, a.qtd);
      continue;
    }
    if (a.kind === "acabou") await marcarAcabou(a.id);
    else if (a.kind === "acabando") {
      const it = itemById(a.id);
      if (it && tipoDe(it) === "recorrente") await setEstado(a.id, "acabando"); else await porNaLista(a.id);
    } else if (a.kind === "comprei") await ajustarEstoque(a.id, a.qtd);
    else if (a.kind === "usei") await ajustarEstoque(a.id, -a.qtd);
    else if (a.kind === "lista") await porNaLista(a.id);
    else if (a.kind === "tem") await setEstado(a.id, "tem");
  }
  closeModal();
  toast(`${marcadas.length} alteração(ões) aplicadas.`);
}

// ============================================================================
// EVENTOS (delegação — nada de onclick com dados no HTML)
// ============================================================================
document.addEventListener("click", async (ev) => {
  if (state.catOpen && !ev.target.closest(".dd")) { state.catOpen = false; renderTab(); }
  const el = ev.target.closest("[data-act]");
  if (!el) {
    // clicar fora do quadro não fecha mais (evita perder o que estava fazendo)
    return;
  }
  const act = el.dataset.act, id = el.dataset.id, v = el.dataset.v;
  switch (act) {
    case "login-google": return loginGoogle();
    case "auth-mode": return setAuthMode(el.dataset.mode);
    case "demo": return startSession(createMemoryStore());
    case "logout": return logout();
    case "open-pantry": return openPantry(id);
    case "switch-pantry": return goPantries();
    case "tab": return setTab(el.dataset.tab);
    case "filtro-tipo": state.filtroTipo = v; return renderTab();
    case "ordem": state.ordem = v; return renderTab();
    case "cat-toggle": state.catOpen = !state.catOpen; return renderTab();
    case "cat-clear": state.filtroCats = []; return renderTab();
    case "estado": return setEstado(id, v);
    case "ajustar": return ajustarEstoque(id, num(v));
    case "acabou": return marcarAcabou(id);
    case "lista-add": return porNaLista(id);
    case "comprei": {
      const inp = $(`[data-qtd-for="${CSS.escape(id)}"]`);
      return ajustarEstoque(id, Math.max(0, num(inp?.value, 1)) || 1);
    }
    case "item-new": return openModal(`${modalHead("Adicionar item")}<div class="stack"><button type="button" class="btn btn-primary btn-block" data-act="catalog">Do catálogo (já vem com validade e conservação)</button><button type="button" class="btn btn-outline btn-block" data-act="item-new-blank">Criar à mão</button></div>`);
    case "item-new-blank": return openItemModal(null);
    case "item-edit": return openItemModal(id);
    case "item-del":
      if (confirm("Excluir este item?")) { try { await S().remove(P(), "itens", id); closeModal(); } catch (e) { reportErr(e); } }
      return;
    case "lote-add": return $("#lotesBox").insertAdjacentHTML("beforeend", loteRow(1, ""));
    case "lote-del": return el.closest(".lote-row")?.remove();
    case "catalog": return openCatalogModal(false);
    case "pronto-new": return openProntoModal(null);
    case "pronto-edit": return openProntoModal(id);
    case "pronto-ajustar": return ajustarPronto(id, num(v));
    case "pronto-del":
      if (confirm("Excluir este preparo?")) { try { await S().remove(P(), "prontos", id); closeModal(); } catch (e) { reportErr(e); } }
      return;
    case "receita-new": return openReceitaModal(null);
    case "receita-edit": return openReceitaModal(id);
    case "receita-fiz": return openFizModal(id);
    case "receita-faltantes": {
      const r = state.receitas.find((x) => x.id === id);
      const f = r ? analisaReceita(r).filter((x) => x.itemId) : [];
      for (const x of f) await porNaLista(x.itemId);
      return toast(`${f.length} item(ns) na lista.`);
    }
    case "receita-del":
      if (confirm("Excluir esta receita?")) { try { await S().remove(P(), "receitas", id); closeModal(); } catch (e) { reportErr(e); } }
      return;
    case "ing-add": return $("#ingBox").insertAdjacentHTML("beforeend", ingRow());
    case "ing-del": return el.closest(".ing-row")?.remove();
    case "nota": return openNotaModal();
    case "nota-parse": return parseNota();
    case "nota-save": state._modalSujo = false; return saveNota();
    case "preco-novo": return state.itens.length ? openPrecoModal() : toast("Cadastre itens primeiro.");
    case "rotulo-new": return openRotuloModal();
    case "rotulo-aprovar": try { await S().update(P(), "guia_rotulos", id, { tier: "aprovadas", ...carimbo() }); } catch (e) { reportErr(e); } return;
    case "rotulo-del": try { await S().remove(P(), "guia_rotulos", id); } catch (e) { reportErr(e); } return;
    case "settings": return openSettings();
    case "invite": return makeInvite();
    case "ativ-desfazer": return desfazerCompra(id);
    case "periodo": state.periodo = num(v, 30); return renderTab();
    case "receitas-base": return openReceitasBase();
    case "comemos-em-casa": return comemosEmCasa();
    case "usar-consumo": try { await S().update(P(), "itens", id, { consumoSemanal: num(v), ...carimbo() }); toast("Consumo atualizado."); } catch (e) { reportErr(e); } return;
    case "ativ-del":
      if (confirm("Apagar só esta linha do histórico? (o estoque não muda)")) { try { await S().remove(P(), "atividades", id); } catch (e) { reportErr(e); } }
      return;
    case "notif-ativar": return ativarNotificacoes();
    case "local-del": return delLocal(num(v));
    case "cat-del": return delCategoria(num(v));
    case "copy-invite": try { await navigator.clipboard.writeText(fval("inviteLink")); toast("Link copiado."); } catch { $("#inviteLink").select(); } return;
    case "member-remove":
      if (confirm("Remover esta pessoa da despensa?")) { try { await S().removeMember(P(), id); toast("Removido."); closeModal(); } catch (e) { reportErr(e); } }
      return;
    case "leave":
      if (confirm("Sair desta despensa? Você precisará de um novo convite para voltar.")) { try { await S().leavePantry(P()); goPantries(); } catch (e) { reportErr(e); } }
      return;
    case "voice-open": return openVoiceModal();
    case "mic": return startVoice();
    case "voz-interpretar": return previewVoz();
    case "voz-aplicar": state._modalSujo = false; return aplicarVoz();
    case "modal-close": return closeModal();
  }
});

document.addEventListener("submit", (ev) => {
  const f = ev.target;
  state._modalSujo = false; // salvar não pede confirmação
  const handlers = {
    emailForm: loginEmail,
    createForm: createPantry,
    joinForm: joinPantry
  };
  if (handlers[f.id]) return handlers[f.id](ev);
  ev.preventDefault();
  const modalHandlers = {
    itemForm: () => saveItem(f),
    catalogForm: () => saveCatalog(f),
    prontoForm: () => savePronto(f),
    receitaForm: () => saveReceita(f),
    fizForm: () => saveFiz(f),
    precoForm: () => savePreco(),
    rotuloForm: () => saveRotulo(),
    settingsForm: () => saveSettings(),
    agentForm: () => saveAgent(),
    localForm: () => saveLocal(),
    catForm: () => saveCategoria(),
    receitasBaseForm: () => saveReceitasBase(f),
    monitorForm: () => saveMonitor()
  };
  modalHandlers[f.id]?.();
});

document.addEventListener("input", (ev) => {
  if ($("#modalBox").contains(ev.target)) state._modalSujo = true;
  if (ev.target.id === "nTexto") {
    clearTimeout(state._notaT);
    state._notaT = setTimeout(() => { if (fval("nTexto").trim()) parseNota(); }, 500);
    return;
  }
  if (ev.target.dataset.input === "cat-busca") {
    const q = norm(ev.target.value);
    $$(".dd-opt").forEach((o) => o.classList.toggle("hidden", !o.dataset.nome.includes(q)));
    return;
  }
  if (ev.target.dataset.input === "busca") {
    state.busca = ev.target.value;
    const pos = ev.target.selectionStart;
    $("#tabContent").innerHTML = ({ guia: renderGuia, historico: renderHistorico }[state.tab] || renderEstoque)();
    const box = $("[data-input=busca]");
    if (box) { box.focus(); box.setSelectionRange(pos, pos); }
  }
});
document.addEventListener("change", (ev) => {
  if (ev.target.dataset.change === "cat") {
    const c = ev.target.value;
    state.filtroCats = ev.target.checked ? [...new Set([...state.filtroCats, c])] : state.filtroCats.filter((x) => x !== c);
    const q = $("[data-input=cat-busca]")?.value || "";
    ev.target.blur();
    renderTab();
    const box = $("[data-input=cat-busca]");
    if (box && q) { box.value = q; box.dispatchEvent(new Event("input", { bubbles: true })); }
  }
});
document.addEventListener("keydown", (ev) => { if (ev.key === "Escape" && !$("#modal").classList.contains("hidden")) closeModal(); });

// Exposto só para testes automatizados (não altera dados).
window.__despensa = { interpretarFala, statusDe, metaDe, tipoDe, consumirLotes, state };

boot();
