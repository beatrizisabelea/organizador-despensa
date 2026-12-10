"""Monitor de preços do Organizador de Despensa — roda no seu computador, sem IA e sem custo.

O Agendador de Tarefas do Windows chama este script a cada hora. Ele lê no app o horário e
os dias configurados (Ajustes › Monitor de preços) e só faz a busca quando estiver na hora.
Uso:  python monitor_precos.py            (respeita o agendamento do app)
      python monitor_precos.py --forcar   (busca agora)
"""
import json, re, sys, statistics, unicodedata, logging
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo
import requests
from urllib.parse import quote

AQUI = Path(__file__).resolve().parent
CFG = json.loads((AQUI / "config.json").read_text(encoding="utf-8"))
TZ = ZoneInfo("America/Sao_Paulo")
API_KEY = CFG["firebase_api_key"]
PROJ = CFG.get("firebase_project", "planejamento-despensa")
PID = CFG["despensa_id"]
BASE = f"https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/despensas/{PID}"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
      "Accept": "application/json", "Accept-Language": "pt-BR,pt;q=0.9"}
logging.basicConfig(filename=AQUI / "monitor.log", level=logging.INFO, format="%(asctime)s %(message)s", encoding="utf-8")
def log(msg):
    logging.info(msg)
    try: print(msg, flush=True)  # também mostra na tela quando rodado à mão
    except Exception: pass

# ---------------------------------------------------------------- Firestore REST
def login():
    r = requests.post(f"https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key={API_KEY}",
                      json={"email": CFG["agente_email"], "password": CFG["agente_senha"], "returnSecureToken": True}, timeout=20)
    r.raise_for_status()
    return {"Authorization": "Bearer " + r.json()["idToken"]}

def de_fs(v):
    if "mapValue" in v: return {k: de_fs(x) for k, x in v["mapValue"].get("fields", {}).items()}
    if "arrayValue" in v: return [de_fs(x) for x in v["arrayValue"].get("values", [])]
    if "integerValue" in v: return int(v["integerValue"])
    if "doubleValue" in v: return float(v["doubleValue"])
    if "nullValue" in v: return None
    for k in ("stringValue", "booleanValue", "timestampValue"):
        if k in v: return v[k]
    return None

def para_fs(x):
    if x is None: return {"nullValue": None}
    if isinstance(x, bool): return {"booleanValue": x}
    if isinstance(x, int): return {"integerValue": str(x)}
    if isinstance(x, float): return {"doubleValue": x}
    if isinstance(x, dict): return {"mapValue": {"fields": {k: para_fs(v) for k, v in x.items()}}}
    if isinstance(x, (list, tuple)): return {"arrayValue": {"values": [para_fs(v) for v in x]}}
    return {"stringValue": str(x)}

def doc(h, caminho=""):
    r = requests.get(BASE + caminho, headers=h, timeout=20)
    if r.status_code == 404: return None
    r.raise_for_status()
    return {k: de_fs(v) for k, v in r.json().get("fields", {}).items()}

def colecao(h, nome):
    out, token = [], None
    while True:
        r = requests.get(f"{BASE}/{nome}", headers=h, params={"pageSize": 300, **({"pageToken": token} if token else {})}, timeout=20)
        r.raise_for_status()
        j = r.json()
        for d in j.get("documents", []):
            o = {k: de_fs(v) for k, v in d.get("fields", {}).items()}
            o["id"] = d["name"].rsplit("/", 1)[1]
            out.append(o)
        token = j.get("nextPageToken")
        if not token: return out

def gravar(h, caminho, dados):
    r = requests.patch(f"{BASE}/{caminho}", headers=h, json={"fields": {k: para_fs(v) for k, v in dados.items()}}, timeout=20)
    r.raise_for_status()

def criar(h, colecao_nome, dados):
    r = requests.post(f"{BASE}/{colecao_nome}", headers=h, json={"fields": {k: para_fs(v) for k, v in dados.items()}}, timeout=20)
    r.raise_for_status()

# ---------------------------------------------------------------- agendamento (definido no app)
def esta_na_hora(despensa, painel):
    m = despensa.get("monitor") or {}
    if not m.get("ativo", True): return False, "monitor desligado no app"
    agora = datetime.now(TZ)
    dia_js = (agora.weekday() + 1) % 7  # 0 = domingo, como no app
    if dia_js not in (m.get("dias") or [0, 1, 2, 3, 4, 5, 6]): return False, "hoje não é dia de busca"
    hh, mm = (m.get("horario") or "19:30").split(":")
    if agora < agora.replace(hour=int(hh), minute=int(mm), second=0, microsecond=0): return False, "ainda não é o horário"
    ultimo = (painel or {}).get("atualizadoEm")
    if ultimo and datetime.fromisoformat(ultimo.replace("Z", "+00:00")).astimezone(TZ).date() == agora.date():
        return False, "já rodou hoje"
    return True, ""

