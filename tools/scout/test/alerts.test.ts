import { describe, expect, it } from "vitest";
import { parseAlertEmail, toLines, unQuotedPrintable } from "../src/alerts.js";

const linkedin = `<html><body><table>
<tr><td><a href="https://www.linkedin.com/comm/jobs/view/4012345678/?trk=eml">Forward Deployed Engineer</a></td></tr>
<tr><td>Acme AI &middot; New York, NY (Hybrid)</td></tr>
<tr><td>Actively recruiting</td></tr>
<tr><td><a href="https://www.linkedin.com/comm/jobs/view/4012345679/?trk=eml">Solutions Architect, GenAI</a></td></tr>
<tr><td><a href="https://www.linkedin.com/company/globex">Globex</a> · Remote</td></tr>
<tr><td><a href="https://www.linkedin.com/comm/jobs/search">See all jobs</a></td></tr>
</table></body></html>`;

const indeed = `<div><a href="https://www.indeed.com/rc/clk/dl?jk=abc">Applied AI Engineer</a><br>Initech<br>Austin, TX<br>$180,000 - $220,000 a year<br>
<a href="https://www.indeed.com/rc/clk/dl?jk=def">Senior Software Engineer</a><br>Hooli<br>Remote</div>`;

const builtinText = `New jobs for you
Forward Deployed Engineer
https://builtin.com/job/forward-deployed-engineer/7944721
Sierra · NYC
Customer Engineer, Agent Builder (https://www.builtinnyc.com/job/customer-engineer/1234)
Decagon - New York, NY
`;

const qp = `Content-Transfer-Encoding: quoted-printable\n\n<a href=3D"https://jobs.ashbyhq.com/acme/123">AI Engin=\neer</a><br>Acme<br>San Francisco</a>`;

describe("job-alert emails", () => {
  it("reads LinkedIn alerts: title from the link, company and place from the next line", () => {
    const jobs = parseAlertEmail(linkedin);
    expect(jobs.map((j) => [j.title, j.company, j.location, j.source, j.fetchable])).toEqual([
      ["Forward Deployed Engineer", "Acme AI", "New York, NY (Hybrid)", "linkedin", false],
      ["Solutions Architect, GenAI", "Globex", "Remote", "linkedin", false],
    ]);
  });

  it("reads Indeed alerts with company and place on separate lines, skipping pay lines", () => {
    expect(parseAlertEmail(indeed).map((j) => [j.title, j.company, j.location])).toEqual([
      ["Applied AI Engineer", "Initech", "Austin, TX"],
      ["Senior Software Engineer", "Hooli", "Remote"],
    ]);
  });

  it("reads plain-text alerts with bare and bracketed links", () => {
    expect(parseAlertEmail(builtinText).map((j) => [j.title, j.company, j.location])).toEqual([
      ["Forward Deployed Engineer", "Sierra", "NYC"],
      ["Customer Engineer, Agent Builder", "Decagon", "New York, NY"],
    ]);
  });

  it("decodes quoted-printable and marks employer ATS links as fetchable", () => {
    expect(unQuotedPrintable("a=3Db=\nc")).toBe("a=bc");
    const [j] = parseAlertEmail(qp);
    expect(j).toMatchObject({ title: "AI Engineer", company: "Acme", source: "employer-ats", fetchable: true });
    expect(toLines("<p>x</p><p>y</p>")).toEqual(["x", "y"]);
  });
});
