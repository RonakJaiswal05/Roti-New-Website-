"""
Roti Bank Website 2.0 — demo build.

Assembles src/pages/*.html with the shared partials (head, header, footer)
and fills every {{fact:...}} token from src/data/facts.json, so one fact
sheet drives every figure on every page. Output goes to site/, which is
what gets deployed.

    python build.py          preview build: demo bar, payments in demo mode, noindex
    python build.py --live   go-live build: no demo bar, real payments, indexable
    python build.py --hostinger [--site-url=https://...]
                             the live site for Hostinger (or any PHP host) in dist/public_html,
                             with the PHP API, .htaccess, and dist/roti-website-hostinger.zip

Pages whose meta says "live": false (work in progress) are built into drafts/
instead of site/, so they are never deployed. serve.py still shows them locally.
"""
import hashlib, html, json, re, shutil, subprocess, sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
HOSTINGER = "--hostinger" in sys.argv
LIVE = "--live" in sys.argv or HOSTINGER
DIST = ROOT / "dist"
SRC, OUT, DRAFTS = ROOT / "src", (DIST / "public_html" if HOSTINGER else ROOT / "site"), ROOT / "drafts"
ARG_URL = next((a.split("=", 1)[1].rstrip("/") for a in sys.argv if a.startswith("--site-url=")), "")
# Link previews (WhatsApp, LinkedIn, Facebook) need an absolute image address. The Vercel
# address keeps working after rotibankfoundation.org points at this site, so it is safe either way.
SHARE_IMAGE = "https://roti-bank-new-website.vercel.app/assets/img/share.jpg"
# On Hostinger the site lives on the foundation's own domain (override with --site-url=).
if HOSTINGER:
    SHARE_IMAGE = (ARG_URL or "https://rotibankfoundation.org") + "/assets/img/share.jpg"
# Where the site is served. Canonical tags, og:url, the sitemap, llms.txt and the structured
# data all use this address. On the day rotibankfoundation.org points at Vercel, change it to
# "https://rotibankfoundation.org" and rebuild. The Vercel address always answers with a
# noindex header (see vercel.json below), so search engines only ever index the real domain.
SITE_URL = (ARG_URL or "https://rotibankfoundation.org") if HOSTINGER else "https://roti-bank-new-website.vercel.app"
VERCEL_HOST = "roti-bank-new-website.vercel.app"
FACTS = json.loads((SRC / "data" / "facts.json").read_text(encoding="utf-8"))
F = FACTS["facts"]
CS = FACTS["cities_source"]


def fmt_int(n):
    return f"{int(n):,}"


def fmt(key, field="value"):
    if key not in F:
        raise KeyError(f"Unknown fact: {key}")
    f = F[key]
    if field != "value":
        return str(f.get(field, ""))
    v, kind = f["value"], f.get("fmt")
    if kind == "int":
        return fmt_int(v)
    if kind == "inr":
        return "₹" + fmt_int(v)
    return str(v)


def src_line(key, link=False):
    f = F[key]
    text = f"{f['source']}" + (f", {f['as_of']}" if f.get("as_of") else "")
    if link and f.get("url"):
        ext = f["url"].startswith("http")
        return f'<a href="{f["url"]}"' + (' target="_blank" rel="noopener"' if ext or f["url"].endswith(".pdf") else "") + f">{text}</a>"
    return text


# ---------- charts (rendered at build time, so they work without JS) ----------

def chart_record():
    pts = FACTS["record"]
    def months(d):
        y, m = map(int, d.split("-"))
        return y * 12 + m
    x0, x1 = months("2019-06"), months("2026-12")
    W, H, L, R, T, B = 760, 340, 56, 20, 24, 40
    ymax = 32_000_000
    X = lambda d: L + (months(d) - x0) / (x1 - x0) * (W - L - R)
    Y = lambda v: T + (1 - v / ymax) * (H - T - B)
    grid = []
    for v in range(0, 32_000_001, 8_000_000):
        y = Y(v)
        grid.append(f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" class="g"/>'
                    f'<text x="{L-10}" y="{y+4:.1f}" class="ax" text-anchor="end">{v//1_000_000}M</text>')
    for yr in range(2020, 2027):
        x = X(f"{yr}-01")
        grid.append(f'<text x="{x:.1f}" y="{H-14}" class="ax" text-anchor="middle">{yr}</text>')
    line = " ".join(f"{X(p['date']):.1f},{Y(p['meals']):.1f}" for p in pts)
    area = f"{X(pts[0]['date']):.1f},{Y(0):.1f} {line} {X(pts[-1]['date']):.1f},{Y(0):.1f}"
    dots = []
    for p in pts:
        x, y = X(p["date"]), Y(p["meals"])
        dots.append(f'<g class="pt" tabindex="0"><circle cx="{x:.1f}" cy="{y:.1f}" r="5"/>'
                    f'<title>{p["label"]}: {fmt_int(p["meals"])} meals (Samachar)</title></g>')
        if p.get("note"):
            dots.append(f'<text x="{x-12:.1f}" y="{y-12:.1f}" class="lbl" text-anchor="end">{p["note"]}</text>')
    return (f'<svg class="chart-record" viewBox="0 0 {W} {H}" role="img" '
            f'aria-label="Cumulative meals served, from 1 million in December 2019 to {fmt_int(pts[-1]["meals"])} in {pts[-1]["label"]}">'
            f'{"".join(grid)}<polygon points="{area}" class="area"/><polyline points="{line}" class="line"/>{"".join(dots)}</svg>')


