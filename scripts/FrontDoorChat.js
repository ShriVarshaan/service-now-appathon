// Script Include: FrontDoorChat (scope x_cdltd_frontdoor)
// Back end for the Virtual Agent topic "One Front Door". The topic's script nodes call
// preview(text) and then submit(intake) or solved(intake). The case is created exactly
// as the /frontdoor portal creates it, so routing, SLAs and notifications behave the same.
// Runs as the chatting student. Students can't read the Anthropic credential, so
// StudentTriage falls back to keyword rules here (the portal uses Claude through the
// system Script Action).
var FrontDoorChat = Class.create();
FrontDoorChat.prototype = {
    initialize: function() {
        this.T = new x_cdltd_frontdoor.StudentTriage();
        this.me = gs.getUserID();
    },

    preview: function(text) {
        text = (text || '').toString().trim().substring(0, 4000);
        var out = { ok: false, intake: '', crisis: false, teams: '', count: 0, summary: '', case_number: '', link: '', contacts: '' };
        if (text.length < 3) return out;
        var ik = new GlideRecord('x_cdltd_frontdoor_intake');
        ik.initialize();
        ik.setValue('student', this.me);
        ik.setValue('text', text);
        ik.setValue('channel', 'virtual_agent');
        ik.setValue('outcome', 'abandoned');
        var id = ik.insert();
        var r = this.T.triage(text, this.me, id);
        ik.get(id);
        ik.setValue('triage_json', this.T.toJSON(r));
        ik.setValue('triage_method', r.method);
        ik.setValue('llm_latency_ms', r.llm_latency_ms || 0);
        ik.update();
        var names = r.department_names || [];
        out.ok = true;
        out.intake = id;
        out.crisis = !!r.crisis;
        out.teams = names.join(', ');
        out.count = names.length;
        out.summary = r.summary || '';
        if (r.crisis) {
            var c = this.submit(id, '');
            out.case_number = c.number;
            out.link = c.link;
            out.contacts = this.contactsText();
        }
        return out;
    },

    submit: function(ikId, tried) {
        var ik = new GlideRecord('x_cdltd_frontdoor_intake');
        if (!ik.get(ikId) || ik.getValue('student') != this.me) return { number: '', link: '' };
        if (ik.getValue('student_case')) {
            var ex = new GlideRecord('x_cdltd_frontdoor_student_case');
            if (ex.get(ik.getValue('student_case'))) return { number: ex.getValue('number'), link: this.link(ex.getUniqueValue()) };
        }
        var r = null;
        try { r = JSON.parse(ik.getValue('triage_json')); } catch (e) { r = null; }
        var text = ik.getValue('text');
        if (!r) r = this.T.triage(text, this.me, ikId);
        var c = new GlideRecord('x_cdltd_frontdoor_student_case');
        c.initialize();
        c.setValue('student', this.me);
        c.setValue('opened_by', this.me);
        c.setValue('description', text);
        c.setValue('original_description', text);
        c.setValue('short_description', text.length > 100 ? text.substring(0, 97) + '...' : text);
        c.setValue('intake', ikId);
        if (tried) c.setValue('what_ive_tried', tried.toString().substring(0, 2000));
        this.T.applyToCase(c, r);
        var id = c.insert();
        ik.setValue('outcome', 'case_created');
        ik.setValue('student_case', id);
        ik.update();
        c.get(id);
        return { number: c.getValue('number'), link: this.link(id) };
    },

    solved: function(ikId) {
        var ik = new GlideRecord('x_cdltd_frontdoor_intake');
        if (ik.get(ikId) && ik.getValue('student') == this.me && ik.getValue('outcome') == 'abandoned') {
            ik.setValue('outcome', 'solved_by_kb');
            ik.update();
        }
    },

    link: function(caseId) {
        return gs.getProperty('glide.servlet.uri') + 'frontdoor?id=fd_request&sys_id=' + caseId;
    },

    contactsText: function() {
        var h = gs.getProperty('x_cdltd_frontdoor.crisis.contacts_html', '');
        return h.replace(/<\/(li|p|div|h\d)>/gi, '\n').replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, '')
            .replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    },

    type: 'FrontDoorChat'
};
