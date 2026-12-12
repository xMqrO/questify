// Optional hCaptcha Enterprise solver for quest reward claims.
// Discord gates POST /quests/:id/claim-reward behind hCaptcha. The challenge
// carries captcha_sitekey plus, on enterprise sitekeys, captcha_rqdata and
// captcha_rqtoken. A token solved without rqdata is rejected as invalid-response,
// and Discord binds the token to the network it was solved from, so proxyless
// solves from a shared pool routinely fail even when the token itself is valid.

const SOLVE_URL = "https://api.nonecap.com/v1/solves";
const FEEDBACK_URL = "https://api.nonecap.com/v1/feedback";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function solverConfig(env = process.env) {
  const key = env.NONECAP_KEY || "";
  const enabled = (env.CAPTCHA_SOLVER || "nonecap").toLowerCase() !== "off" && Boolean(key);
  return {
    enabled,
    key,
    proxy: env.CAPTCHA_PROXY || null,
    timeoutMs: Number(env.CAPTCHA_TIMEOUT_MS || 120000),
  };
}

// Returns { token, solveId, userAgent } or throws. Caller decides whether a
// failed solve should downgrade the claim to needs_manual.
async function solveHcaptcha({ sitekey, rqdata, url = "https://discord.com/channels/@me" }, config = solverConfig()) {
  if (!config.enabled) {
    const err = new Error("captcha solver disabled");
    err.code = "solver_disabled";
    throw err;
  }

  const payload = { type: "hcaptcha_enterprise", sitekey, url };
  if (rqdata) payload.rqdata = rqdata;
  if (config.proxy) payload.proxy = config.proxy;

  const deadline = Date.now() + config.timeoutMs;
  let res = await fetch(`${SOLVE_URL}?wait=60`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  let solve = await res.json().catch(() => ({}));

  while (res.status === 202 && Date.now() < deadline) {
    await sleep(2000);
    res = await fetch(`${SOLVE_URL}/${solve.id}?wait=60`, {
      headers: { Authorization: `Bearer ${config.key}` },
    });
    solve = await res.json().catch(() => ({}));
  }

  if (!res.ok || !solve.token) {
    const err = new Error(solve.error?.message || solve.message || `solver HTTP ${res.status}`);
    err.code = solve.error?.code || "solve_failed";
    err.solveId = solve.id || null;
    throw err;
  }
  return { token: solve.token, solveId: solve.id, userAgent: solve.user_agent || null };
}

// Tells the service a token was refused so its quality signal stays honest.
// Best-effort: a failed report must never fail the claim that triggered it.
async function reportSolve(solveId, outcome, config = solverConfig()) {
  if (!config.enabled || !solveId) return;
  await fetch(FEEDBACK_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ feedback: [{ solve_id: solveId, outcome }] }),
  }).catch(() => {});
}

export { solveHcaptcha, reportSolve, solverConfig };
