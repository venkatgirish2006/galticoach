/* Rebuild offline with node training/train.cjs from any working directory. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const math = require('../dist/math.js');
const runtime = require('./hint-runtime.cjs');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const save = (name, content) => fs.writeFileSync(path.join(__dirname, name), content);
const hash = text => createHash('sha256').update(text).digest('hex');
const records = read('equations.jsonl').trim().split('\n').map(line => JSON.parse(line));
const labels = ['coefficients','constants','division','one_side','balance_sign','other'];

function sideTerms(side) {
  return (side.replace(/\s+/g, '').match(/[^+-]+/g) || []).map(term => term.includes('x') ? 'X' : 'C').sort().join('');
}
function family(equation) {
  return equation.split('=').map(sideTerms).sort().join('=');
}
// Stratify whole families before augmentation. Each partition needs enough raw
// questions containing repeated x terms and repeated numeric terms to test both.
const families = [...new Set(records.map(r => family(r.equation)))].sort();
function chooseSplit() {
  for (let seed=0;seed<1000;seed++) {
    const key = f => hash('galti-v1-' + seed + '-' + f);
    const order = families.slice().sort((a,b) => key(a).localeCompare(key(b)));
    const assignment = Object.fromEntries(order.map((f,i) => [f, i % 5 === 0 ? 'test' : i % 5 === 1 ? 'validation' : 'train']));
    const enoughExamples = ['train','validation','test'].every(split => {
      const subset = records.filter(r=>assignment[family(r.equation)]===split);
      return ['XX','CC'].every(pattern => subset.filter(r=>family(r.equation).includes(pattern)).length >= 25);
    });
    if (enoughExamples) return {seed, assignment};
  }
  throw Error('Insufficient raw templates for the requested grouped split');
}
const {seed: splitSeed, assignment: splitFor} = chooseSplit();
const data = {train: [], validation: [], test: []};
const sources = {train: [], validation: [], test: []};
const discarded = {duplicatePair:0, crossPartitionAnchor:0, correctOrInvalid:0};
const anchorOwner = new Map();
const seenPairs = new Set();

function canon(equation) {
  return equation.replace(/\s+/g,'').split('=').sort().join('=');
}
function render(a,b,variant) {
  const variable = a === 0n ? '' : a === 1n ? 'x' : a === -1n ? '-x' : variant === 'test' ? 'x*' + a : a + '*x';
  if (!variable) return String(b);
  if (b === 0n) return variable;
  if (variant === 'test') return b + (variable.startsWith('-') ? '' : '+') + variable;
  return variable + (b < 0n ? '' : '+') + b;
}
function changeTerm(term, delta) {
  return term + (delta < 0n ? '' : '+') + delta;
}
function makeAttempts(record, split) {
  const text = record.equation;
  const sides = text.split('=').map(s => s.trim());
  const described = math.describe(text);
  const variable = described.map(s => BigInt(s.a)), constant = described.map(s => BigInt(s.b));
  const idx = Number(record.id.slice(-6));
  const flip = idx % 2 === 0;
  // Different simulator variants in each partition. The split was fixed above
  // from the unaugmented equation; no error generation influences assignment.
  const delta = (split === 'train' ? 1n : split === 'validation' ? 2n : 4n) * (flip ? -1n : 1n);
  const attempts = [];
  function add(previous,next,label,variant) {
    if (math.checkStep(previous,next).status !== 'retry' || canon(previous) === canon(next)) { discarded.correctOrInvalid++; return; }
    attempts.push({id:record.id,family:family(text),previous,next,label,variant});
  }
  for(let i=0;i<2;i++) {
    function edit(newSide) {
      const result = sides.slice();
      result[i] = newSide;
      return result.join(' = ');
    }
    if (described[i].variableTerms > 1) {
      const incorrect = split === 'test' ? -variable[i] || delta : variable[i] + delta;
      add(text,edit(render(incorrect,constant[i],split)),'coefficients',split === 'test' ? 'negated-total' : 'off-by-' + String(delta < 0n ? -delta : delta));
    }
    if (described[i].constantTerms > 1) {
      const incorrect = split === 'test' ? -constant[i] || delta : constant[i] + delta;
      add(text,edit(render(variable[i],incorrect,split)),'constants',split === 'test' ? 'negated-total' : 'off-by-' + String(delta < 0n ? -delta : delta));
    }
  }
  // Derived, exact equivalent ax=b stage. Verify it against the source.
  const a = variable[0]-variable[1], b = constant[1]-constant[0];
  if (a !== 0n && a !== 1n && a !== -1n && b !== 0n) {
    const anchor = flip ? render(a,0n,'train') + '=' + b : b + '=' + render(a,0n,'train');
    if (!['correct','solved'].includes(math.checkStep(text,anchor).status) && canon(text) !== canon(anchor)) throw Error('Bad derived stage ' + record.id);
    const incorrect = split === 'test' ? (idx%3 ? a + '/' + b : String(-BigInt(record.answer))) : split === 'validation' ? String(b + a) : (flip ? String(a*b) : String(b));
    add(anchor,flip ? 'x=' + incorrect : incorrect + '=x','division', split === 'test' ? 'reciprocal-or-sign' : split === 'validation' ? 'sum-instead-of-quotient' : 'multiply-or-omit-divisor');
  }
  const i = flip ? 0 : 1;
  const unilateral = sides.slice();
  unilateral[i] = changeTerm(unilateral[i],delta);
  add(text,unilateral.join('='),'one_side','offset-' + split);
  add(text,changeTerm(sides[0],delta)+'='+changeTerm(sides[1],-delta),'balance_sign','opposite-offset-' + split);
  add(text,render(variable[0]+delta,constant[0]-delta,split)+'='+render(variable[1]-delta,constant[1]+2n*delta,split),'other','mixed-edits-' + split);
  return attempts;
}

// Drop exact repeated pairs and avoid recycling a derived starting line across
// partitions, including when the two sides are written in the opposite order.
for (const split of ['train','validation','test']) {
  for (const record of records.filter(r => splitFor[family(r.equation)] === split)) {
    sources[split].push(record.id);
    for (const row of makeAttempts(record,split)) {
      const anchor = canon(row.previous);
      if (anchorOwner.has(anchor) && anchorOwner.get(anchor) !== split) { discarded.crossPartitionAnchor++; continue; }
      const key = anchor + '|' + canon(row.next);
      if (seenPairs.has(key)) { discarded.duplicatePair++; continue; }
      anchorOwner.set(anchor,split); seenPairs.add(key);
      row.vector = runtime.features(math.describe(row.previous),math.describe(row.next));
      data[split].push(row);
    }
  }
}

function histogram(rows) {
  const counts = Object.fromEntries(labels.map(s => [s,0]));
  for (const row of rows) counts[row.label]++;
  return counts;
}
function gini(rows) {
  const size=rows.length;
  return size - Object.values(histogram(rows)).reduce((sum,n) => sum+n*n/size,0);
}
function trainTree(rows,depth=0) {
  const counts=histogram(rows);
  const label=labels.reduce((a,b) => counts[b] > counts[a] ? b : a);
  const leaf={label,p:counts[label]/rows.length,count:rows.length};
  if (depth>=8 || leaf.p===1) return leaf;
  let best=null, bestGini=gini(rows);
  for (let f=0;f<rows[0].vector.length;f++) {
    const yes=[],no=[];
    for(const row of rows) (row.vector[f]?yes:no).push(row);
    if (Math.min(yes.length,no.length)<8) continue;
    const impurity=gini(yes)+gini(no);
    if(impurity+1e-8<bestGini) {bestGini=impurity;best={f,yes,no};}
  }
  return best ? {f:best.f,y:trainTree(best.yes,depth+1),n:trainTree(best.no,depth+1)} : leaf;
}

const fitted = {tree:trainTree(data.train),minSupport:8,purity:0.9,seen:[...new Set(data.train.map(r=>r.vector.join('')))].sort()};
const modelJs=read('hint-runtime.cjs').replace("require('../dist/math.js')","require('./math.js')").replace('/* MODEL */ null',JSON.stringify(fitted));
save('../dist/hints.js',modelJs);
const api=require('../dist/hints.js');
function originalLabel(result) {
  return result.reason || 'other';
}
function evaluate(rows,majority) {
  const byLabel=Object.fromEntries(labels.map(s=>[s,{n:0,baseHits:0,combinedHits:0,interventions:0,correctInterventions:0}]));
  const examples = {};
  let majorityHits=0, improved=0,regressed=0,changed=0,correctChanged=0;
  for (const r of rows) {
    const base=math.checkStep(r.previous,r.next), original=originalLabel(base);
    const shown=api.suggest(r.previous,r.next,base);
    const combined=shown?.label || original, tally=byLabel[r.label];
    tally.n++;
    if(original===r.label) tally.baseHits++;
    if(combined===r.label) tally.combinedHits++;
    if(majority===r.label) majorityHits++;
    if(combined!==original) {
      changed++;tally.interventions++;
      if(combined===r.label) {correctChanged++;tally.correctInterventions++;}
      if(combined===r.label && original!==r.label) {
        improved++;
        if (!examples[r.label]) examples[r.label] = {
          sourceId: r.id, previous: r.previous, next: r.next, syntheticVariant: r.variant,
          before: base.en, after: shown.en
        };
      }
      if(original===r.label && combined!==r.label) regressed++;
    }
  }
  const sum=key=>Object.values(byLabel).reduce((acc,l)=>acc+l[key],0);
  return {n:rows.length,majorityHits,baseHits:sum('baseHits'),combinedHits:sum('combinedHits'),improved,regressed,changed,correctChanged,byLabel,examples};
}
const trainCounts=histogram(data.train),majority=labels.reduce((a,b)=>trainCounts[b]>trainCounts[a]?b:a);
const report={datasetSha256:hash(read('equations.jsonl')), algorithm:'CART, binary structural features, depth <= 8, min leaf/support 8; predict trained prompt only at >=90% leaf purity and previously observed feature signature', sourceRows:records.length, splitSeed,familySplit:splitFor, sourceCounts:Object.fromEntries(Object.entries(sources).map(([s,arr])=>[s,arr.length])),totalAttempts:Object.fromEntries(Object.entries(data).map(([s,arr])=>[s,arr.length])),trainLabelCounts:trainCounts,majority,discarded,validation:evaluate(data.validation,majority),test:evaluate(data.test,majority)};
save('metrics.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report,null,2));