def chart_cities():
    cities = FACTS["cities"]
    top = max(c["meals"] for c in cities)
    total = sum(c["meals"] for c in cities)
    rows = []
    for c in cities:
        pct = c["meals"] / top * 100
        share = c["meals"] / total * 100
        rows.append(
            f'<li><span class="city">{c["name"]}<small>{c["state"]}</small></span>'
            f'<span class="bar"><i style="--w:{pct:.1f}%"></i></span>'
            f'<span class="num">{fmt_int(c["meals"])}<small>{share:.1f}%</small></span></li>')
    return f'<ol class="city-bars">{"".join(rows)}</ol><p class="fine">Total {fmt_int(total)} meals to {CS["as_of"]}. {CS["source"]}.</p>'


INDIA = json.loads((SRC / "data" / "india.json").read_text(encoding="utf-8"))


def map_india():
    """India outline (official boundary, DataMeet CC-0) with every Roti Bank chapter marked."""
    pr = INDIA["proj"]
    def xy(lat, lon):
        return (((lon - pr["lon0"]) * pr["k"] - pr["minx"]) * pr["s"], (-(lat - pr["lat0"]) - pr["miny"]) * pr["s"])
    W, H = INDIA["viewBox"][2], INDIA["viewBox"][3]
    top = max(c["meals"] for c in FACTS["cities"])
    # label side per city, chosen so labels never overlap
    side = {"Mumbai": "l", "Ahmedabad": "l", "Nagpur": "r", "Hyderabad": "r", "Chennai": "r", "Coimbatore": "l", "Cuttack": "r"}
    out = [f'<svg class="india-map" viewBox="0 0 {W} {H}" role="img" aria-labelledby="india-map-t">'
           f'<title id="india-map-t">Map of India showing Roti Bank chapters in {len(FACTS["cities"])} cities</title>'
           f'<path class="land" d="{INDIA["d"]}"/>']
    for c in sorted(FACTS["cities"], key=lambda c: -c["meals"]):
        x, y = xy(c["lat"], c["lon"])
        r = 7 + 17 * (c["meals"] / top) ** .5
        s = side.get(c["name"], "r")
        tx, anchor = (x - r - 8, "end") if s == "l" else (x + r + 8, "start")
        short = f'{c["meals"]/1e6:.1f}M' if c["meals"] >= 1e6 else f'{c["meals"]/1e3:.0f}K'
        out.append(f'<g class="chap" tabindex="0"><circle class="halo" cx="{x:.1f}" cy="{y:.1f}" r="{r+6:.1f}"/>'
                   f'<circle class="dot" cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}"/>'
                   f'<text x="{tx:.1f}" y="{y-2:.1f}" text-anchor="{anchor}" class="cn">{c["name"]}</text>'
                   f'<text x="{tx:.1f}" y="{y+15:.1f}" text-anchor="{anchor}" class="cm">{short} meals</text>'
                   f'<title>{c["name"]}, {c["state"]}: {fmt_int(c["meals"])} meals</title></g>')
    for o in FACTS.get("outreach", []):
        x, y = xy(o["lat"], o["lon"])
        out.append(f'<g class="chap outreach" tabindex="0"><circle class="ring" cx="{x:.1f}" cy="{y:.1f}" r="7"/>'
                   f'<text x="{x-14:.1f}" y="{y+22:.1f}" text-anchor="end" class="cn">{o["name"]}</text>'
                   f'<title>{o["name"]}, {o["district"]}, {o["state"]}: {o["note"]}</title></g>')
    out.append("</svg>")
    return "".join(out)


def chapter_list():
    total = sum(c["meals"] for c in FACTS["cities"])
    rows = [f'<li><b>{c["name"]}</b><span>{c["state"]}</span><em>{fmt_int(c["meals"])}</em></li>' for c in FACTS["cities"]]
    for o in FACTS.get("outreach", []):
        rows.append(f'<li class="outreach"><b>{o["name"]}</b><span>{o["district"]}, {o["state"]}</span><em>School nutrition</em></li>')
    return f'<ul class="chapters">{"".join(rows)}</ul><p class="fine">Meals served to {CS["as_of"]}, total {fmt_int(total)}. {CS["source"]}.</p>'


MUMBAI = json.loads((SRC / "data" / "mumbai.json").read_text(encoding="utf-8"))
SCHOOLS = json.loads((SRC / "data" / "schools.json").read_text(encoding="utf-8"))["schools"]
MUMBAI_PLACES = [  # (label, lat, lon) — neighbourhood names drawn on the map
    ("Colaba", 18.912, 72.816), ("Byculla", 18.976, 72.853), ("Worli", 19.006, 72.806),
    ("Sion", 19.058, 72.832), ("Chembur", 19.082, 72.905), ("Ghatkopar", 19.100, 72.896), ("Andheri", 19.112, 72.852),
    ("Goregaon", 19.165, 72.832), ("Borivali", 19.238, 72.842), ("Mulund", 19.178, 72.940), ("Thane", 19.212, 72.990),
    ("Navi Mumbai", 19.080, 73.020), ("Kalyan", 19.246, 73.095),
]


