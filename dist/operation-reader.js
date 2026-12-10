/* Suggest a calculation for a two-quantity story. The student confirms the equation. */
(function () {
  'use strict';

  const labels = ['add', 'subtract', 'subtract-reversed', 'multiply', 'divide', 'divide-reversed'];
  const symbols = ['+', '−', '−', '×', '÷', '÷'];
  const digits = /\b\d+(?:\.\d+)?\b/g;
  const extraQuantity = /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|million|billion|double|triple)\b/;
  const outsideScope = /[%=^:/×÷]|[-−]\s*\d|\b(?:percent|twice|thrice|half|quarter|dozen|hundred|thousand|lakh|crore|hectare|square|cube|average|ratio|probability|remainder)\b/;

  function describe(text) {
    if (typeof text !== 'string' || text.length > 1200) return null;
    const story = text.toLowerCase().replace(/[’']/g, '')
      .replace(/\b(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})\b(?!,\d)/g, value => value.replaceAll(',', ''));
    if (/(?:^|\D)\.\d|\d,\d|\d+\.\d+\.\d|[+*²³√]/.test(story)) return null;
    if (outsideScope.test(story) || extraQuantity.test(story)) return null;
    // A difference between two groups and a question about the combined group can require two steps.
    if (/\b(?:more|fewer|less)\b[^.!?]*\bthan\b/.test(story) && /\b(?:pupils|students|people|altogether|total|combined)\b/.test(story)) return null;
    if (!/\b(?:how (?:many|much|far|long)|what (?:is|was|are|were|will)|find (?:the|how))\b/.test(story)) return null;
    const values = story.match(digits) || [];
    if (values.length !== 2 || !values.every(v => Number.isFinite(Number(v)) && Number(v) <= Number.MAX_SAFE_INTEGER)) return null;

    let position = 0;
    const marked = story.replace(digits, () => ++position === 1 ? ' valfirst ' : ' valsecond ');
    const words = marked.match(/[a-z]+/g) || [];
    if (words.length < 7 || words.length > 85) return null;
    const tokens = words.map(word => word.length > 4 && word.endsWith('s') && !/(?:ss|us)$/.test(word) ? word.slice(0, -1) : word);
    const features = new Set();
    function addWords(prefix, list) {
      for (let i = 0; i < list.length; i++) {
        features.add(prefix + list[i]);
        if (i) features.add(prefix + list[i - 1] + ' ' + list[i]);
      }
    }
    addWords('w:', tokens);
    const questionStarts = tokens.findLastIndex(word => ['how', 'what', 'find'].includes(word));
    addWords('q:', tokens.slice(Math.max(0, questionStarts)));
    for (const mark of ['valfirst', 'valsecond']) {
      const at = tokens.indexOf(mark);
      addWords(mark + ':', tokens.slice(Math.max(0, at - 2), at + 4));
    }
    features.add(Number(values[0]) <= Number(values[1]) ? 'order:ascending' : 'order:descending');
    return {features: [...features], values};
  }

  function scores(features, model) {
    const logits = [...model.bias];
    for (const feature of features) {
      const weights = model.weights[feature];
      if (weights) weights.forEach((weight, index) => { logits[index] += weight; });
    }
    const peak = Math.max(...logits);
    const exponents = logits.map(value => Math.exp(value - peak));
    const sum = exponents.reduce((total, value) => total + value, 0);
    return exponents.map((value, id) => ({id, probability: value / sum}))
      .sort((a, b) => b.probability - a.probability);
  }

  function suggest(text, model) {
    if (!model) return null;
    const parsed = describe(text);
    if (!parsed) return null;
    const [first, second] = scores(parsed.features, model);
    if (first.probability < model.threshold || first.probability - second.probability < .26) return null;
    const ordered = [...parsed.values].sort((a, b) => Number(b) - Number(a));
    if (labels[first.id].endsWith('-reversed')) ordered.reverse();
    const [left, right] = ordered;
    const symbol = symbols[first.id];
    if (symbol === '÷' && Number(right) === 0) return null;
    return {equation: 'x = ' + left + ' ' + symbol + ' ' + right};
  }

  const api = {labels, describe, scores, suggest};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiOperationReader = api;
})();
