"""The arXiv search of the census (arXiv's public search interface). Needs Python 3 and nothing else.

  python3 arxiv_search.py --from 2026-11-17 --to 2027-01-01

Each pair of terms is sent twice (all of arXiv, then four subject categories). Each single term is sent once, in the three
economics categories. The window is in the query: the date the first version was submitted. Every page is read, up to the
number of entries that arXiv reports. A query whose entries differ from that number is named in a warning.

Output, in a folder named after the window: all_entries.json (every entry, with the query it came from), counts.tsv
(per query: reported and read), and the answers of arXiv as they came.
"""
import urllib.request, urllib.parse, time, json, os, sys, argparse, datetime
import xml.etree.ElementTree as ET
BASE = os.path.dirname(os.path.abspath(__file__))
PAGE = 200
WAIT = 4          # seconds between requests; arXiv asks for at least 3
PAIRS = [
    ("artificial intelligence", "productivity"),
    ("generative AI", "productivity"),
    ("artificial intelligence", "economic growth"),
    ("generative AI", "labor market"),
    ("large language models", "occupations"),
    ("artificial intelligence", "employment"),
    ("AI exposure", "occupations"),
    ("artificial intelligence", "wages"),
    ("artificial intelligence", "inequality"),
    ("automation", "labor share"),          # sent with a third term, AI
    ("transformative AI", "growth"),
    ("AGI", "economy"),
    ("data centers", "electricity demand"),
    ("AI", "energy demand"),
    ("ChatGPT", "job postings"),
    ("AI adoption", "firms"),
    ("artificial intelligence", "tax revenue"),
    ("AI agents", "economy"),
]
CATS = ["econ.GN", "econ.TH", "q-fin.EC", "cs.CY"]
# single terms, with no second term, sent once inside the three economics categories only: some papers say only "AI"
SINGLES = ["AI", "LLM", "large language model"]
ECON_CATS = ["econ.GN", "econ.TH", "q-fin.EC"]
NS = {"a": "http://www.w3.org/2005/Atom", "o": "http://a9.com/-/spec/opensearch/1.1/"}


def build(i, cat, first, last):
    a, b = PAIRS[i]
    t = 'all:"automation" AND all:"labor share" AND all:AI' if i == 9 else f'all:"{a}" AND all:"{b}"'
    if cat:
        t += " AND (" + " OR ".join("cat:" + c for c in CATS) + ")"
    return t + f" AND submittedDate:[{first.replace('-', '')}0000 TO {last.replace('-', '')}2359]"


def build_single(term, first, last):
    t = f'all:"{term}"' if " " in term else f"all:{term}"
    t += " AND (" + " OR ".join("cat:" + c for c in ECON_CATS) + ")"
    return t + f" AND submittedDate:[{first.replace('-', '')}0000 TO {last.replace('-', '')}2359]"


def parse(data, tag):
    """(number reported by arXiv, entries of this page). Raises ValueError when the answer is not a feed."""
    root = ET.fromstring(data)
    tot = root.find("o:totalResults", NS)
    if tot is None:
        raise ValueError("no totalResults: not an arXiv feed")
    out = []
    for e in root.findall("a:entry", NS):
        aid = e.find("a:id", NS).text.strip()
        title = " ".join(e.find("a:title", NS).text.split())
        summ = " ".join((e.find("a:summary", NS).text or "").split())
        pub = e.find("a:published", NS).text[:10]
        upd = (e.find("a:updated", NS).text or "")[:10] if e.find("a:updated", NS) is not None else ""
        authors = [x.find("a:name", NS).text for x in e.findall("a:author", NS)]
        cats = [x.get("term") for x in e.findall("{http://arxiv.org/schemas/atom}primary_category")] + \
               [x.get("term") for x in e.findall("a:category", NS)]
        out.append({"tag": tag, "id": aid, "pub": pub, "updated": upd, "title": title, "authors": authors,
                    "cats": sorted(set(cats)), "summary": summ})
    return int(tot.text), out