def map_mumbai():
    """Partner schools on a Mumbai outline (DataMeet CC-0), with a grouped school list beside it."""
    lon0, lat0, lon1, lat1 = MUMBAI["box"]
    k, s = MUMBAI["k"], MUMBAI["s"]
    W, H = MUMBAI["viewBox"][2], MUMBAI["viewBox"][3]
    xy = lambda lat, lon: ((lon - lon0) * k * s, (lat1 - lat) * s)
    svg = [f'<svg class="mumbai-map" viewBox="0 0 {W} {H}" role="img" aria-labelledby="mumbai-map-t">'
           f'<title id="mumbai-map-t">Map of Mumbai showing {len(SCHOOLS)} partner school locations</title>'
           f'<rect class="sea" width="{W}" height="{H}"/>'
           f'<path class="land" d="{MUMBAI["d"]}"/>'
           f'<text class="sea-lbl" x="40" y="{H*0.62:.0f}">Arabian</text><text class="sea-lbl" x="40" y="{H*0.62+22:.0f}">Sea</text>']
    for name, lat, lon in MUMBAI_PLACES:
        x, y = xy(lat, lon)
        svg.append(f'<text class="area-lbl" x="{x:.1f}" y="{y:.1f}">{name}</text>')
    for i, sc in enumerate(SCHOOLS):
        x, y = xy(sc["lat"], sc["lon"])
        svg.append(f'<g class="pin" data-i="{i}" tabindex="0" aria-label="{html.escape(sc["name"])}, {html.escape(sc["area"])}">'
                   f'<circle class="pin-halo" cx="{x:.1f}" cy="{y:.1f}" r="14"/><circle class="pin-dot" cx="{x:.1f}" cy="{y:.1f}" r="7.5"/></g>')
    svg.append("</svg>")
    groups = {}
    for i, sc in enumerate(SCHOOLS):
        groups.setdefault(sc["area"], []).append((i, sc["name"]))
    lst = []
    for area, items in sorted(groups.items(), key=lambda g: -len(g[1])):
        lis = "".join(f'<li data-i="{i}" tabindex="0">{html.escape(n)}</li>' for i, n in items)
        lst.append(f'<div class="mm-group"><h4 data-area>{html.escape(area)}<span>{len(items)}</span></h4><ul>{lis}</ul></div>')
    return (f'<div class="mmap"><div class="mm-map">{"".join(svg)}'
            f'<div class="mm-tip" role="status" aria-live="polite" hidden></div>'
            f'<p class="mm-legend"><i></i>Partner school · hover or tap a pin</p></div>'
            f'<div class="mm-side"><div class="mm-stats"><b>{len(SCHOOLS)}</b><span>schools on our map so far, in {len(groups)} areas. We serve {fmt("schools")} schools in all ({F["schools"]["as_of"]}).</span></div>'
            f'<div class="mm-list">{"".join(lst)}</div></div></div>')


def live_attrs():
    # Counts up to the latest verified total when it scrolls into view. No extrapolation:
    # the number shown is always the published figure.
    return f'data-count="{F["meals_served"]["value"]}"'


def facts_table():
    groups = {}
    for k, f in F.items():
        groups.setdefault(f.get("group", "Other"), []).append((k, f))
    html = []
    for g, items in groups.items():
        html.append(f'<h3 class="fs-group">{g}</h3><div class="table-wrap"><table class="fs-table"><thead><tr>'
                    '<th>Figure</th><th>What it means</th><th>As of</th><th>Source</th><th>Key</th></tr></thead><tbody>')
        for k, f in items:
            src = f'<a href="{f["url"]}" rel="noopener">{f["source"]}</a>' if f.get("url") else f["source"]
            html.append(f'<tr><td class="v">{fmt(k)}</td><td>{f["label"]}</td><td>{f.get("as_of","")}</td>'
                        f'<td>{src}</td><td><code>{k}</code></td></tr>')
        html.append("</tbody></table></div>")
    return "".join(html)


TOKENS = {
    "edition": lambda: FACTS["edition"],
    "status": lambda: FACTS["status"],
    "year": lambda: str(date.today().year),
}


