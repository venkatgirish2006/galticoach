const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const bank = require('../dist/daily-bank.js');

test('the browser and Node receive the same immutable, dependency-free bank', () => {
  const browser = {window: {}};
  vm.runInNewContext(readFileSync(require.resolve('../dist/daily-bank.js'), 'utf8'), browser);
  assert.deepEqual(JSON.parse(JSON.stringify(browser.window.GaltiDailyBank)), bank);
  assert.ok(Object.isFrozen(bank));
  for (const entry of bank) {
    assert.ok(Object.isFrozen(entry) && Object.isFrozen(entry.choices), entry.id);
  }
});

test('daily practice has four balanced subjects and complete, unique questions', () => {
  const subjects = ['maths', 'physics', 'chemistry', 'biology'];
  assert.equal(bank.length, 96);
  assert.equal(new Set(bank.map(item => item.id)).size, bank.length);
  assert.equal(new Set(bank.map(item => item.question)).size, bank.length);
  for (const subject of subjects) {
    const group = bank.filter(item => item.subject === subject);
    assert.equal(group.length, 24, subject);
    const positions = {core: [0, 0, 0, 0], advanced: [0, 0, 0, 0]};
    for (const item of group) {
      assert.match(item.id, new RegExp('^' + subject + '-[a-z-]+$'));
      assert.equal(item.choices.length, 4, item.id);
      assert.equal(new Set(item.choices).size, 4, item.id);
      for (const text of [item.topic, item.question, item.explanation, ...item.choices]) {
        assert.ok(typeof text === 'string' && text.trim() === text && text.length, item.id);
      }
      assert.match(item.explanation, /[.?!]$/, item.id);
      assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < 4, item.id);
      assert.ok(['core', 'advanced'].includes(item.difficulty), item.id);
      positions[item.difficulty][item.answer]++;
    }
    assert.deepEqual(positions.core, [3, 3, 3, 3], subject);
    assert.deepEqual(positions.advanced, [3, 3, 3, 3], subject);
  }
});

test('each stable ID points to its reviewed answer even if the choices are reordered', () => {
  const answers = {
    maths: {
      reciprocal: 5 ** 2 - 2, discriminant: Math.sqrt(4 * 9) - 1,
      'sum-blocks': (168 - 2 * 48) / 36, dice: '1/6', circle: 1 + Math.sqrt(25 - 16),
      'tangent-line': '(0, 16)', arrangements: 120 - 2 * 24, 'double-angle': '3/5',
      series: '27/8', 'binomial-powers': 6 * 5 / 2, singular: 4, 'log-domain': '4 only',
      discounts: '₹' + (1000 * 0.8 * 0.9),
      midpoint: '(1, 5)', roots: '2 and 5', 'area-scale': '9 ∶ 25',
      overlap: '1/2', sequence: 4 + 10 * 5, cosine: '12/13',
      mean: 4 * 18 - (14 + 17 + 20), supplies: '₹' + (84 - 44) / 2,
      binomial: 3 * 2 ** 2, log: 32 / 2 ** 3, tangent: 2 * 3 - 4
    },
    physics: {
      arc: '20√3 m', 'mixed-network': 12 * 2 / (4 + 2) + ' V',
      collision: (2 * 6 - 3) / 3 + ' m/s right', ramp: '10√3 m/s',
      'return-trip': 120 / (60 / 30 + 60 / 60) + ' km/h', harmonic: 300 * 2 * 0.6 / 3 + ' m/s',
      'orbit-height': 'g/9', 'real-image': '60 cm on the far side',
      springs: (10 / 30 + 10 / 60).toFixed(2) + ' m', 'gas-ratio': '2/3',
      capacitors: 12 * 3 * 6 / (3 + 6) + ' µC', curve: 'It becomes 9/8 as large',
      bike: (14 - 6) / 4 + ' m/s²', stopping: (4 / 2) * 6 + ' m',
      weight: 3 * 10 + ' N', series: 6 / (4 + 8) + ' A', waves: 240 * 0.75 + ' m/s',
      energy: 2 * 3 * 60 + ' J', density: 240 / 80 + ' g/cm³', mirror: 1.5 * 2 + ' m',
      'net-force': (13 - 5) / 2 + ' m/s² right', refraction: 'It halves',
      lens: '+' + 1 / 0.25 + ' D', momentum: 200 * 15 / 1000 + ' kg·m/s'
    },
    chemistry: {
      composition: 3 * 16 + '%', molecular: 'C₆H₁₂O₆', abundance: (35.5 - 35) / (37 - 35) * 100 + '%',
      'partial-pressure': 200 * 3 / 4 + ' kPa', 'mass-number': 18 - 2 + 18,
      particles: 0.25 + 2 * 0.75, redox: 5 - (-3), acidity: 2 + Math.log10(100),
      'free-energy': '−20 kJ/mol', equilibrium: Math.round(0.4 ** 2 / (0.2 * 0.1)),
      'rate-law': 'It rises eightfold', 'mass-volume': (9 / 60 / 0.3).toFixed(2) + ' mol/L',
      ions: 12 - 2, neutrons: 35 - 17, 'molar-mass': 40 + 12 + 3 * 16 + ' g/mol',
      fraction: 3 / (3 + 9), oxidation: '+' + (-2 + 4 * 2), ph: 'One hundredth as much',
      isotopes: '¹²C and ¹⁴C', group: 'Group 17', charges: 'MgCl₂', shell: 2 * 3 ** 2,
      shape: 'Linear', empirical: 'CH₂O'
    },
    biology: {
      'two-genes': '1/8', bonds: 40 * 3 + 80 * 2, trophic: 50000 / (10 ** 3) + ' kJ',
      meiosis: '12 and 24', pink: 240 / 2, dominance: '2/3', potential: 'Water leaves the cell',
      'dna-count': 500 * 2 * 0.64 / 2, population: (2 * 0.7 * 0.3 * 100) + '%',
      abundance: 60 * 100 / 15, codons: 303 / 3 - 1, productivity: (1200 - 450) * 0.12 + ' kJ',
      ribosome: 'Ribosome', guard: 'Guard cells', heart: 'Left atrium', mitosis: 12,
      sugar: 'Phloem', 'food-chain': 'Frog', osmosis: 'Towards the more concentrated side',
      chloroplast: 'Thylakoid membranes', cross: '1/2', root: 'It increases the surface area',
      genus: 'Genus', dna: (100 - 2 * 24) / 2 + '%'
    }
  };
  for (const item of bank) {
    const key = item.id.slice(item.subject.length + 1);
    const expected = answers[item.subject][key];
    assert.notEqual(expected, undefined, item.id);
    assert.equal(item.choices[item.answer], String(expected), item.id);
  }
});
