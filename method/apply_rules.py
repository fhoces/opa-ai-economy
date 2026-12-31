"""The rules of the census, applied to the coded answers of one document. Needs Python 3 and nothing else.

  python3 apply_rules.py selftest               the rules on made-up documents, one for each branch
  python3 apply_rules.py <coded.json> <n>       one document: its answers in the format of brief-coding.md, and the number of
                                                census studies that cite it. Prints the verdict, the rule and the reason.

The rules in words are in rules.md. This is the part of the project's script that decides. The part that reads and writes the
project's own tables is left out.
"""
import json, sys

BAR = 2          # census studies that must cite it: no estimate, automation in general, industrial robots
MAX_QUOTE = 125

# ---- the code book (the values of brief-coding.md) ----
DOC_TYPES = {"paper", "report", "staff note", "book chapter", "dashboard", "short post with its own data",
             "summary of the publisher's own work",
             "short comment on others", "slides", "news", "press release", "op-ed", "podcast", "book",
             "third-party copy"}
DOC_OUT = {"news", "press release", "op-ed", "podcast", "book", "short comment on others", "third-party copy"}
KINDS = {"original", "review", "survey", "index"}
SUBJECTS = {"AI", "data centers", "other subject with a part on AI", "automation or computers in general",
            "industrial robots only", "not AI"}
SUBJECT_IN = {"AI", "data centers", "other subject with a part on AI"}
SUBJECT_BAR = {"automation or computers in general", "industrial robots only"}
NUMBERS = {"text", "table", "chart", "none"}
OUTCOMES = {"GDP", "growth", "productivity", "investment", "employment", "unemployment", "job exposure",
            "hiring", "wages", "earnings", "labor share", "inequality", "prices", "electricity demand",
            "electricity prices", "data center demand", "data center investment",
            "total electricity demand, data centers named as driver", "adoption", "tax revenue",
            "public budget", "trade", "firm value", "environmental costs", "health costs",
            "AI research output", "hours worked", "job cuts attributed to AI", "AI-related job postings",
            "utility costs and revenue", "time on a task", "amount of output", "rated quality of output",
            "wellbeing at work", "AI capability from research automation"}
# Any economic outcome counts. A coder writes one that is not listed as
# "other: ...", and one that is not economic as "non-economic: ...". The file below lists the "other: "
# values of earlier coding that are not economic.
OTHER, NOT_ECONOMIC = "other: ", "non-economic: "
COUNTRIES = {"US", "part of the US", "several countries with the US", "several countries (US not stated)",
             "several countries without the US", "one other country", "no country"}
COUNTRY_PASS = {"US", "part of the US", "several countries with the US", "several countries (US not stated)",
                "no country"}
COUNTRY_BAR = {"one other country", "several countries without the US"}
FIELDS = ["doc_type", "kind", "subject", "number", "outcome", "experiment", "country", "year", "series"]
MISSING = "not stated"
# values that say something is absent: there is nothing to quote, so a reason in words is asked instead
NO_QUOTE = {("number", "none"), ("experiment", "no"), ("series", ""), ("country", "no country"),
            ("subject", "not AI")}


def side_table(name):
    """The project keeps a small table of outcomes that turned out not to be economic. It is empty."""
    return {}


# ---- the rules ----
def screen(f, read, citing, newer=""):
    """f: field -> value (a missing field is absent or MISSING). read: how the document was read.
    citing: the number of census analyses that cite the row, or None when the table has no line for it.
    newer: the row that holds a later edition of the same series, when there is one.
    Returns (verdict, rule, why). Verdicts: in, in at the bar, below the bar, out, version, not screened."""
    def val(k):
        v = f.get(k)
        return None if v is None or v == MISSING else v

    def need(k):
        return ("not screened", "", f"missing field: {k}")

    # Rule 1: one row per analysis
    if newer:
        return ("version", "1", f"an earlier edition of the series '{val('series')}': row {newer} is later")
    # Rule 2: it is an analysis
    d = val("doc_type")
    if d is None:
        return need("doc_type")
    if d in DOC_OUT:
        return ("out", "2", f"type of document: {d}")
    # Rule 3: AI is the subject
    s = val("subject")
    if s is None:
        return need("subject")
    if s not in SUBJECT_IN | SUBJECT_BAR:
        return ("out", "3", f"subject: {s}")
    if s == "data centers":
        # A study whose main number is the savings of an engineering
        # technique inside data centers, for the facility or its operator, is out. What data centers do for the
        # grid or the power market is an effect and stays.
        dc = val("dc_number")
        if dc is None:
            return need("dc_number")
        if dc == "technique":
            return ("out", "3", "data centers: the main number is the savings of a technique inside the facility")
    bar = [s] if s in SUBJECT_BAR else []
    # Rule 4: a number on an outcome that counts
    n = val("number")
    if n is None:
        return need("number")
    if n == "none":
        if read != "full text":
            if val("about_economy") == "no":
                return ("out", "4", "no number in the abstract, and not about the economy, work or an industry")
            return ("not screened", "", "no number in the abstract or summary: the full text is needed")
        if s == "other subject with a part on AI":
            return ("out", "4", "another subject, and no number on AI")
        if val("about_economy") == "no":
            return ("out", "4", "no number on an economic outcome, and not about the economy, work or an industry")
        bar.append("no estimate")
    else:
        o = val("outcome")
        if not o:
            return need("outcome")
        not_economic = set(side_table("non-economic-outcomes.tsv"))
        ok = [x for x in o if x in OUTCOMES or (x.startswith(OTHER) and x not in not_economic)]
        if not ok:
            # the same work with no number on an economic outcome, its own numbers being on something else
            if val("about_economy") != "yes" or s == "other subject with a part on AI":
                return ("out", "4", "no economic outcome: " + "; ".join(o))
            bar.append("no estimate")
        elif val("number_role") == "passing":
            if val("about_economy") != "yes":
                return ("out", "4", "an economic number only in passing, and not about the economy, work or an industry")
            bar.append("no estimate")
    # The country and the year are coded and decide nothing.
    if not bar:
        return ("in", "", "")
    need_n = BAR
    why = f"needs the citation bar of {need_n} (" + ", ".join(bar) + ")"
    if citing is None:
        return ("not screened", "", why + ", and the citations table has no line for the row")
    if citing >= need_n:
        return ("in at the bar", "3-4", f"{why}: cited by {citing}")
    return ("below the bar", "3-4", f"{why}: cited by {citing}, a lower bound")


