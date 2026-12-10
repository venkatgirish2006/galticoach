/* Exact expansion of a two-term bracket in a typed question or a reviewed photo. */
(function () {
  'use strict';
  const powers = ['', '', '²', '³'];
  const identities = {
    2: '(a + b)² = a² + 2ab + b²',
    3: '(a + b)³ = a³ + 3a²b + 3ab² + b³'
  };
  const fail = message => ({ok: false, wordProblem: true, message});
  const clarification = 'Check the power on the whole bracket. Use ² or ^2 for a square, or ³ or ^3 for a cube.';
  const formatError = 'Enter one two-term bracket with a square or cube, such as Expand (2x + 3y)^2. Each term can be a whole-number multiple of a letter, a letter, or a whole number.';

  function normalize(text) {
    return text.replace(/²/g, '^2').replace(/³/g, '^3').normalize('NFKC')
      .replace(/\\(?:left|right)\b/g, '').replace(/\^\s*\{([23])\}/g, '^$1')
      .replace(/[−–—]/g, '-').replace(/[\r\n\t ]+/g, ' ').trim();
  }

  // A labeled identity can resolve a flattened or missing power only when the
  // polynomial on its right agrees term-for-term with a square or cube.
  function knownFormula(raw, sign) {
    const s = raw.toLowerCase().replace(/\s+/g, '').replace(/[.;!?]+$/, '')
      .replace(/[×*·]/g, '').replace(/\^([23])/g, '$1');
    const side = s.split('=');
    if (side.length !== 2) return null;
    const left = side[0].match(/^\(a([+-])b\)([23]?)$/);
    if (!left || left[1] !== sign) return null;
    const rhs = sign === '+' ? ['a2+2ab+b2', 'a3+3a2b+3ab2+b3'] : ['a2-2ab+b2', 'a3-3a2b+3ab2-b3'];
    const exponent = rhs.indexOf(side[1]) + 2;
    return exponent >= 2 && (!left[2] || Number(left[2]) === exponent) ? exponent : null;
  }

  const wordToDigit = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
  function terms(text) {
    let s = text.trim().replace(/^the (?:binomial|expression|bracket)\s+/i, '');
    const relation = s.match(/^(?:the )?(sum of|difference (?:of|between)) (.+?) and (.+)$/i);
    if (relation) s = relation[2] + (/^sum/i.test(relation[1]) ? '+' : '-') + relation[3];
    s = s.replace(/\bplus\b/gi, '+').replace(/\b(?:minus|negative)\b/gi, '-')
      .replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, w => wordToDigit[w.toLowerCase()])
      .replace(/(\d)\s*[×*·]\s*(?=[a-z])/gi, '$1');
    // Do not turn two separate numbers or variables into a new coefficient.
    const term = '([+-]?(?:\\d{1,32}(?:\\s*[a-zA-Z])?|[a-zA-Z]))';
    const match = s.match(new RegExp('^' + term + '\\s*([+-])\\s*' + term + '$'));
    if (!match) return null;
    function read(value) {
      const bits = value.replace(/\s/g,'').match(/^([+-]?)(\d*)([a-zA-Z]?)$/);
      return {coef: (bits[1] === '-' ? -1n : 1n) * BigInt(bits[2] || 1), variable: bits[3]};
    }
    const a = read(match[1]), b = read(match[3]);
    if (match[2] === '-') b.coef = -b.coef;
    return {a,b,sign:match[2]};
  }

  function monomial(a, firstPower, b, secondPower, factor) {
    const letters = [a.variable.repeat(firstPower), b.variable.repeat(secondPower)].join('').split('').sort().join('');
    return {coef: BigInt(factor) * a.coef ** BigInt(firstPower) * b.coef ** BigInt(secondPower), letters};
  }

  function display(coef, letters) {
    if (coef === 0n) return '0';
    const absolute = coef < 0n ? -coef : coef;
    const vars = letters.replace(/([a-zA-Z])\1*/g, run => run[0] + (powers[run.length] || ''));
    return (coef < 0n ? '−' : '') + (absolute === 1n && vars ? '' : String(absolute)) + vars;
  }

  function combine(polynomial) {
    const combined = new Map();
    for (const {coef, letters} of polynomial) combined.set(letters, (combined.get(letters) || 0n) + coef);
    const values = [...combined].filter(([,coef]) => coef !== 0n).map(([letters,coef]) => display(coef, letters));
    return values.map((value, i) => !i ? value : value[0] === '−' ? ' − ' + value.slice(1) : ' + ' + value).join('') || '0';
  }

  function solve(input) {
    if (typeof input !== 'string' || input.length > 1600) return null;
    const cleanLines = input.replace(/(^|[\r\n])[ \t]*[eo]\s+(?=formula\s*[:=])/gi, '$1');
    const lines = normalize(cleanLines).split(/(?:[•●▪]\s*)?(?:use (?:the )?)?\bformula\s*[:=]\s*/i);
    let prompt = lines[0].trim().replace(/^(?:(?:problem|question|example)\s*\d*\s*[:.)-]|Q\.?\s*\d+\s*[:.)-]|\d+[.)])\s*/i,'')
      .replace(/[.?;]+$/, '').trim();
    const directive = /^(?:please\s+)?(?:expand(?:\s+and\s+simplify)?(?:\s+(?:the\s+)?(?:expression|binomial|bracket))?|(?:find|give|write|what is)\s+the\s+(?:binomial\s+)?expansion\s+of)\s*[: ,]*\s*/i;
    const asksExpansion = directive.test(prompt);
    if (asksExpansion) prompt = prompt.replace(directive, '');
    else if (/^(?:write|express)\s+.+\s+in expanded form$/i.test(prompt)) prompt = prompt.replace(/^(?:write|express)\s+|\s+in expanded form$/gi,'');
    else if (/^(?:find|calculate|what is) the (?:square|cube) of /i.test(prompt)) prompt = prompt.replace(/^(?:find|calculate|what is) /i,'');
    else if (!/^\([^()]+\)\s*\^\s*[23]$/.test(prompt)) return null;
    if (lines.length > 2) return fail('Read one expansion question and its formula at a time.');

    let wordPower = null;
    const named = prompt.match(/^(?:the\s+)?(square|cube)\s+of\s+(.+)$/i);
    if (named) {
      wordPower = named[1].toLowerCase() === 'square' ? 2 : 3;
      prompt = named[2];
    }
    const trailing = prompt.match(/\s+(squared|cubed|(?:raised\s+)?to the (?:power (?:of )?(?:two|three|2|3)|(?:second|third) power))$/i);
    if (trailing) {
      const p = /cubed|three|third|3/i.test(trailing[1]) ? 3 : 2;
      if (wordPower && p !== wordPower) return fail(clarification);
      wordPower = p;
      prompt = prompt.slice(0, trailing.index).trim();
    }
    let inner = prompt, explicit = null, flat = null;
    const bracket = prompt.match(/^\(([^()]+)\)\s*(.*)$/);
    if (bracket) {
      inner = bracket[1];
      const suffix = bracket[2].trim();
      if (/^\^\s*[23]$/.test(suffix)) explicit = Number(suffix.slice(-1));
      else if (/^[23]$/.test(suffix)) flat = Number(suffix);
      else if (suffix && !/^[\^'"’”‘“?]+$/.test(suffix)) return fail(formatError);
    } else if (!wordPower) return fail(formatError);
    if (explicit && wordPower && explicit !== wordPower) return fail(clarification);
    const pair = terms(inner);
    if (!pair) return fail(formatError);
    const formulaPower = lines.length === 2 ? knownFormula(lines[1], pair.sign) : null;
    const statedPower = explicit || wordPower;
    if ((statedPower && formulaPower && statedPower !== formulaPower) || (flat && (statedPower || formulaPower) && flat !== (statedPower || formulaPower))) return fail(clarification);
    const power = statedPower || formulaPower;
    const {a,b} = pair;
    const first = display(a.coef,a.variable), second = display(b.coef,b.variable);
    const originalBracket = '(' + first + (second.startsWith('−') ? ' − ' + second.slice(1) : ' + ' + second) + ')';
    if (!power) return {...fail(clarification), powerChoices: [2,3].map(n => 'Expand ' + originalBracket + '^' + n)};
    const eq = originalBracket + powers[power];
    const factors = power === 2 ? [1,2,1] : [1,3,3,1];
    const polynomial = factors.map((k,i) => monomial(a,power-i,b,i,k));
    const answer = combine(polynomial);
    const steps = [`Use ${identities[power]} with a = ${first} and b = ${second}.`];
    const renderFactor = (term,n) => n ? '(' + term + ')' + (powers[n] || '') : '';
    polynomial.forEach(({coef,letters},i) => {
      const parts = (factors[i] === 1 ? '' : String(factors[i])) + renderFactor(first,power-i) + renderFactor(second,i);
      steps.push(parts + ' = ' + display(coef,letters) + '.');
    });
    steps.push('Add the terms and collect any like terms to get ' + answer + '.');
    const interpretation = statedPower
      ? 'Expand the ' + (power === 2 ? 'square' : 'cube') + ' of the entire bracket.'
      : 'The power on the bracket is unclear. The labeled formula matches a ' + (power === 2 ? 'square' : 'cube') + ', so this solution uses power ' + power + '.';
    return {ok:true, topic:'Binomial expansion', interpretation, equation:eq, steps, answer};
  }
  const api = {solve};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiExpansion = api;
})();
