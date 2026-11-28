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
start with the company's name. Maintainers refresh it from the sources above about once a year.