# ---------------------------------------------------------------- regras do app (iguais ao app.js)
def n(v, d=0.0):
    try: return float(str(v).replace(",", ".")) if v not in (None, "") else d
    except ValueError: return d

def tipo(it):
    if it.get("tipo") in ("despensa", "recorrente"): return it["tipo"]
    if it.get("armazenamento") == "geladeira": return "recorrente"
    return "despensa" if n(it.get("validadeDias")) >= 60 else "recorrente"

def meta(it, despensa):
    if it.get("metaModo") == "fixa": return n(it.get("metaFixa"))
    sem = n(it.get("metaSemanas")) if it.get("metaModo") == "semanas" else n(despensa.get("metaPadraoSemanas"), 12)
    return n(it.get("consumoSemanal")) * sem

def status(it, despensa):
    if tipo(it) == "recorrente":
        if it.get("estado") == "acabou" or it.get("naLista"): return "comprar"
        return "promo" if it.get("estado") == "acabando" else "ok"
    if not it.get("conferido"): return "ok"
    e, m = n(it.get("estoque")), meta(it, despensa)
    if it.get("naLista") or (m > 0 and e <= m / 3) or (m <= 0 and e <= 0): return "comprar"
    return "promo" if m > 0 and e <= m / 2 else "ok"

# ---------------------------------------------------------------- preço por medida
FATOR = {"g": 0.001, "kg": 1, "ml": 0.001, "l": 1, "unid": 1}
BASE_DE = {"g": "kg", "kg": "kg", "ml": "L", "l": "L", "unid": "unid"}
RE_TAM = re.compile(r"(?:(\d+)\s*[x×]\s*)?(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|lt|litros?)\b", re.I)

def tamanho_do_nome(nome):
    m = RE_TAM.search(nome or "")
    if not m: return None
    mult = int(m.group(1) or 1)
    un = m.group(3).lower()
    un = {"gr": "g", "lt": "l", "litro": "l", "litros": "l"}.get(un, un)
    return mult * float(m.group(2).replace(",", ".")), un

def preco_base(preco, nome_produto, it):
    t = tamanho_do_nome(nome_produto)
    if t:
        qtd, un = t
        return round(preco / (qtd * FATOR[un]), 2), BASE_DE[un]
    med = (it.get("embMedida") or "unid").lower()
    qtd = n(it.get("embQtd"), 1) or 1
    return round(preco / (qtd * FATOR.get(med, 1)), 2), BASE_DE.get(med, "unid")

def norm(s):
    return unicodedata.normalize("NFD", str(s or "").lower()).encode("ascii", "ignore").decode()

def relevante(produto, it):
    nome = norm(produto)
    termos = [t[:5] for t in re.findall(r"[a-z]{3,}", norm(re.sub(r"\(.*?\)", "", it["nome"]))) if t not in ("com", "sem", "para", "congelado", "congelada")]
    if termos and sum(t in nome for t in termos) / len(termos) < 0.6: return False
    if it.get("marcaFixa") and norm(it["marcaFixa"]) not in nome: return False
    for proibido in re.findall(r"(?:nunca|evitar|sem)\s+([a-z]{4,})", norm(it.get("criterio"))):
        if proibido[:5] in nome: return False
    return True

# ---------------------------------------------------------------- lojas
def busca_vtex(loja, termo):
    r = requests.get(f"{loja['url'].rstrip('/')}/api/catalog_system/pub/products/search",
                     params={"ft": termo, "_from": 0, "_to": 14}, headers=UA, timeout=20)
    r.raise_for_status()
    yield from ler_vtex(r.json())

def ler_vtex(dados):
    for p in dados:
        for item in p.get("items", [])[:1]:
            for s in item.get("sellers", [])[:1]:
                o = s.get("commertialOffer", {})
                if o.get("AvailableQuantity", 0) > 0 and o.get("Price"):
                    yield {"nome": p.get("productName", ""), "marca": p.get("brand", ""), "preco": float(o["Price"]), "link": p.get("link", "")}

def busca_mercadolivre(loja, termo):
    r = requests.get("https://api.mercadolibre.com/sites/MLB/search", params={"q": termo, "limit": 15}, headers=UA, timeout=20)
    r.raise_for_status()
    for p in r.json().get("results", []):
        yield {"nome": p.get("title", ""), "marca": "", "preco": float(p.get("price") or 0), "link": p.get("permalink", "")}

