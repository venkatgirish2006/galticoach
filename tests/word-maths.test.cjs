'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {solve}=require('../dist/word-maths.js');
const algebra=require('../dist/solver.js');
const translate=text=>solve(text,eq=>algebra.solve(eq,'c9'));

function expects(question, answer, eq) {
  const r=translate(question);
  assert.ok(r?.ok, question+' → '+r?.message);
  assert.equal(r.answer, answer, question);
  assert.ok(r.equation && r.interpretation && r.steps.length>=2);
  if(eq)assert.equal(r.equation,eq);
}

test('number stories preserve operand direction and grouping and delegate exact algebra',()=>{
  expects('Twice a number plus five is nineteen. Find the number.','x = 7','2x + 5 = 19');
  expects('When six is subtracted from three times a number, the result is twenty-one. Find the number.','x = 9','3x − 6 = 21');
  expects('If a number is increased by seven, the result is twenty. Find the number.','x = 13');
  expects('Twice the sum of a number and three is eighteen. What is the number?','x = 6','2 × (x + 3) = 18');
  expects('Five less than half of a number is two. Find the number.','x = 14');
  expects('A number divided by four equals 2.75. Find the number.','x = 11');
  expects('Three times a number is one. What is the number?','x = 1/3');
  expects('The sum of a number and negative four is negative one. Find its value.','x = 3');
  expects('Write seven less than twice a number as an expression.','2x − 7');
  expects('Express the sum of a number and six equals ten as an equation.','x + 6 = 10');
  expects('What is the sum of seventy-five and four?','79');
  expects('Subtract six from twelve.','6');
  expects('Twice a number + 5 = 21. Find the number.','x = 8');
  expects('2x plus three equals eleven','x = 4');
  expects('The sum of a number and its half is 24. Find the number.','x = 16');
  expects('The sum of two numbers is 50 and their difference is 10. Find the numbers.','20 and 30');
});

test('rupee and classroom problems work from whole statements and keep quantities and targets distinct',()=>{
  expects('Riya buys 3 notebooks at ₹40 each and two pens at Rs. 10 each. How much does she pay?','₹140');
  expects('Five notebooks cost ₹ sixty. What is the cost of eight notebooks?','₹96');
  expects('A pen costs 12.50 rupees. How much do 3 pens cost?','₹37.5');
  expects('Ravi has 12 mangoes. He buys 5 more mangoes. How many mangoes does he have now?','17 mangoes');
  expects('Anu had nine pencils. She gave away four pencils. How many pencils does she have left?','5 pencils');
  expects('What is fifteen percent of 85?','12.75');
  expects('30 is what percentage of 120?','25%');
  expects('A shirt costs ₹800 and is sold at a discount of 15%. Find the selling price.','₹680');
  expects('A shopkeeper offers a discount of 10% on a bag marked at ₹800. Find the final price.','₹720');
  expects('If 4 pens cost Rs. 20, how much will 7 pens cost?','₹35');
  expects('A shirt costs ₹800. A discount of 15% is offered. What is the discount amount?','₹120');
  expects('Find the simple interest on Rs. 1,20,000 at 5% per annum for six months.','₹3000');
  expects('Calculate simple interest on 5000 rupees for two years at 8% per year.','₹800');
});

test('years, ratios, distances and lengths preserve their model and unit conversions',()=>{
  expects('Two numbers are in the ratio 3:5 and their sum is 64. Find the numbers.','24 and 40');
  expects('Divide ₹720 in the ratio three to five.','₹270 and ₹450');
  expects('The ratio of boys to girls in a class is 3:2. If there are 40 students in total, how many girls are there?','16 girls');
  expects('A train travels 180 km in 90 minutes. What is its average speed?','120 km/h');
  expects('A runner covers 500 m in 100 seconds. Find the speed in km/h.','18 km/h');
  expects('A train travels at 60 km/h for half an hour. How far does it travel?', '30 km');
  expects('How long does a bus take to cover 150 km at 50 km/h?','3 h');
  expects('At 5 m/s, how far can a cyclist travel in 2 minutes?','600 m');
  expects('A rectangle has a length of 8 cm and a width of 50 mm. Find its area.','40 cm²');
  expects('A rectangle is 8 cm long and 5 cm wide. Calculate the perimeter.','26 cm');
  expects('The length of a rectangle is 5 cm more than its width. Its perimeter is 50 cm. Find its dimensions.','Length = 15 cm, width = 10 cm');
  expects('The sum of two consecutive odd integers is 36. Find them.','17, 19');
  expects('The sum of three consecutive integers is 33. Find the numbers.','10, 11, 12');
  expects('The sum of two consecutive odd integers is 35. Find them.','No such consecutive integers');
  expects('Ravi is 4 years older than Mira. The sum of their ages is 24 years. How old is Ravi?','Ravi is 14 years old.');
  expects('Mira is 4 years younger than Ravi. Their ages add up to 24. Find their ages.','Mira is 10 years old. Ravi is 14 years old.');
});

test('ambiguous, unsupported, inconsistent and multi-question inputs cannot silently produce plausible guesses',()=>{
  for(const text of [
    'A car travels 50 km in 1 hour and 100 km in 3 hours. What is its average speed?',
    'Riya buys 3 notebooks at ₹40 each and gets 10% off. How much does she pay?',
    'Riya buys 3 notebooks at ₹40 each. How much does Aman pay?',
    '5 pens cost ₹60. What is the cost of 8 notebooks?',
    'A rectangle has a length of 8 cm and a width of 5 cm. Find its diagonal.',
    'A shirt costs ₹900. A discount of 120% is offered. What is the selling price?',
    'Ravi is 4 years older than Mira. Their total age is 20 years. How old is Dev?',
    'A train covers 500 km in zero hours. What is its speed?',
    'Find the simple interest on ₹5000 at 8% for two years.',
    'Twice a number is 18. Find the number and the square of the number.',
    'A car travels 60 km. Find the speed.',
    'The ratio of boys to girls in a class is 3:2. If there are 41 students in total, how many girls are there?',
    'Ravi has 1 apple. She loses 8 apples. How many apples does she have left?',
    'Anu has ten apples. She buys 5 pears. How many apples does she have now?',
    'A number plus two three is twenty. Find the number.'
  ]) assert.ok(!translate(text)?.ok,text);
});