def render(text):
    text = re.sub(r"\{\{chart:record\}\}", lambda m: chart_record(), text)
    text = re.sub(r"\{\{chart:cities\}\}", lambda m: chart_cities(), text)
    text = re.sub(r"\{\{facts_table\}\}", lambda m: facts_table(), text)
    text = re.sub(r"\{\{map:india\}\}", lambda m: map_india(), text)
    text = re.sub(r"\{\{map:mumbai\}\}", lambda m: map_mumbai(), text)
    text = re.sub(r"\{\{chapters\}\}", lambda m: chapter_list(), text)
    text = re.sub(r"\{\{live_attrs\}\}", lambda m: live_attrs(), text)
    text = re.sub(r"\{\{srclink:([a-z0-9_]+)\}\}", lambda m: src_line(m.group(1), link=True), text)
    text = re.sub(r"\{\{src:([a-z0-9_]+)\}\}", lambda m: src_line(m.group(1)), text)
    text = re.sub(r"\{\{fact:([a-z0-9_]+)(?:\|([a-z_]+))?\}\}", lambda m: fmt(m.group(1), m.group(2) or "value"), text)
    text = re.sub(r"\{\{(edition|status|year)\}\}", lambda m: TOKENS[m.group(1)](), text)
    left = re.findall(r"\{\{[^}]+\}\}", text)
    if left:
        raise ValueError(f"Unresolved tokens: {left}")
    return text


def strip_demo(text):
    """Go-live build: drop every element marked data-demo-only (demo bar, noindex)."""
    text = re.sub(r"<(meta|link)\b[^>]*\sdata-demo-only[^>]*>\n?", "", text)
    return re.sub(r"<(\w+)\b[^>]*\sdata-demo-only[^>]*>.*?</\1>\n?", "", text, flags=re.S)


# Pages of the old WordPress site, sent to their new homes. The Samachar prints
# rotibankfoundation.org/donations, so that one matters most.
OLD_PAGES = [
    {"source": "/donations", "destination": "/give", "permanent": True},
    {"source": "/about-us", "destination": "/about", "permanent": True},
    {"source": "/our-activities", "destination": "/our-work", "permanent": True},
    {"source": "/do-your-bit", "destination": "/our-work#volunteer", "permanent": True},
    {"source": "/roti-samachar", "destination": "/samachar", "permanent": True},
    {"source": "/contact-us", "destination": "/about#contact", "permanent": True},
    {"source": "/donate", "destination": "/give", "permanent": True},
    {"source": "/donations-2", "destination": "/give", "permanent": True},
    {"source": "/terms-and-condition", "destination": "/give#privacy", "permanent": True},
]


# ---------- search engines and AI assistants ----------
# Canonical addresses, structured data (schema.org JSON-LD), sitemap.xml and llms.txt.
# Everything here is read from the pages themselves or from facts.json, so the
# machine-readable version can never say more than the visible page does.

ORG_ID, SITE_ID, FOUNDER_ID = SITE_URL + "/#org", SITE_URL + "/#website", SITE_URL + "/founder#person"
PHONE, EMAIL = "+91-86555-80001", "teamrotibank@gmail.com"
SOCIAL = ["https://www.instagram.com/rotibankfdn/", "https://www.facebook.com/rotibankfdn", "https://x.com/rotibankFdn"]
PAGE_TYPES = {"about": "AboutPage", "founder": "ProfilePage", "gallery": "ImageGallery", "samachar": "CollectionPage"}
# Order of pages in llms.txt; any page not listed follows in name order.
LLMS_ORDER = ["index", "give", "about", "founder", "trustees", "our-work", "impact", "fact-sheet", "samachar", "hunger-watch", "gallery"]


def page_url(stem):
    return SITE_URL + "/" if stem == "index" else f"{SITE_URL}/{stem}"


def text_of(fragment):
    """The visible text of an HTML fragment, on one line."""
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def last_changed(*paths):
    """When a page last changed: today if it has uncommitted edits, otherwise its last commit."""
    today, days = date.today().isoformat(), []
    for p in paths:
        rel = p.relative_to(ROOT).as_posix()
        def git(*args):
            return subprocess.run(["git", *args, "--", rel], cwd=ROOT, capture_output=True, text=True, timeout=20).stdout.strip()
        try:
            days.append(today if git("status", "--porcelain") else (git("log", "-1", "--format=%cs") or today))
        except (OSError, subprocess.SubprocessError):
            days.append(today)
    return max(days)


