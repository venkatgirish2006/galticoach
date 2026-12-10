/* Offline school biology explanations and worked calculations. */
(function () {
  'use strict';

  const book = 'https://openstax.org/books/biology-2e/pages/';
  const chapters = {
    cells: ['Eukaryotic cells', '4-3-eukaryotic-cells'],
    osmosis: ['Passive transport', '5-2-passive-transport'],
    photosynthesis: ['Overview of photosynthesis', '8-1-overview-of-photosynthesis'],
    respiration: ['Oxidative phosphorylation', '7-4-oxidative-phosphorylation'],
    transport: ['Transport of water and solutes in plants', '30-5-transport-of-water-and-solutes-in-plants'],
    taxonomy: ['Organizing life on Earth', '20-1-organizing-life-on-earth'],
    inheritance: ['Characteristics and traits', '12-2-characteristics-and-traits'],
    pairing: ['DNA structure and sequencing', '14-2-dna-structure-and-sequencing']
  };
  function worked(chapter, topic, answer, steps, optionAnswers) {
    const [section, path] = chapters[chapter];
    const result = {ok: true, topic, answer, steps, source: {title: 'OpenStax Biology 2e · ' + section, url: book + path}};
    if (optionAnswers) result.optionAnswers = optionAnswers;
    return result;
  }

  const coverage = {
    c9: 'Plant and animal cells, osmosis, and turgor',
    c10: 'Photosynthesis and cellular respiration',
    i1: 'Water transport in plants, transpiration pull, and taxonomic ranks',
    i2: 'One-gene Mendelian crosses and double-stranded DNA base percentages'
  };
  const entries = {
    c9: [
      {
        topic: 'Cell structure', question: 'How do plant and animal cells differ?',
        match: /^(?:(?:compare|contrast|distinguish between|differentiate between) (?:an? )?(?:plant cells? (?:with|and|from) animal cells?|plant and animal cells?|animal and plant cells?|animal cells? (?:with|and|from) plant cells?)|(?:what (?:is|are) (?:the )?(?:main |key )?differences? between|how (?:do|are)) (?:plant and animal cells?|plant cells? and animal cells?)(?: differ| different)?)$/,
        respond: () => worked('cells', 'Cell structure', 'A typical plant cell has a cellulose wall and a large central vacuole. Photosynthetic plant cells also contain chloroplasts.', [
          'Both types have a plasma membrane. A typical cell of either type also contains a nucleus and mitochondria.',
          'The wall supports the plant cell, while its central vacuole holds water. Animal cells lack this wall and chloroplasts.',
          'A leaf cell may have many chloroplasts. A root cell can still be a plant cell even when it lacks them.'
        ])
      },
      {
        topic: 'Osmosis', question: 'What is osmosis?',
        match: /^(?:(?:what is|define|explain|describe) (?:the (?:process|meaning) of )?osmosis(?: in (?:plant |animal )?cells?)?|how does osmosis work|osmosis)$/,
        respond: () => worked('osmosis', 'Osmosis', 'Osmosis is the net movement of water across a selectively permeable membrane towards lower water potential.', [
          'At equal pressure, a solution with more dissolved particles that cannot cross the membrane has lower water potential.',
          'For example, water moves into a plant cell in pure water until the pressure exerted by the cell wall balances the tendency for water to enter.'
        ])
      },
      {
        topic: 'Turgor', question: 'Why does a plant cell become turgid in pure water?',
        match: /^(?:(?:why|how) (?:does a plant cell (?:swell|become (?:turgid|firm))|do plant cells (?:swell|become (?:turgid|firm))) in (?:pure|distilled|fresh) water|what happens (?:to a plant cell|when a plant cell is (?:put|placed)) in (?:pure|distilled|fresh) water)$/,
        respond: () => worked('osmosis', 'Turgor', 'Water enters by osmosis. The swollen cell contents press against the cell wall and the cell becomes turgid.', [
          'Dissolved substances make the water potential inside the cell lower than in the surrounding pure water.',
          'Water moves across the plasma membrane. The expanding vacuole increases pressure against the wall, which resists further expansion.'
        ])
      }
    ],
    c10: [
      {
        topic: 'Photosynthesis', question: 'What is the balanced equation for photosynthesis?',
        match: /^(?:(?:write|give|state|what is) (?:the |a )?(?:overall |balanced |chemical |word |net )*equation (?:for|of) photosynthesis|(?:what is|explain|describe) photosynthesis(?: in (?:green )?plants)?|what (?:are the reactants and products of|does a plant need for) photosynthesis|how (?:do green plants make (?:their )?food|does photosynthesis work))$/,
        respond: () => worked('photosynthesis', 'Photosynthesis', '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂ (net equation, using light energy).', [
          'Chlorophyll in chloroplasts captures light energy. Water supplies electrons in the light reactions, releasing oxygen.',
          'The plant uses energy from the light reactions to incorporate carbon dioxide into sugars. The net equation balances six carbon atoms on each side.'
        ])
      },
      {
        topic: 'Aerobic respiration', question: 'What is the overall equation for aerobic respiration?',
        match: /^(?:(?:write|give|state|what is) (?:the |a )?(?:overall |balanced |chemical |word |net )*equation (?:for|of) aerobic (?:cellular )?respiration|(?:what is|explain|describe) aerobic (?:cellular )?respiration|how do cells release energy from glucose using oxygen)$/,
        respond: () => worked('respiration', 'Aerobic respiration', 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O. Some of the energy released is captured in ATP.', [
          'Glycolysis starts breaking down glucose in the cytoplasm. In eukaryotic cells the later aerobic stages take place in mitochondria.',
          'Oxygen accepts electrons at the end of the respiratory chain. The cell captures part of the released energy as ATP and releases the remainder as heat.'
        ])
      },
      {
        topic: 'Oxygen in photosynthesis', question: 'Which molecule supplies the oxygen released during photosynthesis?',
        match: /^(?:which (?:molecule|substance) (?:supplies|provides|is the source of) (?:the )?oxygen (?:released|given off|produced) (?:during|in|by) photosynthesis|where does (?:the )?oxygen (?:released|given off|produced) (?:during|in|by) photosynthesis come from|what is the source of (?:the )?oxygen (?:released|given off|produced) (?:during|in|by) photosynthesis)$/,
        respond: () => worked('photosynthesis', 'Oxygen in photosynthesis', 'Water (H₂O).', [
          'In the light-dependent reactions, water molecules supply electrons and hydrogen ions.',
          'Oxygen atoms from water combine to form the O₂ released by the leaf.'
        ], ['Water', 'H2O', 'H₂O'])
      }
    ],
    i1: [
      {
        topic: 'Plant tissues', question: 'Which tissue carries water from roots to leaves?',
        match: /^(?:(?:which|what) (?:plant |vascular )?tissue (?:carries|conducts|transports|moves) water(?: and (?:dissolved )?minerals)? (?:up (?:the |a )?plant|(?:from )?(?:the )?roots? to (?:the )?leaves)|name the tissue (?:that |which )?(?:carries|transports|conducts) water from (?:the )?roots? to (?:the )?leaves)$/,
        respond: () => worked('transport', 'Plant tissues', 'Xylem.', [
          'Xylem vessels and tracheids form a route for water and dissolved minerals to travel up a plant.',
          'Water loss through the leaves produces tension that helps draw water through this route.'
        ], ['Xylem', 'Xylem tissue'])
      },
      {
        topic: 'Transpiration pull', question: 'How does transpiration pull water up a plant?',
        match: /^(?:(?:explain|define|describe|what is) (?:the )?transpiration pull(?: in plants)?|how does transpiration (?:pull|draw|move) water (?:up (?:a |the )?(?:plant|stem)|(?:from )?(?:the )?roots? to (?:the )?leaves)|how does water (?:rise|move up) in (?:the )?xylem)$/,
        respond: () => worked('transport', 'Transpiration pull', 'Evaporation from leaves creates tension that pulls a continuous column of water upwards in the xylem.', [
          'Water evaporates from moist leaf cell walls, and water vapour leaves through stomata.',
          'As water leaves, leaf water potential falls. Water moves from the xylem towards the evaporating surfaces.',
          'Cohesion holds water molecules together, transmitting the pull along the water column towards the roots.'
        ])
      },
      {
        topic: 'Taxonomic ranks', question: 'List the taxonomic ranks from broadest to most specific.',
        match: /^(?:(?:list|state|give|name|what are) (?:the )?(?:major |main )?taxonomic (?:ranks|categories|levels)(?: (?:in order|from (?:broadest|largest) to (?:most specific|smallest)|from kingdom to species))?|(?:describe|explain|what is) (?:the )?taxonomic hierarchy)$/,
        respond: () => worked('taxonomy', 'Taxonomic ranks', 'Kingdom → phylum (division in plants) → class → order → family → genus → species.', [
          'Start with the broad rank of kingdom and work towards the most specific rank, species. In the three-domain system, domain sits above kingdom.',
          'A family contains related genera. A genus contains one or more species.'
        ])
      }
    ],
    i2: []
  };

  const samples = Object.fromEntries(Object.entries(entries).map(([id, rows]) =>
    [id, rows.map(({topic, question}) => ({topic, question}))]
  ));
  samples.i2 = [
    {topic: 'Monohybrid inheritance', question: 'What is the genotype ratio for Aa × Aa in pea plants?'},
    {topic: 'DNA base percentages', question: 'In double-stranded DNA, adenine is 30%. What percentage is cytosine?'}
  ];
  const unsupported = level => ({ok: false, message: 'Try one of the Biology samples for this level. Supported topics include ' + coverage[level] + '.'});

  function inheritance(raw) {
    // Accept only a single diploid locus and classroom question wording. Preserve allele case.
    const pair = /\b([a-z]{2})\s*(?:[×x]|crossed with|with|and)\s*([a-z]{2})\b/i.exec(raw);
    if (!pair) return null;
    const alleles = pair[1] + pair[2];
    const gene = alleles[0].toUpperCase();
    if ([...alleles].some(letter => letter.toUpperCase() !== gene)) return null;
    const rest = (raw.slice(0, pair.index) + ' ' + raw.slice(pair.index + pair[0].length)).toLowerCase();
    const vocabulary = new Set(('a an the with and or of for in from between by if are is what which will would be expected expect ' +
      'give find calculate show draw determine predict work out cross crossing monohybrid punnett square ratio ratios how many ' +
      'genotype genotypes genotypic phenotype phenotypes phenotypic one gene mendelian pea peas plants plant offspring produced ' +
      'proportions percentage percentages under complete dominance dominant recessive probability chance heterozygous homozygous').split(' '));
    if (!rest.split(/[^a-z0-9]+/).every(word => !word || vocabulary.has(word))) return null;
    const lower = gene.toLowerCase(), order = [gene + gene, gene + lower, lower + lower];
    const combos = [];
    for (const left of pair[1]) {
      for (const right of pair[2]) {
        const copies = Number(left === gene) + Number(right === gene);
        combos.push(order[2 - copies]);
      }
    }
    const counts = order.map(type => combos.filter(value => value === type).length);
    const divisor = counts.every(n => n % 4 === 0) ? 4 : counts.every(n => n % 2 === 0) ? 2 : 1;
    const ratio = counts.map(n => n / divisor).join(':');
    const percent = counts.map((n, index) => order[index] + ' ' + 25*n + '%').join(', ');
    const dominant = counts[0] + counts[1], recessive = counts[2];
    const phenDiv = dominant === 0 || recessive === 0 ? 4 : dominant === 2 ? 2 : 1;
    const phenRatio = (dominant / phenDiv) + ':' + (recessive / phenDiv);
    const phenotype = /phenotyp/.test(rest);
    const genotype = /genotyp/.test(rest);
    // Ratios for three named genotype classes include zero-probability classes.
    const options = /ratio/.test(rest) && genotype !== phenotype ? [phenotype ? phenRatio : ratio] : undefined;
    return worked('inheritance', 'Monohybrid inheritance', phenotype && !genotype
      ? 'Dominant : recessive = ' + phenRatio + ' under complete dominance.'
      : order.join(' : ') + ' = ' + ratio + ' (' + percent + ').', [
      'At this locus, each parent passes one allele. List the two equally likely allele choices for each parent: ' + [...pair[1]].join(', ') + ' and ' + [...pair[2]].join(', ') + '.',
      'Combine each allele choice from the first parent with each choice from the second. The four equally likely combinations are ' + combos.join(', ') + '.',
      'Group the same genotypes. The expected proportions are ' + percent + '. With complete dominance the dominant and recessive phenotypes have probabilities ' + 25*dominant + '% and ' + 25*recessive + '%.'
    ], options);
  }

  const names = {a: 'adenine', t: 'thymine', g: 'guanine', c: 'cytosine'};
  const partners = {a: 't', t: 'a', g: 'c', c: 'g'};
  const baseName = '(adenine|thymine|guanine|cytosine|a|t|g|c)';
  const percentage = '(-?\\d+(?:\\.\\d+)?)\\s*(?:%|percent(?:age)?)';
  const declared = new RegExp('\\b' + baseName + '\\s*(?:content\\s*)?(?:is|=|constitutes|makes up|accounts for)?\\s*' + percentage, 'i');
  const reversed = new RegExp(percentage + '\\s*(?:of the bases (?:are|is)\\s+)?' + baseName + '\\b', 'i');
  function basePercent(text) {
    if (!/\b(?:double[ -]stranded dna|dsdna)\b/.test(text) || /single[ -]strand|\brna\b/.test(text)) return null;
    const normal = declared.exec(text), reverse = reversed.exec(text);
    if (!normal && !reverse) return null;
    const match = normal || reverse;
    const key = (normal ? normal[1] : reverse[2])[0];
    const amount = Number(normal ? normal[2] : reverse[1]);
    const remainder = text.slice(0, match.index) + ' ' + text.slice(match.index + match[0].length);
    // Additional values, compound quantities and questions about counts require other inputs.
    if (/[\d%]/.test(remainder)) return null;
    const cleaned = remainder.replace(/double[ -]stranded dna|dsdna/g, ' ').replace(/[-?,.!:;]/g, ' ');
    const words = cleaned.split(/\s+/).filter(Boolean);
    const allowed = new Set(('a t c g adenine thymine guanine cytosine of what is are the percentage percent content in if ' +
      'a sample contains has bases base find calculate determine how much then remaining percentages proportion does make up ' +
      'and molecule dna strand all each other').split(' '));
    if (!words.every(w => allowed.has(w))) return null;
    if (!Number.isFinite(amount) || amount < 0 || amount > 50) {
      return {ok: false, message: 'For this double-stranded DNA problem, enter a percentage between 0% and 50% for one base.'};
    }
    const targetWords = cleaned.match(/\b(?:adenine|thymine|guanine|cytosine|[tgc])\b/g) || [];
    // A one-letter 'a' can also be an article. Match it only immediately after a target phrase.
    if (/\b(?:percentage of|percent is|percentage is|find|calculate) a\b/.test(cleaned)) targetWords.push('a');
    const targets = [...new Set(targetWords.map(w => w[0]))];
    const format = n => String(Number(n.toFixed(6)));
    const partner = partners[key], remaining = (100 - 2*amount)/2;
    const values = Object.fromEntries(Object.keys(names).map(b => [b, b === key || b === partner ? amount : remaining]));
    const answer = targets.length === 1 ? names[targets[0]] + ' = ' + format(values[targets[0]]) + '%'
      : Object.keys(names).map(b => names[b] + ' ' + format(values[b]) + '%').join(', ');
    return worked('pairing', 'DNA base percentages', answer[0].toUpperCase() + answer.slice(1) + '.', [
      'For the complete double-stranded molecule, adenine pairs with thymine and guanine pairs with cytosine.',
      'If ' + names[key] + ' is ' + format(amount) + '%, its partner ' + names[partner] + ' is also ' + format(amount) + '%.',
      'The other pair accounts for 100% − ' + format(2*amount) + '% = ' + format(100-2*amount) + '%. Each base in that pair accounts for ' + format(remaining) + '%.'
    ], targets.length === 1 ? [format(values[targets[0]]) + '%', format(values[targets[0]]) + ' percent'] : undefined);
  }

  function solve(input, level) {
    if (!Object.hasOwn(coverage, level)) return {ok: false, message: 'Choose a school or Intermediate level first.'};
    if (typeof input !== 'string' || input.length > 500) return unsupported(level);
    const raw = input.trim().replace(/[‐‑–—]/g, '-').replace(/\s+/g, ' ');
    const text = raw.toLowerCase().replace(/^(?:please\s+)?/, '').replace(/[?.!]+$/, '').trim();
    if (level === 'i2') return inheritance(raw) || basePercent(text) || unsupported(level);
    const card = entries[level].find(row => row.match.test(text));
    return card ? card.respond() : unsupported(level);
  }
  const api = {samples, coverage, solve};
  if (typeof window !== 'undefined') window.GaltiBiology = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
