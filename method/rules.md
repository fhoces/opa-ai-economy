# The rules: what enters the census

Rules in force on 31 December 2026. They are applied by a script (`apply_rules.py`) to answers that were taken from the document (`brief-coding.md`). The script stops at the first rule that gives a verdict.

## Before the rules: the answers

A script cannot read a paper. So each document is first put to nine questions with an AI agent. The agent is not told the rules, or whether the document is in the census. Each answer carries a quote of at most 125 characters from the saved text, and a script checks that the quote is there. An answer that says something is absent carries a reason instead. When the text does not settle a question, the answer is "not stated", and a rule that needs it gives no verdict.

A document that was not loaded, or that lacks an answer a rule needs, is "not screened". It is never let in and never left out for that reason. It waits for a fuller copy.

## Rule 1. One row per study

- A report that comes out again and again has one row, with its latest edition. An earlier edition gets the verdict "version".
- A working paper and its journal version, or the same paper on two sites, are one study.
- These are versions of a study too: an updated edition with the same title and authors, a country edition of a global report, a news story, column or summary page about the study, and a slide deck that presents it.
- A survey repeated under a new title each time has one row when the later report prints the earlier number beside its own. When the later report says that the earlier survey covered other countries or another population, each keeps its row.
- A chapter with its own web address and its own authors is a study of its own.
- Whether two documents with different titles are one study cannot be seen in one document. It is decided when documents are compared, not by the script.

## Rule 2. It is an analysis

- Out: news, a press release, an opinion piece, a podcast, a book, a short comment on the work of others, and a copy of a report on a third party's site.
- In: papers, reports, staff notes, book chapters, dashboards with a method, and a short post with its own reading of data. A review that compiles numbers from other studies is in. So is a publisher's summary of its own report, when it passes rule 4.

## Rule 3. AI is the subject

- In: the subject is AI, or data centers (also when the study does not name AI), or a broader subject with a part on AI or data centers.
- In only when at least two census studies cite it: a study of automation or computers in general, or of industrial robots only.
- Out: any other subject.
- Out: a data center study whose main number is the saving of an engineering technique inside the facility, for the data center or its operator (cooling, power capping, scheduling for its own bill). What data centers do to the power grid, the power market, electricity demand, prices or emissions is an effect, and stays, even when the number is the data center's own cost or revenue.

## Rule 4. It states a number on an economic outcome

- The number can be in the text, a table or a chart. It can be the document's own or quoted from other studies. It can be measured or projected.
- Any economic outcome counts. The list in `brief-coding.md` sorts the studies and is not a limit. An outcome that is not on it is written "other:" and a few words.
- A survey of expected effects counts: the share of people or firms who expect a given effect, or the size they expect.
- A comparison of the work of AI with that of people on real work tasks counts. A benchmark of AI models on puzzles or tests does not.
- A test of AI agents that run a simulated firm or market counts when its numbers are economic.
- A number on what AI can do (a capability index, or a forecast of it) counts only when it comes from a model in which AI automates AI research.
- An economic number that is only background does not count (the number of users of a chatbot in an introduction, the cost of the authors' own test).
- Out: a study whose only numbers are how accurate an AI method is, or the return of a trading strategy tested on past data. They measure the method, not an effect of AI on the economy. This is not one of the coded questions, so the script does not apply it: the title filter does, and a study that gets past it is left out by name.
- No number on an economic outcome, and the subject is AI or data centers (an essay, a theoretical model): in only when at least two census studies cite it and the economy, work or an industry is its subject.
- No number, and AI is only a part of a broader subject: out.
- No number in the abstract, and only the abstract could be saved: not screened, since the full text may hold one. It is out when the abstract shows that the document is not about the economy, work or an industry.

## What does not count

The country and the year of a study decide nothing. Both are recorded.

## The count of citations

- "Cited by two census studies" counts the studies in the census on the day of the count. Studies left out, or still waiting, do not count.
- A cited work is matched to a study by its title, its link or its paper number. A match on the link or the number alone counts only when the first author is the same.
- Some studies have no reference list that could be taken out, so a count is a lower bound.
- A study left out only because it had fewer than two citations is looked at again at every update, and enters when it reaches two.

## The verdicts

| Verdict | Meaning |
|---|---|
| in | Passes every rule |
| in at the bar | Passes, and rests on the two citations |
| below the bar | Needs two citations and has fewer |
| out | Fails a rule, which is named |
| version | An earlier edition of a report that has a later one in the census |
| not screened | No document, a quote that was not found, or a missing answer |

## What the script does not decide

The project lead can remove any study, or bring back one that was left out, and the reason is recorded. A few studies are in or out by such a ruling and not by the script.