def org_node():
    cities = FACTS["cities"]
    return {
        "@type": "NGO", "@id": ORG_ID,
        "name": "Roti Foundation Mumbai",
        "alternateName": ["Roti Bank", "Mumbai Roti Bank"],
        "url": SITE_URL + "/",
        "logo": {"@type": "ImageObject", "url": SITE_URL + "/assets/img/logo.webp"},
        "image": SHARE_IMAGE,
        "description": ("Roti Foundation Mumbai (Roti Bank) is a public charitable trust founded in Mumbai in December 2017. "
                        "It cooks fresh, nutritious meals in its own kitchen for school children and hospital patients, "
                        f"and has served {fmt('meals_served')} meals in {fmt('cities')} cities ({F['meals_served']['as_of']})."),
        "foundingDate": "2017-12-23",
        "foundingLocation": {"@type": "Place", "name": "Mumbai, Maharashtra, India"},
        "founder": {"@type": "Person", "@id": FOUNDER_ID, "name": "D. Sivanandhan"},
        "telephone": PHONE,
        "email": EMAIL,
        "address": {"@type": "PostalAddress", "streetAddress": "1701, One World Centre, Tower 2B, Floor 17, Elphinstone Road",
                    "addressLocality": "Mumbai", "addressRegion": "Maharashtra", "postalCode": "400013", "addressCountry": "IN"},
        "contactPoint": {"@type": "ContactPoint", "contactType": "donor support", "telephone": PHONE, "email": EMAIL, "areaServed": "IN"},
        "areaServed": [{"@type": "City", "name": c["name"], "containedInPlace": {"@type": "State", "name": c["state"]}} for c in cities],
        "identifier": [
            {"@type": "PropertyValue", "propertyID": "Public charitable trust registration, Charity Commissioner, Greater Mumbai", "value": fmt("trust_reg")},
            {"@type": "PropertyValue", "propertyID": "80G approval URN", "value": fmt("g80_urn")},
            {"@type": "PropertyValue", "propertyID": "12A registration URN", "value": fmt("g12a_urn")},
            {"@type": "PropertyValue", "propertyID": "CSR-1 registration, Ministry of Corporate Affairs", "value": fmt("csr1")},
        ],
        "knowsAbout": ["School meals", "Child nutrition", "Hunger relief", "Food donation"],
        "potentialAction": {"@type": "DonateAction", "name": "Give", "target": SITE_URL + "/give", "recipient": {"@id": ORG_ID}},
        "sameAs": SOCIAL,
    }


def website_node():
    return {"@type": "WebSite", "@id": SITE_ID, "url": SITE_URL + "/", "name": "Roti Foundation Mumbai",
            "alternateName": "Roti Bank", "publisher": {"@id": ORG_ID}, "inLanguage": "en-IN"}


def people():
    """The trustees as schema.org Person entries, read from the trustees page so they say exactly what it says."""
    raw = (SRC / "pages" / "trustees.html").read_text(encoding="utf-8")
    out = {}
    for sec in re.finditer(r'<section class="tp\b[^"]*" id="([a-z-]+)".*?</section>', raw, re.S):
        block, pid = sec.group(0), sec.group(1)
        h2 = re.search(r"<h2[^>]*>(.*?)</h2>", block, re.S).group(1)
        suffix = re.search(r"<span>(.*?)</span>", h2)
        full = text_of(re.sub(r"<span>.*?</span>", "", h2))
        prefix = re.match(r"(Shri|Smt\.|Mr\.|Mrs\.|Ms\.|Prof\. Dr\.|Dr\.|Prof\.)\s+", full)
        role = text_of(re.search(r'<p class="tp-role">(.*?)</p>', block, re.S).group(1))
        founder = pid == "d-sivanandhan"
        honours = re.search(r'<ul class="tp-honours">(.*?)</ul>', block, re.S)
        person = {
            "@type": "Person",
            "@id": FOUNDER_ID if founder else f"{SITE_URL}/trustees#{pid}",
            "name": full[prefix.end():] if prefix else full,
            "honorificPrefix": prefix.group(1) if prefix else None,
            "honorificSuffix": text_of(suffix.group(1)) if suffix else None,
            "jobTitle": f"{role}, Roti Foundation Mumbai",
            "description": text_of(re.search(r'<p class="tp-intro">(.*?)</p>', block, re.S).group(1)),
            "image": SITE_URL + re.search(r'<img class="tp-photo" src="([^"]+)"', block).group(1),
            "url": SITE_URL + "/founder" if founder else f"{SITE_URL}/trustees#{pid}",
            "affiliation": {"@id": ORG_ID},
            "award": [text_of(li) for li in re.findall(r"<li>(.*?)</li>", honours.group(1) if honours else "", re.S)
                      if re.search(r"Medal|Padma", li)],
            "sameAs": re.findall(r'href="(https://en\.wikipedia\.org/[^"]+)"', block),
        }
        out[pid] = {k: v for k, v in person.items() if v}
    return out


PEOPLE = people()


def breadcrumb(page_html, url):
    m = re.search(r'<p class="crumbs">(.*?)</p>', page_html, re.S)
    if not m:
        return None
    links = re.findall(r'<a href="([^"]+)"[^>]*>(.*?)</a>', m.group(1), re.S)
    here = text_of(m.group(1).rsplit("</a>", 1)[-1]).strip(" /")
    items = [(text_of(name), SITE_URL + ("/" if href == "/" else href)) for href, name in links] + [(here, url)]
    return {"@type": "BreadcrumbList", "@id": url + "#breadcrumb",
            "itemListElement": [{"@type": "ListItem", "position": i, "name": n, "item": u} for i, (n, u) in enumerate(items, 1)]}


def faq(page_html):
    """Every question in a .faq block, as schema.org Question entries."""
    return [{"@type": "Question", "name": text_of(q), "acceptedAnswer": {"@type": "Answer", "text": text_of(a)}}
            for block in re.findall(r'<div class="faq">(.*?)</div>', page_html, re.S)
            for q, a in re.findall(r"<details[^>]*>\s*<summary>(.*?)</summary>(.*?)</details>", block, re.S)]


