import {
  digest,
  flagKey,
  management,
  numberId,
  projectPath,
  provider,
  readEnvironment,
} from "./live-release.mjs";

// Support an unambiguous JSX replacement; other diffs require a manual review.
export function guardedEdit(source, patch, flag) {
  flagKey(flag);
  const returns = [
    ...(patch || "").matchAll(
      /^-\s*return (<[A-Z]\w*\s*\/>);?\r?\n\+([ \t]*)return (<[A-Z]\w*\s*\/>);?\r?$/gm,
    ),
  ];
  if (
    returns.length !== 1 ||
    !/^import\s+flagsmith\s+from\s+["'](?:@flagsmith\/flagsmith|flagsmith)["']/m.test(
      source,
    )
  )
    throw Error(
      "Manual review needed. Automatic guards support one changed JSX component return in a file that already imports flagsmith.",
    );
  const [, fallback, indent, variant] = returns[0];
  const symbol = fallback.match(/^<(\w+)/)[1];
  if (
    !new RegExp(
      "\\b(?:import|function|const|class)\\s+" +
        symbol +
        "\\b|import\\s*\\{[^}]*\\b" +
        symbol +
        "\\b",
    ).test(source)
  )
    throw Error(
      "The original component is no longer in scope. Review its fallback manually.",
    );
  const oldLine = source
    .split(/\r?\n/)
    .filter((line) =>
      [
        indent + "return " + variant,
        indent + "return " + variant + ";",
      ].includes(line),
    );
  if (oldLine.length !== 1)
    throw Error("The PR no longer has one matching return statement.");
  return {
    before: oldLine[0],
    after:
      indent +
      'return flagsmith.hasFeature("' +
      flag +
      '") ? ' +
      variant +
      " : " +
      fallback +
      "; // switchyard",
  };
}
export function cleanupEdit(source, flag, keep) {
  flagKey(flag);
  if (!["on", "off"].includes(keep))
    throw Error("Choose which permanent behavior to retain.");
  const matches = [
    ...source.matchAll(
      new RegExp(
        '^([ \\t]*)return flagsmith\\.hasFeature\\("' +
          flag +
          '"\\) \\? (<[A-Z]\\w*\\s*\\/>) : (<[A-Z]\\w*\\s*\\/>); \\/\\/ switchyard(?=\\r?$)',
        "gm",
      ),
    ),
  ];
  if (matches.length !== 1)
    throw Error(
      "No single Switchyard guard for this flag was found in the selected file.",
    );
  const [before, indent, on, off] = matches[0];
  return {
    before,
    after: indent + "return " + (keep === "on" ? on : off) + ";",
  };
}
export async function reviewProject(input, write) {
  const repo = process.env.SWITCHYARD_GITHUB_REPO,
    token = process.env.SWITCHYARD_GITHUB_TOKEN;
  if (!repo || !/^[\w.-]+\/[\w.-]+$/.test(repo) || !token)
    throw Error("Configure the maintainer GitHub repository and token first.");
  const gh = (path, method, body, optional) =>
    provider(
      "https://api.github.com/repos/" + repo + path,
      {
        Authorization: "Bearer " + token,
        Accept: "application/vnd.github+json",
        "User-Agent": "Switchyard",
      },
      method,
      body,
      optional,
    );
  const flag = flagKey(input.flag),
    file = input.file;
  if (typeof file !== "string" || !/^(?:[\w-]+\/)*[\w.-]+\.[jt]sx$/.test(file))
    throw Error("Enter a repository-relative JSX or TSX file path.");
  const cleanup = input.mode === "cleanup";
  let base, sha, patch;
  if (cleanup) {
    const env = await readEnvironment();
    const flags = await management(
      projectPath() + "/features/?search=" + flag + "&environment=" + env.id,
    );
    const feature = flags.results.find((f) => f.name === flag);
    if (!feature || !["stale", "to_remove"].includes(feature.lifecycle_stage))
      throw Error(
        "Flagsmith has not marked this flag stale or ready to remove in the configured environment.",
      );
    base = (await gh("")).default_branch;
    sha = (await gh("/git/ref/heads/" + encodeURIComponent(base))).object.sha;
  } else {
    const n = numberId(input.pr);
    const pr = await gh("/pulls/" + n);
    if (
      pr.state !== "open" ||
      pr.head.repo?.full_name?.toLowerCase() !== repo.toLowerCase()
    )
      throw Error(
        "Choose an open PR from a branch in the configured repository.",
      );
    base = pr.head.ref;
    sha = pr.head.sha;
    const files = await gh("/pulls/" + n + "/files?per_page=100");
    patch = files.find(
      (f) => f.filename === file && f.status === "modified",
    )?.patch;
    if (!patch)
      throw Error(
        "No reviewable patch found for this file in the first 100 changed files.",
      );
  }
  const path = "/contents/" + file.split("/").map(encodeURIComponent).join("/");
  const blob = await gh(path + "?ref=" + sha);
  if (blob.encoding !== "base64" || blob.size > 300000)
    throw Error("Choose a text source file under 300 KB.");
  const source = Buffer.from(blob.content, "base64").toString("utf8");
  const edit = cleanup
    ? cleanupEdit(source, flag, input.keep)
    : guardedEdit(source, patch, flag);
  const title =
    (cleanup ? "Retire stale flag " : "Guard PR #" + input.pr + " with ") +
    flag;
  const revision = digest([repo, base, sha, file, title, edit]),
    branch = "switchyard/" + revision.slice(0, 20);
  if (!write) return { repo, base, file, title, ...edit, revision };
  if (input.revision !== revision)
    throw Error("The reviewed source changed. Preview the patch again.");
  const existing = await gh(
    "/pulls?state=all&head=" +
      encodeURIComponent(repo.split("/")[0] + ":" + branch) +
      "&base=" +
      encodeURIComponent(base),
  );
  if (existing.length)
    return { message: "Existing pull request", url: existing[0].html_url };
  const ref = await gh("/git/ref/heads/" + branch, "GET", undefined, true);
  if (!ref) await gh("/git/refs", "POST", { ref: "refs/heads/" + branch, sha });
  const content = source.replace(edit.before, () => edit.after);
  if (!ref || ref.object.sha === sha)
    await gh(path, "PUT", {
      message: title,
      branch,
      sha: blob.sha,
      content: Buffer.from(content).toString("base64"),
    });
  else {
    const commit = await gh("/commits/" + ref.object.sha);
    if (
      commit.parents.length !== 1 ||
      commit.parents[0].sha !== sha ||
      commit.files.length !== 1 ||
      commit.files[0].filename !== file
    )
      throw Error("Draft branch changed. Inspect it on GitHub.");
    const saved = await gh(path + "?ref=" + ref.object.sha);
    if (Buffer.from(saved.content, "base64").toString("utf8") !== content)
      throw Error("Draft branch differs from the reviewed patch.");
  }
  const result = await gh("/pulls", "POST", {
    title,
    head: branch,
    base,
    draft: true,
    body:
      "Switchyard proposed this change for `" +
      file +
      "`. Review the diff and run the repository checks before merging. Verify behavior in all environments before retiring any flag.",
  });
  return { message: "Draft pull request opened", url: result.html_url };
}
