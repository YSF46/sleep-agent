// HTML formatting helpers for Telegram messages.
// Telegram parse_mode "HTML" supports: <b>, <i>, <u>, <s>, <code>, <pre>, <a>.
// We must escape <, >, & in user-supplied text.

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function formatAnswer(a: {
  direct_answer: string;
  explanation: string;
  personalized_insight: string;
  action_steps: string[];
  confidence: "high" | "medium" | "low";
  caveats?: string[];
}): string {
  const conf = a.confidence === "high" ? "🟢" : a.confidence === "medium" ? "🟡" : "🔴";
  const lines: string[] = [];
  lines.push(`<b>${esc(a.direct_answer)}</b>`);
  lines.push("");
  lines.push(esc(a.explanation));
  lines.push("");
  lines.push(`<i>${esc(a.personalized_insight)}</i>`);
  lines.push("");
  lines.push("<b>À faire</b>");
  for (const step of a.action_steps) lines.push(`• ${esc(step)}`);
  if (a.caveats?.length) {
    lines.push("");
    lines.push("<b>Caveats</b>");
    for (const c of a.caveats) lines.push(`· ${esc(c)}`);
  }
  lines.push("");
  lines.push(`${conf} confiance ${a.confidence}`);
  return lines.join("\n");
}

export function formatScores(s: { sleepQuality: number; recovery: number; consistency: number }): string {
  const bar = (v: number) => {
    const filled = Math.round((v / 100) * 10);
    return "█".repeat(filled) + "░".repeat(10 - filled);
  };
  return [
    "<b>Tes scores</b>",
    `<code>Qualité    ${bar(s.sleepQuality)} ${s.sleepQuality}/100</code>`,
    `<code>Récup      ${bar(s.recovery)} ${s.recovery}/100</code>`,
    `<code>Régularité ${bar(s.consistency)} ${s.consistency}/100</code>`,
  ].join("\n");
}

export function formatIssues(issues: { title: string; severity: string; impactScore: number; mechanism: string }[]): string {
  if (!issues.length) return "Rien détecté pour l'instant. Ajoute quelques logs pour affiner.";
  const lines: string[] = ["<b>Ce qui ressort</b>"];
  for (const i of issues.slice(0, 5)) {
    const tag = i.severity === "high" ? "🔴" : i.severity === "medium" ? "🟡" : "⚪️";
    lines.push(`${tag} <b>${esc(i.title)}</b>`);
    lines.push(`<i>${esc(i.mechanism)}</i>`);
    lines.push("");
  }
  return lines.join("\n");
}

export function formatPlan(plan: any): string {
  if (!plan) return "Pas de plan généré.";
  const lines: string[] = ["<b>Top 3 priorités</b>"];
  plan.top_improvements?.forEach((t: any, i: number) => {
    lines.push(`${i + 1}. <b>${esc(t.action)}</b>`);
    lines.push(`<i>${esc(t.why_it_matters_for_you)}</i>`);
    lines.push("");
  });
  if (plan.evening_routine?.length) {
    lines.push("<b>Routine du soir</b>");
    for (const r of plan.evening_routine) lines.push(`<code>${esc(r.time)}</code> ${esc(r.action)}`);
    lines.push("");
  }
  if (plan.morning_routine?.length) {
    lines.push("<b>Routine du matin</b>");
    for (const r of plan.morning_routine) lines.push(`<code>${esc(r.time)}</code> ${esc(r.action)}`);
    lines.push("");
  }
  if (plan.nap_strategy) lines.push(`<b>Sieste</b>\n${esc(plan.nap_strategy)}\n`);
  if (plan.caffeine_strategy) lines.push(`<b>Caféine</b>\n${esc(plan.caffeine_strategy)}`);
  return lines.join("\n");
}

export function formatExamProtocol(p: any): string {
  return [
    `<b>Protocole exam (${p.hours_until_exam}h restant)</b>`,
    "",
    "<b>Ce soir</b>",
    `<code>${p.caffeine_cutoff}</code> stop caféine`,
    `<code>${p.screens_cutoff}</code> écrans off`,
    `<code>${p.recommended_bedtime}</code> au lit`,
    `<code>${p.recommended_lights_out}</code> lumière éteinte`,
    "",
    "<b>Demain</b>",
    `<code>${p.recommended_wake}</code> réveil`,
    `<code>${p.light_exposure_window}</code> lumière forte (fenêtre ou dehors)`,
    `<code>${p.morning_caffeine_ok_after}</code> 1er café OK après ça`,
    p.midday_nap_window ? `<code>${p.midday_nap_window}</code> sieste 20 min` : "",
    "",
    "<b>Pourquoi</b>",
    ...p.reasoning.map((r: string) => `• ${esc(r)}`),
    "",
    "<b>À éviter</b>",
    ...p.do_not.slice(0, 4).map((d: string) => `× ${esc(d)}`),
  ].filter(Boolean).join("\n");
}