def structured_data(stem, title, desc, page_html, modified):
    graph = [org_node(), website_node()]
    if stem == "404":
        return graph
    url = page_url(stem)
    pg = {"@type": PAGE_TYPES.get(stem, "WebPage"), "@id": url + "#webpage", "url": url, "name": title,
          "description": desc, "isPartOf": {"@id": SITE_ID}, "inLanguage": "en-IN", "dateModified": modified}
    if stem in ("index", "about"):
        pg["about"] = {"@id": ORG_ID}
    crumbs = breadcrumb(page_html, url)
    if crumbs:
        pg["breadcrumb"] = {"@id": crumbs["@id"]}
        graph.append(crumbs)
    questions = faq(page_html)
    if questions:
        pg["@type"] = [pg["@type"], "FAQPage"]
        pg["mainEntity"] = questions
    if stem == "founder":
        graph.append(PEOPLE["d-sivanandhan"])
        pg["mainEntity"] = {"@id": FOUNDER_ID}
    if stem == "trustees":
        graph += PEOPLE.values()
        pg["about"] = [{"@id": p["@id"]} for p in PEOPLE.values()]
    if stem == "samachar":
        graph.append({"@type": "Periodical", "@id": url + "#periodical", "name": "Roti Bank Samachar", "url": url,
                      "description": "The monthly newsletter of Roti Foundation Mumbai, with the meals counter, the schools, the kitchen and the donors.",
                      "publisher": {"@id": ORG_ID}})
    graph.append(pg)
    return graph


def jsonld(graph):
    data = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, separators=(",", ":"))
    return data.replace("</", "<\\/")


def sitemap(entries):
    rows = "".join(f"  <url><loc>{url}</loc><lastmod>{day}</lastmod></url>\n" for url, day in entries)
    return ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
            + rows + "</urlset>\n")


def llms_txt(pages):
    """A plain-text brief for AI assistants (the llms.txt convention), written from the fact sheet."""
    def fact(text, key):
        return f"- {text} (source: {src_line(key)})"
    order = {s: i for i, s in enumerate(LLMS_ORDER)}
    listed = sorted(pages, key=lambda p: (order.get(p[0], len(order)), p[0]))
    cities = ", ".join(c["name"] for c in FACTS["cities"])
    lines = [
        "# Roti Foundation Mumbai (Roti Bank)",
        "",
        "> Roti Foundation Mumbai, known as Roti Bank, is a public charitable trust in Mumbai, India. Shri D. Sivanandhan, "
        "IPS (Retd.), former Director General of Police, Maharashtra, founded it in December 2017. It cooks fresh, nutritious "
        f"meals in its own kitchen for school children and hospital patients. {fmt('meal_cost')} feeds a child a meal.",
        "",
        f"Every figure below is on the foundation's fact sheet ({SITE_URL}/fact-sheet) with its source and date. "
        f"Current edition: {FACTS['edition']}. Meals totals are published each month in the Roti Bank Samachar.",
        "",
        "## Key facts",
        fact(f"{fmt('meals_served')} meals served since December 2017", "meals_served"),
        fact(f"{fmt('children_daily')} school children fed every school day, in {fmt('schools')} Mumbai schools", "children_daily"),
        fact(f"{fmt('hospital_daily')} patients fed every day", "hospital_daily"),
        fact(f"{fmt('kitchen_daily')} meals cooked in the Mumbai kitchen every day", "kitchen_daily"),
        fact(f"{fmt('meal_cost')} is the cost of one nutritious meal for a child", "meal_cost"),
        fact(f"Meals served in {fmt('cities')} cities across {fmt('states')} states: {cities}", "cities"),
        f"- Every meal has been cooked in the foundation's own kitchen since {fmt('own_kitchen')}",
        "",
        "## Giving",
        f"- Donate online at {SITE_URL}/give by UPI, card or net banking. Any amount is welcome.",
        "- Donations are eligible for tax deduction under Section 80G. An 80G receipt is emailed for every gift, "
        "so donors give their full name, PAN and address at checkout.",
        f"- Companies can fund meals through CSR: ₹1 lakh funds {fmt('lakh_meals')} meals and ₹1 crore funds {fmt('crore_meals')} meals.",
        f"- Rations and volunteering: call {PHONE.replace('-', ' ')} or write to {EMAIL}.",
        "",
        "## Registrations",
        f"- Public charitable trust: {fmt('trust_reg')}, Charity Commissioner, Greater Mumbai",
        f"- 80G approval: URN {fmt('g80_urn')}",
        f"- 12A registration: URN {fmt('g12a_urn')}",
        f"- CSR-1 registration: {fmt('csr1')}, Ministry of Corporate Affairs",
        "",
        "## Pages",
    ]
    for stem, title, desc in listed:
        name = re.sub(r"\s*·\s*Roti Foundation Mumbai$", "", title) if stem != "index" else "Home"
        lines.append(f"- [{name}]({page_url(stem)}): {desc}")
    lines += [
        "",
        "## Contact",
        f"- Phone: {PHONE.replace('-', ' ')}",
        f"- Email: {EMAIL}",
        "- Address: 1701, One World Centre, Tower 2B, Floor 17, Elphinstone Road, Mumbai 400013, India",
        "- Instagram: " + SOCIAL[0],
        "- Facebook: " + SOCIAL[1],
        "- X: " + SOCIAL[2],
        "",
    ]
    return "\n".join(lines)