# ---- lojas pelo navegador Edge do Windows (para sites que bloqueiam acesso automático)
_pw = _ctx = None
_paginas = {}

def pagina(origem):
    global _pw, _ctx
    if _ctx is None:
        from playwright.sync_api import sync_playwright
        _pw = sync_playwright().start()
        nav = _pw.chromium.launch(channel=CFG.get("navegador", "msedge"), headless=not CFG.get("navegador_visivel", False))
        _ctx = nav.new_context(locale="pt-BR", viewport={"width": 1280, "height": 900})
    if origem not in _paginas:
        pg = _ctx.new_page()
        pg.goto(origem, wait_until="domcontentloaded", timeout=45000)
        pg.wait_for_timeout(3000)
        _paginas[origem] = pg
    return _paginas[origem]

def busca_vtex_navegador(loja, termo):
    base = loja["url"].rstrip("/")
    pg = pagina(base)
    url = f"{base}/api/catalog_system/pub/products/search?ft={quote(termo)}&_from=0&_to=14"
    dados = pg.evaluate("""async (u) => { const r = await fetch(u, { headers: { Accept: 'application/json' } });
                           if (!r.ok) throw new Error('HTTP ' + r.status); return await r.json(); }""", url)
    yield from ler_vtex(dados)

def busca_mercadolivre_navegador(loja, termo):
    pg = pagina("https://www.mercadolivre.com.br")
    pg.goto("https://lista.mercadolivre.com.br/" + quote(termo.replace(" ", "-")), wait_until="domcontentloaded", timeout=45000)
    pg.wait_for_timeout(2000)
    itens = pg.evaluate(r"""() => [...document.querySelectorAll('.poly-card, li.ui-search-layout__item')].slice(0, 15).map(c => {
        const t = c.querySelector('.poly-component__title, .ui-search-item__title');
        const a = c.querySelector('a[href]');
        const cur = c.querySelector('.poly-price__current') || c.querySelector('.andes-money-amount');
        const f = (cur?.querySelector('.andes-money-amount__fraction')?.textContent || '').replace(/\./g, '');
        const ct = cur?.querySelector('.andes-money-amount__cents')?.textContent || '0';
        return { nome: (t?.textContent || '').trim(), link: a?.href || '', preco: parseFloat(f + '.' + ct) || 0 };
    })""")
    for i in itens:
        if i["nome"] and i["preco"] > 0:
            yield {"nome": i["nome"], "marca": "", "preco": float(i["preco"]), "link": i["link"]}

def fechar_navegador():
    if _pw:
        try: _pw.stop()
        except Exception: pass

BUSCAS = {"vtex": busca_vtex, "mercadolivre": busca_mercadolivre,
          "vtex-navegador": busca_vtex_navegador, "mercadolivre-navegador": busca_mercadolivre_navegador}

def termo_de(it):
    return " ".join(x for x in [re.sub(r"\(.*?\)", "", it["nome"]).strip(), it.get("marcaFixa") or ""] if x)

# ---------------------------------------------------------------- notificação no app (FCM)
def notificar(h, titulo, texto):
    sa = AQUI / CFG.get("fcm_conta_servico", "conta-servico-fcm.json")
    if not sa.exists():
        log("sem conta de serviço do FCM: notificação não enviada"); return
    from google.oauth2 import service_account
    from google.auth.transport.requests import Request
    cred = service_account.Credentials.from_service_account_file(str(sa), scopes=["https://www.googleapis.com/auth/firebase.messaging"])
    cred.refresh(Request())
    for d in colecao(h, "notificacoes"):
        if not d.get("token"): continue
        r = requests.post(f"https://fcm.googleapis.com/v1/projects/{PROJ}/messages:send",
                          headers={"Authorization": f"Bearer {cred.token}"},
                          json={"message": {"token": d["token"], "notification": {"title": titulo, "body": texto[:400]},
                                            "webpush": {"fcm_options": {"link": CFG.get("app_url", "")}}}}, timeout=20)
        log(f"notificação para {d.get('nome', d['id'])}: {r.status_code}")

