// Worked solutions for short geometry and arithmetic progression questions.
(function () {
  'use strict';

  const byLevel = {
    c9: {
      coverage: 'Triangle area from three sides (Heron’s formula)',
      items: [
        {title: 'Area from three sides', question: 'Find the area of a triangle with sides 13 cm, 14 cm and 15 cm.'}
      ]
    },
    c10: {
      coverage: 'Nth term and sum of an arithmetic progression',
      items: [
        {title: 'Nth term of an AP', question: 'Find the 12th term of the AP 4, 7, 10, ...'},
        {title: 'Sum of an AP', question: 'Find the sum of the first 20 terms of the AP 3, 8, 13, ...'}
      ]
    },
    i1: {
      coverage: 'Distance, midpoint and slope from two coordinates',
      items: [
        {title: 'Distance between points', question: 'Find the distance between (2, -1) and (5, 3).'},
        {title: 'Slope of a line', question: 'Find the slope of the line through (-1, 4) and (3, 2).'},
        {title: 'Midpoint of a segment', question: 'Find the midpoint of (1, 2) and (6, 8).'}
      ]
    }
  };

  const numberToken = '[+-]?(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
  const supportedNumber = new RegExp('^' + numberToken + '$');
  const fmt = value => String(Number(value.toPrecision(11)));
  const fail = message => ({ok: false, message});

  function triangle(text) {
    if (!/\btriangle\b/.test(text) || !/\barea\b/.test(text)) return null;
    const sides = text.match(/^(?:(?:find|calculate|work out)\s+(?:the\s+)?)?(?:area of (?:a |the )?triangle (?:with sides(?: of lengths?)?|whose sides are|having sides)|triangle area\s*[:,]?)\s+(.+)$/);
    const guide = 'Enter the three side lengths in one unit. For example, “Find the area of a triangle with sides 13 cm, 14 cm and 15 cm.”';
    if (!sides) return fail(guide);
    const parts = sides[1].replace(/,?\s+and\s+/g, ',').split(',').map(part => part.trim());
    const sidePattern = new RegExp('^(' + numberToken + ')\\s*(mm|cm|km|m)?$');
    const parsed = parts.map(part => part.match(sidePattern));
    if (parsed.length !== 3 || parsed.some(match => !match)) return fail(guide);
    const units = new Set(parsed.map(match => match[2]).filter(Boolean));
    if (units.size > 1) return fail('Convert all three side lengths to the same unit, then try again.');
    const lengths = parsed.map(match => Number(match[1]));
    if (lengths.some(value => !(value > 0 && value <= 1e6))) return fail('Use positive side lengths no greater than 1,000,000.');
    const [small, middle, large] = [...lengths].sort((a, b) => a - b);
    if (small + middle <= large + 1e-14 * large) return fail('These lengths do not form a triangle. The two shorter sides must add up to more than the longest side.');
    const [a, b, c] = lengths;
    const semi = (a + b + c) / 2;
    const area = Math.sqrt(semi * (semi-a) * (semi-b) * (semi-c));
    const unit = units.size ? ' ' + [...units][0] + '²' : ' square units';
    const exact = Number.isSafeInteger(area);
    return {ok:true, answer:'Area ' + (exact ? '= ' : '≈ ') + fmt(area) + unit, steps:[
      'Add the sides and divide by 2 to get the semiperimeter s = (' + lengths.map(fmt).join(' + ') + ')/2 = ' + fmt(semi) + '.',
      'Heron’s formula gives A = √[s(s − a)(s − b)(s − c)].',
      'Substitute the four factors: A = √(' + [semi,semi-a,semi-b,semi-c].map(fmt).join(' × ') + ') ' + (exact ? '= ' : '≈ ') + fmt(area) + unit + '.'
    ]};
  }

  function progression(text) {
    const normalized = text.replace(/\ba\.\s*p\b\.?/g, 'ap');
    if (!/\b(?:ap|arithmetic progression|arithmetic sequence)\b/.test(normalized)) return null;
    const match = normalized.match(/^(?:(?:find|calculate|work out) (?:the )?)?(?:(\d+)(?:st|nd|rd|th) term|sum of (?:the )?first (\d+) terms) (?:of|in) (?:the |an )?(?:ap|arithmetic progression|arithmetic sequence)\s*[:,]?\s+(.+)$/);
    const guide = 'Enter the term number and at least three terms. For example, “Find the 12th term of the AP 4, 7, 10, ...”';
    if (!match) return fail(guide);
    const n = Number(match[1] || match[2]);
    if (!Number.isSafeInteger(n) || n < 1 || n > 1e6) return fail('Use a positive term number up to 1,000,000.');
    const rawTerms = match[3].replace(/,?\s*\.{2,}$/, '').split(',').map(item => item.trim());
    if (rawTerms.length < 3 || rawTerms.some(item => !supportedNumber.test(item))) return fail(guide);
    const terms = rawTerms.map(Number);
    if (terms.some(value => Math.abs(value) > 1e6)) return fail('Use terms with magnitude no greater than 1,000,000.');
    const a = terms[0], d = terms[1] - a;
    if (terms.some((value, i) => i > 1 && Math.abs(value - terms[i-1] - d) > 1e-9)) {
      return fail('Check the sequence. The differences between consecutive terms must be equal for an AP.');
    }
    const last = a + (n - 1) * d;
    const steps = ['The first term a = ' + fmt(a) + '. The common difference d = ' + fmt(terms[1]) + ' − (' + fmt(a) + ') = ' + fmt(d) + '.',
      'Use aₙ = a + (n − 1)d. For n = ' + n + ', the term is ' + fmt(a) + ' + (' + n + ' − 1) × (' + fmt(d) + ') = ' + fmt(last) + '.'];
    if (match[1]) return {ok:true, answer:'Term ' + n + ' = ' + fmt(last), steps};
    const sum = n * (a + last) / 2;
    steps.push('Add the first and last terms, then multiply by n/2: S = ' + n + ' × (' + fmt(a) + ' + ' + fmt(last) + ')/2 = ' + fmt(sum) + '.');
    return {ok:true, answer:'Sum = ' + fmt(sum), steps};
  }

  function coordinates(text) {
    if (!/\b(distance|midpoint|slope)\b/.test(text)) return null;
    const point = '\\(\\s*(' + numberToken + ')\\s*,\\s*(' + numberToken + ')\\s*\\)';
    const pattern = new RegExp('^(?:(?:find|calculate|work out) (?:the )?)?(distance|midpoint|slope) (?:of the (?:line(?: segment)?|segment) (?:through|joining|between)|of|between|through) (?:the (?:points )?|points )?(?:[a-z]\\s*)?' + point + '\\s*(?:,?\\s*and|to|,)\\s*(?:[a-z]\\s*)?' + point + '$');
    const match = text.match(pattern);
    if (!match) return fail('Give two points, for example “Find the midpoint of (1, 2) and (6, 8).”');
    const [x1, y1, x2, y2] = match.slice(2).map(Number);
    if ([x1,y1,x2,y2].some(value => Math.abs(value) > 1e6)) return fail('Use coordinates with magnitude no greater than 1,000,000.');
    if (match[1] === 'midpoint') {
      const answer = '(' + fmt((x1+x2)/2) + ', ' + fmt((y1+y2)/2) + ')';
      return {ok:true, answer:'Midpoint = ' + answer, steps:[
        'Average the x coordinates: (' + fmt(x1) + ' + ' + fmt(x2) + ')/2 = ' + fmt((x1+x2)/2) + '.',
        'Average the y coordinates: (' + fmt(y1) + ' + ' + fmt(y2) + ')/2 = ' + fmt((y1+y2)/2) + '.'
      ]};
    }
    const dx=x2-x1, dy=y2-y1;
    const steps = ['Horizontal change Δx = ' + fmt(x2) + ' − (' + fmt(x1) + ') = ' + fmt(dx) + '. Vertical change Δy = ' + fmt(y2) + ' − (' + fmt(y1) + ') = ' + fmt(dy) + '.'];
    if (match[1] === 'distance') {
      const squared = dx*dx + dy*dy;
      const length = Math.sqrt(squared);
      steps.push('Use the distance formula d = √[(Δx)² + (Δy)²] = √' + fmt(squared) + '.');
      const display = Number.isSafeInteger(length) ? fmt(length) : '√' + fmt(squared) + ' ≈ ' + fmt(length);
      return {ok:true, answer:'Distance = ' + display + ' units', steps};
    }
    if (dx === 0) {
      if (dy === 0) return fail('The points coincide. Two distinct points are needed to define a unique line.');
      steps.push('A vertical line has Δx = 0, so the quotient Δy/Δx is undefined.');
      return {ok:true, answer:'Undefined slope (vertical line)', steps};
    }
    const slope = dy/dx;
    let slopeText = fmt(slope);
    if (Number.isSafeInteger(dx) && Number.isSafeInteger(dy) && !Number.isSafeInteger(slope)) {
      let numerator = Math.abs(dy), denominator = Math.abs(dx);
      while (denominator) [numerator, denominator] = [denominator, numerator % denominator];
      slopeText = fmt(Math.sign(dx) * dy / numerator) + '/' + fmt(Math.abs(dx) / numerator);
    }
    steps.push('Divide the vertical change by the horizontal change: m = Δy/Δx = ' + fmt(dy) + '/(' + fmt(dx) + ').');
    return {ok:true, answer:'Slope = ' + slopeText, steps};
  }

  function solve(input, level) {
    const text = String(input).trim().toLowerCase().replace(/[−–]/g,'-').replace(/…/g,'...').replace(/\s+/g,' ').replace(/[?.]$/, '');
    if (level === 'c9') return triangle(text);
    if (level === 'c10') return progression(text);
    if (level === 'i1') return coordinates(text);
    return null;
  }
  const api = {byLevel, solve};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiExtra = api;
})();
