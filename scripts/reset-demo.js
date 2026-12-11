// Fix Script: "OFD Reset demo" (scope x_cdltd_frontdoor).
// Deletes cases, intakes and SLAs created during demo runs (seed_data = false). Seed data, users and config stay.
(function reset() {
  var ids = [];
  var c = new GlideRecord('x_cdltd_frontdoor_student_case');
  c.addQuery('seed_data', false); c.query();
  while (c.next()) ids.push(c.getUniqueValue());
  if (ids.length) {
    var s = new GlideRecord('task_sla'); s.addQuery('task', 'IN', ids.join(',')); s.deleteMultiple();
    var d = new GlideRecord('x_cdltd_frontdoor_student_case'); d.addQuery('sys_id', 'IN', ids.join(',')); d.query();
    while (d.next()) { d.setWorkflow(false); d.deleteRecord(); }
  }
  var i = new GlideRecord('x_cdltd_frontdoor_intake'); i.addQuery('seed_data', false); i.query();
  var n = i.getRowCount(); i.deleteMultiple();
  gs.info('OFD reset: deleted ' + ids.length + ' cases and ' + n + ' intakes');
  return ids.length + ' cases, ' + n + ' intakes';
})();
