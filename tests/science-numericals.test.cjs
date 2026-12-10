'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {solve,samples}=require('../dist/science-numericals.js');
function verify(subject,level,question,expected){
  const result=solve(question,level,subject);
  assert.ok(result.ok,question+' — '+result.message);
  assert.ok(result.optionAnswers.includes(expected),JSON.stringify(result));
  assert.ok(result.steps.length>=2);
  return result;
}
test('16 examples cover all eight subject/level pairs with workings and selectable answers',()=>{
  const answers={
    physics:{c9:['18 km/h','2 min'],c10:['2 A','20 Ω'],i1:['6 N','8 m/s²'],i2:['12 µC','3 µF']},
    chemistry:{c9:['10%','0.1'],c10:['44 g','32 g'],i1:['1 mol','85.5 g'],i2:['0.4 M','0.1 M']}
  };
  for(const [subject,levels] of Object.entries(samples))for(const [level,items] of Object.entries(levels))items.forEach(({question},i)=>verify(subject,level,question,answers[subject][level][i]));
});
test('physics supports alternate unknowns, scientific notation, signed acceleration, and conversions',()=>{
  verify('physics','c9','A car moves at 72 km/h for 30 seconds. Find its distance in m.','600 m');
  verify('physics','c9','Find the speed in km/h if an object covers 500 m in 25 seconds.','72 km/h');
  verify('physics','c10','A 2 kΩ resistor carries 3 mA. Find the potential difference.','6 V');
  verify('physics','c10','A 6 ohm resistor is connected across 0 V. What is the current?','0 A');
  verify('physics','i1','Find the acceleration in m/s² if a 2 kg cart is acted on by a net force of -8 N.','-4 m/s²');
  verify('physics','i1','A 6 N net force produces an acceleration of 2 m s⁻². Find the mass in kg.','3 kg');
  verify('physics','i2','A capacitor stores 2 × 10^-6 C at 5 V. Find its capacitance in nF.','400 nF');
  verify('physics','i2','A 10 μF capacitor has 60 μC charge. What is its voltage?','6 V');
});
test('chemistry accepts inverse relationships and supports unit conversions',()=>{
  verify('chemistry','c9','A 0.2 kg solution contains 30 g of sugar. Find the mass percentage of sugar.','15%');
  verify('chemistry','c9','10 g of salt dissolves in 90 g of water. Find the mass percentage of water.','90%');
  verify('chemistry','c10','In a closed reaction 400 mg and 1.2 g of reactants form a single product. Find the mass of the product in mg.','1600 mg');
  verify('chemistry','c10','One product has mass 0.4 kg. Total reactant mass is 600 g. Find the mass of the other product.','200 g');
  verify('chemistry','i1','A sample has a mass of 8 g and contains 0.25 mol. Find the molar mass.','32 g/mol');
  verify('chemistry','i1','A sample has molar mass 0.018 kg/mol and mass 900 mg. Find the amount in mmol.','50 mmol');
  verify('chemistry','i2','A 0.5 M solution occupies 200 mL. Find the amount of solute in mmol.','100 mmol');
  verify('chemistry','i2','A solution contains 3 mmol solute at 2 mM. Find its volume in mL.','1500 mL');
});
test('inconsistent dimensions, unsupported units and measurements, and impossible values prompt revision',()=>{
  for(const [subject,level,q] of [
    ['physics','c9','A car covers 3 kg in 4 s. Find the average speed.'],
    ['physics','c9','A car covers 2 miles in 3 s. Find its speed.'],
    ['physics','c9','A car covers 2 m in 3 s. Find its speed in feet.'],
    ['physics','c9','A car travels 2 m in 0 s. Find its speed.'],
    ['physics','c10','A wire has 0 Ω resistance and 2 V across it. Find current.'],
    ['physics','i1','A -3 kg mass accelerates at 2 m/s². Find the force.'],
    ['physics','i1','A 2 kg block speeds up to 3 m/s. Find the force.'],
    ['physics','i2','A capacitor has 2 µF. Find its charge.'],
    ['chemistry','c9','A 10 g solution contains 15 g of sugar. Find the mass percentage of sugar.'],
    ['chemistry','c9','A sample has 3 g and 4 g. Find its mass fraction.'],
    ['chemistry','c10','In a closed reaction the total reactant mass is 10 g. One product has mass 15 g. Find the mass of the other product.'],
    ['chemistry','c10','In a closed reaction a reactant of 8 g yields 2 g of product. Find the total product mass.'],
    ['chemistry','i1','A substance is 2 kg and its molar mass is 0 g/mol. Find its amount in moles.'],
    ['chemistry','i2','A solution contains 2 mol in 0 L. Find the molarity.'],
    ['chemistry','i2','A solution contains 3 g in 5 mL. Find the molarity.'],
    ['chemistry','i1','A sample has mass 4 g and molar mass 2 g/mol. Find the temperature.'],
    ['physics','i2','z'.repeat(1201)]
  ])assert.equal(solve(q,level,subject).ok,false,q);
});