def cmd_selftest():
    base = {"doc_type": "paper", "kind": "original", "subject": "AI", "number": "text",
            "outcome": ["employment"], "experiment": "no", "country": "US", "year": "2024", "series": ""}
    cases = [
        ("a plain US paper", {}, "full text", 0, "in"),
        ("the latest edition of a series", {"series": "Outlook X"}, "full text", 0, "in"),
        ("news", {"doc_type": "news"}, "full text", 5, "out"),
        ("a book", {"doc_type": "book"}, "full text", 5, "out"),
        ("a book chapter", {"doc_type": "book chapter"}, "full text", 0, "in"),
        ("a short post with its own data", {"doc_type": "short post with its own data"}, "full text", 0, "in"),
        ("a comment on others", {"doc_type": "short comment on others"}, "full text", 0, "out"),
        ("robots only, cited by 9", {"subject": "industrial robots only"}, "full text", 9, "in at the bar"),
        ("robots only, cited by 1", {"subject": "industrial robots only"}, "full text", 1, "below the bar"),
        ("wellbeing at work", {"outcome": ["wellbeing at work"]}, "full text", 0, "in"),
        ("automation in general, cited by 9", {"subject": "automation or computers in general"}, "full text", 9, "in at the bar"),
        ("automation in general, cited by 1", {"subject": "automation or computers in general"}, "full text", 1, "below the bar"),
        ("a publisher's summary with a number", {"doc_type": "summary of the publisher's own work"}, "full text", 0, "in"),
        ("hours worked", {"outcome": ["hours worked"]}, "full text", 0, "in"),
        ("an unlisted economic outcome", {"outcome": ["other: sector output"]}, "full text", 0, "in"),
        ("a non-economic outcome only", {"outcome": ["non-economic: patient health"]}, "full text", 0, "out"),
        ("data centers, AI not named", {"subject": "data centers", "dc_number": "effect", "outcome": ["electricity demand"]}, "full text", 0, "in"),
        ("data centers, a technique inside the facility", {"subject": "data centers", "dc_number": "technique", "outcome": ["utility costs and revenue"]}, "full text", 0, "out"),
        ("data centers, technique, kept by a ruling", {"subject": "data centers", "dc_number": "technique, kept", "outcome": ["environmental costs"]}, "full text", 0, "in"),
        ("data centers, unclear", {"subject": "data centers", "dc_number": "unclear", "outcome": ["electricity demand"]}, "full text", 0, "in"),
        ("data centers, the question not coded", {"subject": "data centers", "outcome": ["electricity demand"]}, "full text", 0, "not screened"),
        ("data centers, technique and no number", {"subject": "data centers", "dc_number": "technique", "number": "none", "outcome": []}, "full text", 9, "out"),
        ("general report with a number on AI", {"subject": "other subject with a part on AI", "outcome": ["adoption"]}, "full text", 0, "in"),
        ("general report, no number on AI", {"subject": "other subject with a part on AI", "number": "none", "outcome": []}, "full text", 9, "out"),
        ("numbers only in a chart", {"number": "chart"}, "full text", 0, "in"),
        ("essay, cited by 2", {"number": "none", "outcome": []}, "full text", 2, "in at the bar"),
        ("essay, cited by 1", {"number": "none", "outcome": []}, "full text", 1, "below the bar"),
        ("no number in an abstract", {"number": "none", "outcome": []}, "abstract or summary only", 5, "not screened"),
        ("general report, no number in its abstract", {"subject": "other subject with a part on AI", "number": "none", "outcome": []}, "abstract or summary only", 5, "not screened"),
        ("burnout of workers", {"outcome": ["other: physician burnout"]}, "full text", 0, "in"),
        ("total demand, data centers as driver", {"subject": "data centers", "dc_number": "effect", "outcome": ["total electricity demand, data centers named as driver"]}, "full text", 0, "in"),
        ("AI research output", {"outcome": ["AI research output"]}, "full text", 0, "in"),
        ("capability from a model of AI automating AI research", {"outcome": ["AI capability from research automation"]}, "full text", 0, "in"),
        ("capability with no such model", {"outcome": ["non-economic: AI capability"]}, "full text", 0, "out"),
        ("time on a task, not an experiment", {"outcome": ["time on a task"]}, "full text", 0, "in"),
        ("experiment abroad, time on a task", {"experiment": "yes", "country": "one other country", "outcome": ["time on a task"]}, "full text", 0, "in"),
        ("part of the US", {"country": "part of the US"}, "full text", 0, "in"),
        ("several countries, US not stated", {"country": "several countries (US not stated)"}, "full text", 0, "in"),
        # the country and the year do not decide
        ("several countries without the US, cited by 0", {"country": "several countries without the US"}, "full text", 0, "in"),
        ("one other country, cited by 0", {"country": "one other country"}, "full text", 0, "in"),
        ("a model with no country", {"country": "no country"}, "full text", 0, "in"),
        ("country not stated", {"country": MISSING}, "full text", 0, "in"),
        ("published 2003, cited by 0", {"year": "2003"}, "full text", 0, "in"),
        ("published 2016, cited by 0", {"year": "2016"}, "full text", 0, "in"),
        ("published 2017, cited by 0", {"year": "2017"}, "full text", 0, "in"),
        ("another country and old, cited by 0", {"year": "2010", "country": "one other country"}, "full text", 0, "in"),
        ("year missing", {"year": MISSING}, "full text", 0, "in"),
        ("experiment field missing", {"experiment": MISSING}, "full text", 0, "in"),
        ("automation in general from 2003, cited by 2", {"subject": "automation or computers in general", "year": "2003"}, "full text", 2, "in at the bar"),
        ("automation in general from 2003, cited by 1", {"subject": "automation or computers in general", "year": "2003"}, "full text", 1, "below the bar"),
        ("essay from 2015, cited by 2", {"year": "2015", "number": "none", "outcome": []}, "full text", 2, "in at the bar"),
        ("robots only, another country, cited by 2", {"subject": "industrial robots only", "country": "one other country"}, "full text", 2, "in at the bar"),
        # no number on an economic outcome needs the bar and an economic subject
        ("no number, about the economy, cited by 2", {"number": "none", "outcome": [], "about_economy": "yes"}, "full text", 2, "in at the bar"),
        ("no number, about the economy, cited by 1", {"number": "none", "outcome": [], "about_economy": "yes"}, "full text", 1, "below the bar"),
        ("no number, not about the economy, cited by 9", {"number": "none", "outcome": [], "about_economy": "no"}, "full text", 9, "out"),
        ("non-economic numbers, about the economy, cited by 2", {"outcome": ["non-economic: fairness"], "about_economy": "yes"}, "full text", 2, "in at the bar"),
        ("non-economic numbers, not about the economy, cited by 9", {"outcome": ["non-economic: fairness"], "about_economy": "no"}, "full text", 9, "out"),
        ("a number in passing, not about the economy, cited by 9", {"number_role": "passing", "about_economy": "no"}, "full text", 9, "out"),
        ("a number in passing, about the economy, cited by 2", {"number_role": "passing", "about_economy": "yes"}, "full text", 2, "in at the bar"),
        ("abstract with no number, about the economy", {"number": "none", "outcome": [], "about_economy": "yes"}, "abstract or summary only", 5, "not screened"),
        ("abstract with no number, not about the economy", {"number": "none", "outcome": [], "about_economy": "no"}, "abstract or summary only", 5, "out"),
        ("needs the bar, no line in the table", {"subject": "industrial robots only"}, "full text", None, "not screened"),
    ]
    bad = 0
    cases.append(("an earlier edition of a series", {"series": "Outlook X"}, "full text", 0, "version"))
    for name, change, read, citing, want in cases:
        got = screen({**base, **change}, read, citing, "999" if want == "version" else "")
        ok = got[0] == want
        bad += not ok
        print(("ok   " if ok else "FAIL ") + f"{name}: {got[0]}" + ("" if ok else f" (expected {want})") +
              (f" [{got[2]}]" if got[2] else ""))
    print(f"{len(cases)} cases, {bad} failed.")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    if sys.argv[1:] == ["selftest"]:
        cmd_selftest()
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8") as f:
        d = json.load(f)
    print(" | ".join(x for x in screen({k: v["value"] for k, v in d["fields"].items()}, d["read"], int(sys.argv[2])) if x))
