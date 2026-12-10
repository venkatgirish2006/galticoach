/* Shared browser inference and offline training features. */
(function () {
  'use strict';
  const math = typeof module !== 'undefined' && module.exports ? require('./math.js') : window.GaltiMath;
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
  const model = {"tree":{"f":1,"y":{"label":"other","p":1,"count":249},"n":{"f":3,"y":{"label":"balance_sign","p":1,"count":249},"n":{"f":12,"y":{"label":"division","p":1,"count":242},"n":{"f":8,"y":{"f":13,"y":{"f":10,"y":{"label":"one_side","p":1,"count":22},"n":{"label":"one_side","p":0.9411764705882353,"count":51}},"n":{"label":"one_side","p":1,"count":179}},"n":{"f":0,"y":{"label":"coefficients","p":1,"count":91},"n":{"label":"constants","p":1,"count":100}}}}}},"minSupport":8,"purity":0.9,"seen":["00010000100000000","00010000100000110","00010000101000000","00010000101000110","00010000101001110","00010000110000000","00010000110000110","00010000110001000","00010000110001110","00010000111001110","00101000100000000","00101000100000110","00101000101000000","00101000101000110","00101000101001110","00101000110000000","00101000110000110","00101000110001000","00101000110001110","00101000111001110","00101010001000000","00101010001000110","00101010001001110","00101010001001111","00101010011001110","01010000000000000","01010001000000100","01010010101000000","01010011001000100","01010011001001100","01010011101001100","01010100000000010","01010100110000000","01010100110000010","01010100110001000","01010101010000100","01010101110001100","01010101110001110","01010110101000010","01010111001000110","01010111111001100","10001000000011111","10001100010000000","10001100010000110","10001100010001000","10001100010001111","10001100011001110","10001100110001111","10100000000011111"]};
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
