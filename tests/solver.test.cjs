'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {solve,samples,coverage} = require('../dist/solver.js');
const solved=(level,input,answer)=>{
  const result=solve(input,level);
  assert.equal(result.ok,true,result.message);
  assert.equal(result.answer,answer,input);
  assert.ok(result.steps.length>=2 && result.steps.every(step=>typeof step==='string' && step.length>0));
};

test('each published example returns worked steps for its level',()=>{
  for(const [level,entries] of Object.entries(samples)){
    assert.ok(coverage[level]);
    for(const {topic,question} of entries){
      assert.ok(topic);
      const response=solve(question,level);
      assert.ok(response.ok,question);
      assert.ok(response.steps.length>=2,question);
    }
  }
});

test('linear equations handle fractions, grouping, exact decimals and degenerate cases',()=>{
  solved('c9','Solve 3(x + 4) = 21 for x','x = 3');
  solved('c9','(x − 2)/3 = 5/2','x = 19/2');
  solved('c9','0.1x = 0.3','x = 3');
  solved('c9','2(x + 1) = 2x + 2','Every real value of x');
  solved('c9','x − x = 1','No solution');
  solved('c9',String.raw`Solve \frac{x}{3} = \frac{4}{5} for x`,'x = 12/5');
});

test('quadratic roots remain exact, including negative, zero and nonsquare discriminants',()=>{
  solved('c10','Find the roots of x² − x − 6','x = -2 or x = 3');
  solved('c10','(x − 1/2)² = 0','x = 1/2 (repeated root)');
  solved('c10','2x² = 3','x = ±√6 / 2');
  solved('c10','16x² + 16x + 1 = 0','x = (-2 ± √3) / 4');
  solved('c10','x² + 1 = 0','No real roots');
  solved('c10','-x² = -16','x = -4 or x = 4');
});

test('standard-angle trig preserves signs, radicals, periodicity and domain',()=>{
  solved('i1','Evaluate sin(30°) + cos(60°)','1');
  solved('i1','Evaluate tan(π/6)','√3/3');
  solved('i1','sin(-45 degrees)','−√2/2');
  solved('i1','cos(780 degrees)','1/2');
  solved('i1','sin² 30° + cos² 30°','1');
  solved('i1','tan(270°)','Undefined');
  assert.equal(solve('sin(30)','i1').ok,false);
  assert.equal(solve('sin(32°)','i1').ok,false);
});

test('calculus handles exact polynomials, power signs, reverse bounds, constants and printed notation',()=>{
  solved('i1','Differentiate -x² + 3x − 20','dy/dx = −2x + 3');
  solved('i1','Find dy/dx if y = (x − 1)³','dy/dx = 3x² − 6x + 3');
  solved('i1','d/dx 17','dy/dx = 0');
  solved('i1',String.raw`\frac{d}{dx} \frac{x^{2}}{3}`,'dy/dx = (2/3)x');
  solved('i2','integrate 4x³ − 6x + 2','x⁴ − 3x² + 2x + C');
  solved('i2','integrate 0','C');
  solved('i2','∫ dx','x + C');
  solved('i2','integrate from 4 to 1 x dx','-15/2');
  solved('i2','∫₀² x² dx','8/3');
  solved('i2',String.raw`\int_{-1}^{2} x^2 \, dx`,'3');
  solved('i2','integrate x from 1/2 to 3/2','1');
});

test('unclear OCR, malformed syntax and unsupported topics get a recoverable response',()=>{
  for(const [level,s] of [['c9',''],['c10','x2 + 3x = 0'],['i2','integrate x3 from 1 to 2'],['i1','Differentiate 3x* - 4x + 7'],['c9','x / 0 = 5'],['c10','1/x=1'],['c9','x² = 1'],['i2','integrate 1/x'],['i1','sin 30 degrees and more'],['i1','is chocolate tasty'],['i2','integrate x^120'],['c9','((1/0)x)=1'],['c9','10(x=1'],['c9','x'.repeat(501)],['c10','x^2 = 2; x=3']]){
    const r=solve(s,level);
    assert.equal(r.ok,false,s);
    assert.ok(r.message.length>5);
  }
  assert.match(solve('x2 + 1 = 0','c10').message,/exponent/);
});