def fetch(url, path, offline, tag, start):
    """A saved answer that parses is reused. A page that comes back empty although arXiv reports more entries
    is asked again (the service sometimes answers so for a moment)."""
    if os.path.exists(path):
        try:
            return parse(open(path, "rb").read(), tag)
        except (ET.ParseError, ValueError):
            pass
    if offline:
        return None
    for attempt in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "census-sweep/1.0"})
            data = urllib.request.urlopen(req, timeout=90).read()
            time.sleep(WAIT)
            total, got = parse(data, tag)
            if not got and start < total:
                raise ValueError(f"empty page at {start} of {total}")
            open(path, "wb").write(data)
            return total, got
        except Exception as e:
            print("ERR", os.path.basename(path), attempt, e, file=sys.stderr)
            time.sleep(30)
    return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--date", help="the date of a weekly run, YYYY-MM-DD: the window is the weeks before it")
    ap.add_argument("--weeks", type=int, default=6, help="look-back of a weekly run, in weeks")
    ap.add_argument("--from", dest="first", help="first day of a fixed window, YYYY-MM-DD")
    ap.add_argument("--to", dest="last", help="last day of a fixed window, YYYY-MM-DD")
    ap.add_argument("--raw", help="folder for the saved answers (default: beside this script)")
    ap.add_argument("--offline", action="store_true", help="send no request: read only the answers already saved")
    a = ap.parse_args()
    if a.first and a.last:
        first, last, name = a.first, a.last, f"raw-{a.first}_{a.last}"
    elif a.date and not (a.first or a.last):
        last = a.date
        first = (datetime.date.fromisoformat(a.date) - datetime.timedelta(weeks=a.weeks)).isoformat()
        name = f"raw-{a.date}"
    else:
        ap.error("give --date, or both --from and --to")
    raw = a.raw or f"{BASE}/{name}"
    os.makedirs(raw, exist_ok=True)
    out, counts, missing, short, outside = [], [], [], [], 0
    jobs = [(f"p{i+1:02d}_{'cat' if c else 'all'}", build(i, c, first, last)) for i in range(len(PAIRS)) for c in (False, True)]
    jobs += [(f"s{j+1:02d}_econ", build_single(t, first, last)) for j, t in enumerate(SINGLES)]
    for tag, query in jobs:
        if True:
            total, read, start = None, 0, 0
            while True:
                url = "https://export.arxiv.org/api/query?" + urllib.parse.urlencode(
                    {"search_query": query, "sortBy": "submittedDate", "sortOrder": "descending",
                     "start": str(start), "max_results": str(PAGE)})
                ans = fetch(url, f"{raw}/{tag}_s{start}.xml", a.offline, tag, start)
                if ans is None:
                    missing.append(f"{tag} from {start}")
                    break
                total, got = ans
                read += len(got)
                for e in got:
                    if first <= e["pub"] <= last:
                        out.append(e)
                    else:
                        outside += 1
                start += PAGE
                if not got or start >= total:
                    break
            counts.append((tag, query, "" if total is None else str(total), str(read)))
            if total is not None and read != total:
                short.append(f"{tag} ({read} of {total})")
    json.dump(out, open(raw + "/all_entries.json", "w"))
    with open(raw + "/counts.tsv", "w") as f:
        f.write("query\tsearch\treported\tread\n")
        for x in counts:
            f.write("\t".join(x) + "\n")
    print(f"window: {first} to {last}; entries reported {sum(int(x[2] or 0) for x in counts)}, read "
          f"{sum(int(x[3]) for x in counts)}, kept {len(out)}, distinct papers kept {len({e['id'] for e in out})}")
    if outside:
        print(f"WARNING, {outside} entries returned with a submission date outside the window (left out)")
    if missing:
        print("WARNING, no answer for:", ", ".join(missing))
    if short:
        print("WARNING, entries read differ from the number arXiv reports for:", ", ".join(short))


if __name__ == "__main__":
    main()
