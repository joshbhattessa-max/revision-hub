/* The apps, in their default order: [id, name, group (its file), what it does, its own page if it has one].
   Shared by the Apps pages and the admin console's Apps tab (which shows, hides and reorders them). */
window.JBR_APPS_LIST = [
    ['exam-timer', 'Exam timer', 'time', 'A paper’s real time, with 25% extra if you get it'],
    ['pomodoro', 'Pomodoro timer', 'time', '25 minutes of work, then a 5 minute break'],
    ['calculator', 'Scientific calculator', 'maths', 'Desmos’s scientific calculator'],
    ['practice', 'Graph practice', 'practice', 'Draw the graphs exams ask for, then check against the answer'],
    ['paper', 'Paper templates', 'practice', 'Graph paper, squared, lined, dotted and more, ready to print'],
    ['graph', 'Graphs', 'maths', 'Draw lines, curves, points and shading; sliders, roots, turning points and crossings'],
    ['drill', 'Units and standard form', 'maths', 'Quick-fire questions on units and standard form'],
    ['namer', 'Molecule namer', 'chem', 'Name the displayed formula, or find the one with that name'],
    ['circuits', 'Circuit symbols', 'circuits', 'Name the symbol, or find the one with that name'],
    ['translate', 'Sentence translator', 'words', 'A sentence to translate, to or from French and Spanish, marked for you'],
    ['balancer', 'Reaction balancer', 'chem', 'Fill in the numbers that balance chemical and nuclear equations'],
    ['map', 'Map skills', 'geo', 'Grid references, distance, direction and contours on a drawn map'],
    ['periodic-table', 'Periodic table', 'ref', 'Every element, tap one for more'],
    ['molecules', 'Structures', null, 'Giant ionic, covalent and metallic structures and simple molecules, in 3D with their formulas', '/apps/molecules/'],
    ['equations', 'Equations', 'eq', 'Every GCSE equation: fill in what you know and it works out the rest'],
    ['recall', 'Equation recall', 'recall', 'Type each equation from memory'],
    ['grade', 'Grade calculator', 'study', 'Marks to a grade, with the board’s boundaries'],
    ['glossary', 'Mark scheme glossary', 'glossary', 'What ORA, ECF, OWTTE, M1, A1 and B1 mean in a mark scheme'],
    ['words', 'Word counter', 'words', 'Words, characters and reading time'],
    ['conjugator', 'Verb conjugator', 'words', 'French and Spanish verbs in the main tenses, with a test'],
    ['listening', 'Listening practice', 'listening', 'A French or Spanish sentence is read out: type what it means in English'],
    ['vocab', 'Vocab tester', 'words', 'French and Spanish words, or your own list'],
    ['logic', 'Logic gates', 'cs', 'Fill in truth tables for gates and circuits, or type an expression to see it drawn'],
    ['trace', 'Trace tables', 'cs', 'Fill in the trace table for a short program'],
    ['tracer', 'Code tracer', 'cs', 'Step through a short program and watch the variables change'],
    ['todo', 'To-do list', 'todo', 'Things to do, with due dates, and in step with Google Tasks if you like'],
    ['focus', 'Focus mode', 'time', 'Background sound and a timer, nothing else']
];
/* The groups on the apps page, in order: [id, name, its apps]. An app in none of them goes in the last one.
   The admin console sets the order inside each group. */
window.JBR_APPS_GROUPS = [
    ['reference', 'Reference', ['equations', 'periodic-table', 'molecules', 'glossary']],
    ['timers', 'Timers', ['exam-timer', 'pomodoro', 'focus']],
    ['drills', 'Drills', ['recall', 'drill', 'practice', 'balancer', 'namer', 'circuits', 'map']],
    ['languages', 'Languages', ['vocab', 'conjugator', 'translate', 'listening']],
    ['cs', 'Computer science', ['logic', 'trace', 'tracer']],
    ['tools', 'Tools', ['todo', 'calculator', 'graph', 'paper', 'grade', 'words']]
];
window.JBR_APPS_GROUP = function (id) { var G = window.JBR_APPS_GROUPS; for (var i = 0; i < G.length; i++) if (G[i][2].indexOf(id) >= 0) return i; return G.length - 1; };
