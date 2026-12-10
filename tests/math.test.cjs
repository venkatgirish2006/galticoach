const { test } = require("node:test");
const assert = require("node:assert/strict");
const { checkStep, validateStart } = require("../dist/math.js");
const practice = require("../dist/practice.js");

// These independently worked steps also check that the practice bank has an accurate answer for every exercise.
const workedSteps = {
  "open-brackets": ["3x + 12 = 21", "x = 3"],
  "two-operations": ["2x = 12", "x = 6"],
  "negative-factor": ["-2x + 6 = 14", "x = -4"],
  "both-sides": ["2x - 7 = 5", "x = 6"],
  "fraction-bar": ["x + 5 = 12", "x = 7"],
  decimal: ["0.5x = 2.5", "x = 5"],
  "two-brackets": ["2x + 6 = 3x - 6", "x = 12"],
  reversed: ["5 = -2x", "x = -5/2"],
  "like-terms": ["2x + 2 = 2", "x = 0"],
  "two-fractions": ["3x + 2x = 60", "x = 12"]
};

test("all ten exercises accept their intermediate step and final answer", async (t) => {
  assert.equal(practice.length, 10);
  assert.deepEqual(new Set(practice.map((item) => item.id)), new Set(Object.keys(workedSteps)));
  for (const { id, title, equation } of practice) {
    await t.test(title, () => {
      const [next, final] = workedSteps[id];
      assert.equal(validateStart(equation).ok, true);
      assert.equal(checkStep(equation, next).status, "correct");
      assert.equal(checkStep(next, final).status, "solved");
    });
  }
});

test("accepts a division-first path, multiplying both sides by a negative, and swapping sides", () => {
  assert.equal(checkStep("3(x + 4) = 21", "x + 4 = 7").status, "correct");
  assert.equal(checkStep("x + 4 = 7", "-x - 4 = -7").status, "correct");
  assert.equal(checkStep("x + 4 = 7", "7 = x + 4").status, "correct");
  assert.equal(checkStep("7 = x + 4", "3 = x").status, "solved");
});

test("accepts exact rational values entered as decimals or fractions", () => {
  assert.equal(checkStep("0.1x = 0.3", "x = 3").status, "solved");
  assert.equal(checkStep("3x = 1", "x = 1/3").status, "solved");
  assert.equal(checkStep("3x = 1", "x = 0.333333").status, "retry");
});

test("returns an English and Hinglish hint on incorrect but well-formed steps", () => {
  const mistakes = [
    ["3(x + 4) = 21", "3x + 4 = 21"],
    ["2(x - 3) = 10", "2x + 6 = 10"],
    ["4x - 7 = 2x + 5", "2x - 7 = 2x + 5"],
    ["5 = -2x", "x = 5/2"]
  ];
  for (const [previous, next] of mistakes) {
    const result = checkStep(previous, next);
    assert.equal(result.status, "retry");
    assert.equal(typeof result.en, "string");
    assert.equal(typeof result.hi, "string");
    assert.ok(result.en.trim());
    assert.ok(result.hi.trim());
    assert.notEqual(result.en, result.hi);
  }
});

test("starting equations must have exactly one solution for x", () => {
  for (const input of ["x + 2 = x + 2", "x + 2 = x + 3", "2 = 2", "2 = 3"]) {
    assert.equal(validateStart(input).ok, false, input);
  }
});

test("rejects malformed and unsupported expressions without throwing", () => {
  const invalid = [
    "", "x + 1", "x = 2 = 3", "x + = 4", "2(x + 1 = 4", "x/0 = 1",
    "x*x = 4", "x^2 = 4", "1/x = 2", "x + y = 3", "sin(x) = 0"
  ];
  for (const input of invalid) {
    assert.equal(validateStart(input).ok, false, input);
    assert.equal(checkStep("2x + 1 = 5", input).status, "invalid", input);
  }
});
