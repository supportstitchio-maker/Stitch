/* Templates for live documents, spreadsheets and slides.
   Grey hints (lwhint in documents, ph on slides) show what goes where. They are not text: they go when somebody types,
   they are not counted as words, and they never print, present or export. */
(function(){
  var LW = window.LW; if (!LW || LW.TPLS) return;
  var esc = function(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  var C = function(){ return LW.tplCtx(); };

  /* ============================== documents ============================== */
  function Doc(){
    var ops = [], n = 0, d = { ops: ops };
    function end(a){ ops.push(a && Object.keys(a).length ? { insert: '\n', attributes: a } : { insert: '\n' }); }
    function runs(t){ (Array.isArray(t) ? t : [t]).forEach(function(r){ if (!r) return; if (typeof r === 'string') ops.push({ insert: r }); else ops.push({ insert: r.t, attributes: r.a }); }); }
    d.h = function(l, t){ runs(t); end({ header: l }); return d; };
    d.p = function(t, a){ runs(t || ''); end(a); return d; };
    d.hint = function(h, a){ end(Object.assign({ lwhint: h }, a || {})); return d; };
    d.gap = function(k){ for (var i = 0; i < (k || 1); i++) end(); return d; };
    d.list = function(kind, items){ items.forEach(function(x){ var a = { list: kind }; if (x.hint) a.lwhint = x.hint; if (x.uid) { a.lwasu = x.uid; a.lwasn = x.who; } runs(x.t != null ? x.t : typeof x === 'string' ? x : ''); end(a); }); return d; };
    d.table = function(rows, o){ o = o || {}; rows.forEach(function(r, i){ var id = 'row-t' + (++n) + Math.random().toString(36).slice(2, 5); r.forEach(function(c, j){ if (c) ops.push(o.head && i === 0 || o.label && j === 0 ? { insert: c, attributes: { bold: true } } : { insert: c }); ops.push({ insert: '\n', attributes: { table: id } }); }); }); return d; };
    d.page = function(){ ops.push({ insert: { lwbreak: true } }); return d; };
    return d;
  }
  var bold = function(t, size){ var a = { bold: true }; if (size) a.size = size; return { t: t, a: a }; };
  var mid = { align: 'center' };
  function cover(d, title, o){
    o = o || {}; var c = C();
    d.hint('Name of your university', mid).hint('Name of your department', mid).gap(2);
    d.p([bold(title, '22pt')], mid);
    d.hint(o.course || 'Course code and name', mid).gap(1);
    if (o.group) { d.p([bold('Group members')], mid); d.table([['Name', 'Index number']].concat(c.people.map(function(p){ return [p.name, '']; })), { head: true }); d.gap(1); }
    else { d.p('Submitted by', mid); d.p([bold(c.me.name)], mid); d.hint('Your index number', mid); d.gap(1); }
    d.p(o.to || 'Submitted to', mid).hint(o.toHint || 'Name of your lecturer', mid).gap(1);
    d.p(c.today, mid).page();
    return d;
  }
  var REFS = 'List every source you used, in the style your lecturer asked for';
  var DOCS = [
    { id: 'blank', name: 'Blank', sub: 'Empty page' },
    { id: 'group', name: 'Group assignment', sub: 'Members filled in', make: function(t){
      var c = C(), d = cover(Doc(), t, { group: true });
      d.h(1, 'Question').hint('Paste the question here exactly as you were given it');
      d.h(1, 'Introduction').hint('Say what the question is about, then say how you will answer it');
      d.h(1, 'Discussion').h(2, 'First point').hint('Give one idea, explain it, then give an example')
        .h(2, 'Second point').hint('Move to the next idea and link it to the first')
        .h(2, 'Third point').hint('Keep your strongest idea for here');
      d.h(1, 'Conclusion').hint('Answer the question in two or three sentences, with no new ideas');
      d.h(1, 'References').hint(REFS).page();
      d.h(1, 'Who is doing what').p('For your group only. Delete this page before you submit.');
      d.list('unchecked', c.people.map(function(p){ return { hint: 'Their part', uid: p.uid, who: p.name.split(' ')[0] }; }));
      d.h(2, 'Before you submit').list('unchecked', ['Every part of the question is answered', 'All names and index numbers are correct', 'Every source in the text is in the references', 'Someone who did not write it has read it']);
      return d.ops; } },
    { id: 'essay', name: 'Essay', sub: 'With a cover page', make: function(t){
      return cover(Doc(), t).h(1, 'Introduction').hint('Introduce the topic, say what you think, then name the points you will make')
        .h(1, 'First point').hint('Start with the point itself, then your evidence, then what it shows')
        .h(1, 'Second point').hint('One idea in each paragraph')
        .h(1, 'Third point').hint('Use an example your lecturer has not already given')
        .h(1, 'The other side').hint('Give the best argument against you, then answer it')
        .h(1, 'Conclusion').hint('Say what you have shown and why it matters')
        .h(1, 'References').hint(REFS).ops; } },
    { id: 'lab', name: 'Lab report', sub: 'Results table included', make: function(t){
      var c = C(), d = Doc(); d.p([bold(t, '22pt')]);
      d.table([['Name', c.me.name], ['Index number', ''], ['Course', ''], ['Lab partners', ''], ['Date of experiment', '']], { label: true });
      d.h(1, 'Aim').hint('What the experiment set out to find, in one sentence')
        .h(1, 'Theory').hint('The idea or formula behind it, and what you expected to happen')
        .h(1, 'Apparatus and materials').list('bullet', [{ hint: 'One item on each line' }])
        .h(1, 'Procedure').list('ordered', [{ hint: 'What you did first, written in the past tense' }, { hint: 'What you did next' }])
        .h(1, 'Results').hint('Say in one line what the table shows');
      d.table([['Trial', 'Reading 1', 'Reading 2', 'Average'], ['1', '', '', ''], ['2', '', '', ''], ['3', '', '', '']], { head: true });
      return d.h(2, 'Calculations').hint('Show one full calculation with its units')
        .h(1, 'Discussion').hint('Compare your results with what the theory says, and explain any difference')
        .h(2, 'Sources of error').list('bullet', [{ hint: 'What could have gone wrong, and how to reduce it' }])
        .h(1, 'Conclusion').hint('Say whether you met the aim, and give the main result')
        .h(1, 'References').hint(REFS).ops; } },
    { id: 'proposal', name: 'Research proposal', sub: 'With timeline and budget', make: function(t){
      var d = cover(Doc(), t, { course: 'Programme and level', toHint: 'Name of your supervisor' });
      d.h(1, 'Background').hint('What is known about the topic, moving from the wider picture to your area')
        .h(1, 'Problem statement').hint('What is wrong or not known, who it affects, and why it needs a study')
        .h(1, 'Objectives').h(2, 'Main objective').hint('To find out, compare or measure one main thing')
        .h(2, 'Specific objectives').list('ordered', [{ hint: 'To find out' }, { hint: 'To compare' }, { hint: 'To suggest' }])
        .h(1, 'Research questions').list('ordered', [{ hint: 'One question for each specific objective' }, {}, {}])
        .h(1, 'Why the study matters').hint('Who will use the findings, and for what')
        .h(1, 'Literature review').hint('Group the studies by idea, say what they agree on, then show what is missing')
        .h(1, 'Method').h(2, 'Study design').hint('Survey, interviews, experiment or existing data, and why it fits')
        .h(2, 'Population and sample').hint('Who you will study, how many, and how you will choose them')
        .h(2, 'Data collection').hint('The questionnaire, interview guide or source you will use')
        .h(2, 'Data analysis').hint('The test or model you will use for each objective')
        .h(2, 'Ethics').hint('How you will ask for consent and keep answers private')
        .h(1, 'Timeline').table([['Activity', 'Start', 'End'], ['Read past studies', '', ''], ['Prepare and test the questionnaire', '', ''], ['Collect data', '', ''], ['Analyse data', '', ''], ['Write and submit', '', '']], { head: true });
      return d.h(1, 'Budget').table([['Item', 'Cost (GHS)'], ['Printing', ''], ['Transport', ''], ['Data and airtime', ''], ['Total', '']], { head: true })
        .h(1, 'References').hint(REFS).ops; } },
    { id: 'project', name: 'Final-year project', sub: 'All five chapters', make: function(t){
      var c = C(), many = c.people.length > 1, d = Doc();
      d.hint('Name of your university', mid).hint('Name of your department', mid).gap(2).p([bold(t, '22pt')], mid).gap(1)
        .p('By', mid); c.people.forEach(function(p){ d.p([bold(p.name)], mid); });
      d.gap(1).p('A project submitted in partial fulfilment of the requirements for the award of', mid).hint('Your degree, like BA Economics', mid).gap(1)
        .p('Supervisor', mid).hint('Name of your supervisor', mid).gap(1).p(c.today, mid).page();
      d.h(1, 'Declaration').p(many ? 'We declare that this project is our own work. Every source we used has been acknowledged, and no part of it has been submitted for another award.' : 'I declare that this project is my own work. Every source I used has been acknowledged, and no part of it has been submitted for another award.')
        .table([['Name', 'Index number', 'Signature', 'Date']].concat(c.people.map(function(p){ return [p.name, '', '', '']; })), { head: true })
        .p([bold('Certified by the supervisor')]).table([['Name', 'Signature', 'Date'], ['', '', '']], { head: true });
      d.h(1, 'Acknowledgements').hint('Thank the people who helped you, starting with your supervisor')
        .h(1, 'Abstract').hint('Write this last. In about 250 words, give the problem, the method, the main findings and what you recommend').page()
        .h(1, 'Contents').hint('When you finish, tap Contents in the tools to fill this in').page();
      d.h(1, 'Chapter one: Introduction').h(2, '1.1 Background to the study').hint('Move from the wider picture to your own area')
        .h(2, '1.2 Statement of the problem').hint('What is wrong or not known, and who it affects')
        .h(2, '1.3 Objectives of the study').list('ordered', [{ hint: 'To find out' }, { hint: 'To compare' }, { hint: 'To suggest' }])
        .h(2, '1.4 Research questions').list('ordered', [{ hint: 'One question for each objective' }, {}, {}])
        .h(2, '1.5 Significance of the study').hint('Who will use the findings, and for what')
        .h(2, '1.6 Scope of the study').hint('The place, people and time you covered, and what you left out')
        .h(2, '1.7 Organisation of the study').hint('One sentence on what each chapter does').page();
      d.h(1, 'Chapter two: Literature review').h(2, '2.1 Key terms').hint('Say what your main terms mean in this study')
        .h(2, '2.2 Theoretical review').hint('The theory your study rests on, and why it fits')
        .h(2, '2.3 Empirical review').hint('What other studies did and found. Group them by idea, not one by one')
        .h(2, '2.4 Conceptual framework').hint('Show how your variables are linked. A simple diagram helps')
        .h(2, '2.5 The gap').hint('What the studies above did not cover, and how yours does').page();
      d.h(1, 'Chapter three: Methodology').h(2, '3.1 Research design').hint('The type of study, and why you chose it')
        .h(2, '3.2 Study area').hint('Where the study took place')
        .h(2, '3.3 Population and sample').hint('Who you studied, how many, and how you chose them')
        .h(2, '3.4 Data collection').hint('What you used to collect data, and when')
        .h(2, '3.5 Data analysis').hint('The tests or model, with the equation and what each letter means')
        .h(2, '3.6 Ethical considerations').hint('Consent, privacy and any permission you were given').page();
      d.h(1, 'Chapter four: Results and discussion').h(2, '4.1 Who took part').hint('Response rate, age, gender and other details of your sample')
        .h(2, '4.2 Results for objective one').hint('The table or graph first, then what it shows, then how it compares with past studies')
        .h(2, '4.3 Results for objective two').hint('Follow the same order')
        .h(2, '4.4 Results for objective three').hint('Follow the same order').page();
      d.h(1, 'Chapter five: Summary, conclusion and recommendations').h(2, '5.1 Summary of findings').hint('One short paragraph for each objective')
        .h(2, '5.2 Conclusion').hint('What your findings mean, taken together')
        .h(2, '5.3 Recommendations').list('ordered', [{ hint: 'Who should do what, based on a finding' }, {}])
        .h(2, '5.4 Limitations and further study').hint('What held the study back, and what to study next').page();
      return d.h(1, 'References').hint(REFS).page().h(1, 'Appendix').hint('Your questionnaire, interview guide or extra tables').ops; } },
    { id: 'seminar', name: 'Class notes', sub: 'Terms, ideas, questions', make: function(t){
      var c = C(); return Doc().p([bold(t, '22pt')]).table([['Course', ''], ['Topic', ''], ['Lecturer', ''], ['Date', c.today]], { label: true })
        .h(1, 'Main ideas').list('bullet', [{ hint: 'Write the idea in your own words' }, {}, {}])
        .h(1, 'Terms to know').table([['Term', 'What it means'], ['', ''], ['', ''], ['', '']], { head: true })
        .h(1, 'Examples from class').hint('Copy one full example, with each step')
        .h(1, 'Questions to ask').list('bullet', [{ hint: 'Anything that is still not clear' }, {}])
        .h(1, 'Summary').hint('The whole class in three sentences. Try it without looking at your notes')
        .h(1, 'Before the next class').list('unchecked', [{ hint: 'Reading, assignment or practice questions' }, {}]).ops; } },
    { id: 'meeting', name: 'Meeting notes', sub: 'Decisions and next steps', make: function(t){
      var c = C(); return Doc().p([bold(t, '22pt')]).table([['Date', c.today], ['Place or call', ''], ['Notes by', c.me.name]], { label: true })
        .h(1, 'Who came').list('unchecked', c.people.map(function(p){ return p.name; }))
        .h(1, 'What we talked about').list('bullet', [{ hint: 'One line for each topic' }, {}])
        .h(1, 'What we decided').list('ordered', [{ hint: 'Write it so someone who missed the meeting understands' }, {}])
        .h(1, 'What happens next').table([['Task', 'Who', 'Due'], ['', '', ''], ['', '', ''], ['', '', '']], { head: true })
        .h(1, 'Next meeting').hint('Day, time and place').ops; } }
  ];

  /* ============================== spreadsheets ============================== */
  var HEAD = '#dbeafe', TOT = '#eef2f7';
  var h = function(v, al){ return { v: v, s: al ? { b: 1, bg: HEAD, al: al } : { b: 1, bg: HEAD } }; }, tot = function(v, s){ return { v: v, s: Object.assign({ b: 1, bg: TOT }, s || {}) }; }, f = function(v, s){ return { v: v, s: s }; };
  var MON = { nf: 'number', dp: 2 }, PCT = { nf: 'percent', dp: 0 }, CEN = { al: 'center' };
  var RED = ['#fee2e2', '#991b1b'], GRN = ['#dcfce7', '#166534'], YEL = ['#fef9c3', '#854d0e'];
  var rule = function(range, op, v1, pal, v2){ return { range: range, op: op, v1: String(v1), v2: v2 == null ? '' : String(v2), bg: pal[0], col: pal[1] }; };
  var pick = function(range, items){ return { range: range, type: 'list', items: items, min: '', max: '' }; }, nums = function(range, a, b, whole){ return { range: range, type: whole ? 'whole' : 'number', items: [], min: String(a), max: b == null ? '' : String(b) }; };
  function people(min){ var l = C().people.map(function(p){ return p.name; }), n = Math.max(min || 30, l.length + 10); return { l: l, n: n, last: n + 1 }; }
  var SHEETS = [
    { id: 'blank', name: 'Blank', sub: 'Empty sheet' },
    { id: 'plan', name: 'Project plan', sub: 'Tasks, dates, who', make: function(){
      var P = C().people.map(function(p){ return p.name; }), T = ['Read the question together', 'Share out the work', 'Find sources', 'Collect the data', 'Write each part', 'Join the parts', 'Check the references', 'Practise the presentation', 'Submit'], rows = [[h('Task'), h('Who'), h('Start'), h('Due'), h('Status'), h('Days left', 'right'), null, h('Progress'), h('')]], N = 31;
      for (var r = 2; r <= N; r++) rows.push([T[r - 2] || '', '', '', '', T[r - 2] ? 'Not started' : '', '=IF(D' + r + '="","",IF(E' + r + '="Done","",D' + r + '-TODAY()))']);
      rows[1].push(null, 'Tasks', '=COUNTA(A2:A' + N + ')'); rows[2].push(null, 'Done', '=COUNTIF(E2:E' + N + ',"Done")'); rows[3].push(null, 'Doing', '=COUNTIF(E2:E' + N + ',"Doing")'); rows[4].push(null, 'Finished', f('=IF(I2=0,0,I3/I2)', PCT));
      return [{ name: 'Plan', rows: rows, w: [210, 130, 92, 92, 104, 82, 28, 90, 70], fr: 1, fc: 0, valid: [pick('E2:E' + N, ['Not started', 'Doing', 'Done'])].concat(P.length > 1 ? [pick('B2:B' + N, P.concat(['Everyone']))] : []),
        rules: [rule('E2:E' + N, 'eq', 'Done', GRN), rule('E2:E' + N, 'eq', 'Doing', YEL), rule('F2:F' + N, 'between', 0, YEL, 2), rule('F2:F' + N, 'lt', 0, RED)] }]; } },
    { id: 'survey', name: 'Survey data', sub: 'With a ready summary', make: function(){
      var N = 201, rows = [[h('No.'), h('Date'), h('Age', 'right'), h('Gender'), h('Programme'), h('Level'), h('Spending a month (GHS)', 'right'), h('Q1', 'right'), h('Q2', 'right'), h('Q3', 'right')]], R = function(c){ return 'Responses!' + c + '2:' + c + N; };
      for (var i = 1; i <= 30; i++) rows.push([String(i)]);
      var g = ['Male', 'Female', 'Prefer not to say'], S = [[h('Overall'), h('')], ['Responses', '=COUNTA(' + R('D') + ')'], ['Average age', f('=IFERROR(AVERAGE(' + R('C') + '),"")', { dp: 1 })], ['Average spending (GHS)', f('=IFERROR(AVERAGE(' + R('G') + '),"")', MON)], [],
        [h('By gender'), h('People', 'right'), h('Share', 'right'), h('Average spending', 'right')]];
      g.forEach(function(x, k){ var r = 7 + k; S.push([x, '=COUNTIF(' + R('D') + ',A' + r + ')', f('=IF($B$2=0,"",B' + r + '/$B$2)', PCT), f('=IFERROR(AVERAGEIF(' + R('D') + ',A' + r + ',' + R('G') + '),"")', MON)]); });
      S.push([], [h('Ratings'), h('1', 'right'), h('2', 'right'), h('3', 'right'), h('4', 'right'), h('5', 'right'), h('Average', 'right')]);
      ['H', 'I', 'J'].forEach(function(c, k){ var row = ['Q' + (k + 1)]; for (var v = 1; v <= 5; v++) row.push('=COUNTIF(' + R(c) + ',' + v + ')'); row.push(f('=IFERROR(AVERAGE(' + R(c) + '),"")', { dp: 2 })); S.push(row); });
      var Q = [[h('Column'), h('What you asked'), h('Answers allowed')], ['Age', 'How old are you?', 'A whole number'], ['Gender', 'What is your gender?', 'Pick from the list'], ['Programme', 'What are you studying?', 'Any text'], ['Level', 'What level are you in?', '100 to 400, or Postgraduate'], ['Spending', 'How much do you spend in a month, in cedis?', 'A number'], ['Q1', 'Type your first statement here', '1 strongly disagree, 5 strongly agree'], ['Q2', 'Type your second statement here', '1 strongly disagree, 5 strongly agree'], ['Q3', 'Type your third statement here', '1 strongly disagree, 5 strongly agree']];
      return [{ name: 'Responses', rows: rows, w: [48, 92, 60, 124, 150, 104, 172, 52, 52, 52], fr: 1, fc: 1, valid: [pick('D2:D' + N, g), pick('F2:F' + N, ['100', '200', '300', '400', 'Postgraduate']), nums('C2:C' + N, 10, 100, true), nums('G2:G' + N, 0), nums('H2:J' + N, 1, 5, true)] },
        { name: 'Summary', rows: S, w: [180, 84, 84, 140, 60, 60, 84] }, { name: 'Questions', rows: Q, w: [110, 320, 260], fr: 1 }]; } },
    { id: 'marks', name: 'Group marks', sub: 'Totals, grades, position', make: function(){
      var P = people(), L = P.last, rows = [[h('Name'), h('Index number'), h('Quiz (10)', 'right'), h('Assignment (10)', 'right'), h('Mid-sem (20)', 'right'), h('Exam (60)', 'right'), h('Total', 'right'), h('Grade', 'center'), h('Position', 'right'), null, h('From', 'right'), h('Grade', 'center')]], G = [['0', 'F'], ['40', 'D'], ['50', 'C'], ['60', 'B'], ['70', 'A']];
      for (var r = 2; r <= L; r++) rows.push([P.l[r - 2] || '', '', '', '', '', '', f('=IF(COUNT(C' + r + ':F' + r + ')=0,"",SUM(C' + r + ':F' + r + '))', { b: 1 }), f('=IF(G' + r + '="","",VLOOKUP(G' + r + ',$K$2:$L$6,2,TRUE))', CEN), '=IF(G' + r + '="","",RANK(G' + r + ',$G$2:$G$' + L + '))']);
      G.forEach(function(x, i){ rows[i + 1].push(null, x[0], f(x[1], CEN)); });
      [[h('Class'), h('')], ['Average', f('=IFERROR(AVERAGE(G2:G' + L + '),"")', { dp: 1 })], ['Highest', '=IF(COUNT(G2:G' + L + ')=0,"",MAX(G2:G' + L + '))'], ['Lowest', '=IF(COUNT(G2:G' + L + ')=0,"",MIN(G2:G' + L + '))'], ['Passed', '=COUNTIF(G2:G' + L + ',">=40")']].forEach(function(x, i){ rows[i + 7].push(null, x[0], x[1]); });
      return [{ name: 'Marks', rows: rows, w: [180, 112, 82, 122, 108, 88, 66, 66, 74, 28, 76, 66], fr: 1, fc: 1, valid: [nums('C2:D' + L, 0, 10), nums('E2:E' + L, 0, 20), nums('F2:F' + L, 0, 60)], rules: [rule('H2:H' + L, 'eq', 'F', RED), rule('H2:H' + L, 'eq', 'A', GRN)] }]; } },
    { id: 'attend', name: 'Attendance', sub: 'P, A or E each week', make: function(){
      var P = people(), L = P.last, head = [h('Name'), h('Index number')], rows = [head], c = 'CDEFGHIJKLMN'; for (var w = 1; w <= 12; w++) head.push(h('Wk ' + w, 'center')); head.push(h('Present', 'right'), h('Absent', 'right'), h('Rate', 'right'), null, h('Key'), h(''));
      for (var r = 2; r <= L; r++) { var g = 'C' + r + ':N' + r, row = [P.l[r - 2] || '', '']; for (w = 0; w < 12; w++) row.push(f('', CEN)); row.push('=IF(COUNTA(' + g + ')=0,"",COUNTIF(' + g + ',"P"))', '=IF(COUNTA(' + g + ')=0,"",COUNTIF(' + g + ',"A"))', f('=IF(COUNTA(' + g + ')=0,"",COUNTIF(' + g + ',"P")/COUNTA(' + g + '))', PCT)); rows.push(row); }
      [['P', 'Present'], ['A', 'Absent'], ['E', 'Excused']].forEach(function(x, i){ rows[i + 1].push(null, x[0], x[1]); });
      return [{ name: 'Attendance', rows: rows, w: [180, 112].concat(c.split('').map(function(){ return 50; }), [70, 66, 58, 28, 44, 80]), fr: 1, fc: 1, valid: [pick('C2:N' + L, ['P', 'A', 'E'])], rules: [rule('C2:N' + L, 'eq', 'A', RED), rule('C2:N' + L, 'eq', 'E', YEL), rule('C2:N' + L, 'eq', 'P', GRN)] }]; } },
    { id: 'budget', name: 'Budget', sub: 'What is left each month', make: function(){
      var I = ['Allowance', 'Part-time work', 'Other money in'], S = ['Hostel or rent', 'Food', 'Transport', 'Data and airtime', 'Books and printing', 'Clothes and toiletries', 'Savings', 'Other'], rows = [[h('Item'), h('Planned (GHS)', 'right'), h('Actual (GHS)', 'right'), h('Difference', 'right')], [tot('Money in'), tot(''), tot(''), tot('')]];
      I.forEach(function(x){ var r = rows.length + 1; rows.push([x, f('', MON), f('', MON), f('=C' + r + '-B' + r, MON)]); });
      rows.push([tot('Total in'), tot('=SUM(B3:B5)', MON), tot('=SUM(C3:C5)', MON), tot('=C6-B6', MON)], [], [tot('Money out'), tot(''), tot(''), tot('')]);
      S.forEach(function(x){ var r = rows.length + 1; rows.push([x, f('', MON), f('', MON), f('=B' + r + '-C' + r, MON)]); });
      var a = 9, b = 8 + S.length, t = b + 1; rows.push([tot('Total out'), tot('=SUM(B' + a + ':B' + b + ')', MON), tot('=SUM(C' + a + ':C' + b + ')', MON), tot('=B' + t + '-C' + t, MON)], [], [h('Left over'), { v: '=B6-B' + t, s: Object.assign({ b: 1, bg: HEAD }, MON) }, { v: '=C6-C' + t, s: Object.assign({ b: 1, bg: HEAD }, MON) }, h('')]);
      return [{ name: 'Budget', rows: rows, w: [190, 118, 118, 108], fr: 1, valid: [nums('B3:C5', 0), nums('B' + a + ':C' + b, 0)], rules: [rule('D3:D' + t, 'lt', 0, RED), rule('B' + (t + 2) + ':C' + (t + 2), 'lt', 0, RED)] }]; } },
    { id: 'dues', name: 'Group money', sub: 'Who has paid, who is left', make: function(){
      var P = people(), L = P.last, rows = [[h('Name'), h('To pay (GHS)', 'right'), h('Paid (GHS)', 'right'), h('Date paid'), h('Left (GHS)', 'right'), h('Status'), null, h('Total'), h('')]];
      for (var r = 2; r <= L; r++) rows.push([P.l[r - 2] || '', f('', MON), f('', MON), '', f('=IF(B' + r + '="","",B' + r + '-C' + r + ')', MON), '=IF(B' + r + '="","",IF(C' + r + '>=B' + r + ',"Paid",IF(C' + r + '>0,"Part paid","Not paid")))']);
      [['To collect', '=SUM(B2:B' + L + ')'], ['Collected', '=SUM(C2:C' + L + ')'], ['Left', '=I2-I3']].forEach(function(x, i){ rows[i + 1].push(null, x[0], f(x[1], MON)); });
      return [{ name: 'Money', rows: rows, w: [180, 106, 98, 92, 92, 92, 28, 88, 96], fr: 1, fc: 1, valid: [nums('B2:C' + L, 0)], rules: [rule('F2:F' + L, 'eq', 'Paid', GRN), rule('F2:F' + L, 'eq', 'Part paid', YEL), rule('F2:F' + L, 'eq', 'Not paid', RED)] }]; } },
    { id: 'review', name: 'Literature table', sub: 'Every study side by side', make: function(){
      var rows = [['Author', 'Year', 'Title', 'Country', 'Aim', 'Data and method', 'What they found', 'What is missing', 'Where I will use it'].map(function(x){ return h(x); })];
      return [{ name: 'Studies', rows: rows, w: [150, 56, 220, 90, 190, 190, 220, 190, 160], fr: 1, fc: 1, valid: [nums('B2:B200', 1800, 2100, true)] }]; } }
  ];

  /* ============================== slides (960 x 540) ============================== */
  var INK = '#111827', CARD = '#eef6ff';
  var tx = function(x, y, w, hh, o){ o = o || {}; var s = { fs: o.fs || 22 }; if (o.b) s.b = 1; if (o.al) s.al = o.al; if (o.col) s.col = o.col; if (o.va) s.va = o.va; return { type: 'text', role: o.role || 'body', x: x, y: y, w: w, h: hh, html: o.t ? esc(o.t) : '', ph: o.ph || '', style: s, big: o.big }; };
  var sh = function(kind, x, y, w, hh, o){ o = o || {}; var s = {}; if (o.fill) s.fill = o.fill; if (o.fs) s.fs = o.fs; return { type: 'shape', shape: kind, x: x, y: y, w: w, h: hh, style: s, html: o.t || '' }; };
  var ttl = function(t){ return tx(60, 46, 840, 52, { role: 'title', t: t, fs: 34, b: 1 }); };
  var pic = function(x, y, w, hh){ return { type: 'image', x: x, y: y, w: w, h: hh, src: '', style: { radius: 14 } }; };
  var first = function(t, who, line){ return { layout: 'title', notes: 'Say your names and the title. Then say in one sentence why the topic matters.', els: [sh('soft', 80, 142, 64, 8, {}), tx(80, 172, 800, 130, { role: 'title', big: true, t: t, fs: 50, b: 1 }), tx(80, 322, 800, 76, { role: 'sub', t: who, ph: 'Your names', fs: 22 }), tx(80, 430, 800, 34, { role: 'sub', ph: line || 'Course, lecturer and date', fs: 17 })] }; };
  var last = function(t, ph){ return { layout: 'section', notes: 'Thank them, then wait. If you do not know an answer, say you will check it.', els: [sh('soft', 80, 196, 64, 8, {}), tx(80, 226, 800, 74, { role: 'title', big: true, t: t, fs: 50, b: 1 }), tx(80, 312, 800, 40, { role: 'sub', ph: ph || 'Your names or email', fs: 20 })] }; };
  var words = function(t, ph, notes, right){ return { layout: 'content', notes: notes, els: [ttl(t), tx(60, 134, right ? 420 : 820, 340, { ph: ph, fs: 24 })].concat(right || []) }; };
  var numbered = function(t, items, notes){ var L = [ttl(t)], n = items.length, g = Math.min(84, 372 / n); items.forEach(function(x, i){ var y = 134 + i * g; L.push(sh('circle', 60, y, 42, 42, { t: String(i + 1), fs: 19 })); L.push(x.ph ? tx(122, y + 5, 770, 40, { ph: x.ph, fs: 22 }) : tx(122, y + 5, 770, 40, { t: x, fs: 22 })); }); return { layout: 'content', notes: notes, els: L }; };
  var cards = function(t, items, notes){ var L = [ttl(t)], n = items.length, w = (840 - (n - 1) * 20) / n; items.forEach(function(x, i){ var X = 60 + i * (w + 20); L.push(sh('soft', X, 138, w, 330, { fill: CARD })); L.push(tx(X + 20, 158, w - 40, 34, { t: x[0], fs: 21, b: 1, col: INK })); L.push(tx(X + 20, 202, w - 40, 246, { ph: x[1], fs: 18, col: INK })); }); return { layout: 'content', notes: notes, els: L }; };
  var grid = function(t, rows, notes){ return { layout: 'content', notes: notes, els: [ttl(t), { type: 'table', x: 60, y: 136, w: 840, h: Math.min(350, 46 * rows.length), rows: rows, style: { fs: rows.length > 7 ? 15 : 18 } }] }; };
  var SLIDES = [
    { id: 'blank', name: 'Blank', sub: 'Title slide only' },
    { id: 'group', name: 'Group project', look: 3, sub: 'Members filled in', make: function(t){ var P = C().people; return [
      first(t, P.map(function(p){ return p.name; }).join(', ')),
      words('The question', 'Write the question in your own words', 'Read the question slowly. Do not explain it yet.'),
      numbered('How we did it', [{ ph: 'What you read or asked first' }, { ph: 'How you collected your information' }, { ph: 'How you worked it out' }, { ph: 'How you checked it' }], 'About one minute. Say why you chose this way.'),
      words('What we found', 'Your main finding, in one or two sentences', 'Say the finding first, then point at the picture or chart.', [pic(510, 134, 390, 334)]),
      cards('What it means', [['For the course', 'The idea from class that this shows'], ['For people', 'Who it affects, and how'], ['For us', 'What surprised you']], 'One speaker for each box works well.'),
      grid('Who did what', [['Name', 'Part']].concat(P.slice(0, 9).map(function(p){ return [p.name, '']; })), 'Let each person say their own line.'),
      last('Questions?', 'Thank you for listening')]; } },
    { id: 'seminar', name: 'Seminar', look: 1, sub: 'One topic, explained well', make: function(t){ return [
      first(t, C().me.name),
      numbered('What I will cover', ['Where the topic comes from', 'The main idea', 'The evidence', 'The other side'], 'Read these out in under twenty seconds.'),
      words('Where it comes from', 'What was happening before, and what changed', 'About one minute.', [pic(510, 134, 390, 334)]),
      words('The main idea', 'Say it in one sentence a friend outside your course would understand', 'Pause after the sentence. Then explain it.'),
      words('The evidence', 'What the chart or picture shows', 'Say what to look at first.', [pic(510, 134, 390, 334)]),
      cards('Two sides', [['For', 'The best reasons to agree'], ['Against', 'The best reasons to disagree']], 'Give both sides the same time.'),
      words('What to remember', 'The one thing they should leave with', 'Say it twice.'),
      words('References', 'Your sources, in the style your lecturer asked for', 'Do not read this slide out.'),
      last('Questions?')]; } },
    { id: 'defense', name: 'Research defence', look: 5, sub: 'Proposal or final project', make: function(t){ var P = C().people; return [
      first(t, P.map(function(p){ return p.name; }).join(', '), 'Programme, supervisor and date'),
      words('Background', 'What is known, and where your study fits', 'About one minute. Do not read the slide.'),
      words('The problem', 'What is wrong or not known, and who it affects', 'This is the slide they remember. Slow down.'),
      numbered('Objectives', [{ ph: 'To find out' }, { ph: 'To compare' }, { ph: 'To suggest' }], 'Give the main objective in words, then point at these.'),
      grid('What others found', [['Study', 'What they found', 'What is missing'], ['', '', ''], ['', '', ''], ['', '', '']], 'Three studies are enough. End on the gap.'),
      cards('Method', [['Who', 'Population, sample size and how you chose them'], ['How', 'How you collected the data'], ['Analysis', 'The test or model for each objective']], 'Be ready to say why you did not choose another way.'),
      words('Result one', 'What the table or graph shows', 'Say the result, then what it means.', [pic(510, 134, 390, 334)]),
      words('Result two', 'What the table or graph shows', 'Say if it agrees with past studies.', [pic(510, 134, 390, 334)]),
      words('Conclusion', 'The answer to your main objective', 'Link this back to the problem slide.'),
      cards('Recommendations', [['Policy', 'Who should do what'], ['Practice', 'What can change now'], ['Further study', 'What to study next']], 'Each one must come from a result.'),
      last('Thank you', 'Ready for your questions')]; } },
    { id: 'pitch', name: 'Business pitch', look: 4, sub: 'Problem, plan, money', make: function(t){ var P = C().people; return [
      first(t, '', 'What you do, in one sentence'),
      words('The problem', 'Who has it, how often, and what it costs them', 'Start with one real person.', [pic(510, 134, 390, 334)]),
      words('What we made', 'How it solves the problem', 'Show it working if you can.', [pic(510, 134, 390, 334)]),
      cards('Who will buy it', [['Customers', 'The first group you will sell to'], ['How many', 'How many there are, and where the number comes from'], ['Others', 'What they use now, and why yours is better']], 'Use a number you can defend.'),
      grid('How it makes money', [['', 'GHS'], ['Price for one', ''], ['Cost of making one', ''], ['Left on each one', ''], ['Sales needed to cover costs', '']], 'Say each number out loud.'),
      cards('Where we are', [['Done', 'What you have already built or sold'], ['Next', 'What you will do in three months'], ['Need', 'What you are asking for, and what it pays for']], 'Say exactly what you want from them.'),
      grid('The team', [['Name', 'What they do']].concat(P.slice(0, 8).map(function(p){ return [p.name, '']; })), 'One line for each person.'),
      last('Thank you', 'Phone, email or link')]; } },
    { id: 'review', name: 'Article review', look: 4, sub: 'For a paper or book', make: function(t){ return [
      first(t, C().me.name),
      grid('The article', [['Detail', ''], ['Author', ''], ['Year', ''], ['Where it was published', ''], ['What it asks', '']], 'Keep this under thirty seconds.'),
      words('What the author says', 'The main argument, in your own words', 'Do not quote more than one line.'),
      cards('How they show it', [['Data', 'Where it came from'], ['Method', 'What they did with it'], ['Finding', 'What came out']], 'About one minute.'),
      cards('What I think', [['Strong', 'What they did well'], ['Weak', 'What is missing or hard to believe']], 'Give a reason for each point.'),
      words('How it links to our course', 'The topic it helps with, and how', 'Name the week or the lecture.'),
      last('Questions?')]; } }
  ];

  /* ============================== small pictures for the picker ============================== */
  // The first page of a document, drawn from the same content the file will have
  function docMini(ops){
    var out = '', line = '', rows = [], cur = null, n = 0;
    var flush = function(){ if (rows.length) out += '<table>' + rows.map(function(r){ return '<tr>' + r.map(function(c){ return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>'; rows = []; cur = null; };
    for (var i = 0; i < ops.length && n < 26; i++) {
      var o = ops[i], a = o.attributes || {};
      if (typeof o.insert !== 'string') { flush(); break; }
      if (o.insert !== '\n') { line += (a.bold ? '<b' + (a.size ? ' style="font-size:' + a.size + '"' : '') + '>' : '') + esc(o.insert) + (a.bold ? '</b>' : ''); continue; }
      if (a.table) { if (cur !== a.table) { rows.push([]); cur = a.table; } rows[rows.length - 1].push(line || '&nbsp;'); line = ''; continue; }
      flush(); n++; var tag = a.header ? 'h' + a.header : 'p', body = line || (a.lwhint ? '<i>' + esc(a.lwhint) + '</i>' : '&nbsp;');
      out += '<' + tag + (a.align ? ' style="text-align:center"' : '') + '>' + (a.list ? '<span>' + (a.list === 'bullet' ? '•' : a.list === 'ordered' ? '1.' : '☐') + '</span>' : '') + body + '</' + tag + '>'; line = '';
    }
    flush(); return '<div class="lw-mini lw-mini-d">' + out + '</div>';
  }
  function sheetMini(s){
    var R = s.rows.slice(0, 9), k = Math.min(5, Math.max.apply(null, s.rows.map(function(r){ return r.length; }))), h2 = '';
    for (var r = 0; r < 9; r++) { h2 += '<tr>'; for (var c = 0; c < k; c++) { var x = (R[r] || [])[c], v = x && typeof x === 'object' ? x.v : x, st = x && x.s || {}; if (typeof v === 'string' && v[0] === '=') v = ''; h2 += '<td style="' + (st.b ? 'font-weight:600;' : '') + (st.bg ? 'background:' + st.bg + ';color:#111;' : '') + (st.al ? 'text-align:' + st.al : '') + '">' + esc(v || '') + '</td>'; } h2 += '</tr>'; }
    return '<div class="lw-mini lw-mini-s"><table><colgroup>' + s.w.slice(0, k).map(function(w){ return '<col style="width:' + w + 'px">'; }).join('') + '</colgroup>' + h2 + '</table></div>';
  }
  LW.TPLS = { doc: DOCS, sheet: SHEETS, slides: SLIDES };
  LW.tplMini = function(kind, t){ try { if (kind === 'doc') return docMini(t.make(t.name)); if (kind === 'sheet') return sheetMini(t.make()[0]); } catch (e) { console.warn('mini', e); } return ''; };
})();