def empty(folder):
    # Empty the folder rather than deleting it: on Windows and OneDrive the folder
    # itself is often held open, which makes removing it fail.
    folder.mkdir(parents=True, exist_ok=True)
    for child in folder.iterdir():
        shutil.rmtree(child) if child.is_dir() else child.unlink()


def htaccess(api):
    """Clean URLs, old WordPress addresses, the PHP API, caching. Apache and LiteSpeed (Hostinger)."""
    lines = ["# Built by build.py. Clean URLs: /give serves give.html", "Options -MultiViews -Indexes",
             "DirectoryIndex index.html", "ErrorDocument 404 /404.html", "", "RewriteEngine On",
             "# Pages of the old WordPress site, sent to their new homes"]
    lines += [f"RewriteRule ^{r['source'].strip('/')}/?$ {r['destination']} [R=301,L,NE]" for r in OLD_PAGES]
    if api:
        lines += ["", "# Payments and forms: /api/create-order runs api/create-order.php",
                  "RewriteRule ^api/([a-z-]+)/?$ api/$1.php [L]"]
    lines += ["", "# /give/ → /give", "RewriteCond %{REQUEST_FILENAME} !-d", "RewriteRule ^(.+)/$ /$1 [R=301,L]",
              "RewriteCond %{REQUEST_FILENAME} !-d", "RewriteCond %{REQUEST_FILENAME}.html -f",
              "RewriteRule ^(.+)$ $1.html [L]"]
    if api:
        lines += ["", "# Shared PHP code is not a page", '<FilesMatch "^_">', "  Require all denied", "</FilesMatch>"]
    lines += ["", "<IfModule mod_headers.c>", '  Header always set X-Content-Type-Options "nosniff"',
              '  Header always set Referrer-Policy "strict-origin-when-cross-origin"', "</IfModule>",
              "# CSS and JS carry ?v=<hash>, so browsers may keep everything for a long time",
              "<IfModule mod_expires.c>", "  ExpiresActive On", '  ExpiresDefault "access plus 7 days"',
              '  ExpiresByType text/html "access plus 0 seconds"', '  ExpiresByType application/json "access plus 0 seconds"',
              '  ExpiresByType text/css "access plus 1 year"', '  ExpiresByType application/javascript "access plus 1 year"',
              '  ExpiresByType text/javascript "access plus 1 year"', '  ExpiresByType image/webp "access plus 30 days"',
              '  ExpiresByType image/jpeg "access plus 30 days"', '  ExpiresByType image/png "access plus 30 days"',
              '  ExpiresByType application/pdf "access plus 30 days"', "</IfModule>", ""]
    return "\n".join(lines)


CONFIG_TEMPLATE = """<?php
// Roti Foundation Mumbai website settings.
// Put this file ONE FOLDER ABOVE public_html (next to it, not inside it), so it is never served.
// Fill in the values between the quotes. Never send this file to anyone or put it in Git.
return [
    // Razorpay → Account & Settings → API Keys (Live mode)
    'RAZORPAY_KEY_ID'         => '',   // rzp_live_...
    'RAZORPAY_KEY_SECRET'     => '',

    // Where every form and donation is emailed (several addresses: separate with commas)
    'NOTIFY_EMAIL'            => 'teamrotibank@gmail.com',

    // EMAIL (needed). The website signs in to a mailbox and sends every form through it.
    // Recommended: a separate Gmail account just for the website. Not teamrotibank@gmail.com
    // itself: Gmail keeps mail you send to yourself out of your inbox. On that account turn on
    // 2-Step Verification, then make an App password at myaccount.google.com/apppasswords.
    'MAIL_FROM'               => '',   // the website's own Gmail address
    'SMTP_PASSWORD'           => '',   // its 16-letter App password (not the normal password)
    'SMTP_HOST'               => 'smtp.gmail.com',
    'SMTP_PORT'               => 465,
    // Or a Hostinger mailbox such as website@rotibankfoundation.org: SMTP_HOST 'smtp.hostinger.com',
    // but only after the two DNS records in docs/hostinger.md are added.

    // Optional: Razorpay → Settings → Webhooks, the secret you typed there
    'RAZORPAY_WEBHOOK_SECRET' => '',
];
"""


def package():
    """dist/roti-website-hostinger.zip (extract inside public_html) and a settings template."""
    cfg = DIST / "roti-config.php"
    if not cfg.exists():
        cfg.write_text(CONFIG_TEMPLATE, encoding="utf-8", newline="\n")
    zip_base = DIST / "roti-website-hostinger"
    shutil.make_archive(str(zip_base), "zip", OUT)
    print("package:", zip_base.with_suffix(".zip"), f"{zip_base.with_suffix('.zip').stat().st_size / 1e6:.0f} MB")


