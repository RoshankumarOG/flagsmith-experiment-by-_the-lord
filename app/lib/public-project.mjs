import https from "node:https";
import http from "node:http";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { resolve } from "node:path";
import ipaddr from "ipaddr.js";
import { parse } from "node-html-parser";
import { reserveCall } from "./quota.mjs";

export function projectUrl(input) {
  if (typeof input !== "string" || !input.trim() || input.length > 2000)
    throw Error("Enter a public website or repository URL.");
  let url;
  try {
    url = new URL(
      input.includes("://") ? input.trim() : "https://" + input.trim(),
    );
  } catch {
    throw Error("Enter a valid website or repository URL.");
  }
  const host = url.hostname.replace(/^\[|\]$/g, "");
  if (
    !["https:", "http:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.port ||
    !host.includes(".") ||
    host.endsWith(".") ||
    (isIP(host) && !publicAddress(host))
  )
    throw Error(
      "Use a public HTTP or HTTPS address without credentials or a custom port.",
    );
  url.hash = "";
  return url;
}

export function publicAddress(address) {
  return ipaddr.isValid(address) && ipaddr.parse(address).range() === "unicast";
}

async function readPublic(url, redirects = 0) {
  const allowed = await reserveCall(
    process.env.API_BUDGET_DIR || resolve(".switchyard-budget"),
    Number(process.env.API_DAILY_LIMIT ?? 20),
  );
  if (!allowed)
    throw Error(
      "The daily API budget is exhausted or disabled. The sample studio is still available.",
    );
  const records = await lookup(url.hostname, { all: true, family: 4 });
  if (!records.length || records.some((r) => !publicAddress(r.address)))
    throw Error("This host does not resolve to a public address.");
  // Connect to the exact validated address. TLS and virtual hosting retain the original name.
  const reply = await new Promise((done, fail) => {
    const request = (url.protocol === "https:" ? https : http).get(
      {
        hostname: records[0].address,
        servername: url.hostname,
        path: url.pathname + url.search,
        headers: {
          Host: url.host,
          "User-Agent": "Switchyard-Project-Preview/1",
          Accept: "text/html,application/json",
        },
        agent: false,
        signal: AbortSignal.timeout(8000),
      },
      (res) => {
        const status = res.statusCode || 500;
        if (status >= 300) {
          done({ status, location: res.headers.location });
          res.destroy();
          return;
        }
        const chunks = [];
        let bytes = 0;
        res.on("error", fail);
        res.on("data", (chunk) => {
          bytes += chunk.length;
          if (bytes > 2_000_000) {
            fail(Error("This response is too large to preview."));
            res.destroy();
          } else chunks.push(chunk);
        });
        res.on("end", () =>
          done({
            status,
            type: res.headers["content-type"] || "",
            body: Buffer.concat(chunks).toString("utf8"),
            url,
          }),
        );
      },
    );
    request.on("error", fail);
  });
  if (
    [301, 302, 303, 307, 308].includes(reply.status) &&
    reply.location &&
    redirects < 3
  )
    return readPublic(
      projectUrl(new URL(reply.location, url).href),
      redirects + 1,
    );
  if (reply.status !== 200)
    throw Error(
      "Source returned HTTP " +
        reply.status +
        ". Check that it is public and accessible.",
    );
  return reply;
}

const clean = (s) =>
  String(s || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
export function websiteReport(html, url) {
  const doc = parse(html);
  doc
    .querySelectorAll("script,style,template,noscript")
    .forEach((el) => el.remove());
  const headings = [
    ...new Set(
      doc
        .querySelectorAll("h1,h2")
        .map((el) => clean(el.text))
        .filter(Boolean),
    ),
  ].slice(0, 8);
  const links = new Map();
  for (const a of doc.querySelectorAll("a[href]")) {
    try {
      const dest = new URL(a.getAttribute("href"), url);
      if (
        dest.origin !== url.origin ||
        dest.username ||
        dest.password ||
        !clean(a.text)
      )
        continue;
      links.set(dest.pathname, {
        label: clean(a.text),
        url: dest.origin + dest.pathname,
      });
      if (links.size >= 10) break;
    } catch {
      /* Skip malformed page links. */
    }
  }
  const title = clean(doc.querySelector("title")?.text) || url.hostname;
  return {
    kind: "Website",
    title,
    url: url.href,
    description: clean(
      doc.querySelector('meta[name="description"]')?.getAttribute("content"),
    ),
    facts: [
      ["Host", url.hostname],
      ["Forms in HTML", String(doc.querySelectorAll("form").length)],
    ],
    sections: [
      { title: "Page headings", items: headings.map((label) => ({ label })) },
      { title: "Linked pages", items: [...links.values()] },
    ],
    idea:
      "Test a revised " +
      (headings[0] || title).slice(0, 80) +
      " experience for 25% of beta members.",
  };
}

export async function inspectProject(input) {
  const url = projectUrl(input);
  if (!["github.com", "www.github.com"].includes(url.hostname)) {
    const reply = await readPublic(url);
    if (!/text\/html|application\/xhtml\+xml/i.test(reply.type))
      throw Error("This URL does not serve an HTML page.");
    return websiteReport(reply.body, reply.url);
  }
  const parts = url.pathname.split("/").filter(Boolean);
  const [owner, rawRepo] = parts;
  const repo = rawRepo?.replace(/\.git$/i, "");
  if (
    !owner ||
    !repo ||
    !/^[\w-]+$/.test(owner) ||
    !/^[\w.-]+$/.test(repo) ||
    /^\.+$/.test(repo)
  )
    throw Error(
      "Use a GitHub repository link containing an owner and repository name.",
    );
  const base = "https://api.github.com/repos/" + owner + "/" + repo;
  const get = async (path) =>
    JSON.parse((await readPublic(new URL(base + path))).body);
  const info = await get("");
  const source = "https://github.com/" + info.full_name;
  const sections = [];
  for (const [title, path] of [
    ["Root files and folders", "/contents"],
    ["Recent open pull requests", "/pulls?state=open&per_page=5"],
  ]) {
    try {
      const rows = await get(path);
      sections.push({
        title,
        items: rows
          .slice(0, 20)
          .map((row) => ({
            label: row.name || "#" + row.number + " " + clean(row.title),
            url: row.html_url,
          })),
      });
    } catch (err) {
      sections.push({ title, items: [], note: err.message });
    }
  }
  const pr = sections[1].items[0];
  return {
    kind: "GitHub repository",
    title: info.full_name,
    url: source,
    description: clean(info.description),
    facts: [
      ["Language", info.language || "Unspecified"],
      ["Default branch", info.default_branch],
      ["Stars", String(info.stargazers_count)],
    ],
    sections,
    idea: pr
      ? "Rehearse " + pr.label.slice(0, 120) + " for 25% of beta members."
      : "Test a new feature in " + info.name + " for 25% of beta members.",
  };
}
