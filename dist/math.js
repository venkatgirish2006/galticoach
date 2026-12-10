/* Exact arithmetic for linear equations in one variable. */
(function () {
  'use strict';

  class InputError extends Error {
    constructor(en, hi) {
      super(en);
      this.hi = hi;
    }
  }

  function syntaxError() {
    return new InputError(
      'Check the operators and brackets. For example, write 2(x + 3) = 10.',
      'Operators aur brackets check karo. Jaise, 2(x + 3) = 10 likho.'
    );
  }

  class Fraction {
    constructor(numerator, denominator = 1n) {
      if (denominator === 0n) {
        throw new InputError('Division by zero is undefined. Check the denominator.', 'Zero se divide nahi kar sakte. Denominator check karo.');
      }
      let a = numerator < 0n ? -numerator : numerator;
      let b = denominator < 0n ? -denominator : denominator;
      while (b !== 0n) {
        [a, b] = [b, a % b];
      }
      const divisor = denominator < 0n ? -a : a;
      this.n = numerator / divisor;
      this.d = denominator / divisor;
    }
    static fromDecimal(text) {
      const [whole, decimals = ''] = text.split('.');
      return new Fraction(BigInt((whole || '0') + decimals), 10n ** BigInt(decimals.length));
    }
    add(other) { return new Fraction(this.n * other.d + other.n * this.d, this.d * other.d); }
    sub(other) { return new Fraction(this.n * other.d - other.n * this.d, this.d * other.d); }
    mul(other) { return new Fraction(this.n * other.n, this.d * other.d); }
    div(other) { return new Fraction(this.n * other.d, this.d * other.n); }
    equals(other) { return this.n === other.n && this.d === other.d; }
    toString() { return this.d === 1n ? String(this.n) : this.n + '/' + this.d; }
  }

  const zero = new Fraction(0n);
  const one = new Fraction(1n);
  const minusOne = new Fraction(-1n);

  // Each expression keeps its shape for hints and its exact coefficients in ax + b.
  function binary(op, left, right) {
    let a, b;
    switch (op) {
      case '+':
        a = left.a.add(right.a);
        b = left.b.add(right.b);
        break;
      case '-':
        a = left.a.sub(right.a);
        b = left.b.sub(right.b);
        break;
      case '*':
        if (left.a.n !== 0n && right.a.n !== 0n) {
          throw new InputError('Use a linear equation. Multiplying x terms creates a higher power.', 'Linear equation likho. Do x waale terms ko multiply karne se higher power ban jaati hai.');
        }
        a = left.a.mul(right.b).add(right.a.mul(left.b));
        b = left.b.mul(right.b);
        break;
      case '/':
        if (right.a.n !== 0n) {
          throw new InputError('Use a number as the divisor. This workspace checks linear equations.', 'Kisi number se divide karo. Yahan linear equations check hoti hain.');
        }
        a = left.a.div(right.b);
        b = left.b.div(right.b);
        break;
    }
    return {op, left, right, a, b, hasX: left.hasX || right.hasX};
  }

  function number(value) {
    return {op: 'number', a: zero, b: value, hasX: false};
  }

  function tokenize(text) {
    const tokens = [];
    const pattern = /\s+|(?:\d+(?:\.\d*)?|\.\d+)|[x()+*/=\-]|./gu;
    for (const match of text.matchAll(pattern)) {
      const token = match[0];
      if (/^\s+$/.test(token)) continue;
      if (!/^(?:\d+(?:\.\d*)?|\.\d+|[x()+*/=\-])$/.test(token)) {
        throw new InputError('Use x, numbers, brackets and the operators +, −, × or ÷.', 'x, numbers, brackets aur +, −, × ya ÷ operators use karo.');
      }
      tokens.push(token);
    }
    return tokens;
  }

  function parseSide(tokens) {
    let i = 0;
    function atom() {
      const token = tokens[i++];
      if (token === '+') return atom();
      if (token === '-') return binary('*', number(minusOne), atom());
      if (token === 'x') return {op: 'x', a: one, b: zero, hasX: true};
      if (token === '(') {
        const result = sum();
        if (tokens[i++] !== ')') throw syntaxError();
        return result;
      }
      if (token && /^[\d.]/.test(token)) return number(Fraction.fromDecimal(token));
      throw syntaxError();
    }
    function product() {
      let result = atom();
      while (i < tokens.length) {
        const op = tokens[i];
        if (op === '*' || op === '/') {
          i++;
          result = binary(op, result, atom());
        } else if (op === '(' || op === 'x') {
          result = binary('*', result, atom());
        } else {
          break;
        }
      }
      return result;
    }
    function sum() {
      let result = product();
      while (tokens[i] === '+' || tokens[i] === '-') {
        const op = tokens[i++];
        result = binary(op, result, product());
      }
      return result;
    }
    const result = sum();
    if (i !== tokens.length) throw syntaxError();
    return result;
  }

  function equation(input) {
    if (typeof input !== 'string' || !input.trim()) {
      throw new InputError('Type an equation with both sides, such as 3x = 12.', 'Dono sides ke saath equation likho, jaise 3x = 12.');
    }
    if (input.length > 300) {
      throw new InputError('Keep each line within 300 characters.', 'Har line 300 characters ke andar rakho.');
    }
    const tokens = tokenize(input.toLowerCase().replace(/[−–]/g, '-').replace(/[×·⋅]/g, '*').replace(/÷/g, '/'));
    const equals = tokens.indexOf('=');
    if (equals <= 0 || equals !== tokens.lastIndexOf('=') || equals === tokens.length - 1) {
      throw new InputError('Write one equals sign with an expression on each side.', 'Ek equals sign likho aur uski dono taraf expression likho.');
    }
    const left = parseSide(tokens.slice(0, equals));
    const right = parseSide(tokens.slice(equals + 1));
    const coefficient = left.a.sub(right.a);
    const solution = coefficient.n !== 0n ? right.b.sub(left.b).div(coefficient) : null;
    return {left, right, solution, text: tokens.join('')};
  }

  function singleSolution(input) {
    const parsed = equation(input);
    if (!parsed.solution) {
      throw new InputError('Start with an equation that gives x exactly one value.', 'Aisi equation se shuru karo jisme x ki ek hi value ho.');
    }
    return parsed;
  }

  function validateStart(input) {
    try {
      singleSolution(input);
      return {ok: true, en: '', hi: ''};
    } catch (err) {
      if (!(err instanceof InputError)) throw err;
      return {ok: false, en: err.message, hi: err.hi};
    }
  }

  function equivalentExpression(first, second) {
    return first.a.equals(second.a) && first.b.equals(second.b);
  }

  // Match the specific mistake k(A ± B) → kA ± B or A ± kB.
  function incompleteDistribution(before, after) {
    if (before.op !== '*') return null;
    const factor = before.left.hasX ? before.right : before.left;
    const terms = factor === before.left ? before.right : before.left;
    if (factor.hasX || !['+', '-'].includes(terms.op)) return null;
    const onlyFirst = binary(terms.op, binary('*', factor, terms.left), terms.right);
    const onlySecond = binary(terms.op, terms.left, binary('*', factor, terms.right));
    return equivalentExpression(onlyFirst, after) || equivalentExpression(onlySecond, after) ? factor.b.toString() : null;
  }

  function mismatch(previous, next) {
    const lhsUnchanged = equivalentExpression(previous.left, next.left);
    const rhsUnchanged = equivalentExpression(previous.right, next.right);
    if (lhsUnchanged || rhsUnchanged) {
      const before = lhsUnchanged ? previous.right : previous.left;
      const after = lhsUnchanged ? next.right : next.left;
      const factor = incompleteDistribution(before, after);
      if (factor !== null) {
        return {status: 'retry', reason: 'distribution', en: 'When you expand the bracket, which terms inside should be multiplied by ' + factor + '?', hi: 'Bracket kholte waqt ' + factor + ' ko andar ke kin terms se multiply karoge?'};
      }
      return {status: 'retry', reason: 'one_side', en: 'Only one side changed value. If you are simplifying, check that side. If you applied an operation, did you apply it to both sides?', hi: 'Sirf ek side ki value badli hai. Simplify kiya toh us side ki calculation dekho. Koi operation kiya toh kya dono sides par kiya?'};
    }
    const leftChange = binary('-', next.left, previous.left);
    const rightChange = binary('-', next.right, previous.right);
    if (leftChange.a.n === 0n && rightChange.a.n === 0n && leftChange.b.equals(minusOne.mul(rightChange.b))) {
      return {status: 'retry', reason: 'balance_sign', en: 'You added an amount on one side and subtracted it on the other. Which operation keeps both sides balanced?', hi: 'Ek side par add hua aur doosri par subtract. Balance rakhne ke liye dono taraf kaunsa operation karoge?'};
    }
    return {status: 'retry', reason: 'other', en: 'This step changes which value of x works. Compare the two lines and check the signs and operations on both sides.', hi: 'Is step se x ki sahi value badal rahi hai. Dono lines ko mila kar signs aur dono sides ke operations check karo.'};
  }

  function checkStep(previousInput, nextInput) {
    try {
      const previous = singleSolution(previousInput);
      const next = equation(nextInput);
      if (!next.solution || !previous.solution.equals(next.solution)) return mismatch(previous, next);
      if ((next.left.op === 'x' && !next.right.hasX) || (next.right.op === 'x' && !next.left.hasX)) {
        return {status: 'solved', en: 'You isolated x and kept the equation balanced. Nicely solved!', hi: 'Tumne x ko akela kar diya aur equation balanced rakhi. Sahi solve kiya!'};
      }
      if (previous.text === next.text) {
        return {status: 'retry', reason: 'repeat', en: 'This is the same line. Try simplifying a side or applying an operation to both sides.', hi: 'Yeh wahi line hai. Ek side simplify karo ya dono sides par ek hi operation karo.'};
      }
      return {status: 'correct', en: 'Your step keeps the same solution. What could you simplify next?', hi: 'Is step mein solution wahi hai. Ab kya simplify kar sakte ho?'};
    } catch (err) {
      if (!(err instanceof InputError)) throw err;
      return {status: 'invalid', en: err.message, hi: err.hi};
    }
  }

  // Read-only symbolic features for the optional, browser-local hint model.
  function describe(input) {
    function describeSide(side) {
      let variableTerms = 0;
      let constantTerms = 0;
      function visit(term) {
        if (term.op === '+' || term.op === '-') {
          visit(term.left);
          visit(term.right);
        } else if (term.hasX) {
          variableTerms++;
        } else {
          constantTerms++;
        }
      }
      visit(side);
      return {a: side.a.toString(), b: side.b.toString(), variableTerms, constantTerms, isolatedX: side.op === 'x'};
    }
    try {
      const parsed = equation(input);
      return [describeSide(parsed.left), describeSide(parsed.right)];
    } catch (err) {
      if (!(err instanceof InputError)) throw err;
      return null;
    }
  }

  const api = {validateStart, checkStep, describe};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiMath = api;
})();
