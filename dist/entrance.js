// Original MCQ examples and option matching for supported BiPC question types.
(function () {
  'use strict';

  function mcq(stem, options) {
    return {topic: 'NEET-style practice', question: [stem, ...options.map((text, i) =>
      '(' + String.fromCharCode(65 + i) + ') ' + text)].join('\n')};
  }

  const samples = {
    physics: {
      i1: [mcq('A 3 kg cart accelerates at 2 m/s². Find the net force.', ['1.5 N','5 N','6 N','9 N'])],
      i2: [mcq('A 4 µF capacitor is connected across 3 V. Find its charge in µC.', ['0.75 µC','12 µC','7 µC','1.33 µC'])]
    },
    chemistry: {
      i1: [mcq('A sample has mass 18 g and molar mass 18 g/mol. Find the amount in moles.', ['18 mol','0.5 mol','36 mol','1 mol'])],
      i2: [mcq('A solution contains 0.2 mol of solute in 500 mL of solution. Find its molarity.', ['0.1 M','0.4 M','2.5 M','4.0 M'])]
    },
    biology: {
      i1: [mcq('Which tissue carries water from roots to leaves?', ['Phloem','Epidermis','Xylem','Collenchyma'])],
      i2: [mcq('In double-stranded DNA, adenine is 30%. What percentage is cytosine?', ['20%','30%','40%','70%'])]
    }
  };

  function parseOptions(text) {
    // Require option markers rather than interpreting values in the stem as answers.
    text = text.replace(/^\s*(?:Q(?:uestion)?\.?\s*)?\d{1,3}[.)]\s+(?=[a-z])/i, '');
    const marker = /(?:^|\s)(?:\(([A-Da-d1-4])\)|([A-Da-d1-4])\)|([A-Da-d1-4])\.(?=\s))\s*/gm;
    const markers = [...text.matchAll(marker)];
    if (!markers.length) return null;
    const parts = markers.map((m, i) => ({
      label: (m[1] || m[2] || m[3]).toUpperCase(),
      text: text.slice(m.index + m[0].length, markers[i+1]?.index ?? text.length).trim()
    }));
    const stem = text.slice(0, markers[0].index).trim();
    const labels = parts.map(p => p.label).sort().join('');
    if (markers.length !== 4 || !['1234','ABCD'].includes(labels) || !stem || parts.some(p => !p.text)) {
      // A lone decimal-like marker commonly occurs in ordinary prose.
      if (markers.length === 1 && !/\([a-d1-4]\)|\b[a-d]\)/i.test(markers[0][0])) return null;
      return {error:'Check the four option labels. Use (A) through (D) or (1) through (4), with a question before them.'};
    }
    return {stem, parts};
  }

  // SI symbols are case-sensitive: M, m, and mM must remain distinct.
  const units = new Map();
  function unitGroup(dimension, scales) {
    for (const [scale, names] of scales) {
      for (const name of names) units.set(name, {dimension, scale});
    }
  }
  unitGroup('force', [[1,['N','newton','newtons']],[1000,['kN']]]);
  unitGroup('charge', [[1,['C','coulomb','coulombs']],[1e-3,['mC']],[1e-6,['µC','uC']],[1e-9,['nC']]]);
  unitGroup('amount', [[1,['mol','mole','moles']],[1e-3,['mmol']]]);
  unitGroup('mass', [[1,['g']],[1000,['kg']],[1e-3,['mg']]]);
  unitGroup('volume', [[1,['L','l']],[1e-3,['mL','ml']]]);
  unitGroup('concentration', [[1,['M','mol/L','mol/l','molar']],[1e-3,['mM','mmol/L']]]);
  unitGroup('percentage', [[1,['%','percent','per cent']]]);
  unitGroup('speed', [[1,['m/s']],[1/3.6,['km/h']]]);
  unitGroup('resistance', [[1,['Ω','ohms','ohm']],[1000,['kΩ']]]);
  unitGroup('voltage', [[1,['V','volt','volts']],[1e-3,['mV']]]);
  unitGroup('current', [[1,['A','ampere','amperes']],[1e-3,['mA']]]);

  function normalize(value) {
    // Preserve superscripts and scientific units. Trim only terminal punctuation.
    return String(value).trim().replace(/[−–]/g,'-').replace(/μ/g,'µ').replace(/\s*\/\s*/g,'/')
      .replace(/\s+/g,' ').replace(/[.;]$/,'').trim();
  }

  function quantity(text) {
    const m = /^([+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?)\s*(.*)$/.exec(text);
    if (!m) return null;
    const unit = m[2] ? units.get(m[2]) : {dimension:'plain',scale:1};
    if (!unit) return null;
    const value = Number(m[1])*unit.scale;
    return Number.isFinite(value) ? {dimension:unit.dimension,value} : null;
  }

  function equivalent(a, b) {
    const left = normalize(a), right = normalize(b);
    const numeric = quantity(left), other = quantity(right);
    if (numeric && other) {
      const tolerance = 1e-10 * Math.max(Math.abs(numeric.value), Math.abs(other.value), 1e-12);
      return numeric.dimension === other.dimension && Math.abs(numeric.value - other.value) <= tolerance;
    }
    if (/^[+\-.\d]/.test(left) || /^[+\-.\d]/.test(right)) return left === right;
    return left.toLowerCase() === right.toLowerCase();
  }

  function solve(text, level, subject) {
    if (typeof text !== 'string' || text.length > 4000 || !['physics','chemistry','biology'].includes(subject)) return null;
    const parsed = parseOptions(text);
    if (!parsed) return null;
    if (parsed.error) return {ok:false,message:parsed.error};
    const {stem,parts} = parsed;
    if (/\b(except|least likely|incorrect|false|is not|are not|not true)\b/i.test(stem)) {
      return {ok:false,message:'This question asks you to compare statements or choose an exception. Try a supported single-answer question from this subject.'};
    }
    const engine = typeof module !== 'undefined' && module.exports
      ? (subject === 'biology' ? require('./biology.js') : require('./science-numericals.js'))
      : (subject === 'biology' ? window.GaltiBiology : window.GaltiScienceNumericals);
    if (!engine) return {ok:false,message:'The subject solver could not load. Reload this page and try again.'};
    const result = engine.solve(stem,level,subject);
    if (!result.ok) return result;
    const accepted = result.optionAnswers || [];
    const matches = parts.filter(option => accepted.some(answer => equivalent(answer,option.text)));
    const compoundOption = parts.some(p => /\b(?:all|none|both|only [a-d] and)\b/i.test(p.text));
    if (matches.length !== 1 || compoundOption) {
      const why = matches.length > 1 ? 'More than one option matches the computed answer.' : 'A unique option could not be verified from the choices.';
      return {...result, steps:[...result.steps, why + ' Compare the worked answer with the printed choices and check the transcription.']};
    }
    const option = matches[0];
    return {...result, selectedOption:option.label, answer:'Option ' + option.label + ' — ' + option.text,
      steps:[...result.steps, 'The worked answer is ' + result.answer + '. It matches option ' + option.label + '.']};
  }

  const api = {samples, solve};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiEntrance = api;
})();