def main():
    partial = lambda n: (SRC / "partials" / f"{n}.html").read_text(encoding="utf-8")
    head, header, footer = partial("head"), partial("header"), partial("footer")
    head = head.replace('<html lang="en">', f'<html lang="en" data-mode="{"live" if LIVE else "demo"}">')
    empty(OUT)
    empty(DRAFTS)
    shutil.copytree(SRC / "assets", OUT / "assets")
    (OUT / "assets" / "data").mkdir(parents=True, exist_ok=True)
    # The public copy leaves out internal notes (the approval status and the file's own description).
    public = {k: v for k, v in FACTS.items() if k not in ("status", "_about")}
    (OUT / "assets" / "data" / "facts.json").write_text(json.dumps(public, ensure_ascii=False), encoding="utf-8")
    i18n = OUT / "assets" / "js" / "i18n.js"
    i18n.write_text(render(i18n.read_text(encoding="utf-8")), encoding="utf-8")

    versions = {f"/assets/{k}": hashlib.sha1((OUT / "assets" / k).read_bytes()).hexdigest()[:8]
                for k in ("css/main.css", "js/main.js", "js/i18n.js")}
    indexed, listed = [], []  # (url, last changed) for sitemap.xml; (page, title, description) for llms.txt
    for page in sorted((SRC / "pages").glob("*.html")):
        raw = page.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--(\{.*?\})-->\s*", raw, re.S)
        meta = json.loads(m.group(1)) if m else {}
        body = raw[m.end():] if m else raw
        nav = meta.get("nav", "")
        hdr = header.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="page"') if nav else header
        stem = page.stem
        title = meta.get("title", "Roti Bank · Roti Foundation Mumbai")
        desc = meta.get("desc", "Mumbai Roti Bank feeds children, patients and families. ₹40 feeds a child a fresh, nutritious meal.")
        page_head = head
        if stem == "404":
            # An error page has no canonical address and is never indexed.
            page_head = re.sub(r'<link rel="canonical"[^>]*>\n<meta property="og:url"[^>]*>\n', "", page_head)
            page_head = page_head.replace('<meta name="robots" content="noindex, nofollow" data-demo-only>\n', "")
            page_head = page_head.replace('<meta name="theme-color"', '<meta name="robots" content="noindex">\n<meta name="theme-color"', 1)
        html = (page_head.replace("%TITLE%", title)
                    .replace("%DESC%", desc)
                    .replace("%CANONICAL%", page_url(stem))
                    .replace("%BODYCLASS%", meta.get("body", ""))
                    .replace("%OGIMAGE%", SHARE_IMAGE))
        html += hdr + "\n<main id=\"main\">\n" + body + "\n</main>\n" + footer
        live_page = meta.get("live", True)
        out = render(strip_demo(html) if LIVE else html)
        for asset, ver in versions.items():
            out = out.replace(f'"{asset}"', f'"{asset}?v={ver}"')
        title, desc = render(title), render(desc)
        modified = last_changed(page, SRC / "data" / "facts.json")
        out = out.replace("%JSONLD%", jsonld(structured_data(stem, title, desc, out, modified)))
        if live_page and stem != "404":
            indexed.append((page_url(stem), modified))
            listed.append((stem, title, desc))
        (OUT if live_page else DRAFTS).joinpath(page.name).write_text(out, encoding="utf-8")
        print("built", page.name, "" if live_page else "(draft, not deployed)")

    # Files from the old WordPress site, kept at their old addresses so every link
    # ever shared (Samachar PDFs, covers) keeps working after the domain moves here.
    if (SRC / "wp-content").is_dir():
        shutil.copytree(SRC / "wp-content", OUT / "wp-content")

    if HOSTINGER:
        # PHP versions of the Vercel functions in api/, served at the same /api/... addresses
        shutil.copytree(ROOT / "php-api", OUT / "api")
    else:
        # The Vercel address answers with a noindex header, so only the real domain is ever indexed.
        # Vercel reads the vercel.json at the project root; the copy in site/ travels with the files.
        config = {"cleanUrls": True, "trailingSlash": False, "redirects": OLD_PAGES,
                  "headers": [{"source": "/(.*)", "has": [{"type": "host", "value": VERCEL_HOST}],
                               "headers": [{"key": "X-Robots-Tag", "value": "noindex"}]}]}
        (OUT / "vercel.json").write_text(json.dumps(config, indent=2), encoding="utf-8")
        (ROOT / "vercel.json").write_text(json.dumps({"outputDirectory": "site", **config}, indent=2) + "\n", encoding="utf-8")
    (OUT / ".htaccess").write_text(htaccess(api=HOSTINGER), encoding="utf-8", newline="\n")
    # One rule for every crawler, AI search included. The preview build stays out of search entirely.
    robots = (f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE_URL}/sitemap.xml\n" if LIVE
              else "User-agent: *\nDisallow: /\n")
    (OUT / "robots.txt").write_text(robots, encoding="utf-8")
    (OUT / "sitemap.xml").write_text(sitemap(indexed), encoding="utf-8")
    (OUT / "llms.txt").write_text(llms_txt(listed), encoding="utf-8")
    if HOSTINGER:
        package()
    print("mode:", "LIVE" if LIVE else "preview (demo)", "· Hostinger package in dist/" if HOSTINGER else "")


if __name__ == "__main__":
    main()
