// Background Script installer: "OFD Impact dashboard" (Phase 8, scope x_cdltd_frontdoor).
// Run in Background Scripts as admin with the scope selector set to One Front Door.
// Idempotent: creates or updates 3 app files, and changes no data.
//   1. Script Include  x_cdltd_frontdoor.ImpactMetrics  (read-only aggregates, renders HTML)
//   2. UI Page         x_cdltd_frontdoor_impact          (/x_cdltd_frontdoor_impact.do)
//   3. Module          One Front Door -> Impact Dashboard (agent role)
(function install() {
  if (gs.getUserName() != 'admin') { gs.info('OFD impact: ABORT, session user is ' + gs.getUserName()); return; }
  var APP = 'a7d87916a8c113107f44e6d27842e5c4';
  var MENU = 'd2893996a8c113107f44e6d27842e5bf';

  var SI = [
"var ImpactMetrics = Class.create();",
"ImpactMetrics.prototype = {",
"  // Claude Haiku 5.5 list price, USD per million tokens (input, output).",
"  PRICE_IN: 0.10, PRICE_OUT: 0.50,",
"  initialize: function() {},",
"",
"  _esc: function(s) { return String(s == null ? '' : s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;'); },",
"  _count: function(table, query) { var ga = new GlideAggregate(table); if (query) ga.addEncodedQuery(query); ga.addAggregate('COUNT'); ga.query(); return ga.next() ? parseInt(ga.getAggregate('COUNT'), 10) : 0; },",
"  _group: function(table, query, field) { var out = []; var ga = new GlideAggregate(table); if (query) ga.addEncodedQuery(query); ga.addAggregate('COUNT'); ga.groupBy(field); ga.query();",
"    while (ga.next()) out.push({ value: ga.getValue(field) || '', label: ga.getDisplayValue(field) || '(empty)', count: parseInt(ga.getAggregate('COUNT'), 10) });",
"    out.sort(function(a, b) { return b.count - a.count; }); return out; },",
"  _pct: function(n, d) { return d ? Math.round(100 * n / d) : 0; },",
"",
"  metrics: function() {",
"    var m = {}, C = 'x_cdltd_frontdoor_student_case', I = 'x_cdltd_frontdoor_intake', L = 'x_cdltd_frontdoor_triage_log';",
"    m.intakes = this._count(I, '');",
"    m.intakesLive = this._count(I, 'seed_data=false');",
"    m.solvedKb = this._count(I, 'outcome=solved_by_kb');",
"    m.becameCase = this._count(I, 'outcome=case_created');",
"    m.deflection = this._pct(m.solvedKb, m.intakes);",
"    m.parents = this._count(C, 'parentISEMPTY');",
"    m.children = this._count(C, 'parentISNOTEMPTY');",
"    m.openChildren = this._count(C, 'parentISNOTEMPTY^active=true');",
"    m.passport = this._count(C, 'parentISNOTEMPTY^original_descriptionISNOTEMPTY');",
"    m.multiTeam = 0; var ga = new GlideAggregate(C); ga.addEncodedQuery('parentISNOTEMPTY'); ga.addAggregate('COUNT'); ga.groupBy('parent'); ga.query();",
"    while (ga.next()) if (parseInt(ga.getAggregate('COUNT'), 10) > 1) m.multiTeam++;",
"    m.crisisTotal = this._count(C, 'parentISNOTEMPTY^crisis_flag=true');",
"    m.crisisOpen = this._count(C, 'parentISNOTEMPTY^crisis_flag=true^active=true');",
"    m.byDept = this._group(C, 'parentISNOTEMPTY', 'department');",
"    m.byPriority = this._group(C, 'parentISNOTEMPTY', 'priority'); m.byPriority.sort(function(a, b) { return a.value - b.value; });",
"    var S = 'task_sla', sq = 'task.sys_class_name=' + C;",
"    m.slaTotal = this._count(S, sq);",
"    m.slaBreached = this._count(S, sq + '^has_breached=true');",
"    m.slaMet = m.slaTotal - m.slaBreached;",
"    m.slaDone = this._count(S, sq + '^stage=completed^has_breached=false');",
"    m.slaRate = this._pct(m.slaMet, m.slaTotal);",
"    m.slaP1 = this._count(S, sq + '^task.priority=1');",
"    m.slaP1Breached = this._count(S, sq + '^task.priority=1^has_breached=true');",
"    m.llmCalls = this._count(L, '');",
"    var t = new GlideAggregate(L); t.addEncodedQuery('fell_back_to_rules=false'); t.setGroup(false); t.addAggregate('COUNT'); t.addAggregate('AVG', 'latency_ms'); t.addAggregate('SUM', 'input_tokens'); t.addAggregate('SUM', 'output_tokens'); t.query();",
"    m.llmOk = 0; m.avgLatency = 0; m.tokIn = 0; m.tokOut = 0;",
"    if (t.next()) { m.llmOk = parseInt(t.getAggregate('COUNT'), 10) || 0; m.avgLatency = Math.round(parseFloat(t.getAggregate('AVG', 'latency_ms')) || 0);",
"      m.tokIn = parseInt(t.getAggregate('SUM', 'input_tokens'), 10) || 0; m.tokOut = parseInt(t.getAggregate('SUM', 'output_tokens'), 10) || 0; }",
"    m.fallbacks = this._count(L, 'fell_back_to_rules=true');",
"    m.cost = (m.tokIn * this.PRICE_IN + m.tokOut * this.PRICE_OUT) / 1000000;",
"    m.costPer = m.llmOk ? m.cost / m.llmOk : 0;",
"    m.viaClaude = this._count(I, 'triage_methodSTARTSWITHllm');",
"    m.viaRules = this._count(I, 'triage_method=rules');",
"    var Q = 'parentISEMPTY^csat_ratingISNOTEMPTY';",
"    m.csatN = this._count(C, Q);",
"    m.csatSeed = this._count(C, Q + '^seed_data=true');",
"    m.csatHappy = this._count(C, Q + '^csat_rating>=4');",
"    m.csatNoRepeat = this._count(C, Q + '^csat_repeated=false');",
"    m.closedRequests = this._count(C, 'parentISEMPTY^active=false');",
"    m.csatAvg = 0; var ca = new GlideAggregate(C); ca.addEncodedQuery(Q); ca.setGroup(false); ca.addAggregate('AVG', 'csat_rating'); ca.query();",
"    if (ca.next()) m.csatAvg = parseFloat(ca.getAggregate('AVG', 'csat_rating')) || 0;",
"    m.byRating = []; for (var rv = 5; rv >= 1; rv--) m.byRating.push({ value: rv, label: rv + (rv == 5 ? ' (very happy)' : rv == 1 ? ' (very unhappy)' : ''), count: this._count(C, 'parentISEMPTY^csat_rating=' + rv) });",
"    return m;",
"  },",
"",
"  _tile: function(label, value, note, cls) { return '<div class=\"ofd-tile' + (cls ? ' ' + cls : '') + '\"><div class=\"ofd-label\">' + label + '</div><div class=\"ofd-value\">' + value + '</div>' + (note ? '<div class=\"ofd-note\">' + note + '</div>' : '') + '</div>'; },",
"  _bars: function(caption, rows, unit) { var max = 0, i, h = ''; for (i = 0; i < rows.length; i++) max = Math.max(max, rows[i].count);",
"    h += '<table class=\"ofd-bars\"><caption>' + caption + '</caption><thead><tr><th scope=\"col\">Name</th><th scope=\"col\">' + unit + '</th><th scope=\"col\"><span class=\"ofd-sr\">Share</span></th></tr></thead><tbody>';",
"    if (!rows.length) h += '<tr><td colspan=\"3\" class=\"ofd-empty\">No data yet</td></tr>';",
"    for (i = 0; i < rows.length; i++) { var w = (max && rows[i].count) ? Math.max(2, Math.round(100 * rows[i].count / max)) : 0; var lbl = this._esc(rows[i].label);",
"      h += '<tr><th scope=\"row\">' + lbl + '</th><td class=\"ofd-num\">' + rows[i].count + '</td><td class=\"ofd-track\"><span class=\"ofd-bar\" style=\"width:' + w + '%\" title=\"' + lbl + ': ' + rows[i].count + '\"></span></td></tr>'; }",
"    return h + '</tbody></table>'; },",
"",
"  html: function() {",
"    if (!gs.hasRole('x_cdltd_frontdoor.student_support_agent')) return '<p>You need the Student Support agent role to see this dashboard.</p>';",
"    var m = this.metrics(), now = new GlideDateTime(), money = function(x, dp) { return '$' + x.toFixed(dp); };",
"    var h = '<div class=\"ofd-root\"><header class=\"ofd-head\"><h1>One Front Door: impact</h1><p class=\"ofd-sub\">Live from this instance, ' + this._esc(now.getDisplayValue()) + '. Read-only; refresh the page to update.</p></header>';",
"    h += '<section aria-labelledby=\"ofd-s1\"><h2 id=\"ofd-s1\">Students told us once</h2><div class=\"ofd-grid\">';",
"    h += this._tile('Messages received', m.intakes, m.intakesLive + ' since the last demo reset');",
"    h += this._tile('Solved by a help article', m.deflection + '%', m.solvedKb + ' of ' + m.intakes + ' needed no case');",
"    h += this._tile('Team cases from one message', m.children, m.parents + ' requests; ' + m.multiTeam + ' went to 2 or more teams');",
"    h += this._tile('Times a student repeated their story', m.children - m.passport, m.passport + ' of ' + m.children + ' team cases carry the original words');",
"    h += '</div></section>';",
"    h += '<section aria-labelledby=\"ofd-s2\"><h2 id=\"ofd-s2\">Response and safety</h2><div class=\"ofd-grid\">';",
"    h += this._tile('Response SLAs not breached', m.slaTotal ? m.slaRate + '%' : 'n/a', m.slaDone + ' met and closed, ' + (m.slaMet - m.slaDone) + ' still running; ' + m.slaBreached + ' breached');",
"    h += this._tile('Open team cases', m.openChildren, 'of ' + m.children + ' team cases');",
"    h += this._tile('<span aria-hidden=\"true\">&#9888;</span> Crisis cases open', m.crisisOpen, m.crisisTotal + ' crisis cases in total; 1-hour P1 SLA (' + m.slaP1Breached + ' of ' + m.slaP1 + ' breached)', m.crisisOpen ? 'ofd-crit' : '');",
"    h += '</div></section>';",
"    h += '<section aria-labelledby=\"ofd-s3\"><h2 id=\"ofd-s3\">Where the work goes</h2><div class=\"ofd-cols\">';",
"    h += this._bars('Team cases by department', m.byDept, 'Cases');",
"    h += this._bars('Team cases by priority', m.byPriority, 'Cases');",
"    h += '</div></section>';",
"    h += '<section aria-labelledby=\"ofd-s4\"><h2 id=\"ofd-s4\">Claude triage</h2><div class=\"ofd-grid\">';",
"    h += this._tile('Claude calls answered', m.llmOk, 'of ' + m.llmCalls + ' calls; ' + m.fallbacks + ' fell back to keyword rules');",
"    h += this._tile('Average latency', m.llmOk ? (m.avgLatency / 1000).toFixed(1) + ' s' : 'n/a', 'per answered Claude call');",
"    h += this._tile('Cost per message', m.llmOk ? money(m.costPer, 5) : 'n/a', money(m.cost, 4) + ' in total; ' + (m.tokIn + m.tokOut) + ' tokens (Haiku 5.5 list price)');",
"    h += this._tile('Triaged by Claude + rules', m.viaClaude, m.viaRules + ' by rules only (Claude off or fallback)');",
"    h += '</div></section>';",
"    h += '<section aria-labelledby=\"ofd-s5\"><h2 id=\"ofd-s5\">Student satisfaction</h2>';",
"    if (!m.csatN) { h += '<p class=\"ofd-empty\">No feedback yet. Students are asked when every team has finished.</p></section>'; } else {",
"    var seedNote = m.csatSeed ? ' (' + m.csatSeed + ' from demo seed data)' : '';",
"    h += '<div class=\"ofd-grid\">';",
"    h += this._tile('Average rating', m.csatAvg.toFixed(1) + ' / 5', m.csatN + ' responses' + seedNote);",
"    h += this._tile('Happy or very happy', this._pct(m.csatHappy, m.csatN) + '%', m.csatHappy + ' of ' + m.csatN + ' rated 4 or 5');",
"    h += this._tile('Only had to tell us once', this._pct(m.csatNoRepeat, m.csatN) + '%', m.csatNoRepeat + ' of ' + m.csatN + ' said no team asked them to repeat themselves');",
"    h += this._tile('Response rate', this._pct(m.csatN, m.closedRequests) + '%', m.csatN + ' of ' + m.closedRequests + ' closed requests rated');",
"    h += '</div><div class=\"ofd-cols\" style=\"margin-top:16px\">' + this._bars('Ratings, 5 to 1', m.byRating, 'Responses') + '</div></section>'; }",
"    h += '<p class=\"ofd-foot\">Sources: Intakes, Student Cases (team cases = child cases; ratings are on each request), Task SLAs and the Triage Log. Cost uses $' + this.PRICE_IN + ' / $' + this.PRICE_OUT + ' per million input / output tokens.</p></div>';",
"    return h;",
"  },",
"  type: 'ImpactMetrics'",
"};"
  ].join('\n');

  var CSS = [
".ofd-root{--surface:#fff;--text:#191919;--text2:#666;--accent:#257de0;--track:#e7e7e7;--crit:#dc3c3d;--ring:rgba(11,11,11,.10);",
" font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:var(--text);max-width:1200px;margin:0 auto;padding:24px}",
".ofd-head h1{font-size:24px;font-weight:600;margin:0 0 4px}.ofd-sub{color:var(--text2);margin:0 0 8px;font-size:14px}",
".ofd-root h2{font-size:16px;font-weight:600;margin:28px 0 12px}",
".ofd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}",
".ofd-tile{background:var(--surface);border:1px solid var(--ring);border-radius:8px;padding:16px}",
".ofd-label{font-size:13px;color:var(--text2)}.ofd-value{font-size:32px;font-weight:600;line-height:1.2;margin:4px 0}",
".ofd-note{font-size:13px;color:var(--text2)}",
".ofd-crit{border:2px solid var(--crit)}.ofd-crit .ofd-label{color:var(--crit);font-weight:600}",
".ofd-cols{display:grid;align-items:start;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:24px}",
".ofd-bars{width:100%;border-collapse:collapse;font-size:14px}.ofd-bars caption{text-align:left;font-weight:600;padding-bottom:8px}",
".ofd-bars thead th{text-align:left;font-size:12px;font-weight:400;color:var(--text2);border-bottom:1px solid var(--track);padding:4px 8px 4px 0}",
".ofd-bars tbody th{text-align:left;font-weight:400;padding:6px 8px 6px 0;white-space:nowrap}",
".ofd-num{text-align:right;padding-right:12px;font-variant-numeric:tabular-nums;width:3em}",
".ofd-track{width:60%}.ofd-bar{display:block;height:12px;background:var(--accent);border-radius:0 4px 4px 0}",
".ofd-bars tbody tr:hover{background:#f5f8fd}.ofd-empty{color:var(--text2);padding:8px 0}",
".ofd-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}",
".ofd-foot{color:var(--text2);font-size:12px;margin-top:28px}",
"@media (forced-colors:active){.ofd-bar{background:CanvasText}.ofd-crit{border-color:CanvasText}}"
  ].join('\n');

  var HTML = '<?xml version="1.0" encoding="utf-8" ?>\n' +
    '<j:jelly trim="false" xmlns:j="jelly:core" xmlns:g="glide" xmlns:j2="null" xmlns:g2="null">\n' +
    '<style>\n' + CSS + '\n</style>\n' +
    '<g:evaluate var="jvar_html">new x_cdltd_frontdoor.ImpactMetrics().html();</g:evaluate>\n' +
    '<g:no_escape>${jvar_html}</g:no_escape>\n' +
    '</j:jelly>';

  function upsert(table, eq, fields) {
    var g = new GlideRecord(table); g.addEncodedQuery(eq); g.query();
    var isNew = !g.next(); if (isNew) g.initialize();
    for (var f in fields) g.setValue(f, fields[f]);
    var id = isNew ? g.insert() : (g.update(), g.getUniqueValue());
    gs.info('OFD impact: ' + (isNew ? 'created ' : 'updated ') + table + ' ' + id);
    return id;
  }

  upsert('sys_script_include', 'api_name=x_cdltd_frontdoor.ImpactMetrics', {
    name: 'ImpactMetrics', api_name: 'x_cdltd_frontdoor.ImpactMetrics', active: true, client_callable: false,
    access: 'package_private', script: SI,
    description: 'Read-only aggregates for the One Front Door impact dashboard (UI page x_cdltd_frontdoor_impact).'
  });
  upsert('sys_ui_page', 'sys_scope=' + APP + '^name=impact', {
    name: 'impact', category: 'general', html: HTML,
    description: 'One Front Door impact dashboard (Phase 8). Read-only.'
  });
  upsert('sys_app_module', 'application=' + MENU + '^title=Impact Dashboard', {
    title: 'Impact Dashboard', application: MENU, order: 50, link_type: 'DIRECT',
    query: 'x_cdltd_frontdoor_impact.do', roles: 'x_cdltd_frontdoor.student_support_agent', active: true,
    hint: 'Live impact metrics: deflection, team routing, SLAs, crisis and Claude cost'
  });
})();