# ---------------------------------------------------------------- principal
def main():
    h = login()
    despensa = doc(h)
    painel = doc(h, "/dashboard_diario/hoje")
    pode, motivo = esta_na_hora(despensa, painel)
    if not pode and "--forcar" not in sys.argv:
        log(f"nada a fazer: {motivo}"); return
    itens = colecao(h, "itens")
    hist = colecao(h, "historico_precos")
    locais = {norm(l.get("nome")): l for l in (despensa.get("locais") or [])}
    lojas = [l for l in CFG["lojas"] if l.get("ativa", True)]
    hoje = datetime.now(TZ).date().isoformat()
    limite = (datetime.now(TZ) - timedelta(days=60)).date().isoformat()

    alvo_de = {}
    for it in itens:
        if it.get("precoAlvo"): alvo_de[it["id"]] = n(it["precoAlvo"]); continue
        vals = [n(x.get("precoBase")) for x in hist if x.get("itemId") == it["id"] and x.get("precoBase") and str(x.get("data", "")) >= limite]
        if vals: alvo_de[it["id"]] = statistics.median(vals)

    comprar, ofertas, falhas = [], [], set()
    por_loja = {}  # loja -> {itemId: oferta}
    for it in itens:
        st = status(it, despensa)
        if st not in ("comprar", "promo"): continue
        melhores = []
        for loja in lojas:
            try:
                for p in BUSCAS[loja["tipo"]](loja, termo_de(it)):
                    if not relevante(p["nome"], it): continue
                    desc = n((locais.get(norm(loja["nome"])) or {}).get("desconto"))
                    preco = round(p["preco"] * (1 - desc / 100), 2)
                    pb, base = preco_base(preco, p["nome"], it)
                    melhores.append({**p, "preco": preco, "precoBase": pb, "base": base, "mercado": loja["nome"]})
            except Exception as e:
                falhas.add(loja["nome"]); log(f"{loja['nome']} falhou para {it['nome']}: {e}")
        if not melhores: continue
        melhores.sort(key=lambda x: x["precoBase"])
        top = melhores[0]
        for m in melhores:
            por_loja.setdefault(m["mercado"], {}).setdefault(it["id"], m)
        criar(h, "historico_precos", {"itemId": it["id"], "nome": it["nome"], "preco": top["preco"], "embQtd": 1.0, "embMedida": "unid",
                                      "precoBase": top["precoBase"], "base": top["base"], "mercado": top["mercado"], "data": hoje,
                                      "origem": "monitor", "por": "Monitor", "criadoEm": datetime.now(TZ).isoformat()})
        if st == "comprar":
            comprar.append((it, top))
        elif it["id"] in alvo_de and top["precoBase"] < alvo_de[it["id"]]:
            ofertas.append({"itemId": it["id"], "nome": it["nome"], "mercado": top["mercado"], "preco": top["precoBase"],
                            "precoAlvo": round(alvo_de[it["id"]], 2), "motivo": f"{top['nome']} — {top['preco']:.2f} a embalagem", "link": top["link"]})

    pedido = {}
    if comprar:
        ids = [it["id"] for it, _ in comprar]
        def nota(loja):
            ofs = por_loja.get(loja, {})
            return (-sum(i in ofs for i in ids), sum(ofs[i]["preco"] for i in ids if i in ofs))
        escolhida = min(por_loja, key=nota)
        ofs = por_loja[escolhida]
        itens_ped = [{"itemId": it["id"], "nome": it["nome"], "marca": ofs[it["id"]]["marca"], "mercado": escolhida,
                      "preco": ofs[it["id"]]["preco"], "unidadePreco": f"R$ {ofs[it['id']]['precoBase']:.2f}/{ofs[it['id']]['base']}",
                      "link": ofs[it["id"]]["link"]} for it, _ in comprar if it["id"] in ofs]
        fora = [it["nome"] for it, _ in comprar if it["id"] not in ofs]
        pedido = {"mercado": escolhida, "totalEstimado": round(sum(x["preco"] for x in itens_ped), 2), "itens": itens_ped,
                  "observacao": ("Sem preço nesta loja: " + ", ".join(fora)) if fora else ""}

    avisos = [f"Não consegui ler: {', '.join(sorted(falhas))}"] if falhas else []
    gravar(h, "dashboard_diario/hoje", {"atualizadoEm": datetime.now(TZ).isoformat(), "pedidoSugerido": pedido, "ofertas": ofertas[:30], "avisos": avisos})
    log(f"ok: {len(comprar)} para comprar, {len(ofertas)} ofertas, falhas: {sorted(falhas)}")

    if comprar or ofertas:
        partes = []
        if pedido: partes.append(f"{len(pedido['itens'])} itens no {pedido['mercado']} (R$ {pedido['totalEstimado']:.2f})")
        if ofertas: partes.append(f"{len(ofertas)} promoção(ões): " + ", ".join(o["nome"] for o in ofertas[:3]))
        notificar(h, "Despensa: compras de hoje", " · ".join(partes))

if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        log(f"ERRO: {e}"); raise
    finally:
        fechar_navegador()
