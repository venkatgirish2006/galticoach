/* Translate supported English questions into equations. Each grammar consumes the whole question. */
(() => {
  'use strict';

  const small = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const tens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const numeralWords = [...small, ...tens, 'hundred', 'thousand', 'lakh'];
  const word = '(?:' + numeralWords.join('|') + ')';
  const numberPhrase = new RegExp('\\b' + word + '(?:[ -]+(?:' + word + '|and(?=[ -]+' + word + '\\b)))*\\b', 'g');
  const amount = '(?:\\d+(?:\\.\\d+)?|\\.\\d+)';
  const number = '-?' + amount + '(?:/\\d+)?';
  const money = '(?:₹\\s*(' + amount + ')|(' + amount + ')\\s+rupees?)';
  const entity = '(?:a |an |the )?[a-z]+(?: [a-z]+)?';
  const part = '(?:ratio of |ratio )?(\\d+)\\s*(?::| to )\\s*(\\d+)';

  function under100(tokens) {
    if (tokens.length === 1 && small.includes(tokens[0])) return small.indexOf(tokens[0]);
    const value = tens.indexOf(tokens[0]);
    if (value < 0 || tokens.length > 2) return null;
    if (tokens.length === 1) return (value + 2) * 10;
    const units = small.indexOf(tokens[1]);
    return units > 0 && units < 10 ? (value + 2) * 10 + units : null;
  }
  function under1000(tokens) {
    if (tokens[1] !== 'hundred') return under100(tokens);
    const h = small.indexOf(tokens[0]);
    if (h < 1 || h > 9) return null;
    let rest = tokens.slice(2);
    if (rest[0] === 'and' && rest.length > 1) rest = rest.slice(1);
    const n = rest.length ? under100(rest) : 0;
    return n === null ? null : 100 * h + n;
  }
  function numberWord(phrase) {
    let words = phrase.split(/[ -]+/), total = 0;
    for (const [unit, scale] of [['lakh',100000],['thousand',1000]]) {
      const i = words.indexOf(unit);
      if (i < 0) continue;
      const value = under1000(words.slice(0,i));
      if (value === null || value <= 0) return phrase;
      total += value * scale;
      words = words.slice(i+1);
    }
    if (total && words[0] === 'and' && words.length > 1) words = words.slice(1);
    const tail = words.length ? under1000(words) : 0;
    if (tail !== null) return String(total + tail);
    // In “the sum of five and three”, “and” separates two operands.
    if (!total && phrase.includes(' and ')) return phrase.split(' and ').map(numberWord).join(' and ');
    return phrase;
  }
  function normalise(input) {
    return input.toLowerCase().normalize('NFKC').replace(/[’‘]/g,"'").replace(/[−–—]/g,'-')
      .replace(/^\s*(?:q(?:uestion)?\.?\s*)?\d{1,3}[.)]\s+(?=[a-z])/i,'')
      .replace(/\b(?:inr|rs)(?:\.\s*|\b\s*)/g,'₹')
      .replace(/\b(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})\b(?!,\d)/g,v=>v.replaceAll(',',''))
      .replace(/\bper\s*cent\b/g,'%').replace(/(\d)\s+%/g,'$1%')
      .replace(/\b(?:a|one)[- ]half\b/g,'half').replace(/\b(?:a|one)[- ]quarter\b/g,'quarter')
      .replace(/\bhalf an hour\b/g,'0.5 hours').replace(/\b(?:a )?quarter of an hour\b/g,'0.25 hours')
      .replace(numberPhrase,numberWord).replace(/(\d)\s+%/g,'$1%').replace(/\b(?:minus|negative) (?=\d)/g,(v,offset,s)=>
        v==='negative ' || offset===0 ? '-' : v)
      .replace(/\s+/g,' ').trim().replace(/[.!?]+$/,'').trim();
  }
  const match = (text, grammar) => new RegExp('^(?:' + grammar + ')$').exec(text);
  const rxNumber = new RegExp('^' + number + '$');
  function expression(text, depth=0) {
    if (depth > 12) return null;
    const s = text.trim().replace(/^the value of /,'');
    if (rxNumber.test(s)) return s;
    const coefficient = match(s,'('+number+')\\s*x');
    if (coefficient) return '('+coefficient[1]+' * x)';
    const modifier=/^its (double|triple|half|quarter)$/.exec(s);
    if(modifier)return '('+({double:'2',triple:'3',half:'1/2',quarter:'1/4'})[modifier[1]]+' * x)';
    if (/^(?:(?:a|the|an unknown|some|my) number|the unknown|x|it|itself)$/.test(s)) return 'x';
    const translate = (a,op,b) => {
      const left = expression(a,depth+1), right = expression(b,depth+1);
      return left && right ? '(' + left + ' ' + op + ' ' + right + ')' : null;
    };
    // A leading operation owns its complete pair. A multiplier of an explicit group owns that group.
    let m = /^(twice|thrice|double|triple|half|quarter)(?: of)? (the (?:sum|difference|product|quotient) .+)$/.exec(s);
    if (m) return translate(({twice:'2',thrice:'3',double:'2',triple:'3',half:'1/2',quarter:'1/4'})[m[1]],'*',m[2]);
    m = /^(?:the )?(sum|product|difference|quotient) (?:of|between) (.+?) (?:and|by) (.+)$/.exec(s);
    if (m) return translate(m[2],({sum:'+',product:'*',difference:'-',quotient:'/'})[m[1]],m[3]);
    m = /^(.+) (plus|minus|increased by|decreased by|reduced by) (.+)$/.exec(s);
    if (m) return translate(m[1],['plus','increased by'].includes(m[2])?'+':'-',m[3]);
    m = /^(.+?) (less than|more than|added to|subtracted from) (.+)$/.exec(s);
    if (m) return translate(m[3],['less than','subtracted from'].includes(m[2])?'-':'+',m[1]);
    m = /^(.+?) (times|multiplied by|divided by) (.+)$/.exec(s);
    if (m) return translate(m[1],m[2]==='divided by'?'/':'*',m[3]);
    m = /^(twice|double|thrice|triple|half|quarter)(?: of)? (.+)$/.exec(s);
    if (m) return translate(({twice:'2',double:'2',thrice:'3',triple:'3',half:'1/2',quarter:'1/4'})[m[1]],'*',m[2]);
    return null;
  }
  function stripOuter(s) {
    if (s[0] !== '(' || s.at(-1) !== ')') return s;
    let depth=0;
    for(let i=0;i<s.length-1;i++) {
      if(s[i]==='(')depth++;
      if(s[i]===')' && --depth===0) return s;
    }
    return s.slice(1,-1);
  }
  function printed(s) {
    return s.replace(/\((-?\d+(?:\.\d+)?) \* x\)/g,'$1x')
      .replace(/(\d) \* x\b/g,'$1x').replace(/ \* /g,' × ').replace(/ \/ /g,' ÷ ').replace(/ - /g,' − ');
  }
  function decimal(raw) {
    if (!raw.includes('/')) return raw;
    const [p,q]=raw.split('/').map(BigInt);
    let denom=q, places=0;
    while(denom%2n===0n){denom/=2n;places++;}
    while(denom%5n===0n){denom/=5n;places++;}
    if(denom!==1n || places>12)return raw;
    const whole=p<0n?-p:p;
    let v=String(whole/q), rem=whole%q;
    if(rem) v+='.';
    while(rem){rem*=10n;v+=String(rem/q);rem%=q;}
    return (p<0n?'-':'')+v;
  }
  const invalid = message => ({ok:false,message});
  function result(topic,interpretation,equation,steps,answer) {
    return {ok:true,topic,interpretation,equation:printed(equation),steps,answer};
  }
  function quantity(solveLinear,rhs,topic,interpretation,explanation,format=v=>v) {
    const eq='x = '+rhs;
    const value=solveLinear(eq);
    if(!value.ok)return value;
    const scalar=/^x = (-?\d+(?:\/\d+)?)$/.exec(value.answer);
    if(!scalar)return invalid('Check the quantities in the question.');
    const answer=format(decimal(scalar[1]));
    return result(topic,interpretation,eq,[explanation,'Evaluate '+printed(rhs)+' to get '+answer+'.'],answer);
  }
  const nameOfNumber='(?:a |the |this |that |my )?number|x';
  const askNumber='(?:find (?:'+nameOfNumber+')|what is (?:'+nameOfNumber+')|what is (?:its|the) value|find its value|solve for (?:x|the number))';
  function algebra(s, solveLinear) {
    let t=s.replace(new RegExp('^(?:'+askNumber+') (?:if|when) '),'')
      .replace(new RegExp('[,.!?;]? (?:'+askNumber+')$'),'').replace(/^if /,'');
    let m=/^(?:write|express|translate|convert) (.+?) (?:as|into) (?:an? )?(?:algebraic |mathematical )?(?:expression|equation)$/.exec(t);
    const translationOnly=!!m;
    if(m) t=m[1];
    // Permit mixed notation on a transcribed worksheet while leaving symbolic-only questions to the algebra parser.
    const englishOperation=/\b(?:number|twice|thrice|double|triple|half|quarter|sum|product|difference|quotient|plus|minus|times|less|more|equals|increased|decreased|reduced|subtracted|added|divided|multiplied)\b/.test(t);
    if(englishOperation) t=t.replace(/^solve\s+/,'').replace(/\s*=\s*/g,' equals ')
      .replace(/\s*[+×]\s*/g,op=>op.includes('+')?' plus ':' times ')
      .replace(/\s+-\s+/g,' minus ').replace(/\s+÷\s+/g,' divided by ');
    m=/^(?:when |if )?(.+?) is (added to|subtracted from|multiplied by|divided by) (.+?)[,;]? (?:the result is|we get|it gives|you get) (.+)$/.exec(t);
    if(m) t=m[1]+' '+m[2]+' '+m[3]+' equals '+m[4];
    m=/^(.+?) is (increased by|decreased by|reduced by|multiplied by|divided by) (.+?)[,;]? (?:the result is|we get|it gives|you get) (.+)$/.exec(t);
    if(m) t=m[1]+' '+m[2]+' '+m[3]+' equals '+m[4];
    m=/^(.+?),? (?:when|if) (?:doubled|tripled)[,;]? (?:is|equals|gives) (.+)$/.exec(t);
    if(m) t=(/ tripled/.test(t)?'3':'2')+' times '+m[1]+' equals '+m[2];
    m=/^(.+?) (?:is equal to|equals|is|gives|amounts to) (.+)$/.exec(t);
    if(!m) {
      if(!translationOnly)return null;
      const form=expression(t);
      if(!form)return null;
      const eq=printed(stripOuter(form));
      return result('Algebraic expression',form.includes('x')?'Let x represent the unknown number.':'Write the quantities in the order given.',eq,['Identify the quantities in the question.','Translate the operations in the order the wording gives.'],eq);
    }
    const left=expression(m[1]),right=expression(m[2]);
    if(!left || !right || !(left+right).includes('x'))return null;
    const eq=stripOuter(left)+' = '+stripOuter(right);
    const interpretation='Let x represent the unknown number.';
    if(translationOnly)return result('Algebraic equation',interpretation,eq,['Write each side as an expression.','Place an equals sign between the two expressions.'],printed(eq));
    const answer=solveLinear(eq);
    if(!answer.ok)return answer;
    return result('Word problem · Algebra',interpretation,eq,answer.steps,answer.answer);
  }

  function arithmetic(s,solveLinear) {
    let m=/^(?:what is|find|evaluate|calculate|simplify) (.+)$/.exec(s);
    let words=m?.[1];
    if(!words){
      m=/^(add|subtract|multiply|divide) (.+?) (to|from|by) (.+)$/.exec(s);
      const commands={add:['to','added to'],subtract:['from','subtracted from'],multiply:['by','multiplied by'],divide:['by','divided by']};
      if(!m || m[3]!==commands[m[1]][0])return null;
      words=m[2]+' '+commands[m[1]][1]+' '+m[4];
    }
    const form=expression(words);
    if(!form || form.includes('x') || rxNumber.test(form))return null;
    return quantity(solveLinear,stripOuter(form),'Arithmetic in words','Let x be the value of the requested calculation.','Write the named operation between the quantities. Parentheses keep grouped quantities together.');
  }

  function sumDifference(s,solveLinear) {
    const m=match(s,'(?:the )?sum of 2 numbers is ('+number+')(?: and |[.,;] )(?:their|the) difference is ('+number+')[.,;]? (?:find (?:the numbers|both numbers|them)|what are the numbers)');
    if(!m)return null;
    const [,total,difference]=m;
    if(difference.startsWith('-'))return invalid('Give the positive difference between the larger and smaller numbers.');
    const eq='x + (x + '+difference+') = '+total, response=solveLinear(eq);
    if(!response.ok)return response;
    const smaller=response.answer.slice(4), larger=solveLinear('x = ('+smaller+') + '+difference).answer.slice(4);
    return result('Two-number problem','Let x be the smaller number and x + '+difference+' the larger number.',eq,
      [...response.steps,'Add '+difference+' to the smaller number to obtain the larger one.'],decimal(smaller)+' and '+decimal(larger));
  }

  function ages(s,solveLinear) {
    // Two facts identify both ages. Require the requested name(s) to match the facts.
    const relation="([a-z]+) is ("+amount+") years? (older|younger) than ([a-z]+)";
    const sum="(?:the sum of their ages|their (?:combined|total) age) is ("+amount+")(?: years?)?|their ages (?:add up to|sum to|total) ("+amount+")(?: years?)?";
    const target="(find their ages|how old (?:are they|is each)|how old is ([a-z]+)|find ([a-z]+)'s age)";
    const m=match(s,relation+"[.,;] (?:("+sum+"))[.,;] "+target);
    if(!m)return null;
    const [,first,gap,comparison,second,,totalA,totalB,,one,other]=m;
    if(first===second || (one||other) && ![first,second].includes(one||other))return null;
    const younger=comparison==='older'?second:first, older=comparison==='older'?first:second;
    const total=totalA||totalB, eq='x + (x + '+gap+') = '+total;
    if(+total<+gap)return invalid('The total age is smaller than the age difference. Check the given ages.');
    const response=solveLinear(eq);
    if(!response.ok)return response;
    const young=response.answer.slice(4), old=solveLinear('x = ('+young+') + '+gap).answer.slice(4);
    const capital=n=>n[0].toUpperCase()+n.slice(1);
    const format=(name,years)=>capital(name)+' is '+decimal(years)+' '+(years==='1'?'year':'years')+' old';
    const targetName=one||other;
    const answers=targetName?[format(targetName,targetName===younger?young:old)]:[format(younger,young),format(older,old)];
    return result('Ages','Let x be '+capital(younger)+"'s age in years.",eq,[capital(older)+' is '+gap+' years older, so the two ages are x and x + '+gap+'.',...response.steps,'Add the age difference to the younger age to obtain the older age.'],answers.join('. ')+'.');
  }

  function consecutive(s, solveLinear) {
    const m=match(s,'(?:the )?sum of (2|3) consecutive (?:(odd|even) )?(?:integers|numbers) is ('+number+')(?:[,.!?;]? (?:find (?:them|the (?:numbers|integers))|what are (?:they|the (?:numbers|integers))))?');
    if(!m)return null;
    const count=Number(m[1]), step=m[2]?2:1;
    const terms=Array.from({length:count},(_,i)=>i?'(x + '+i*step+')':'x');
    const eq=terms.join(' + ')+' = '+m[3], response=solveLinear(eq);
    if(!response.ok)return response;
    const first=/^x = (-?\d+)$/.exec(response.answer);
    if(!first || m[2] && (BigInt(first[1])%2n===0n)!==(m[2]==='even'))
      return result('Consecutive integers','Let x be the first integer.',eq,[...response.steps,'The resulting value does not meet the stated integer or parity condition.'],'No such consecutive integers');
    const values=terms.map((_,i)=>String(BigInt(first[1])+BigInt(i*step)));
    return result('Consecutive integers','Let x be the first integer. Each next integer in this sequence is '+step+' greater.',eq,[...response.steps,'Starting from '+values[0]+', add '+step+' each time.'],values.join(', '));
  }

  function percentages(s, solveLinear) {
    let m=match(s,'(?:(?:what is|find|calculate) )?('+amount+')% of ('+amount+')');
    if(m)return quantity(solveLinear,m[1]+' / 100 * '+m[2],'Percentage','Let x be the required part of '+m[2]+'.','Convert '+m[1]+'% into a fraction with denominator 100.');
    m=match(s,'('+amount+') is what (?:percentage|%) of ('+amount+')');
    if(m && +m[2]!==0)return quantity(solveLinear,m[1]+' / '+m[2]+' * 100','Percentage','Let x be the percentage represented by the first quantity.','Divide the part by the whole and multiply by 100.',v=>v+'%');
    const priceQuestion='(?:what is|find|calculate) (?:its |the )?(selling price|sale price|final price|price after (?:the )?discount|discount(?: amount)?)';
    m=match(s,entity+' (?:costs|is (?:marked|priced) at) '+money+'(?:[.,;]? (?:and )?(?:is (?:sold|offered) (?:at|with) (?:a )?(?:discount of )?|with (?:a )?(?:discount of )?|(?:a )?discount of |(?:there is|has) (?:a )?(?:discount of )?))('+amount+')%(?: discount)?(?: is (?:offered|given|applied))?[.,;]? '+priceQuestion);
    if(!m) {
      const front=match(s,"(?:a |the )?(?:shop|shopkeeper|store) (?:offers|gives) (?:a )?(?:discount of )?("+amount+")%(?: discount)? on "+entity+" (?:priced|marked) at "+money+"[,.!?;]? "+priceQuestion);
      if(!front)return null;
      m=[front[0],front[2],front[3],front[1],front[4]];
    }
    const original=m[1]||m[2], pc=m[3], isDiscount=m[4].startsWith('discount');
    if(+pc>100)return invalid('A discount on this price must be between 0% and 100%. Check the percentage.');
    const rhs=original+' * '+(isDiscount?pc:'(100 - '+pc+')')+' / 100';
    return quantity(solveLinear,rhs,'Discount',isDiscount?'Let x be the saving in rupees.':'Let x be the price paid after the discount.','The saving is '+pc+'% of ₹'+original+'.'+(isDiscount?'':' The customer pays the remaining '+ '(100 − '+pc+')%.'),v=>'₹'+v);
  }

  function interest(s,solveLinear) {
    const start='(?:(?:find|calculate|what is) (?:the )?)?simple interest on '+money;
    const rate='(?:at (?:a rate of )?)('+amount+')%(?: per (?:annum|year)| p\\.?a\\.?)?';
    const time='for ('+amount+') (years?|months?)';
    let m=match(s,start+' '+rate+' '+time);
    let principal,pc,period,unit;
    if(m) {
      principal=m[1]||m[2];pc=m[3];period=m[4];unit=m[5];
    }
    else {
      m=match(s,start+' '+time+' '+rate);
      if(!m)return null;
      principal=m[1]||m[2];period=m[3];unit=m[4];pc=m[5];
    }
    // “8% for six months” does not specify whether the quoted rate is annual or per period.
    if(!/per (?:annum|year)|\bp\.?a\.?\b/.test(s))return invalid('State the interest rate per year (or per annum) so the time and rate use the same unit.');
    const years=unit.startsWith('month')?'('+period+' / 12)':period;
    return quantity(solveLinear,principal+' * '+pc+' * '+years+' / 100','Simple interest','Let x be the interest earned in rupees.','Use simple interest = principal × annual percentage rate × time in years ÷ 100.'+(unit.startsWith('month')?' Convert months to years by dividing by 12.':''),v=>'₹'+v);
  }

  const singular = s=>s.replace(/ies$/,'y').replace(/(box|watch|brush|class)es$/,'$1').replace(/([^s])s$/,'$1');
  function purchases(s,solveLinear) {
    const totalAsk='(?:what is (?:the |her |his |their )?total(?: cost| price| amount| bill)?|find (?:the )?total(?: cost| price| amount| bill)?|how much (?:does|did|will) ([a-z]+) (?:pay|spend)(?: (?:in (?:all|total)|altogether))?)';
    let m=match(s,'([a-z]+|a student) (?:buys|bought|purchases|purchased) (.+?)[.,;]? '+totalAsk);
    if(m){
      if(m[3] && ![m[1],'he','she','they'].includes(m[3]))return null;
      const items=m[2].split(/(?:,\s*(?:and )?| and )/);
      const terms=[];
      for(const item of items){
        const r=match(item,'(\\d+) ([a-z]+) (?:at|for) '+money+' (?:each|apiece)');
        if(!r || +r[1]===0)return null;
        terms.push(r[1]+' * '+(r[3]||r[4]));
      }
      return quantity(solveLinear,terms.join(' + '),'Total cost','Let x be the total purchase price in rupees.','Multiply each quantity by its price per item, then add the costs.',v=>'₹'+v);
    }
    const costAsk='(?:what is (?:the )?(?:cost|price) of|find (?:the )?cost of|how much (?:do|does|will|would)) (\\d+) ([a-z]+)(?: cost)?';
    m=match(s,'(?:if )?(a|an|1|\\d+) ([a-z]+) costs? '+money+'[,.!?;]? '+costAsk) ||
      match(s,'(?:the )?(?:cost|price) of (a|an|1|\\d+) ([a-z]+) is '+money+'[,.!?;]? '+costAsk);
    if(!m)return null;
    if(singular(m[2])!==singular(m[6]))return null;
    const count=['a','an'].includes(m[1])?'1':m[1], total=m[3]||m[4], wanted=m[5];
    if(+count===0)return invalid('The original number of items must be positive to find a unit price.');
    return quantity(solveLinear,total+' / '+count+' * '+wanted,'Unit price','Let x be the price of '+wanted+' '+m[6]+' at the same unit price.','Divide ₹'+total+' by '+count+' to find the price per item. Multiply by '+wanted+'.',v=>'₹'+v);
  }

  function inventory(s,solveLinear) {
    const m=match(s,"([a-z]+) (?:has|had) (\\d+) ([a-z]+)[,.;] (he|she|they|[a-z]+) (buys|bought|gets|receives|received|loses|lost|gives away|gave away) (\\d+) (?:more )?([a-z]+)[,.!?;] how many ([a-z]+) (?:does|did|do) ([a-z]+) have(?: left| now| in all| altogether)?");
    if(!m)return null;
    const [,owner,start,items,actor,action,count,other,asked,who]=m;
    if(![actor,who].every(n=>[owner,'he','she','they'].includes(n)) || ![other,asked].every(n=>singular(n)===singular(items)))return null;
    const removal=['loses','lost','gives away','gave away'].includes(action);
    if(removal && +count>+start)return invalid('More items are removed than the question says are available. Check both quantities.');
    return quantity(solveLinear,start+(removal?' - ':' + ')+count,'Counting items','Let x be the final number of '+asked+'.',
      removal?'Start with the original count and subtract the number removed.':'Add the newly acquired items to the original count.',
      v=>v+' '+(v==='1'?singular(asked):asked));
  }

  function ratio(s,solveLinear) {
    const m=match(s,'2 numbers are in (?:the )?'+part+' and their sum is ('+amount+')(?:[,.!?;]? (?:find (?:the numbers|them)|what are the numbers))?') ||
      match(s,'(?:the )?ratio of 2 numbers is '+part+'[,.!?;]? (?:and )?their sum is ('+amount+')(?:[,.!?;]? (?:find (?:the numbers|them)|what are the numbers))?');
    if(m) return divide(m[1],m[2],m[3],false);
    const d=match(s,'(?:divide|split|share) '+money+' in (?:the )?'+part);
    if(d)return divide(d[3],d[4],d[1]||d[2],true);
    const group=match(s,'(?:the )?ratio of ([a-z]+) to ([a-z]+) (?:in a class )?is '+part+'[,.!?;]? (?:if there are|there are) (\\d+) (?:students|children|pupils) (?:in total|in the class|altogether)?[,.;]? ?how many ([a-z]+) are there');
    if(!group)return null;
    const [,a,b,r1,r2,total,target]=group;
    if(!['boys','girls'].includes(a) || !['boys','girls'].includes(b) || a===b || ![a,b].includes(target))return null;
    if(!+r1 || !+r2)return invalid('Each group in this ratio must have a positive number of parts.');
    const rhs=total+' * '+(target===a?r1:r2)+' / ('+r1+' + '+r2+')';
    const solved=quantity(solveLinear,rhs,'Ratio','Let x be the number of '+target+'.','Add the ratio parts. Multiply the total by the share belonging to the requested group.',v=>v+' '+target);
    if(solved.ok && !/^\d+ /.test(solved.answer))return invalid('The total and ratio do not give whole numbers of students. Check the quantities.');
    return solved;
    function divide(r1,r2,total,isMoney) {
      if(!+r1 || !+r2)return invalid('Use positive terms for both parts of the ratio.');
      const eq='('+r1+' + '+r2+') * x = '+total;
      const response=solveLinear(eq);
      if(!response.ok)return response;
      const unit=response.answer.slice(4), shares=[r1,r2].map(r=>decimal(solveLinear('x = ('+unit+') * '+r).answer.slice(4)));
      const formatted=shares.map(v=>(isMoney?'₹':'')+v).join(' and ');
      return result('Divide in a ratio','Let x be the value of one ratio part.',eq,['The total is made up of '+r1+' + '+r2+' parts.','One part is '+decimal(unit)+'. Multiply by '+r1+' and '+r2+' to find the two shares.'],formatted);
    }
  }

  const lengthUnit='(?:kilomet(?:re|er)s?|met(?:re|er)s?|km|m)';
  const timeUnit='(?:hours?|hrs?|h|minutes?|mins?|seconds?|secs?|s)';
  const velocityUnit='(?:kilomet(?:re|er)s? per hour|met(?:re|er)s? per second|km\\s*/\\s*(?:h|hr)|m\\s*/\\s*s|kmph|kph|mps)';
  const vehicle='(?:a|the|an) (?:car|train|bus|cyclist|runner|athlete|bike|bicycle|scooter|motorcycle)';
  const moves='(?:travels?|travels? at|travelling at|traveling at|covers?|moves?|runs?|rides?)';
  const mapLength=s=>s==='km'||s.startsWith('kilo')?'km':'m';
  const mapTime=s=>/^h/.test(s)?'h':/^m/.test(s)?'min':'s';
  const mapRate=s=>s.startsWith('k')?'km/h':'m/s';
  const seconds={h:3600,min:60,s:1};
  function converted(value,factor,divisor) {
    if(factor===divisor)return value;
    if(factor%divisor===0)return '('+value+' * '+factor/divisor+')';
    if(divisor%factor===0)return '('+value+' / '+divisor/factor+')';
    return '('+value+' * '+factor+' / '+divisor+')';
  }
  function motion(s, solveLinear) {
    const speedAsk='(?:what is|find|calculate) (?:its |the |its average |the average )?(?:average )?speed(?: in ('+velocityUnit+'))?';
    let m=match(s,vehicle+' '+moves+' (?:a distance of )?('+amount+') ('+lengthUnit+') in ('+amount+') ('+timeUnit+')[,.;]? '+speedAsk);
    if(m){
      const [,distance,lu,time,tu,want]=m;
      if(!+time)return invalid('Travel time must be greater than zero.');
      const du=mapLength(lu), unit=want?mapRate(want):du==='km'?'km/h':'m/s', kmh=unit==='km/h';
      const d=converted(distance,du==='km'?1000:1,kmh?1000:1), t=converted(time,seconds[mapTime(tu)],kmh?3600:1);
      return quantity(solveLinear,d+' / '+t,'Average speed','Let x be the average speed in '+unit+'.','Use speed = distance ÷ time. Express distance and time in the units required for '+unit+'.',v=>v+' '+unit);
    }
    m=match(s,vehicle+' (?:travels|moves|runs|rides) at ('+amount+') ('+velocityUnit+') for ('+amount+') ('+timeUnit+')[,.!?;]? (?:how far (?:does|did|will) it (?:travel|go|run)|(?:find|calculate|what is) (?:the )?distance(?: (?:covered|travelled|traveled))?)(?: in ('+lengthUnit+'))?') ||
      match(s,'at ('+amount+') ('+velocityUnit+')[,;]? how far (?:does|can|will|would) '+vehicle+' (?:travel|go|run) in ('+amount+') ('+timeUnit+')(?: in ('+lengthUnit+'))?');
    if(m){
      const [,speed,vu,time,tu,want]=m,kmh=mapRate(vu)==='km/h',du=want?mapLength(want):kmh?'km':'m';
      const t=converted(time,seconds[mapTime(tu)],kmh?3600:1);
      const rhs=converted(speed+' * '+t,kmh?1000:1,du==='km'?1000:1);
      return quantity(solveLinear,rhs,'Distance travelled','Let x be the distance in '+du+' at the stated speed.','Use distance = speed × time, with matching time units.',v=>v+' '+du);
    }
    m=match(s,'how (?:long|much time) (?:will|does|would) (?:it take (?:for )?)?'+vehicle+' (?:take to |to )?(?:travel|cover) ('+amount+') ('+lengthUnit+') at ('+amount+') ('+velocityUnit+')(?: in ('+timeUnit+'))?');
    if(!m)return null;
    const [,distance,lu,speed,vu,want]=m;
    if(!+speed)return invalid('Use a positive speed to find travel time.');
    const kmh=mapRate(vu)==='km/h',tu=want?mapTime(want):kmh?'h':'s';
    const d=converted(distance,mapLength(lu)==='km'?1000:1,kmh?1000:1);
    const rhs=converted(d+' / '+speed,kmh?3600:1,seconds[tu]);
    return quantity(solveLinear,rhs,'Travel time','Let x be the travel time in '+tu+'.','Use time = distance ÷ speed. Convert the units before dividing.',v=>v+' '+tu);
  }

  function rectangle(s, solveLinear) {
    const unit='(cm|mm|m|km)';
    const related=match(s,"(?:the length of a rectangle|a rectangle's length) is ("+amount+") "+unit+" (more|less) than its (?:width|breadth)[,.;] (?:its|the) perimeter is ("+amount+") "+unit+"[,.;] (?:find|what (?:are|is)) (?:its|the) (dimensions|length|width|breadth)");
    if(related){
      const [,delta,u1,comparison,perimeter,u2,target]=related;
      const mm={mm:1,cm:10,m:1000,km:1000000}, step=converted(delta,mm[u1],mm[u2]);
      const offset=comparison==='more'?' + ':' - ', eq='2 * (x + (x'+offset+step+')) = '+perimeter;
      const response=solveLinear(eq);
      if(!response.ok)return response;
      const width=response.answer.slice(4), length=solveLinear('x = ('+width+')'+offset+step).answer.slice(4);
      if([length,width].some(n=>n==='0' || n.startsWith('-')))return invalid('These quantities do not give two positive dimensions. Check the length difference and perimeter.');
      const l=decimal(length)+' '+u2, w=decimal(width)+' '+u2;
      return result('Rectangle dimensions','Let x be the width in '+u2+'. The length is '+printed('x'+offset+step)+'.',eq,
        ['Use perimeter = 2 × (width + length).',...response.steps,'Use the difference between length and width to obtain the second dimension.'],
        target==='dimensions'?'Length = '+l+', width = '+w:target==='length'?l:w);
    }
    const m=match(s,'(?:a|the) rectangle (?:has (?:a )?length(?: of)?|is) ('+amount+') '+unit+'(?: long)? and (?:a )?(?:(?:width|breadth)(?: of)? )?('+amount+') '+unit+'(?: wide)?[,.!?;]? (?:what is|find|calculate) (?:the |its )?(area|perimeter)(?: of (?:the|this) rectangle)?');
    if(!m)return null;
    const [,length,u1,width,u2,ask]=m;
    if(!+length || !+width)return invalid('Both dimensions of a rectangle must be positive.');
    const mm={mm:1,cm:10,m:1000,km:1000000}, w=converted(width,mm[u2],mm[u1]);
    const area=ask==='area', suffix=u1+(area?'²':'');
    return quantity(solveLinear,area?length+' * '+w:'2 * ('+length+' + '+w+')','Rectangle '+ask,'Let x be the '+ask+' of the rectangle in '+suffix+'.',area?'Multiply the length by the width using the same length unit.':'Add the length and width using the same unit, then double the sum.',v=>v+' '+suffix);
  }

  function solve(input, solveLinear) {
    if(typeof input!=='string' || input.length>1200 || typeof solveLinear!=='function')return null;
    const s=normalise(input);
    if(!s || !/[a-z]/.test(s))return null;
    for(const rule of [algebra,arithmetic,ages,sumDifference,consecutive,percentages,interest,purchases,inventory,ratio,motion,rectangle]){
      const worked=rule(s,solveLinear);
      if(worked)return worked;
    }
    return null;
  }
  const api={solve};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  if(typeof window!=='undefined')window.GaltiWordMaths=api;
})();
