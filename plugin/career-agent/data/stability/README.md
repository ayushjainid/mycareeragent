# Layoff notices (WARN)

`warn.csv` holds layoff notices that employers filed under the US WARN Act, for the employer stability
score (`tools/sponsors/stability.py`). Columns: `state, company, notice_date, employees, city, source`.

- Every row needs a `source`: the state page or file it came from (https).
- States publish these in different formats, often PDFs and dashboards that change address; there's no
  stable national feed. Add rows for companies people are tracking, from the official state source:
  for example the New York DOL WARN dashboard (dol.ny.gov/warn-dashboard) or California EDD's WARN reports
  (edd.ca.gov/warn).
- The open-source [warn-scraper](https://warn-scraper.readthedocs.io) project by Big Local News collects
  many states and can be used to fill this file in bulk; check its terms and each state's terms first.

For your own research, `stability.py "<Company>" --date … --source …` records a layoff you found in your
private `me/research/layoffs.csv` instead.
