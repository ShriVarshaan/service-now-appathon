// Fix Script: "OFD Seed demo data" (scope x_cdltd_frontdoor). Idempotent: safe to run more than once.
// Creates demo personas, staff, the "Student Help" KB, past cases and intakes. Never calls the Claude API.
// Demo users have @example.com addresses and no passwords; use impersonation.
(function seed() {
  var log = [];
  function user(un, first, last, title) {
    var u = new GlideRecord('sys_user');
    if (!u.get('user_name', un)) {
      u.initialize();
      u.user_name = un; u.first_name = first; u.last_name = last;
      u.email = un + '@example.com'; u.title = title;
      u.insert();
      log.push('user ' + un);
    }
    return u.getUniqueValue();
  }
  function groupOf(deptName) {
    var d = new GlideRecord('x_cdltd_frontdoor_department');
    return d.get('name', deptName) ? d.getValue('assignment_group') : '';
  }
  function member(userId, groupId) {
    if (!groupId) return;
    var m = new GlideRecord('sys_user_grmember');
    m.addQuery('user', userId); m.addQuery('group', groupId); m.query();
    if (!m.hasNext()) { m.initialize(); m.user = userId; m.group = groupId; m.insert(); }
  }
  function profile(userId, p) {
    var g = new GlideRecord('x_cdltd_frontdoor_student_profile');
    if (!g.get('user', userId)) { g.initialize(); g.user = userId; }
    for (var k in p) g.setValue(k, p[k]);
    g.update() || g.insert();
  }

  // Students (personas)
  var S = {
    aisha: user('aisha.khan', 'Aisha', 'Khan', 'Student, BSc Psychology (Year 3)'),
    priya: user('priya.sharma', 'Priya', 'Sharma', 'Student, MSc Data Science'),
    tom: user('tom.reed', 'Tom', 'Reed', 'Student, BEng Mechanical Engineering (Year 2)'),
    sam: user('sam.okafor', 'Sam', 'Okafor', 'Student, BA History (Year 3)')
  };
  profile(S.aisha, { year: '3', programme: 'BSc Psychology', international: false, commuter: false, working: false, carer: true, working_hours_per_week: 0, preferred_contact: 'portal', contact_notes: 'Cares for her mum. Prefers written updates in the portal; avoid calls during the day.' });
  profile(S.priya, { year: 'pgt', programme: 'MSc Data Science', international: true, commuter: false, working: false, carer: false, working_hours_per_week: 0, preferred_contact: 'email', contact_notes: 'Arrived from India in September.' });
  profile(S.tom, { year: '2', programme: 'BEng Mechanical Engineering', international: false, commuter: true, working: true, carer: false, working_hours_per_week: 16, preferred_contact: 'text', contact_notes: 'Commutes 1h each way; works evenings.' });
  profile(S.sam, { year: '3', programme: 'BA History', international: false, commuter: false, working: false, carer: false, working_hours_per_week: 0, preferred_contact: 'email', contact_notes: '' });

  // Staff, one per department group
  var staff = [
    ['wendy.wellbeing', 'Wendy', 'Wellbeing', 'Wellbeing'],
    ['frank.finance', 'Frank', 'Finance', 'Finance'],
    ['ada.academic', 'Ada', 'Academic', 'Academic Support'],
    ['ian.it', 'Ian', 'IT', 'IT'],
    ['alice.accommodation', 'Alice', 'Accommodation', 'Accommodation'],
    ['carl.careers', 'Carl', 'Careers', 'Careers'],
    ['isla.international', 'Isla', 'International', 'International Student Support'],
    ['hana.hub', 'Hana', 'Hub', 'Student Hub']
  ];
  var STAFF = {};
  staff.forEach(function (s) {
    var id = user(s[0], s[1], s[2], 'Adviser, ' + s[3]);
    member(id, groupOf(s[3]));
    STAFF[s[3]] = id;
  });

  // Knowledge base
  var kb = new GlideRecord('kb_knowledge_base');
  if (!kb.get('title', 'Student Help')) {
    kb.initialize(); kb.title = 'Student Help';
    kb.description = 'Quick answers for common student questions (One Front Door demo).';
    kb.owner = gs.getUserID(); kb.insert(); log.push('kb');
  }
  var kbId = kb.getUniqueValue();
  var articles = [
    ['How to reset your university password', 'IT', '<p>Go to the self-service password page and choose <b>Forgotten password</b>. You will get a code by text or to your personal email. If your account is locked after 5 tries, wait 30 minutes or contact IT Support.</p>'],
    ['Connecting to campus Wi-Fi (eduroam)', 'IT', '<p>Choose <b>eduroam</b>, sign in with your full university email and password, and accept the certificate. On Android set CA certificate to "Use system certificates" and domain to the university domain.</p>'],
    ['Collecting your BRP or eVisa and registering', 'International Student Support', '<p>Check your eVisa via the UKVI account and share your status code with the university during registration. If your details are wrong, contact International Student Support before your first teaching week.</p>'],
    ['Working in the UK on a Student visa', 'International Student Support', '<p>Most degree-level Student visa holders can work up to 20 hours a week during term time and full time in official vacations. Check your exact conditions on your visa record.</p>'],
    ['Applying for the Student Support (hardship) Fund', 'Finance', '<p>If you are struggling to pay rent or essential costs, you can apply to the Student Support Fund. You will need recent bank statements. Decisions usually take 5 working days; emergency payments can be faster.</p>'],
    ['Setting up a tuition fee payment plan', 'Finance', '<p>You can split self-funded tuition fees into instalments. Contact the Finance Office if you miss a payment; we can usually agree a new date before any penalty is applied.</p>'],
    ['Extensions and extenuating circumstances', 'Academic Support', '<p>If illness, caring responsibilities or another serious problem affects an assessment, you can ask for an extension (up to 2 weeks) or submit extenuating circumstances. Apply before the deadline where you can; evidence can follow later.</p>'],
    ['Reporting a repair in university accommodation', 'Accommodation', '<p>Report repairs through the accommodation portal. Urgent problems (no heating, no hot water, security) are responded to within 24 hours.</p>'],
    ['Booking a Wellbeing appointment', 'Wellbeing', '<p>You can book a same-week appointment with a wellbeing adviser by phone, online or in person. If you are in immediate danger, call 999. Samaritans are available 24/7 on 116 123.</p>'],
    ['CV reviews and careers appointments', 'Careers', '<p>Book a 30-minute careers appointment for CV and cover letter feedback, part-time job searches or graduate scheme applications. Drop-in sessions run every weekday lunchtime.</p>']
  ];
  var KB = {};
  articles.forEach(function (a) {
    var k = new GlideRecord('kb_knowledge');
    k.addQuery('kb_knowledge_base', kbId); k.addQuery('short_description', a[0]); k.query();
    if (!k.next()) {
      k.initialize(); k.kb_knowledge_base = kbId; k.short_description = a[0];
      k.text = a[2]; k.meta = a[1]; k.workflow_state = 'published';
      k.insert(); k.workflow_state = 'published'; k.valid_to = '2100-01-01'; k.setWorkflow(false); k.update(); log.push('kb article');
    }
    KB[a[0]] = k.getUniqueValue();
  });

  // Past cases (seed_data = true), triaged by rules and routed synchronously
  var routing = new x_cdltd_frontdoor.StudentRouting();
  var past = [
    [S.priya, 'I can\'t log in to Canvas and my eVisa share code isn\'t working for registration', true],
    [S.tom, 'My exams are coming up and I\'m really anxious, I can\'t sleep and I\'m behind on revision', true],
    [S.sam, 'Can someone look at my CV before I apply for graduate schemes?', true],
    [S.aisha, 'My heating has been broken for a week and the accommodation office hasn\'t replied', true],
    [S.priya, 'How many hours can I work part time on my visa?', false],
    [S.tom, 'I missed a tuition fee instalment because my wages were late', false]
  ];
  past.forEach(function (p) {
    var c = new GlideRecord('x_cdltd_frontdoor_student_case');
    c.addQuery('student', p[0]); c.addQuery('original_description', p[1]); c.addQuery('seed_data', true); c.query();
    if (c.next()) return;
    c.initialize();
    c.student = p[0]; c.opened_by = p[0];
    c.description = p[1]; c.short_description = p[1].substring(0, 80);
    c.seed_data = true;
    var id = c.insert();
    routing.routeParent(id);
    if (p[2]) {
      var k = new GlideRecord('x_cdltd_frontdoor_student_case');
      k.addQuery('parent', id); k.query();
      while (k.next()) {
        k.comments = 'Thanks for your patience. This is now sorted; reply here if anything else comes up.';
        k.state = 3; k.update();
      }
    }
    log.push('case ' + p[1].substring(0, 30));
  });

  // Intakes for the deflection metric: 10 solved by KB, 15 became cases
  var ik = new GlideRecord('x_cdltd_frontdoor_intake');
  ik.addQuery('seed_data', true); ik.query();
  if (!ik.hasNext()) {
    var solved = [
      ['How do I reset my password?', 'How to reset your university password'],
      ['wifi not working on my laptop', 'Connecting to campus Wi-Fi (eduroam)'],
      ['how many hours can I work on a student visa', 'Working in the UK on a Student visa'],
      ['where do I share my eVisa code', 'Collecting your BRP or eVisa and registering'],
      ['can I pay my fees in instalments', 'Setting up a tuition fee payment plan'],
      ['how do I ask for an extension', 'Extensions and extenuating circumstances'],
      ['my radiator is leaking in halls', 'Reporting a repair in university accommodation'],
      ['how do I book a careers appointment', 'CV reviews and careers appointments'],
      ['eduroam keeps disconnecting', 'Connecting to campus Wi-Fi (eduroam)'],
      ['forgot my password and locked out', 'How to reset your university password']
    ];
    var who = [S.priya, S.tom, S.sam, S.aisha];
    solved.forEach(function (s, i) {
      var r = new GlideRecord('x_cdltd_frontdoor_intake'); r.initialize();
      r.student = who[i % 4]; r.text = s[0]; r.outcome = 'solved_by_kb'; r.channel = 'portal';
      r.triage_method = 'rules'; r.kb_articles_shown = KB[s[1]]; r.seed_data = true; r.insert();
    });
    var cs = new GlideRecord('x_cdltd_frontdoor_student_case');
    cs.addQuery('seed_data', true); cs.addNullQuery('parent'); cs.query();
    var n = 0;
    while (cs.next()) {
      var r2 = new GlideRecord('x_cdltd_frontdoor_intake'); r2.initialize();
      r2.student = cs.student; r2.text = cs.original_description; r2.outcome = 'case_created'; r2.channel = 'portal';
      r2.triage_method = 'rules'; r2.student_case = cs.getUniqueValue(); r2.seed_data = true; r2.insert(); n++;
    }
    var extra = ['need help with my dissertation supervisor', 'my landlord is keeping my deposit', 'I feel lonely and overwhelmed', 'my bursary has not been paid', 'laptop broke before my deadline', 'want to change course', 'council tax letter', 'lost my student card', 'internship visa question'];
    extra.forEach(function (t, i) {
      var r3 = new GlideRecord('x_cdltd_frontdoor_intake'); r3.initialize();
      r3.student = who[i % 4]; r3.text = t; r3.outcome = 'case_created'; r3.channel = 'portal';
      r3.triage_method = 'rules'; r3.seed_data = true; r3.insert(); n++;
    });
    log.push('intakes 10 solved + ' + n + ' cases');
  }
  // Phase 10: demo satisfaction ratings on closed seed requests (Aisha's closed request is left
  // unrated on purpose so the presenter can rate it live). Only fills ratings that are empty.
  var csat = { 'priya.sharma': [5, false, 'Got a clear answer about my visa hours the same day.'],
               'tom.reed': [4, false, 'Sorted, though it took a couple of days.'],
               'sam.okafor': [3, true, 'Careers asked me to explain my night shifts again.'] };
  var cr = new GlideRecord('x_cdltd_frontdoor_student_case');
  cr.addQuery('seed_data', true); cr.addNullQuery('parent'); cr.addQuery('active', false); cr.addNullQuery('csat_rating'); cr.query();
  var rated = 0;
  while (cr.next()) {
    var v = csat[cr.student.user_name + ''];
    if (!v) continue;
    cr.setValue('csat_rating', v[0]); cr.setValue('csat_repeated', v[1]); cr.setValue('csat_comment', v[2]);
    cr.setValue('csat_submitted', new GlideDateTime()); cr.setWorkflow(false); cr.update(); rated++;
  }
  if (rated) log.push('csat ' + rated);
  gs.info('OFD seed: ' + (log.join('; ') || 'nothing to do'));
  return log;
})();
