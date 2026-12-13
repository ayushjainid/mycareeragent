# Sponsor summary

`sponsors.csv`: employers that sponsor work visas, from public government data, with a count per
employer. Used by `/scout` (a sponsorship signal and the `min_sponsor_filings` filter) and `/rank`.

| Country | Source | What the count is | Scope |
|---|---|---|---|
| US | Department of Labor LCA disclosure data (FY2026 Q4) | H-1B labor condition applications | Computer occupations (SOC 15-*) |
| CA | ESDC positive LMIA employers list | Approved positions | IT occupations (NOC 212xx) |
| IE | DETE employment permits by company | Permits issued | All sectors |
| GB | Home Office register of licensed sponsors | 1 per sponsor (the register has no counts) | Scale-up and Global Business Mobility routes |

Names are normalised (legal suffixes removed, upper case), so one company can appear as several
entities ("AMAZONCOM SERVICES", "AMAZON WEB SERVICES"); `scout sponsor <name>` sums entities that
start with the company's name. US rows refresh quarterly (below); UK, Canada and Ireland rows are refreshed
with `tools/sponsors/build_intl.py` (or the `refresh intl sponsor data` workflow, given the current file links).

`aliases.csv` (company, legal_name) lists other names a company files under, for names that don't
normalise to the same thing; `data/companies.csv` has an `aliases` column for the same purpose. A company
found under no name is reported as "no record found", not as a non-sponsor.

`us_perm_family.csv` (employer_norm, family, cases, certified) counts PERM cases by kind of role, using
the job-title families in `data/title_families.json`.

## US detail files (refreshed quarterly by `.github/workflows/refresh-us-data.yml`)

| File | What it holds | Used by |
|---|---|---|
| `us_lca.csv` | H-1B LCAs per employer: all filings, certified, computer occupations, wage-level mix | `/visa` |
| `us_perm.csv` | PERM (green card labor certification) cases per employer: certified, denied, withdrawn, median days from filing to decision | `/visa` |
| `us_wages.csv` | Declared H-1B base wages per employer and title family (p25/p50/p75), plus market rows (`employer_norm = *`) | `/offer`, `/visa` |

Built by `tools/sponsors/build_us.py` from the OFLC files at
https://www.dol.gov/agencies/eta/foreign-labor/performance. `US_SOURCE.md` names the files the last
refresh used. Wages are base pay offered on certified LCAs: no bonus, no equity. Employer/title
groups with fewer than 3 filings are omitted so no single person's salary is exposed.
