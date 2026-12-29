/* Equations app: every GCSE equation for maths, physics, chemistry and biology in one place. Each one takes the values
   you know; leave one empty and it is worked out, with the equation rearranged for it step by step (apps.js).
   The equations are written in a small text form ('v = s / t'), read by a little algebra engine below, which draws
   them in LaTeX (KaTeX, vendor/katex) and moves terms from side to side to get the empty one on its own. */
(function (T) {
  'use strict';
  var esc = T.esc, $ = T.$, $$ = T.$$;

  // ================================================================== algebra
  // a tree: {o:'n', v} number, {o:'v', n} letter, {o:'+'|'-'|'*'|'/'|'^', a, b}, {o:'neg', a}, {o:'f', n, a}, {o:'hl', a} (just moved)
  function N(v) { return { o: 'n', v: v }; }
  function parse(src) {
    var t = src.match(/\d+\.?\d*(?:e[+-]?\d+)?|[A-Za-z][A-Za-z0-9_]*|\S/g) || [], p = 0;
    function peek() { return t[p]; }
    function expr() { var a = term(); while (peek() === '+' || peek() === '-') { var op = t[p++]; a = { o: op, a: a, b: term() }; } return a; }
    function term() { var a = unary(); while (peek() === '*' || peek() === '/') { var op = t[p++]; a = { o: op, a: a, b: unary() }; } return a; }
    function unary() { if (peek() === '-') { p++; return { o: 'neg', a: unary() }; } return power(); }
    function power() { var a = atom(); if (peek() === '^') { p++; return { o: '^', a: a, b: unary() }; } return a; }
    function atom() {
      var x = t[p++];
      if (x === '(') { var a = expr(); p++; return a; }
      if (/^\d/.test(x)) return N(parseFloat(x));
      if (peek() === '(') { p++; var g = expr(); p++; return { o: 'f', n: x, a: g }; }
      return { o: 'v', n: x };
    }
    var e = expr(); if (p < t.length) throw new Error('Equation not read: ' + src);
    return e;
  }
  function count(t, x) { return !t ? 0 : t.o === 'v' ? (t.n === x ? 1 : 0) : count(t.a, x) + count(t.b, x); }
  function un(t) { return t.o === 'hl' ? t.a : t; }
  function strip(t) { if (!t || t.o === 'n' || t.o === 'v') return t; if (t.o === 'hl') return strip(t.a); var c = {}; for (var k in t) c[k] = t[k]; if (t.a) c.a = strip(t.a); if (t.b) c.b = strip(t.b); return c; }
  function HL(t) { return { o: 'hl', a: t }; }
  function isN(t, v) { t = un(t); return t.o === 'n' && (v === undefined || t.v === v); }
  function numFrac(t) { t = un(t); return t.o === '/' && isN(t.a) && isN(t.b); }
  // building, with a few tidy-ups so the rearranged equation reads the way it would be written by hand
  function add(a, b) { return { o: '+', a: a, b: b }; }
  function sub(a, b) { return { o: '-', a: a, b: b }; }
  function mul(a, b) {
    if (isN(a, 1)) return b; if (isN(b, 1)) return a;
    if (isN(b) && !isN(a)) return mul(b, a);                                  // numbers first: 2 E_k
    if (un(b).o === '/' && !numFrac(b)) return { o: '/', a: mul(a, un(b).a), b: un(b).b };
    if (un(a).o === '/' && !numFrac(a)) return { o: '/', a: mul(un(a).a, b), b: un(a).b };
    return { o: '*', a: a, b: b };
  }
  function div(a, b) {
    var ub = un(b);
    if (isN(b, 1)) return a;
    if (numFrac(ub)) return div(mul(HL(N(ub.b.v)), a), HL(N(ub.a.v)));        // ÷ ½ is × 2
    if (ub.o === '*' && numFrac(ub.a)) return div(mul(HL(N(ub.a.b.v)), a), mul(HL(N(ub.a.a.v)), ub.b));
    if (un(a).o === '/') return { o: '/', a: un(a).a, b: mul(un(a).b, b) };
    return { o: '/', a: a, b: b };
  }
  function pow(a, b) { return { o: '^', a: a, b: b }; }
  function F(n, a) { return { o: 'f', n: n, a: a }; }
  var INV = { sin: 'asin', cos: 'acos', tan: 'atan' }, NAMES = { sin: 'sine', cos: 'cosine', tan: 'tangent' };

  // the steps that get x on its own: [{L, R, say}], or null when x is in it more than once
  // pm: x is a coordinate, so a square root can be either sign
  function isolate(L, R, x, pm) {
    if (count(L, x) + count(R, x) !== 1) return null;
    var s = [L, R], S = count(L, x) ? 0 : 1, steps = [];
    for (var guard = 0; guard < 30; guard++) {
      s = [strip(s[0]), strip(s[1])];
      var t = s[S], O = s[1 - S], say = '', inA = t.a && count(t.a, x) > 0, flip = false;
      if (t.o === 'v') break;
      if (t.o === '+') { s[S] = inA ? t.a : t.b; s[1 - S] = sub(O, HL(inA ? t.b : t.a)); say = 'Take ' + m(inA ? t.b : t.a) + ' away from both sides'; }
      else if (t.o === '-') {
        if (inA) { s[S] = t.a; s[1 - S] = add(O, HL(t.b)); }
        else { s[S] = t.a; s[1 - S] = add(O, HL(t.b)); flip = true; }
        say = 'Add ' + m(t.b) + ' to both sides';
      }
      else if (t.o === '*') { s[S] = inA ? t.a : t.b; s[1 - S] = div(O, HL(inA ? t.b : t.a)); say = 'Divide both sides by ' + m(inA ? t.b : t.a); }
      else if (t.o === '/') {
        if (inA) { s[S] = t.a; s[1 - S] = mul(O, HL(t.b)); }
        else { s[S] = t.a; s[1 - S] = mul(O, HL(t.b)); flip = true; }
        say = 'Multiply both sides by ' + m(t.b);
      }
      else if (t.o === '^') {
        s[S] = inA ? t.a : t.b;
        if (inA && isN(t.b, 2)) { var root = pow(O, { o: '/', a: N(1), b: N(2) }); s[1 - S] = HL(pm ? { o: 'pm', a: root } : root); say = 'Take the square root of both sides'; }
        else if (inA) { s[1 - S] = HL(pow(O, { o: '/', a: N(1), b: t.b })); say = 'Take the ' + m(t.b) + ' root of both sides'; }
        else { s[1 - S] = HL({ o: '/', a: F('log', O), b: F('log', t.a) }); say = 'Take logs of both sides'; }
      }
      else if (t.o === 'neg') { s[S] = t.a; s[1 - S] = HL({ o: 'neg', a: O }); say = 'Multiply both sides by −1'; }
      else if (t.o === 'f' && INV[t.n]) { s[S] = t.a; s[1 - S] = HL(F(INV[t.n], O)); say = 'Use inverse ' + NAMES[t.n] + ' (' + t.n + '⁻¹) on both sides'; }
      else if (t.o === 'f' && t.n === 'sqrt') { s[S] = t.a; s[1 - S] = HL(pow(O, N(2))); say = 'Square both sides'; }
      else return null;
      if (flip) S = 1 - S;
      steps.push({ L: s[0], R: s[1], say: say });
    }
    if (S === 1) steps.push({ L: strip(s[1]), R: strip(s[0]), say: 'Swap the sides' });
    return steps;
  }
  function value(t, v, deg) {
    var k = deg ? Math.PI / 180 : 1;
    switch (t.o) {
      case 'n': return t.v;
      case 'v': return t.n === 'pi' ? Math.PI : v[t.n];
      case 'hl': return value(t.a, v, deg);
      case 'pm': return (v._pm || 1) * value(t.a, v, deg);
      case '+': return value(t.a, v, deg) + value(t.b, v, deg);
      case '-': return value(t.a, v, deg) - value(t.b, v, deg);
      case '*': return value(t.a, v, deg) * value(t.b, v, deg);
      case '/': return value(t.a, v, deg) / value(t.b, v, deg);
      case '^': return Math.pow(value(t.a, v, deg), value(t.b, v, deg));
      case 'neg': return -value(t.a, v, deg);
      case 'f':
        var a = value(t.a, v, deg);
        return { sin: Math.sin(a * k), cos: Math.cos(a * k), tan: Math.tan(a * k), asin: Math.asin(a) / k, acos: Math.acos(a) / k, atan: Math.atan(a) / k,
          sqrt: Math.sqrt(a), log: Math.log10(a), ln: Math.log(a) }[t.n];
    }
    return NaN;
  }
  // the letters swapped for the numbers typed, to show the working
  function put(t, v) {
    if (!t) return t;
    if (t.o === 'v') return t.n !== 'pi' && v[t.n] !== undefined ? { o: 'n', v: v[t.n], shown: true } : t;
    if (t.o === 'n') return t;
    var c = {}; for (var k in t) c[k] = t[k]; c.a = put(t.a, v); c.b = put(t.b, v); return c;
  }

  // ------------------------------------------------------------------ drawing in LaTeX
  function texNum(v) {
    var s = T.num(v, 4), mm = /^(.*) × 10\^(−?-?\d+)$/.exec(s);
    return mm ? mm[1].replace('−', '-') + ' \\times 10^{' + mm[2].replace('−', '-') + '}' : s.replace('−', '-');
  }
  function prec(t) {
    t = un(t);
    if (t.o === 'n') return t.v < 0 ? 4 : 9;
    return { v: 9, f: 9, pm: 3, '/': 9, '^': 8, '*': 5, neg: 4, '+': 3, '-': 3 }[t.o];
  }
  var TAP = false;   // letters drawn so they can be tapped (the main equation only)
  function Tex(V) {
    function sym(n) { return n === 'pi' ? '\\pi' : V[n] ? V[n].tex : n; }
    function wordy(t) { t = un(t); return t.o === 'v' && /^\\text/.test(sym(t.n)) || t.o === 'n' && t.shown; }
    function P(t, p) { var s = X(t); return prec(t) < p ? '\\left(' + s + '\\right)' : s; }
    function factors(t) { return un(t).o === '*' && !t.hl ? factors(un(t).a).concat(factors(un(t).b)) : [t]; }
    function X(t) {
      switch (t.o) {
        case 'hl': return '\\htmlClass{mv}{' + X(t.a) + '}';
        case 'n': return texNum(t.v);
        case 'v': return TAP && V[t.n] ? '\\htmlData{v=' + t.n + '}{' + sym(t.n) + '}' : sym(t.n);
        case 'pm': return '\\pm ' + X(t.a);
        case '+':
          if (un(t.a).o === 'pm') return X(t.b) + ' \\pm ' + X(un(t.a).a);
          return X(t.a) + (un(t.b).o === 'neg' ? ' - ' + P(un(t.b).a, 5) : ' + ' + X(t.b));
        case '-': return X(t.a) + (un(t.b).o === 'pm' ? ' \\pm ' + X(un(t.b).a) : ' - ' + P(t.b, 4));
        case '*':
          var fs = factors(t), out = '';
          fs.forEach(function (f, i) {
            var s = numFrac(f) && fs.length > 1 ? (f.o === 'hl' ? '\\htmlClass{mv}{' : '') + '\\tfrac{' + texNum(un(f).a.v) + '}{' + texNum(un(f).b.v) + '}' + (f.o === 'hl' ? '}' : '') : P(f, i ? 6 : 5);
            if (i) out += isN(f) || wordy(f) || wordy(fs[i - 1]) || (isN(fs[i - 1]) && un(f).o === '/') ? ' \\times ' : ' \\, ';
            out += s;
          });
          return out;
        case '/': return '\\dfrac{' + X(t.a) + '}{' + X(t.b) + '}';
        case '^':
          var b = un(t.b);
          if (b.o === '/' && isN(b.a, 1)) return isN(b.b, 2) ? '\\sqrt{' + X(t.a) + '}' : '\\sqrt[' + X(b.b) + ']{' + X(t.a) + '}';
          return (prec(t.a) < 9 || un(t.a).o === '/' || un(t.a).o === 'f' ? '\\left(' + X(t.a) + '\\right)' : X(t.a)) + '^{' + X(t.b) + '}';
        case 'neg': return '-' + P(t.a, 5);
        case 'f':
          if (t.n === 'sqrt') return '\\sqrt{' + X(t.a) + '}';
          var nm = { sin: '\\sin', cos: '\\cos', tan: '\\tan', asin: '\\sin^{-1}', acos: '\\cos^{-1}', atan: '\\tan^{-1}', log: '\\log', ln: '\\ln' }[t.n] || '\\operatorname{' + t.n + '}';
          return nm + (un(t.a).o === 'v' && /^[a-z]$|^\\[a-z]+$/i.test(sym(un(t.a).n)) && !/^a/.test(t.n) ? ' ' + X(t.a) : '\\left(' + X(t.a) + '\\right)');
      }
      return '';
    }
    return X;
  }
  // a short bit of maths inside words: 'Divide both sides by $m$'
  var CUR = null;
  function m(t) { return '$' + CUR(strip(t)) + '$'; }

  // ================================================================== the equations
  var R = String.raw;
  // vars: 'id|what it is|unit|LaTeX' separated by ';'. The LaTeX is the id itself unless given (E_k stays E_k; rho is \rho)
  var GREEK = /^(rho|lambda|theta|alpha|beta|mu|omega|phi|sigma|Delta)$/;
  function vars(s) {
    var o = {}, order = [];
    s.split(/\s*;\s*/).forEach(function (x) {
      if (!x) return;
      var p = x.split('|'), id = p[0].trim(), tex = p[3];
      if (!tex) { var q = id.split('_'); tex = (GREEK.test(q[0]) ? '\\' + q[0] : q[0]) + (q[1] ? '_{' + (GREEK.test(q[1]) ? '\\' + q[1] : q[1]) + '}' : ''); }
      o[id] = { id: id, what: p[1] || '', unit: p[2] || '', tex: tex }; order.push(id);
    });
    o._order = order; return o;
  }
  // [name, equation, vars, note, more]   more: {tex: shown instead, only: the one worked out, alt: a second answer, deg: angles in degrees,
  //   pm: letters that may be either sign, obtuse: angles from inverse sine that may also be 180 minus}
  // an equation of null is one to read, not work out: more.tex is shown
  var W = function (s) { return '\\text{' + s + '}'; };
  var SUBJECTS = {
    Maths: [
      ['Number and algebra', [
        ['Quadratic formula', 'x = (-b + sqrt(b^2 - 4*a*c)) / (2*a)', 'a|the number in front of x²;b|the number in front of x;c|the number on its own;x|the two answers', 'Solves $ax^2 + bx + c = 0$', { tex: R`x = \dfrac{-b \pm \sqrt{b^2 - 4ac}}{2a}`, only: 'x', alt: 'x = (-b - sqrt(b^2 - 4*a*c)) / (2*a)' }],
        ['nth term of an arithmetic sequence', 'u_n = a + (n - 1)*d', 'u_n|the nth term;a|the first term;n|which term it is;d|the common difference'],
        ['Sum of an arithmetic series', 'S_n = n/2*(2*a + (n - 1)*d)', 'S_n|the sum of the first n terms;n|how many terms;a|the first term;d|the common difference'],
        ['Compound interest', 'A = P*(1 + r/100)^n', 'A|the amount at the end;P|the amount at the start;r|the rate, in percent;n|the number of years'],
        ['Percentage change', 'pc = ch/orig*100', 'pc|percentage change|%|' + W('percentage change') + ';ch|change||' + W('change') + ';orig|original value||' + W('original')],
        ['Speed', 'sp = dist/time', 'sp|speed||' + W('speed') + ';dist|distance||' + W('distance') + ';time|time||' + W('time')],
        ['Density', 'den = mass/vol', 'den|density||' + W('density') + ';mass|mass||' + W('mass') + ';vol|volume||' + W('volume')],
        ['Pressure', 'pr = force/area', 'pr|pressure||' + W('pressure') + ';force|force||' + W('force') + ';area|area||' + W('area')],
        ['Difference of two squares', null, '', '', { tex: R`a^2 - b^2 = (a + b)(a - b)` }],
        ['Completing the square', null, '', '', { tex: R`x^2 + bx + c = \left(x + \tfrac{b}{2}\right)^2 - \left(\tfrac{b}{2}\right)^2 + c` }],
        ['Index laws', null, '', '', { tex: R`a^m \times a^n = a^{m+n} \qquad a^m \div a^n = a^{m-n} \qquad (a^m)^n = a^{mn} \qquad a^0 = 1 \qquad a^{-n} = \dfrac{1}{a^n} \qquad a^{\frac{1}{n}} = \sqrt[n]{a}` }],
        ['Surds', null, '', '', { tex: R`\sqrt{a} \times \sqrt{b} = \sqrt{ab} \qquad \dfrac{\sqrt{a}}{\sqrt{b}} = \sqrt{\dfrac{a}{b}}` }]]],
      ['Graphs', [
        ['Straight line', 'y = m*x + c', 'y|y;m|the gradient;x|x;c|where it crosses the y-axis'],
        ['Gradient', 'm = (y_2 - y_1)/(x_2 - x_1)', 'm|the gradient;y_2|y of the second point;y_1|y of the first point;x_2|x of the second point;x_1|x of the first point'],
        ['Perpendicular lines', 'm_1*m_2 = -1', 'm_1|gradient of one line;m_2|gradient of the other'],
        ['Midpoint (x)', 'x_m = (x_1 + x_2)/2', 'x_m|x of the midpoint;x_1|x of the first point;x_2|x of the second point'],
        ['Midpoint (y)', 'y_m = (y_1 + y_2)/2', 'y_m|y of the midpoint;y_1|y of the first point;y_2|y of the second point'],
        ['Distance between two points', 'd = sqrt((x_2 - x_1)^2 + (y_2 - y_1)^2)', 'd|the distance;x_2|x of the second point;x_1|x of the first point;y_2|y of the second point;y_1|y of the first point', '', { pm: ['x_1', 'x_2', 'y_1', 'y_2'] }],
        ['Circle with its centre at the origin', 'x^2 + y^2 = r^2', 'x|x;y|y;r|the radius', '', { pm: ['x', 'y'] }],
        ['Circle with centre (a, b)', '(x - a)^2 + (y - b)^2 = r^2', 'x|x;y|y;a|x of the centre;b|y of the centre;r|the radius', '', { pm: ['x', 'y', 'a', 'b'] }]]],
      ['Shapes', [
        ['Area of a triangle', 'A = 1/2*b*h', 'A|area;b|base;h|perpendicular height'],
        ['Area of a triangle from an angle', 'A = 1/2*a*b*sin(C)', 'A|area;a|one side;b|another side;C|the angle between them|°', '', { deg: true, obtuse: { C: true } }],
        ['Area of a trapezium', 'A = 1/2*(a + b)*h', 'A|area;a|one parallel side;b|the other parallel side;h|perpendicular height'],
        ['Area of a parallelogram', 'A = b*h', 'A|area;b|base;h|perpendicular height'],
        ['Area of a circle', 'A = pi*r^2', 'A|area;r|radius'],
        ['Circumference', 'C = 2*pi*r', 'C|circumference;r|radius'],
        ['Circumference from the diameter', 'C = pi*d', 'C|circumference;d|diameter'],
        ['Arc length', 'L = theta/360*2*pi*r', 'L|arc length;theta|the angle at the centre|°;r|radius'],
        ['Area of a sector', 'A = theta/360*pi*r^2', 'A|area;theta|the angle at the centre|°;r|radius'],
        ['Volume of a prism', 'V = A*l', 'V|volume;A|area of the cross-section;l|length'],
        ['Volume of a cylinder', 'V = pi*r^2*h', 'V|volume;r|radius;h|height'],
        ['Curved surface of a cylinder', 'A = 2*pi*r*h', 'A|curved surface area;r|radius;h|height'],
        ['Volume of a cone', 'V = 1/3*pi*r^2*h', 'V|volume;r|radius;h|perpendicular height'],
        ['Curved surface of a cone', 'A = pi*r*l', 'A|curved surface area;r|radius;l|slant height'],
        ['Volume of a pyramid', 'V = 1/3*A*h', 'V|volume;A|area of the base;h|perpendicular height'],
        ['Volume of a sphere', 'V = 4/3*pi*r^3', 'V|volume;r|radius'],
        ['Surface area of a sphere', 'A = 4*pi*r^2', 'A|surface area;r|radius'],
        ['Interior angles of a polygon', 'S = (n - 2)*180', 'S|the interior angles added up|°;n|the number of sides'],
        ['Exterior angle of a regular polygon', 'E = 360/n', 'E|one exterior angle|°;n|the number of sides']]],
      ['Triangles', [
        ['Pythagoras’ theorem', 'a^2 + b^2 = c^2', 'a|one short side;b|the other short side;c|the hypotenuse'],
        ['Sine (SOH)', 'sin(theta) = o/h', 'theta|the angle|°;o|opposite side;h|hypotenuse', '', { deg: true }],
        ['Cosine (CAH)', 'cos(theta) = a/h', 'theta|the angle|°;a|adjacent side;h|hypotenuse', '', { deg: true }],
        ['Tangent (TOA)', 'tan(theta) = o/a', 'theta|the angle|°;o|opposite side;a|adjacent side', '', { deg: true }],
        ['Sine rule', 'a/sin(A) = b/sin(B)', 'a|a side;A|the angle opposite it|°;b|another side;B|the angle opposite that|°', '', { deg: true, obtuse: { A: 'B', B: 'A' } }],
        ['Cosine rule', 'a^2 = b^2 + c^2 - 2*b*c*cos(A)', 'a|the side opposite the angle;b|one other side;c|the third side;A|the angle|°', '', { deg: true }],
        ['Exact values', null, '', '', { tex: R`\begin{array}{c|ccccc} & 0^\circ & 30^\circ & 45^\circ & 60^\circ & 90^\circ \\ \hline \sin & 0 & \tfrac{1}{2} & \tfrac{\sqrt{2}}{2} & \tfrac{\sqrt{3}}{2} & 1 \\[4pt] \cos & 1 & \tfrac{\sqrt{3}}{2} & \tfrac{\sqrt{2}}{2} & \tfrac{1}{2} & 0 \\[4pt] \tan & 0 & \tfrac{\sqrt{3}}{3} & 1 & \sqrt{3} & \end{array}` }]]],
      ['Probability and statistics', [
        ['Either of two that can’t both happen', 'P_or = P_A + P_B', 'P_or|probability of A or B||P(A \\text{ or } B);P_A|probability of A||P(A);P_B|probability of B||P(B)'],
        ['Two independent events', 'P_and = P_A*P_B', 'P_and|probability of A and B||P(A \\text{ and } B);P_A|probability of A||P(A);P_B|probability of B||P(B)'],
        ['Any two events', 'P_u = P_A + P_B - P_n', 'P_u|probability of A or B or both||P(A \\cup B);P_A|probability of A||P(A);P_B|probability of B||P(B);P_n|probability of both||P(A \\cap B)'],
        ['Conditional probability', 'P_c = P_n/P_B', 'P_c|probability of A given B||P(A \\mid B);P_n|probability of both||P(A \\cap B);P_B|probability of B||P(B)'],
        ['Not happening', 'P_not = 1 - P_A', 'P_not|probability of not A||P(A\');P_A|probability of A||P(A)'],
        ['Frequency density', 'fd = f/w', 'fd|frequency density||' + W('frequency density') + ';f|frequency||' + W('frequency') + ';w|class width||' + W('class width')],
        ['Mean from a frequency table', null, '', '', { tex: R`\bar{x} = \dfrac{\sum f x}{\sum f}` }]]]
    ],
    Physics: [
      ['Forces and motion', [
        ['Weight', 'W = m*g', 'W|weight|N;m|mass|kg;g|gravitational field strength|N/kg', 'On Earth $g = 9.8\\ \\mathrm{N/kg}$ (some boards use 10)'],
        ['Resultant force', 'F = m*a', 'F|force|N;m|mass|kg;a|acceleration|m/s^2'],
        ['Work done', 'W = F*s', 'W|work done|J;F|force|N;s|distance moved along the force|m'],
        ['Speed', 'v = s/t', 'v|speed|m/s;s|distance|m;t|time|s'],
        ['Acceleration', 'a = (v - u)/t', 'a|acceleration|m/s^2;v|final speed|m/s;u|starting speed|m/s;t|time|s'],
        ['Speed, acceleration and distance', 'v^2 - u^2 = 2*a*s', 'v|final speed|m/s;u|starting speed|m/s;a|acceleration|m/s^2;s|distance|m'],
        ['Momentum', 'p = m*v', 'p|momentum|kg\\,m/s;m|mass|kg;v|velocity|m/s'],
        ['Force and change in momentum', 'F = (m*v - m*u)/t', 'F|force|N;m|mass|kg;v|final velocity|m/s;u|starting velocity|m/s;t|time|s'],
        ['Moment of a force', 'M = F*d', 'M|moment|N\\,m;F|force|N;d|perpendicular distance to the pivot|m'],
        ['Hooke’s law', 'F = k*e', 'F|force|N;k|spring constant|N/m;e|extension|m'],
        ['Pressure', 'p = F/A', 'p|pressure|Pa;F|force|N;A|area|m^2'],
        ['Pressure in a liquid', 'p = h*rho*g', 'p|pressure|Pa;h|depth|m;rho|density|kg/m^3;g|gravitational field strength|N/kg']]],
      ['Energy', [
        ['Kinetic energy', 'E_k = 1/2*m*v^2', 'E_k|kinetic energy|J;m|mass|kg;v|speed|m/s'],
        ['Gravitational potential energy', 'E_p = m*g*h', 'E_p|gravitational potential energy|J;m|mass|kg;g|gravitational field strength|N/kg;h|height|m'],
        ['Elastic potential energy', 'E_e = 1/2*k*e^2', 'E_e|elastic potential energy|J;k|spring constant|N/m;e|extension|m'],
        ['Specific heat capacity', 'dE = m*c*dtheta', 'dE|energy|J|\\Delta E;m|mass|kg;c|specific heat capacity|J/kg\\,{}^\\circ C;dtheta|temperature change|{}^\\circ C|\\Delta\\theta'],
        ['Specific latent heat', 'E = m*L', 'E|energy|J;m|mass|kg;L|specific latent heat|J/kg'],
        ['Power', 'P = E/t', 'P|power|W;E|energy transferred|J;t|time|s'],
        ['Power and work done', 'P = W/t', 'P|power|W;W|work done|J;t|time|s'],
        ['Efficiency', 'eff = useful/total', 'eff|efficiency, 0 to 1||' + W('efficiency') + ';useful|useful energy out|J|' + W('useful output') + ';total|total energy in|J|' + W('total input')]]],
      ['Electricity', [
        ['Charge', 'Q = I*t', 'Q|charge|C;I|current|A;t|time|s'],
        ['Potential difference', 'V = I*R', 'V|potential difference|V;I|current|A;R|resistance|\\Omega'],
        ['Power', 'P = I*V', 'P|power|W;I|current|A;V|potential difference|V'],
        ['Power and resistance', 'P = I^2*R', 'P|power|W;I|current|A;R|resistance|\\Omega'],
        ['Energy and charge', 'E = Q*V', 'E|energy|J;Q|charge|C;V|potential difference|V'],
        ['Energy and power', 'E = P*t', 'E|energy|J;P|power|W;t|time|s'],
        ['Transformer turns', 'V_p/V_s = n_p/n_s', 'V_p|primary voltage|V;V_s|secondary voltage|V;n_p|primary turns;n_s|secondary turns'],
        ['Transformer power', 'V_p*I_p = V_s*I_s', 'V_p|primary voltage|V;I_p|primary current|A;V_s|secondary voltage|V;I_s|secondary current|A'],
        ['Force on a wire in a magnetic field', 'F = B*I*l', 'F|force|N;B|magnetic flux density|T;I|current|A;l|length|m']]],
      ['Matter, waves and space', [
        ['Density', 'rho = m/V', 'rho|density|kg/m^3;m|mass|kg;V|volume|m^3'],
        ['Wave speed', 'v = f*lambda', 'v|wave speed|m/s;f|frequency|Hz;lambda|wavelength|m'],
        ['Period', 'T = 1/f', 'T|period|s;f|frequency|Hz'],
        ['Gas pressure and volume', 'p_1*V_1 = p_2*V_2', 'p_1|pressure before|Pa;V_1|volume before|m^3;p_2|pressure after|Pa;V_2|volume after|m^3'],
        ['Gas pressure and temperature', 'p_1/T_1 = p_2/T_2', 'p_1|pressure before|Pa;T_1|temperature before|K;p_2|pressure after|Pa;T_2|temperature after|K'],
        ['Orbital speed', 'v = 2*pi*r/T', 'v|orbital speed|m/s;r|radius of the orbit|m;T|time for one orbit|s'],
        ['Magnification of a lens', 'M = h_i/h_o', 'M|magnification||' + W('magnification') + ';h_i|image height|m;h_o|object height|m'],
        ['Red shift', 'dlambda/lambda_0 = v/c', 'dlambda|change in wavelength|m|\\Delta\\lambda;lambda_0|wavelength at the source|m;v|speed of the galaxy|m/s;c|speed of light|m/s']]]
    ],
    Chemistry: [
      ['Amounts', [
        ['Moles', 'n = m/M_r', 'n|amount|mol;m|mass|g;M_r|relative formula mass'],
        ['Number of particles', 'N = n*602000000000000000000000', 'N|number of particles;n|amount|mol', 'The Avogadro constant is $6.02 \\times 10^{23}$ per mole'],
        ['Concentration', 'c = n/V', 'c|concentration|mol/dm^3;n|amount|mol;V|volume|dm^3'],
        ['Concentration by mass', 'c = m/V', 'c|concentration|g/dm^3;m|mass|g;V|volume|dm^3'],
        ['Volume of a gas', 'V = n*24', 'V|volume|dm^3;n|amount|mol', 'At room temperature and pressure'],
        ['Percentage by mass', 'pm = A_r*N/M_r*100', 'pm|percentage by mass|%|\\%\\ ' + W('by mass') + ';A_r|relative atomic mass;N|number of those atoms in the formula||' + W('number of atoms') + ';M_r|relative formula mass'],
        ['Volume units', null, '', '', { tex: R`1\ \text{dm}^3 = 1000\ \text{cm}^3` }],
        ['Empirical formula', null, '', 'Work this out for each element, then divide each by the smallest', { tex: R`\text{ratio of atoms} = \dfrac{\text{mass}}{A_r}` }]]],
      ['Reactions', [
        ['Percentage yield', 'py = act/theo*100', 'py|percentage yield|%|\\%\\ ' + W('yield') + ';act|actual yield|g|' + W('actual yield') + ';theo|theoretical yield|g|' + W('theoretical yield')],
        ['Atom economy', 'ae = Mu/Mt*100', 'ae|atom economy|%|' + W('atom economy') + ';Mu|M of the useful product||M_r ' + W('of the useful product') + ';Mt|total M of the reactants||' + W('total ') + 'M_r ' + W('of the reactants')],
        ['Mean rate of reaction', 'rate = amt/t', 'rate|mean rate|g/s|' + W('rate') + ';amt|amount used or made|g|' + W('amount') + ';t|time|s|' + W('time')],
        ['Energy change', 'dH = brk - made', 'dH|energy change|kJ/mol|\\Delta H;brk|energy to break bonds|kJ/mol|' + W('bonds broken') + ';made|energy from making bonds|kJ/mol|' + W('bonds made'), 'Negative means exothermic'],
        ['Heat energy (calorimetry)', 'Q = m*c*dT', 'Q|heat energy|J;m|mass|g;c|specific heat capacity|J/g/{}^\\circ C;dT|temperature change|{}^\\circ C|\\Delta T', 'For water, $c = 4.18\\ \\mathrm{J/g/{}^\\circ C}$'],
        ['Rf value', 'R_f = ds/dl', 'R_f|Rf value;ds|distance moved by the substance|cm|' + W('distance moved by the substance') + ';dl|distance moved by the solvent|cm|' + W('distance moved by the solvent')],
        ['Titration', 'n = c*V', 'n|amount|mol;c|concentration|mol/dm^3;V|volume|dm^3', 'Then use the ratio in the balanced equation']]],
      ['Ions and acids', [
        ['Positive ions', null, '', '', { tex: R`\mathrm{H^+,\ Na^+,\ K^+,\ Ag^+,\ NH_4^{\,+}} \qquad \mathrm{Mg^{2+},\ Ca^{2+},\ Cu^{2+},\ Fe^{2+},\ Zn^{2+}} \qquad \mathrm{Fe^{3+},\ Al^{3+}}` }],
        ['Negative ions', null, '', '', { tex: R`\mathrm{OH^-,\ Cl^-,\ Br^-,\ I^-} \qquad \mathrm{NO_3^{\,-},\ HCO_3^{\,-}} \qquad \mathrm{O^{2-},\ S^{2-},\ SO_4^{\,2-},\ CO_3^{\,2-}}` }],
        ['Acids', null, '', 'Hydrochloric, sulfuric and nitric acid', { tex: R`\mathrm{HCl} \qquad \mathrm{H_2SO_4} \qquad \mathrm{HNO_3}` }],
        ['Acid and metal', null, '', '', { tex: R`\text{acid} + \text{metal} \rightarrow \text{salt} + \text{hydrogen}` }],
        ['Acid and base', null, '', '', { tex: R`\text{acid} + \text{base} \rightarrow \text{salt} + \text{water}` }],
        ['Acid and carbonate', null, '', '', { tex: R`\begin{aligned} &\text{acid} + \text{carbonate} \\ &\rightarrow \text{salt} + \text{water} + \text{carbon dioxide} \end{aligned}` }]]]
    ],
    Biology: [
      ['Cells and the body', [
        ['Magnification', 'M = I/A', 'M|magnification||' + W('magnification') + ';I|image size|mm|' + W('image size') + ';A|real size|mm|' + W('real size'), 'Use the same unit for both sizes'],
        ['Surface area to volume ratio', 'ratio = SA/V', 'ratio|the ratio||' + W('ratio') + ';SA|surface area|cm^2|' + W('surface area') + ';V|volume|cm^3|' + W('volume')],
        ['Cardiac output', 'CO = SV*HR', 'CO|cardiac output|cm^3/min|' + W('cardiac output') + ';SV|stroke volume|cm^3|' + W('stroke volume') + ';HR|heart rate|beats/min|' + W('heart rate')],
        ['Body mass index', 'BMI = m/h^2', 'BMI|body mass index||' + W('BMI') + ';m|mass|kg|' + W('mass') + ';h|height|m|' + W('height')],
        ['Percentage change in mass', 'pc = (fin - st)/st*100', 'pc|percentage change|%|\\%\\ ' + W('change') + ';fin|final mass|g|' + W('final') + ';st|starting mass|g|' + W('start')],
        ['Units', null, '', '', { tex: R`1\ \text{mm} = 1000\ \mu\text{m} \qquad 1\ \mu\text{m} = 1000\ \text{nm}` }]]],
      ['Plants and ecology', [
        ['Rate', 'rate = 1000/t', 'rate|rate|1/s|' + W('rate') + ';t|time|s|' + W('time'), 'Or amount ÷ time'],
        ['Population estimate', 'N = f*s/k', 'N|population||N;f|number in the first catch||' + W('first catch') + ';s|number in the second catch||' + W('second catch') + ';k|marked ones in the second catch||' + W('marked in the second catch')],
        ['Efficiency of energy transfer', 'eff = next/this*100', 'eff|efficiency|%|' + W('efficiency') + ';next|energy in the next level|kJ|' + W('energy in the next level') + ';this|energy in this level|kJ|' + W('energy in this level')],
        ['Light intensity', null, '', '$d$ is the distance from the light', { tex: R`\text{light intensity} \propto \dfrac{1}{d^2}` }],
        ['Photosynthesis', null, '', 'Carbon dioxide and water make glucose and oxygen', { tex: R`6\mathrm{CO_2} + 6\mathrm{H_2O} \rightarrow \mathrm{C_6H_{12}O_6} + 6\mathrm{O_2}` }],
        ['Aerobic respiration', null, '', '', { tex: R`\mathrm{C_6H_{12}O_6} + 6\mathrm{O_2} \rightarrow 6\mathrm{CO_2} + 6\mathrm{H_2O}` }],
        ['Anaerobic respiration', null, '', '', { tex: R`\text{muscles: glucose} \rightarrow \text{lactic acid} \qquad \text{yeast: glucose} \rightarrow \text{ethanol} + \text{carbon dioxide}` }]]]
    ]
  };
  // read every equation once: {name, L, R, V (its letters), note, more, sub, sec}
  var ALL = [];
  Object.keys(SUBJECTS).forEach(function (sub) {
    SUBJECTS[sub].forEach(function (sec) {
      sec[1].forEach(function (r, i) {
        var e = { id: sub + ':' + sec[0] + ':' + i, name: r[0], note: r[3] || '', more: r[4] || {}, sub: sub, sec: sec[0], V: vars(r[2] || '') };
        if (r[1]) { var p = r[1].split('='); e.L = parse(p[0]); e.R = parse(p[1]); if (e.more.alt) { var q = e.more.alt.split('='); e.L2 = parse(q[0]); e.R2 = parse(q[1]); } }
        ALL.push(e);
      });
    });
  });
  // finding one: by any words of its name or what its letters mean, a few other names, or the equation itself
  var ALSO = { 'Potential difference': 'ohm ohms voltage', 'Speed, acceleration and distance': 'suvat', 'Acceleration': 'suvat', 'Kinetic energy': 'ke',
    'Gravitational potential energy': 'gpe', 'Elastic potential energy': 'spring epe', 'Specific heat capacity': 'shc', 'Sine (SOH)': 'trig trigonometry sohcahtoa',
    'Cosine (CAH)': 'trig trigonometry sohcahtoa', 'Tangent (TOA)': 'trig trigonometry sohcahtoa', 'Number of particles': 'avogadro', 'Moles': 'mole mr',
    'Rf value': 'chromatography', 'Gradient': 'slope', 'Hooke’s law': 'spring', 'Weight': 'gravity', 'Resultant force': 'newton second law', 'Magnification': 'microscope' };
  function plainText(s) { return String(s).toLowerCase().replace(/[’‘]/g, '\''); }
  function compact(s) { return plainText(s).replace(/π/g, 'pi').replace(/θ/g, 'theta').replace(/ρ/g, 'rho').replace(/λ/g, 'lambda').replace(/δ/g, 'd').replace(/²/g, '^2').replace(/³/g, '^3').replace(/[\s*×·_]/g, ''); }
  ALL.forEach(function (e, i) {
    var r = e.V._order.map(function (id) { return e.V[id].what; });
    e.hay = ' ' + plainText([e.name, e.sec, ALSO[e.name] || ''].concat(r).join(' ')).replace(/[^a-z0-9'^]+/g, ' ');
  });
  Object.keys(SUBJECTS).forEach(function (sub) {
    SUBJECTS[sub].forEach(function (sec) { sec[1].forEach(function (r, i) { var e = ALL.filter(function (x) { return x.id === sub + ':' + sec[0] + ':' + i; })[0]; if (e && r[1]) e.src = [compact(r[1]), compact(r[1].replace(/_[a-z0-9]+/gi, ''))]; }); });
  });
  function find(q) {
    if (q.indexOf('=') >= 0) { var c = compact(q); return ALL.filter(function (e) { return e.src && e.src.some(function (x) { return x.indexOf(c) >= 0 || x.split('=').reverse().join('=').indexOf(c) >= 0; }); }); }
    var words = plainText(q).split(/[^a-z0-9'^]+/).filter(Boolean);
    return ALL.filter(function (e) { return words.every(function (w) { return e.hay.indexOf(w.length > 3 ? w : ' ' + w) >= 0; }); });
  }
  T.eqFind = find;
  T.eqSets = function () { return Object.keys(SUBJECTS); }; T.eqPdf = function (sets) { return pdfOf(sets); };   // for Paper templates
  function texEq(e, L, R) { CUR = Tex(e.V); return CUR(L) + ' = ' + CUR(R); }

  // ================================================================== the page
  var KX = '/vendor/katex-0.19.4/', kx = null;
  function katex() {
    if (!kx) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = KX + 'katex.min.css'; document.head.appendChild(l);
      kx = T.script(KX + 'katex.min.js').then(function () { return document.fonts && document.fonts.load ? document.fonts.load('20px KaTeX_Main').catch(function () {}) : null; }).catch(function (err) { kx = null; throw err; });
    }
    return kx;
  }
  function tex(src, big) {
    try { return window.katex.renderToString(src, { displayMode: !!big, throwOnError: false, output: 'html', trust: function (c) { return c.command === '\\htmlClass' || c.command === '\\htmlData'; }, strict: false }); } catch (err) { return esc(src); }
  }
  function words(s) { return String(s).split(/(\$[^$]+\$)/).map(function (x) { return /^\$.+\$$/.test(x) ? tex(x.slice(1, -1)) : esc(x); }).join(''); }
  function unit(u) { return u ? '\\ \\mathrm{' + u.replace(/%/g, '\\%').replace(/°/g, '^\\circ') + '}' : ''; }
  // an equation wider than its space is made smaller to fit, so nothing scrolls sideways
  function fit(root) {
    $$('.eq-fit .katex-display', root).forEach(function (d) {
      var k = d.firstElementChild, room = d.clientWidth;
      if (!k || !room) return;
      k.style.fontSize = ''; k.style.display = 'inline-block';
      var w = k.getBoundingClientRect().width;
      k.style.display = '';
      if (w > room) k.style.fontSize = (parseFloat(getComputedStyle(k).fontSize) * room / w * 0.97) + 'px';
    });
  }
  // the numbers typed: '3 × 10^8', '6.02e23', '2/3', '3,000' and the value with its own unit ('5 kg') all read
  var SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  function units(v) {
    var u = v.unit.replace(/\\,|\s/g, '').replace(/\{\}\^\\circ/g, '°').replace(/\\Omega/, 'Ω');
    if (!u) return [];
    var also = { 'Ω': ['ohms', 'ohm'], '°': ['degrees', 'deg'], '°C': ['C', 'degC'], 'm/s': ['ms^-1'], 'm/s^2': ['ms^-2'], 'kgm/s': ['Ns', 'kgms^-1'], 'N/kg': ['Nkg^-1'] }[u] || [];
    return [u].concat(also);
  }
  function read(raw, v) {
    var s = String(raw).trim().replace(/^£\s*/, '').replace(/[−–]/g, '-')
      .replace(/⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, function (m) { return '^' + m.replace('⁻', '-').replace(/[^-]/g, function (c) { return SUP.indexOf(c); }); })
      .replace(/(\d)\s*[×xX*·]\s*10\s*\^\s*\(?\s*([-+]?\d+)\s*\)?/g, '$1e$2')
      .replace(/(\d)\s*e\s*([-+]?\d)/g, '$1e$2')
      .replace(/(^|[^\d.])([1-9]\d{0,2}(?:[, ]\d{3})+)(?!\d)/g, function (m, a, n) { return a + n.replace(/[, ]/g, ''); });
    if (v) {
      if (v.unit === '%' || /percent/.test(v.what)) s = s.replace(/\s*%$/, '');
      units(v).some(function (u) {
        var re = new RegExp('([\\d).])\\s*' + u.split('').map(function (c) { return c.replace(/[\^$.*+?()[\]{}|\\\/]/, '\\$&'); }).join('\\s*') + '$', u.length > 1 ? 'i' : ''), was = s;
        s = s.replace(re, '$1'); return s !== was;
      });
    }
    if (/\d\s+[\d.]/.test(s)) return NaN;
    try { var x = T.compile(s.replace(/(^|[^a-z])x(?![a-z])/gi, '$1*'))({}); return typeof x === 'number' ? x : NaN; } catch (err) { return NaN; }
  }
  // the answers for the unknown, from where L - R = 0: exact for a line or a quadratic (both positive roots are given),
  // otherwise by the secant method from a few starting places
  function numeric(e, vals, k) {
    function g(x) { var o = {}; for (var j in vals) o[j] = vals[j]; o[k] = x; return value(e.L, o, e.more.deg) - value(e.R, o, e.more.deg); }
    var c0 = g(0), c1 = g(1), cm = g(-1), A = (c1 + cm) / 2 - c0, B = (c1 - cm) / 2;
    if ([3.7, -5.3, 11].every(function (x) { var y = g(x); return Math.abs(y - (A * x * x + B * x + c0)) <= 1e-9 * (1 + Math.abs(y)); })) {
      var roots = [], D = B * B - 4 * A * c0;
      if (Math.abs(A) <= 1e-12 * (Math.abs(B) + Math.abs(c0))) roots = B ? [-c0 / B] : [];
      else if (D >= 0) roots = [(-B - Math.sqrt(D)) / (2 * A), (-B + Math.sqrt(D)) / (2 * A)].sort(function (x, y) { return x - y; });
      if (roots.length === 2 && Math.abs(roots[0] - roots[1]) <= 1e-9 * (1 + Math.abs(roots[1]))) roots.pop();
      var pos = roots.filter(function (x) { return x > 0; });
      return pos.length ? pos : roots.slice(-1);
    }
    var starts = [1, 10, 0.1, 100, 1e-3, 1e4, -1, 1e6], neg = NaN; // a positive answer is the one wanted, when there is one
    for (var s = 0; s < starts.length; s++) {
      var a = starts[s], b = a * 1.1 + .01, fa = g(a), fb = g(b);
      for (var i = 0; i < 200 && isFinite(fb); i++) {
        if (Math.abs(fb) < 1e-12 * (1 + Math.abs(b))) break;
        var c = b - fb * (b - a) / (fb - fa); if (!isFinite(c)) break;
        a = b; fa = fb; b = c; fb = g(b);
      }
      if (isFinite(b) && Math.abs(g(b)) < 1e-9 * (1 + Math.abs(b))) { if (b < 0 && Math.abs(g(-b)) < 1e-9 * (1 + Math.abs(b))) b = -b; if (b >= 0) return [b]; if (isNaN(neg)) neg = b; }
    }
    return isNaN(neg) ? [] : [neg];
  }

  // ---- the PDF: each equation drawn by MathJax as an SVG, made into a sharp picture, laid out in two columns on A4
  function load(src, ready) {
    if (ready()) return Promise.resolve();
    return new Promise(function (ok, no) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  function mathjax() {
    if (window.MathJax && window.MathJax.tex2svg) return Promise.resolve();
    window.MathJax = { startup: { typeset: false }, svg: { fontCache: 'none' } };
    return load('/vendor/mathjax-3.2.2/tex-svg.js', function () { return false; }).then(function () { return window.MathJax.startup.promise; });
  }
  var EX = 5.2;   // points to one ex of the drawn maths (about 12pt type)
  function pic(src, ex) {
    var svg = window.MathJax.tex2svg(src, { display: true }).querySelector('svg');
    var w = parseFloat(svg.getAttribute('width')) * ex, h = parseFloat(svg.getAttribute('height')) * ex, sc = 5;
    svg.setAttribute('width', w * sc); svg.setAttribute('height', h * sc); svg.setAttribute('color', '#000'); svg.removeAttribute('style');
    var url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(svg));
    return new Promise(function (ok, no) {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'); c.width = Math.ceil(w * sc); c.height = Math.ceil(h * sc);
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        c.toBlob(function (b) { b ? b.arrayBuffer().then(function (buf) { ok({ buf: buf, w: w, h: h }); }) : no(); }, 'image/png');
      };
      im.onerror = no; im.src = url;
    });
  }
  function noteTex(s) {
    return String(s).split(/(\$[^$]+\$)/).map(function (x) {
      return /^\$.+\$$/.test(x) ? x.slice(1, -1) : x ? '\\text{' + x.replace(/[\\{}%#&_^~$]/g, function (c) { return c === '\\' ? '' : '\\' + c; }) + '}' : '';
    }).join('');
  }
  function pdfOf(sets) {
    return Promise.all([
      mathjax(),
      load('/vendor/pdf-lib-1.17.1.min.js', function () { return !!window.PDFLib; }),
      load('/vendor/fontkit-1.1.1.min.js', function () { return !!window.fontkit; }),
      fetch('/fonts/inter-tight-500.ttf').then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); })
    ]).then(function (got) {
      var L = window.PDFLib, ttf = got[3];
      return L.PDFDocument.create().then(function (doc) {
        doc.registerFontkit(window.fontkit); doc.setTitle(sets.join(', ') + ' equations');
        return doc.embedFont(ttf, { subset: true }).then(function (font) {
          var W = 595.28, H = 841.89, M = 44, GAP = 26, CW = (W - 2 * M - GAP) / 2, ink = L.rgb(0, 0, 0), grey = L.rgb(.42, .42, .42);
          var page, col, y, top;
          function newPage() { page = doc.addPage([W, H]); col = 0; y = H - M; top = H - M; }
          function room(h) { if (y - h >= M) return; if (col === 0) { col = 1; y = top; } else { newPage(); } }
          function lines(t, size, width) {
            var out = [], line = '';
            String(t).split(/\s+/).forEach(function (w) { var tr = line ? line + ' ' + w : w; if (font.widthOfTextAtSize(tr, size) > width && line) { out.push(line); line = w; } else line = tr; });
            if (line) out.push(line); return out;
          }
          // every picture first (in order), then the pages
          var jobs = [];
          sets.forEach(function (sub) {
            ALL.filter(function (e) { return e.sub === sub; }).forEach(function (e) {
              var src = e.more.tex || texEq(e, e.L, e.R);
              if (/\\qquad/.test(src)) src = '\\begin{array}{l}' + src.split(/\\qquad/).map(function (x) { return '\\displaystyle ' + x; }).join(' \\\\[6pt] ') + '\\end{array}';
              jobs.push(pic(src, EX).then(function (p) { e._p = p; }));
              if (e.note && /\$/.test(e.note)) jobs.push(pic(noteTex(e.note), EX * .78).then(function (p) { e._np = p; }));
            });
          });
          var seq = Promise.resolve();
          jobs.forEach(function (j) { seq = seq.then(function () { return j; }); });
          return seq.then(function () {
            var imgs = [];
            sets.forEach(function (sub) {
              ALL.filter(function (e) { return e.sub === sub; }).forEach(function (e) {
                imgs.push(doc.embedPng(e._p.buf).then(function (im) { e._pi = im; }));
                if (e._np) imgs.push(doc.embedPng(e._np.buf).then(function (im) { e._npi = im; }));
              });
            });
            return Promise.all(imgs);
          }).then(function () {
            sets.forEach(function (sub) {
              newPage(); col = 0;
              page.drawText(sub + ' equations', { x: M, y: y - 26, size: 26, font: font, color: ink });
              y -= 52; top = y;
              var last = '';
              ALL.filter(function (e) { return e.sub === sub; }).forEach(function (e) {
                var sc = Math.min(1, CW / e._p.w), eh = e._p.h * sc, nl = [], nh = 0, nsc = 1;
                if (e._npi) { nsc = Math.min(1, CW / e._np.w); nh = e._np.h * nsc + 2; }
                else if (e.note) { nl = lines(e.note, 8.5, CW); nh = nl.length * 11 + 2; }
                var h = 13 + eh + nh + 14, head = e.sec !== last;
                room(h + (head ? 30 : 0));
                if (head) { last = e.sec; if (y !== top) y -= 8; page.drawText(e.sec, { x: M + col * (CW + GAP), y: y - 13, size: 13, font: font, color: ink }); y -= 26; }
                var x = M + col * (CW + GAP);
                page.drawText(e.name, { x: x, y: y - 9, size: 9, font: font, color: grey }); y -= 14;
                page.drawImage(e._pi, { x: x, y: y - eh, width: e._p.w * sc, height: eh }); y -= eh + 2;
                if (e._npi) { page.drawImage(e._npi, { x: x, y: y - e._np.h * nsc, width: e._np.w * nsc, height: e._np.h * nsc }); y -= nh; }
                nl.forEach(function (l) { page.drawText(l, { x: x, y: y - 9, size: 8.5, font: font, color: grey }); y -= 11; });
                y -= 14;
              });
            });
            var n = doc.getPageCount();
            doc.getPages().forEach(function (p, i) { p.drawText((i + 1) + ' / ' + n, { x: W - M - 30, y: 24, size: 8, font: font, color: grey }); 0; });
            return doc.save();
          }).then(function (bytes) { return new Blob([bytes], { type: 'application/pdf' }); });
        });
      });
    });
  }

  var SIDE = window.matchMedia('(min-width: 960px)');
  T.def('equations', { open: function (box) {
    var st = T.load('eq', { sub: 'Physics' }), open = null, q = '', vals = {}, lastKey = '';
    if (!SUBJECTS[st.sub]) st.sub = 'Physics';
    box.innerHTML = '<p class="soft">Loading…</p>';
    var unfit = null, re = null;
    katex().then(function () {
      box.innerHTML = '<div class="tl-row">' + T.seg('sub', Object.keys(SUBJECTS).map(function (k) { return [k, k]; }), st.sub) + '<label class="eq-solver"><input type="checkbox" data-a="solver"' + (st.solver ? ' checked' : '') + '> Solver</label><button type="button" class="tl-btn" data-a="print">Print</button></div>' +
        '<input class="tl-search" type="search" placeholder="Find an equation, e.g. power" aria-label="Find an equation" autocomplete="off"><div class="eq-out"></div>';
      var out = $('.eq-out', box), target = null;
      out.classList.toggle('solve', !!st.solver);
      box.querySelector('[data-a=solver]').addEventListener('change', function (ev) {
        st.solver = ev.target.checked; T.save('eq', st); out.classList.toggle('solve', st.solver);
        var e = ALL.filter(function (x) { return x.id === open; })[0]; if (e) { lastKey = ''; work(e, true); }
      });
      function main(e) { if (e.more.tex) return tex(e.more.tex, true); TAP = true; var s = texEq(e, e.L, e.R); TAP = false; return tex(s, true); }
      function body(e) {
        var h = '<div class="fx-b eq-b" data-id="' + esc(e.id) + '"><p class="fx-t">' + esc(e.name) + '</p><div class="fx-e eq-fit">' + main(e) + '</div>';
        if (e.note) h += '<p class="fx-w soft">' + words(e.note) + '</p>';
        if (!e.L) return h + '</div>';
        CUR = Tex(e.V);
        h += '<form class="phy-s eq-s" autocomplete="off">' + e.V._order.map(function (id) {
          var v = e.V[id]; if (e.more.only === id) return '';
          return '<label><span class="phy-k">' + tex(v.tex) + '</span><span class="phy-what soft">' + esc(v.what) + (v.unit ? ', in ' + tex(unit(v.unit).replace(/^\\ /, '')) : '') + '</span>' +
            '<input inputmode="decimal" name="' + esc(id) + '" placeholder="?" aria-label="' + esc(v.what) + '" value="' + esc(vals[id] || '') + '"></label>';
        }).join('') + '</form><div class="eq-a eq-fit" aria-live="polite"></div></div>';
        return h;
      }
      function draw() {
        var shown = q ? find(q) : ALL.filter(function (e) { return e.sub === st.sub; });
        var lastSec = '', sel = null;
        var names = shown.map(function (e) {
          var on = open === e.id; if (on) sel = e;
          var head = (q ? e.sub + ' · ' : '') + e.sec, g = head !== lastSec ? (lastSec ? '</div>' : '') + '<h2 class="g">' + esc(head) + '</h2><div class="fx">' : '';
          lastSec = head;
          return g + '<div class="fx-r' + (on ? ' on' : '') + '"><button type="button" class="fx-n" data-o="' + esc(e.id) + '" aria-expanded="' + on + '">' + esc(e.name) + '</button>' + (on && !SIDE.matches ? body(e) : '') + '</div>';
        }).join('') + (shown.length ? '</div>' : '<p class="soft">No equation matches that.</p>');
        out.innerHTML = SIDE.matches ? '<div class="fx-lay"><div class="fx-list">' + names + '</div><aside class="fx-side">' + (sel ? body(sel) : '<p class="soft">Tap an equation, then tap a letter in it to rearrange it for that letter. Tick Solver to put in the values you know: the one left empty is worked out.</p>') + '</aside></div>' : names;
        lastKey = '';
        if (sel) work(sel, true);
        fit(out);
      }
      // the main equation itself changes: rearranged for the one left empty, then the numbers go in, then its value at the side
      var timer = 0, CALM = matchMedia('(prefers-reduced-motion: reduce)');
      // one step to the next: nothing pops in or out. Every symbol slides from where it was to where it now is (and
      // grows or shrinks to its new size); a symbol that turns into another (a letter into its number) slides across
      // while one fades into the other; one that is new comes out of its neighbour, one that has gone slides into its
      // neighbour. Fraction bars and root signs stretch and move the same way.
      function parts(f) {
        var out = [];
        $$('.katex-html span, .katex-html svg', f).forEach(function (n) {
          var k = null;
          if (n.tagName === 'svg' || n.tagName === 'SVG') { k = 'svg'; if (n.parentNode.classList.contains('hide-tail')) { n = n.parentNode; } }
          else if (n.classList.contains('frac-line')) k = 'line';
          else if (!n.firstElementChild && n.textContent.replace(/\u200b/g, '').trim()) k = 't' + n.textContent;
          if (!k || n.closest('.eq-res')) return;
          if (k.charAt(0) === 't') n.style.display = 'inline-block';
          var r = n.getBoundingClientRect();
          out.push({ n: n, k: k, r: r, fs: k.charAt(0) === 't' ? parseFloat(getComputedStyle(n).fontSize) : 0 });
        });
        return out;
      }
      function moveTo(p, r, fs) {   // the transform that puts p where r is, at r's size
        var sx = 1, sy = 1;
        if (p.k.charAt(0) === 't') sx = sy = p.fs ? fs / p.fs : 1;
        else { sx = p.r.width ? r.width / p.r.width : 1; sy = p.k === 'line' ? 1 : (p.r.height ? r.height / p.r.height : 1); }
        return 'translate(' + (r.left - p.r.left) + 'px,' + (r.top - p.r.top) + 'px) scale(' + sx + ',' + sy + ')';
      }
      function morph(el, html, slow) {
        var old = el.firstElementChild, now = document.createElement('div');
        now.className = 'eq-f'; now.innerHTML = html;
        if (!old || CALM.matches) { el.innerHTML = ''; el.appendChild(now); fit(el.parentNode); return; }
        $$('.eq-f.eq-gone', el).forEach(function (g) { g.remove(); });
        var box = el.getBoundingClientRect(), was = parts(old);
        old.classList.add('eq-gone'); old.style.width = box.width + 'px';
        el.appendChild(now); fit(el.parentNode);
        var is = parts(now), seen = {}, i;
        // 1. the same symbol, the k-th of its kind in each
        is.forEach(function (p) {
          var c = (seen[p.k] = (seen[p.k] || 0) + 1), q = 0;
          for (i = 0; i < was.length; i++) if (was[i].k === p.k && ++q === c) { p.m = was[i]; was[i].to = p; break; }
        });
        // 2. a symbol that became another: the ones left over on both sides, in order
        var lo = was.filter(function (w) { return !w.to && w.k.charAt(0) === 't'; }), ln = is.filter(function (p) { return !p.m && p.k.charAt(0) === 't'; });
        ln.forEach(function (p, j) { if (lo[j]) { p.m = lo[j]; p.x = true; lo[j].to = p; lo[j].x = true; } });
        // 3. still new: out of the nearest neighbour; gone: into the nearest neighbour
        function near(list, at, ok) { for (var d = 1; d < list.length; d++) { if (list[at - d] && ok(list[at - d])) return list[at - d]; if (list[at + d] && ok(list[at + d])) return list[at + d]; } return null; }
        is.forEach(function (p, j) { if (!p.m) { var nb = near(is, j, function (o) { return o.m && !o.x; }); p.from = nb ? nb.m : null; } });
        was.forEach(function (w, j) { if (!w.to) { var nb = near(was, j, function (o) { return o.to && !o.x; }); w.into = nb ? nb.to : null; } });
        var dur = (slow ? .85 : .6) + 's', ease = ' cubic-bezier(.55, 0, .2, 1)';
        is.forEach(function (p) {
          p.n.style.transformOrigin = '0 0';
          if (p.m) { p.n.style.transform = moveTo(p, p.m.r, p.m.fs || p.fs); if (p.x) p.n.style.opacity = 0; }
          else if (p.from) { p.n.style.transform = 'translate(' + (p.from.r.left - p.r.left) + 'px,' + (p.from.r.top - p.r.top) + 'px) scale(' + (p.k === 'line' ? '0,1' : '.4') + ')'; p.n.style.opacity = 0; }
          else { p.n.style.transform = p.k === 'line' ? 'scale(0,1)' : 'scale(.4)'; p.n.style.opacity = 0; }
        });
        was.forEach(function (w) {
          w.n.style.transformOrigin = '0 0';
          if (w.to && !w.x) w.n.style.visibility = 'hidden';
        });
        now.getBoundingClientRect();
        requestAnimationFrame(function () {
          is.forEach(function (p) { p.n.style.transition = 'transform ' + dur + ease + ', opacity ' + dur + ' ease'; p.n.style.transform = ''; p.n.style.opacity = ''; });
          was.forEach(function (w) {
            if (w.to && !w.x) return;
            var t = w.to || w.into;
            w.n.style.transition = 'transform ' + dur + ease + ', opacity ' + dur + ' ease';
            w.n.style.transform = t ? moveTo(w, t.r, t.fs || w.fs) : 'scale(.4)';
            w.n.style.opacity = 0;
          });
          setTimeout(function () { if (old.parentNode) old.remove(); }, slow ? 900 : 650);
        });
      }
      function stage(el, frames, play) {
        clearTimeout(timer);
        var i = play && !CALM.matches ? 0 : frames.length - 1;
        (function next() {
          var last = i === frames.length - 1, html = frames[i].map(function (l) { return tex(l, true); }).join('');
          if (play) morph(el, html, true);
          else { el.innerHTML = '<div class="eq-f">' + html + '</div>'; fit(el.parentNode); }
          if (last && play) el.lastElementChild.classList.add('last');
          if (!last) { i++; timer = setTimeout(next, 1250); }
        })();
      }
      function plain(e) { var el = $('.eq-b .fx-e', out); clearTimeout(timer); lastKey = ''; if (el && el.dataset.st) { morph(el, main(e)); el.dataset.st = ''; } }
      // a letter tapped: the equation slides round to be about it, with no numbers
      function about(e, k, quiet) {
        var b = $('.eq-b', out), el = b && $('.fx-e', b); if (!el) return;
        var key = 'r:' + e.id + ':' + k; if (key === lastKey) return;
        lastKey = key; CUR = Tex(e.V);
        var steps = un(e.L).o === 'v' && un(e.L).n === k ? [] : isolate(e.L, e.R, k, !!e.more.pm && e.more.pm.indexOf(k) >= 0);
        if (!steps) { el.classList.remove('eq-no'); el.offsetWidth; el.classList.add('eq-no'); lastKey = ''; return; }
        TAP = true;
        var frames = steps.map(function (s) { return [CUR(s.L) + ' = ' + CUR(s.R)]; });
        if (!frames.length) frames = [[CUR(e.L) + ' = ' + CUR(e.R)]];
        TAP = false;
        el.dataset.st = '1';
        stage(el, frames, !quiet);
      }
      function work(e, quiet) {
        var b = $('.eq-b', out), a = b && $('.eq-a', b); if (!a || !e.L) return;
        if (!st.solver) { a.innerHTML = ''; if (target) about(e, target, quiet); else plain(e); return; }
        var known = {}, empty = [], bad = '';
        e.V._order.forEach(function (id) {
          if (e.more.only === id) { empty.push(id); return; }
          var raw = (vals[id] || '').trim();
          if (!raw) { empty.push(id); return; }
          var x = read(raw, e.V[id]); if (!isFinite(x) && !bad) bad = 'Can’t read “' + esc(raw) + '” for ' + esc(e.V[id].what) + '. Type a number' + (e.V[id].unit ? ' in ' + tex(unit(e.V[id].unit).replace(/^\\ /, '')) : '') + '.'; known[id] = x;
        });
        if (bad) { plain(e); a.innerHTML = '<p class="soft">' + bad + '</p>'; lastKey = ''; return; }
        if (empty.length !== 1 && target && empty.indexOf(target) >= 0) { a.innerHTML = ''; about(e, target, quiet); return; }
        if (empty.length !== 1) { plain(e); a.innerHTML = '<p class="soft">' + (empty.length ? 'Fill in all but one: the empty one is worked out.' : 'Leave one empty to work it out.') + '</p>'; lastKey = ''; return; }
        CUR = Tex(e.V);
        var k = empty[0], v = e.V[k], pm = !!e.more.pm && e.more.pm.indexOf(k) >= 0, steps = isolate(e.L, e.R, k, pm);
        var key = e.id + ':' + k, again = key !== lastKey, shown = lastKey === 'r:' + e.id + ':' + k; lastKey = key;
        // already rearranged for it (tapped): only the numbers go in
        var frames = steps && !shown ? steps.map(function (s) { return [CUR(s.L) + ' = ' + CUR(s.R)]; }) : [];
        // the answer, with the numbers put in
        var ans = [], lines = [];
        [[e.L, e.R], e.L2 ? [e.L2, e.R2] : null].forEach(function (pair) {
          if (!pair) return;
          var st2 = steps ? isolate(pair[0], pair[1], k, pm) : null, xs, expr = null;
          if (st2 && st2.length) expr = strip(st2[st2.length - 1].R);
          else if (count(pair[0], k) === 1 && un(pair[0]).o === 'v') expr = pair[1];
          if (!expr) xs = numeric(e, known, k);
          else {
            xs = [value(expr, known, e.more.deg)];
            if (pm) { known._pm = -1; var other = value(expr, known, e.more.deg); delete known._pm; if (other !== xs[0]) xs.push(other); }
            // inverse sine only gives the acute angle: the obtuse one is shown too when it makes a triangle
            var ob = e.more.obtuse && e.more.obtuse[k];
            if (ob && xs[0] > 0 && xs[0] < 89.9999 && (ob === true || 180 - xs[0] + known[ob] < 180)) xs.push(180 - xs[0]);
          }
          var x = xs.length && xs.every(isFinite) ? xs[0] : NaN;
          var is = '\\htmlClass{eq-res}{' + (isFinite(x) ? xs.map(function (y) { return texNum(y) + unit(v.unit); }).join('\\text{ or }') : '\\text{no answer}') + '}';
          if (expr && un(expr).o !== 'v') lines.push(CUR({ o: 'v', n: k }) + ' = ' + Tex(e.V)(put(expr, known)) + ' \\htmlClass{eq-res}{=} ' + is);
          else lines.push(CUR({ o: 'v', n: k }) + ' = ' + is);
          ans.push(x);
        });
        if (e.L2 && ans.length === 2 && ans.every(function (x) { return !isFinite(x); })) lines = ['\\text{No answers: } b^2 - 4ac \\text{ is less than } 0'];
        frames.push(lines);
        a.innerHTML = '';
        var el = $('.fx-e', b); el.dataset.st = '1';
        stage(el, frames, again && !quiet);
      }
      box.querySelector('.tl-search').addEventListener('input', function (ev) { q = ev.target.value.trim().toLowerCase(); draw(); });
      box.querySelector('.tl-search').addEventListener('keydown', function (ev) {
        if (ev.key !== 'Enter' || !q) return;
        ev.preventDefault();
        var first = $('.fx-n', out); if (first && open !== first.dataset.o) first.click();
      });
      out.addEventListener('keydown', function (ev) {
        var i = ev.key === 'Enter' && ev.target.closest('.eq-s input'); if (!i) return;
        ev.preventDefault();
        var all = $$('.eq-s input', out), n = all.indexOf(i), rest = all.slice(n + 1).concat(all.slice(0, n)).filter(function (x) { return !x.value.trim(); });
        // one box is left empty to be worked out, so only go on while more than one is
        if (rest.length > 1) rest[0].focus(); else i.blur();
      });
      T.onSeg(box, function (k, v) { st.sub = v; T.save('eq', st); open = null; draw(); });
      out.addEventListener('click', function (ev) {
        // a tapped letter: by where the tap is, as KaTeX's fraction parts lie over each other
        var t = null, fe = ev.target.closest('.fx-e');
        if (fe) {
          var best = 1e9;
          $$('.eq-f:not(.eq-gone) [data-v], :scope > .katex-display [data-v]', fe).forEach(function (v) {
            $$('span', v).concat([v]).forEach(function (g) {
              if (g.firstElementChild) return;
              var r = g.getBoundingClientRect(), pad = 6;
              if (ev.clientX >= r.left - pad && ev.clientX <= r.right + pad && ev.clientY >= r.top - pad && ev.clientY <= r.bottom + pad) {
                var d = Math.abs(ev.clientX - (r.left + r.right) / 2) + Math.abs(ev.clientY - (r.top + r.bottom) / 2);
                if (d < best) { best = d; t = v; }
              }
            });
          });
        }
        if (t) {
          var e = ALL.filter(function (x) { return x.id === open; })[0]; if (!e || !e.V[t.dataset.v]) return;
          target = t.dataset.v;
          if (st.solver) { vals[target] = ''; var i = $('.eq-s input[name="' + target + '"]', out); if (i) i.value = ''; }
          work(e);
          return;
        }
        var n = ev.target.closest('.fx-n'); if (!n) return;
        open = open === n.dataset.o ? null : n.dataset.o; vals = {}; target = null; lastKey = ''; draw();
        var f = $('.eq-s input', out); if (f && st.solver && !matchMedia('(hover: none)').matches) f.focus({ preventScroll: true });
        // on a phone, one opened above closing moves this one: keep its name in view
        var row = !SIDE.matches && open && $('.fx-r.on', out);
        if (row && row.getBoundingClientRect().top < 60) window.scrollBy(0, row.getBoundingClientRect().top - 70);
      });
      out.addEventListener('input', function (ev) {
        var i = ev.target.closest('.eq-s input'); if (!i) return;
        vals[i.name] = i.value;
        var e = ALL.filter(function (x) { return x.id === open; })[0]; if (e) work(e);
      });
      out.addEventListener('submit', function (ev) { ev.preventDefault(); });
      // Print: pick the sets, then a PDF of their equations opens (made here, kept for an hour by /api/print like a mock paper)
      box.addEventListener('click', function (ev) {
        if (!ev.target.closest('[data-a=print]')) return;
        var d = document.createElement('dialog'); d.className = 'eq-dlg';
        d.innerHTML = '<form method="dialog"><h2>Print equations</h2><p class="soft">Which sets?</p>' + Object.keys(SUBJECTS).map(function (k) {
          return '<label class="eq-pick"><input type="checkbox" name="s" value="' + esc(k) + '"' + (k === st.sub ? ' checked' : '') + '> ' + esc(k) + '</label>';
        }).join('') + '<p class="eq-dlg-b"><button type="submit" class="tl-btn" value="go">Open the PDF</button><button type="submit" class="tl-btn soft" value="">Cancel</button></p><p class="soft eq-dlg-m" aria-live="polite"></p></form>';
        document.body.appendChild(d); d.showModal();
        d.addEventListener('close', function () { d.remove(); });
        d.querySelector('form').addEventListener('submit', function (sev) {
          if (!sev.submitter || sev.submitter.value !== 'go') return;
          sev.preventDefault();
          var sets = $$('input[name=s]:checked', d).map(function (i) { return i.value; }), msg = $('.eq-dlg-m', d);
          if (!sets.length) { msg.textContent = 'Tick at least one.'; return; }
          var phone = matchMedia('(hover: none)').matches, tab = null;
          if (!phone) try { tab = window.open('', '_blank'); if (tab) { tab.document.write('<!doctype html><meta charset="utf-8"><title>Making the PDF…</title><body style="margin:0;height:100vh;display:grid;place-items:center;font:16px system-ui,sans-serif;color:#333"><p>Making the PDF…</p></body>'); tab.document.close(); } } catch (err) { tab = null; }
          msg.textContent = 'Making the PDF…'; sev.submitter.disabled = true;
          pdfOf(sets).then(function (blob) {
            return fetch('/api/print', { method: 'POST', credentials: 'same-origin', body: blob, headers: { 'content-type': 'application/pdf', 'x-name': sets.join('-').toLowerCase() + '-equations.pdf' } })
              .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
                var url = j && j.url ? j.url : URL.createObjectURL(blob);
                if (tab) tab.location.href = url; else location.href = url;
                d.close();
              });
          }).catch(function () { if (tab) tab.close(); msg.textContent = 'The PDF couldn’t be made. Try again.'; sev.submitter.disabled = false; });
        });
      });
      re = function () { draw(); };
      SIDE.addEventListener ? SIDE.addEventListener('change', re) : SIDE.addListener(re);
      var w = 0, ro = window.ResizeObserver ? new ResizeObserver(function () { if (box.clientWidth !== w) { w = box.clientWidth; fit(box); } }) : null;
      if (ro) ro.observe(box);
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(box); });
      unfit = function () { if (ro) ro.disconnect(); };
      draw();
    }, function (err) { box.innerHTML = '<p class="tl-err">' + esc(err.message) + '</p>'; });
    return function () { if (unfit) unfit(); if (re) { SIDE.removeEventListener ? SIDE.removeEventListener('change', re) : SIDE.removeListener(re); } };
  } });

  // for testing: the steps for one equation, as LaTeX
  T.eqSteps = function (name, k) { var e = ALL.filter(function (x) { return x.name === name; })[0]; CUR = Tex(e.V); var s = isolate(e.L, e.R, k); return s && s.map(function (x) { return x.say.replace(/\$([^$]*)\$/g, '[$1]') + ' :: ' + CUR(x.L) + ' = ' + CUR(x.R); }); };
  T.eqAll = ALL;
  T.eqValue = value; T.eqIsolate = isolate; T.eqStrip = strip;
  T.eqShow = { load: katex, tex: tex, eq: texEq, solve: function (e, x) { CUR = Tex(e.V); return isolate(e.L, e.R, x, !!e.more.pm && e.more.pm.indexOf(x) >= 0); } };   // for Equation recall
})(window.JBR_TOOLS);
