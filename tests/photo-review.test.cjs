const test = require('node:test');
const assert = require('node:assert/strict');
const {rotateArea,selectionFromPoints,pixelArea} = require('../dist/photo-review.js');

test('a crop drawn in either direction respects the original image bounds', () => {
  const a = {x:1.2,y:-0.3}, b = {x:0.15,y:0.8};
  const crop = {left:0.15,top:0,right:1,bottom:0.8};
  assert.deepEqual(selectionFromPoints(a,b),crop);
  assert.deepEqual(selectionFromPoints(b,a),crop);
  assert.deepEqual(pixelArea(crop,400,300),{x:60,y:0,width:340,height:240});
});

test('rotating a crop keeps the same source pixels without off-by-one edges', () => {
  let crop = {left:0,top:0.2,right:0.3,bottom:0.8};
  crop = rotateArea(crop);
  assert.deepEqual(pixelArea(crop,200,400),{x:40,y:0,width:120,height:120});
  for (let i=0;i<3;i++) crop=rotateArea(crop);
  assert.deepEqual(pixelArea(crop,400,200),{x:0,y:40,width:120,height:120});
});

test('subpixel boxes still export a pixel inside the image', () => {
  assert.deepEqual(pixelArea({left:.999,top:.99,right:1,bottom:1},5,8),{x:4,y:7,width:1,height:1});
});
