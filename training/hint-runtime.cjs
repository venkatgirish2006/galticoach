/* Shared browser inference and offline training features. */
(function () {
  'use strict';
  const math = typeof module !== 'undefined' && module.exports ? require('../dist/math.js') : window.GaltiMath;
  const prompts = {
    coefficients: {
      en: 'Look at the x terms you combined. What do their coefficients add up to when you keep each sign?',
      hi: 'Jo x waale terms tumne jode, unke coefficients ko signs ke saath jodne par kya milta hai?'
    },
    constants: {
      en: 'Look at the numbers without x. What total do you get if you keep the sign in front of each one?',
      hi: 'Jin numbers mein x nahi hai, unke aage ka sign saath rakho. Ab unka total kya hai?'
    },
    division: {
      en: 'Look at the coefficient of x before this step. What should you divide both sides by to leave x on its own?',
      hi: 'Pichhli line mein x ka coefficient dekho. x ko akela karne ke liye dono taraf kis number se divide karoge?'
    }
  };

  function admissible(base) {
    return base.status === 'retry' && (base.reason === 'one_side' || base.reason === 'other');
  }

  function features(before, after) {
    const diff = before.map((side, i) => {
      const next = after[i];
      return {
        changedA: side.a !== next.a, changedB: side.b !== next.b,
        fewerX: next.variableTerms < side.variableTerms,
        fewerConstants: next.constantTerms < side.constantTerms,
        moreX: next.variableTerms > side.variableTerms,
        moreConstants: next.constantTerms > side.constantTerms,
        multipleX: side.variableTerms > 1, multipleConstants: side.constantTerms > 1
      };
    });
    const any = key => diff.some(side => side[key]);
    const count = key => diff.filter(side => side[key]).length;
    return [
      count('changedA') === 1, count('changedA') === 2,
      count('changedB') === 1, count('changedB') === 2,
      diff.some(s => !s.changedA && !s.changedB), any('fewerX'), any('fewerConstants'),
      any('moreX'), any('moreConstants'), any('multipleX'), any('multipleConstants'),
      before.some(s => s.isolatedX), after.some(s => s.isolatedX),
      before.every(s => s.a === '0' || s.b === '0'),
      before.some(s => s.variableTerms === 0), after.some(s => s.variableTerms === 0),
      after.every(s => s.variableTerms + s.constantTerms <= 1)
    ].map(Number);
  }

  // Replaced with the fitted parameters by train.cjs.
  const model = /* MODEL */ null;
  function bind(fitted) {
    const known = new Set(fitted.seen);
    function predict(vector) {
      if (!known.has(vector.join(''))) return null;
      let node = fitted.tree;
      while (node.f !== undefined) node = vector[node.f] ? node.y : node.n;
      return node.count >= fitted.minSupport && node.p >= fitted.purity && prompts[node.label] ? node.label : null;
    }
    function suggest(previous, next, result) {
      const base = result || math.checkStep(previous, next);
      if (!admissible(base) || /[()]/.test(previous + next)) return null;
      const before = math.describe(previous), after = math.describe(next);
      if (!before || !after) return null;
      const label = predict(features(before, after));
      return label ? {label, ...prompts[label]} : null;
    }
    return {suggest};
  }
  if (typeof module !== 'undefined' && module.exports) {
    // The training template lives one level below the project; the emitted browser
    // file lives beside math.js. Its require path is rewritten during packaging.
    module.exports = model ? bind(model) : {features, bind};
  } else {
    window.GaltiHints = bind(model);
  }
})();
