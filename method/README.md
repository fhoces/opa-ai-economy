# How to repeat an update of the census

The census lists studies that state a number on an effect of AI on the economy. It is updated once a month. This folder holds the lists, the written instructions and the rules that an update uses, as they stood on 31 December 2026. The page https://fhoces.github.io/opa-ai-economy/how-built.html explains the method in words.

## The steps, in order

| Step | Input | Done with | Output | Check |
|---|---|---|---|---|
| Search arXiv | `arxiv-terms.csv`, first and last date | Script `arxiv_search.py` | Every paper submitted between the dates | The entries read equal the number arXiv reports |
| Search the publishers' listings | `publishers.csv`, the same dates | Script, at Crossref (works by DOI prefix and registration date), then `title-keywords.txt` | The titles that hold a word of the list | The titles of census studies that the list would drop are printed |
| Search the institutions' sites | `institutions.csv` | Script: feed, list of pages or publications page | The pages not seen at the update before | The update stops when the sites give fewer than 100 or more than 2,800 new pages |
| Search the web | `web-searches.csv`, with the months of the window in place of `{months}` | Claude Haiku, `brief-web-search.md` | Every result, none judged. At most 15 more searches follow up leads | A script checks each line |
| Read the watch list | `watch-list.csv` | Script: arXiv by author in the economics categories, and the newsletter | Every item in the window | None |
| Remove what is known | All results | Script: link, DOI, arXiv, NBER or SSRN number, title | Documents the census has never recorded. A title that an earlier search set aside is dropped here too, and is not checked again. It is checked again only when the rule behind the decision no longer holds, when its link had led to another document, or when its abstract could not settle it | The matches are kept in a list |
| Add the cited works | The reference lists of the census | Script: every work on AI that two or more census studies cite, never judged before | Titles of cited works | None |
| Title filter | Titles | Claude Haiku, `brief-title-filter.md` | Pass, or set aside with a reason | 60 titles set aside from the sources and 60 from the cited works are checked again with Claude Sonnet. Above 6 of 60, all are |
| Find a link | Cited works that passed | Claude Sonnet, `brief-link-search.md`, at most two searches a work | An address, or "no link found", tried again at the next three updates | A script opens the address and compares the title |
| Save a copy | Links | Script. Pages that refuse it are opened in a browser | The text, in full where possible | Empty pages and sign-in pages do not count as a copy |
| Write the record | The saved text | Claude Haiku, `brief-record.md` | Title, authors, date, headline numbers, place of the reference list | A script looks for every quote in the saved text |
| Code the answers | The saved text | Claude Sonnet, `brief-coding.md` | The nine answers, the month | The same |
| Apply the rules | The answers, and how many census studies cite the document | Script `apply_rules.py`; in words, `rules.md` | In, out, or not screened | `python3 apply_rules.py selftest` |
| Check what the rules left out | Every document that was loaded and then left out by the rules, in the update of 1 January 2027 | Claude Sonnet, with the saved text and `rules.md`. It is told neither the decision nor that the document was left out, and answers in, out or unsure. Claude Opus settles every "in" and "unsure" | What is let in enters. Documents that the rules let in are not checked again | A script looks for every quote |
| Give the topic | Abstract and numbers of each new study | Two Claude Sonnet agents that work apart, `brief-topic.md`, `topics.csv`. A third settles, `brief-topic-settle.md` | One of 15 topics | A script checks the names |
| Take out the reference list | The list as printed | Claude Sonnet, `brief-reference-list.md` | One line for each cited work | A script looks for every title in the list |
| Count the citations | All reference lists | Script | For each study, how many census studies cite it | Studies left out below two citations are looked at again |

## The loop through the references

The steps above are the first round. The search through references then repeats inside the same update:

1. Take out the reference list of every study that entered in the round before, whether a search or a citation brought it in.
2. Count again how many census studies cite each work.
3. Keep the works on AI that two or more census studies now cite and that were never checked before. Add the studies left out earlier only because they had too few citations, if they now have enough.
4. Send them through the steps from the title filter to the count of citations.

The loop ends when a round finds no new work that two or more census studies cite. A work that only one cites waits until a later study cites it too. A work with no link or no copy does not hold up the loop: if it enters later, its references are followed in the next update.

The first date of an update is two weeks before the update before it. For the update of 1 January 2027 the dates are 17 November 2026 and 1 January 2027.

The update of 1 January 2027 was started one day early, on 31 December 2026. Its AI agents are expected to cost about 700, 1,400 or 2,700 dollars (low, middle and high case), the check of what the rules left out included. It stops at 1,400 dollars, and goes on only if the project lead says so.

## The models

Claude Haiku 5.5 (`claude-haiku-5-5`), Claude Sonnet 5.6 (`claude-sonnet-5-6`), and Claude Opus 5.6 (`claude-opus-5-6`) for the doubts of the check of what the rules left out. Each agent gets one written instruction and one batch of work: about 85 titles, 8 documents to load, or 8 to 10 documents to code. It is told nothing about earlier decisions.

## What you need that is not here

- **The saved texts.** They are under copyright. Each study's link is in `census.csv` of the site.
- **The memory of the census**: every document ever recorded, with the step where it stopped. It is not published. Without it, a repeated search returns the known documents too. The studies in the census can be taken out by comparing with `census.csv`. The titles that were set aside earlier come back, and the title filter sees them again.
- **The written instruction of the second check.** The row of the table says what it asks for.
- **The scripts that move files.** The instructions name scripts in `tools/` and folders such as `census/` and `database/`. `tools/screen.py` is the script of which `apply_rules.py` is a part. `tools/fetch_text.py` downloads a page and saves its text. `tools/check_links.py` opens an address and prints its title. The scripts whose names end in `check`, and `tools/database.py`, `tools/citations.py` and `tools/check_topics.py`, check the form of an answer file and look for the quotes. Any script that does the same will do.

## What will not come out the same

- A web search does not return the same results twice.
- An AI agent does not always give the same answer twice. When two agents coded the same documents apart, they differed on some of them.
- An institution's site shows only what it shows today.

So a second run finds a similar list, not the same one. What can be checked is each decision: every answer has a quote that a script found in the saved text, the rules are a script, and every document that was dropped is kept with its step and its reason.
