"""
Roti Bank Website 2.0 — demo build.

Assembles src/pages/*.html with the shared partials (head, header, footer)
and fills every {{fact:...}} token from src/data/facts.json, so one fact
sheet drives every figure on every page. Output goes to site/, which is
what gets deployed.

    python build.py          preview build: demo bar, payments in demo mode, noindex
    python build.py --live   go-live build: no demo bar, real payments, indexable

Pages whose meta says "live": false (work in progress) are built into drafts/
instead of site/, so they are never deployed. serve.py still shows them locally.
"""
import html, json, re, shutil, sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
SRC, OUT, DRAFTS = ROOT / "src", ROOT / "site", ROOT / "drafts"
LIVE = "--live" in sys.argv
# Link previews (WhatsApp, LinkedIn, Facebook) need an absolute image address. The Vercel
# address keeps working after rotibankfoundation.org points at this site, so it is safe either way.
SHARE_IMAGE = "https://roti-bank-new-website.vercel.app/assets/img/share.jpg"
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


def src_line(key):
    f = F[key]
    return f"{f['source']}" + (f", {f['as_of']}" if f.get("as_of") else "")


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
    {"source": "/do-your-bit", "destination": "/give", "permanent": True},
    {"source": "/roti-samachar", "destination": "/samachar", "permanent": True},
    {"source": "/contact-us", "destination": "/about#contact", "permanent": True},
]


def empty(folder):
    # Empty the folder rather than deleting it: on Windows and OneDrive the folder
    # itself is often held open, which makes removing it fail.
    folder.mkdir(exist_ok=True)
    for child in folder.iterdir():
        shutil.rmtree(child) if child.is_dir() else child.unlink()


def main():
    partial = lambda n: (SRC / "partials" / f"{n}.html").read_text(encoding="utf-8")
    head, header, footer = partial("head"), partial("header"), partial("footer")
    head = head.replace('<html lang="en">', f'<html lang="en" data-mode="{"live" if LIVE else "demo"}">')
    empty(OUT)
    empty(DRAFTS)
    shutil.copytree(SRC / "assets", OUT / "assets")
    (OUT / "assets" / "data").mkdir(parents=True, exist_ok=True)
    (OUT / "assets" / "data" / "facts.json").write_text(json.dumps(FACTS, ensure_ascii=False), encoding="utf-8")
    i18n = OUT / "assets" / "js" / "i18n.js"
    i18n.write_text(render(i18n.read_text(encoding="utf-8")), encoding="utf-8")

    for page in sorted((SRC / "pages").glob("*.html")):
        raw = page.read_text(encoding="utf-8")
        m = re.match(r"\s*<!--(\{.*?\})-->\s*", raw, re.S)
        meta = json.loads(m.group(1)) if m else {}
        body = raw[m.end():] if m else raw
        nav = meta.get("nav", "")
        hdr = header.replace(f'data-nav="{nav}"', f'data-nav="{nav}" aria-current="page"') if nav else header
        html = (head.replace("%TITLE%", meta.get("title", "Roti Bank · Roti Foundation Mumbai"))
                    .replace("%DESC%", meta.get("desc", "Mumbai Roti Bank feeds children, patients and families. ₹40 feeds a child a fresh, nutritious meal."))
                    .replace("%BODYCLASS%", meta.get("body", ""))
                    .replace("%OGIMAGE%", SHARE_IMAGE))
        html += hdr + "\n<main id=\"main\">\n" + body + "\n</main>\n" + footer
        live_page = meta.get("live", True)
        out = render(strip_demo(html) if LIVE else html)
        (OUT if live_page else DRAFTS).joinpath(page.name).write_text(out, encoding="utf-8")
        print("built", page.name, "" if live_page else "(draft, not deployed)")

    # Files from the old WordPress site, kept at their old addresses so every link
    # ever shared (Samachar PDFs, covers) keeps working after the domain moves here.
    if (SRC / "wp-content").is_dir():
        shutil.copytree(SRC / "wp-content", OUT / "wp-content")

    (OUT / "vercel.json").write_text(json.dumps(
        {"cleanUrls": True, "trailingSlash": False, "redirects": OLD_PAGES}, indent=2), encoding="utf-8")
    # Same clean URLs on an Apache host (most shared hosting): /give serves give.html
    (OUT / ".htaccess").write_text(
        "Options -MultiViews\nRewriteEngine On\n"
        + "".join(f"RewriteRule ^{r['source'].strip('/')}/?$ {r['destination']} [R=301,L]\n" for r in OLD_PAGES)
        + "RewriteCond %{REQUEST_FILENAME} !-d\nRewriteCond %{REQUEST_FILENAME}.html -f\n"
        "RewriteRule ^(.+?)/?$ $1.html [L]\nErrorDocument 404 /404.html\n", encoding="utf-8")
    (OUT / "robots.txt").write_text("User-agent: *\n" + ("Allow: /\n" if LIVE else "Disallow: /\n"), encoding="utf-8")
    print("mode:", "LIVE" if LIVE else "preview (demo)")


if __name__ == "__main__":
    main()
