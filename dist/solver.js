/* Offline, exact worked answers for the listed school mathematics exercises. */
(function () {
  'use strict';
  class Unsupported extends Error {}
  function reject(message) { throw new Unsupported(message); }
  const badExpression = 'Check the expression. Use x, numbers, brackets and the usual arithmetic signs. For powers, type x^2.';
  const abs = n => n < 0n ? -n : n;
  function gcd(a,b) {
    a = abs(a); b = abs(b);
    while (b) [a,b] = [b,a%b];
    return a;
  }
  class Q {
    constructor(n,d=1n) {
      if (!d) reject('A denominator is zero. Check the expression before solving.');
      if (abs(n).toString(2).length > 1024 || abs(d).toString(2).length > 1024) reject('Those numbers are too large for this worked example.');
      const k = gcd(n,d) * (d<0n ? -1n : 1n);
      this.n=n/k; this.d=d/k;
    }
    static decimal(t) {
      const [whole,fraction=''] = t.split('.');
      return new Q(BigInt((whole || '0') + fraction),10n**BigInt(fraction.length));
    }
    add(q) {return new Q(this.n*q.d+q.n*this.d,this.d*q.d);}
    sub(q) {return new Q(this.n*q.d-q.n*this.d,this.d*q.d);}
    mul(q) {return new Q(this.n*q.n,this.d*q.d);}
    div(q) {return new Q(this.n*q.d,this.d*q.n);}
    negative() {return new Q(-this.n,this.d);}
    magnitude() {return new Q(abs(this.n),this.d);}
    toString() {return this.d===1n ? String(this.n) : this.n+'/'+this.d;}
  }
  const ZERO = new Q(0n), ONE = new Q(1n);
  const integer = n => new Q(BigInt(n));
  const at = (p,i) => p[i] || ZERO;
  function trim(poly) {
    while(poly.length > 1 && poly[poly.length-1].n===0n) poly.pop();
    return poly;
  }
  function sum(a,b,minus=false) {
    const length=Math.max(a.length,b.length);
    return trim(Array.from({length},(_,i) => minus?at(a,i).sub(at(b,i)):at(a,i).add(at(b,i))));
  }
  function multiply(a,b) {
    if(a.length+b.length-2>16) reject('Use a polynomial of degree 16 or lower.');
    const result=Array(a.length+b.length-1).fill(ZERO);
    a.forEach((v,i)=>b.forEach((w,j)=>{result[i+j]=result[i+j].add(v.mul(w));}));
    return trim(result);
  }
  const supers='⁰¹²³⁴⁵⁶⁷⁸⁹';
  const subs='₀₁₂₃₄₅₆₇₈₉';
  function normalise(value) {
    if(typeof value!=='string' || !value.trim()) reject('Enter a question first.');
    if(value.length>500) reject('Use one question at a time, up to 500 characters.');
    let s=value.toLowerCase().trim()
      .replace(/\\(?:left|right)\b/g,'').replace(/\\(?:cdot|times)\b|[×·⋅]/g,'*')
      .replace(/\\div\b|÷/g,'/').replace(/[−–—]/g,'-')
      .replace(/\\(?:,|;|!|quad\b|qquad\b)/g,' ').replace(/\\(?:sin|cos|tan)\b/g,m=>m.slice(1))
      .replace(/\\pi\b/g,'π').replace(/\\circ\b/g,'°').replace(/\\int(?![a-z])/g,'∫')
      .replace(/\^\{°\}|\^°/g,'°').replace(/[?。]$/,'').trim();
    // Convert compact printed integral limits before converting ordinary powers.
    s=s.replace(/∫\s*([₋₊₀-₉]+)\s*([⁻⁺⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,(_,lo,hi) =>
      '∫_{'+[...lo].map(c=>c==='₋'?'-':c==='₊'?'+':subs.indexOf(c)).join('')+'}^{'+[...hi].map(c=>c==='⁻'?'-':c==='⁺'?'+':supers.indexOf(c)).join('')+'} ');
    s=s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,m=>'^'+[...m].map(c=>supers.indexOf(c)).join(''));
    s=s.replace(/\^\{(\d+)\}/g,'^$1')
      .replace(/\\(?:d?frac|tfrac)\s*\{d(y?)\}\s*\{dx\}/g,(_,y)=>'d'+y+'/dx ');
    const fractions={'½':'(1/2)','⅓':'(1/3)','⅔':'(2/3)','¼':'(1/4)','¾':'(3/4)'};
    s=s.replace(/[½⅓⅔¼¾]/g,(v,offset,str)=>{
      if(offset>0 && /\d/.test(str[offset-1])) reject('Write mixed numbers explicitly, for example 1 + 1/2.');
      return fractions[v];
    });
    for(let k=0;k<8 && /\\(?:d?frac|tfrac)/.test(s);k++) {
      s=s.replace(/\\(?:d?frac|tfrac)\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g,'(($1)/($2))');
    }
    return s.replace(/\^\{(\d+)\}/g,'^$1').replace(/[\[\]]/g,c=>c==='['?'(':')').replace(/\s+/g,' ').trim();
  }
  function polynomial(text) {
    const tokens=(text.match(/\d+(?:\.\d*)?|\.\d+|x|[()+*/^\-]|[^\s]/g)||[]);
    let index=0;
    function atom(){
      const token=tokens[index++];
      if(token==='x') return [ZERO,ONE];
      if(token==='('){
        const p=addition();
        if(tokens[index++]!==')') reject(badExpression);
        return p;
      }
      if(token && /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) return [Q.decimal(token)];
      reject(badExpression);
    }
    function power(){
      let result=atom();
      if(tokens[index]==='^'){
        index++;
        const exponent=tokens[index++];
        if(!/^\d+$/.test(exponent||'') || Number(exponent)>16) reject('Use a non-negative whole-number power up to 16.');
        if(Number(exponent)===0 && result.length===1 && !result[0].n) reject('The expression contains 0^0.');
        const base=result;
        result=[ONE];
        for(let j=0;j<Number(exponent);j++) result=multiply(result,base);
      }
      return result;
    }
    function unary(){
      if(tokens[index]==='+'){index++;return unary();}
      if(tokens[index]==='-'){index++;return unary().map(v=>v.negative());}
      return power();
    }
    function product(){
      let result=unary();
      while(index<tokens.length) {
        const op=tokens[index];
        if(op==='*' || op==='/') index++;
        else if(op!=='(' && op!=='x') break;
        const other=unary();
        if(op==='/'){
          if(other.length!==1) reject('This solver handles polynomial expressions with numeric denominators. A variable denominator needs a different method.');
          result=result.map(v=>v.div(other[0]));
        } else result=multiply(result,other);
      }
      return result;
    }
    function addition(){
      let result=product();
      while(tokens[index]==='+'||tokens[index]==='-'){
        const op=tokens[index++];result=sum(result,product(),op==='-');
      }
      return result;
    }
    const p=addition();
    if(index!==tokens.length) reject(badExpression);
    return trim(p);
  }
  function show(p) {
    let out='';
    for(let i=p.length-1;i>=0;i--){
      const q=p[i];
      if(!q.n) continue;
      const factor=String(q.magnitude());
      const variable=i===0?'':i===1?'x':'x'+String(i).split('').map(c=>supers[Number(c)]).join('');
      const magnitude=i>0 && factor==='1'?'':i>0 && q.d!==1n?'('+factor+')':factor;
      out+=(out?(q.n<0n?' − ':' + '):(q.n<0n?'−':''))+magnitude+variable;
    }
    return out||'0';
  }
  const worked=(topic,answer,steps)=>({ok:true,topic,answer,steps});
  function isqrt(n){
    if(n<2n) return n;
    let a=1n<<BigInt(Math.ceil(n.toString(2).length/2));
    let b=(a+n/a)/2n;
    while(b<a){a=b;b=(a+n/a)/2n;}
    return a;
  }
  function reduceRoot(n){
    let outside=1n, inside=n;
    for(let p=2n;p<=1000n && p*p<=inside;p++) {
      while(inside%(p*p)===0n){outside*=p;inside/=p*p;}
    }
    const remaining=isqrt(inside);
    if(remaining*remaining===inside){outside*=remaining;inside=1n;}
    return [outside,inside];
  }
  function radicalRoot(b,disc,den){
    let [k,r]=reduceRoot(disc);
    const g=gcd(gcd(b,k),den);
    b/=g;k/=g;den/=g;
    const radical=(k===1n?'':String(k))+'√'+r;
    const numerator=b===0n?'±'+radical:String(b)+' ± '+radical;
    return den===1n?numerator:(b===0n?numerator:'('+numerator+')')+' / '+den;
  }
  function solveEquation(text,level){
    let s=text.replace(/^(?:please\s+)?(?:find (?:the )?(?:roots|zeroes|zeros|solutions?) (?:of|to)|solve(?:\s+for x)?|find x(?:\s+(?:if|when))?)\s*[:;,]?\s*/,'').replace(/^(?:the\s+)?(?:(?:quadratic|linear)\s+)?equation\s*[:;,]?\s*/,'').replace(/\s+for\s+x\.?$/,'').replace(/\.$/,'');
    if(!s.includes('=') && /^(?:find (?:the )?(?:roots|zeroes|zeros) of)/.test(text)) s+='=0';
    const sides=s.split('=');
    if(sides.length!==2||!sides.every(x=>x.trim())) reject('Write the equation with one equals sign and an expression on each side.');
    const left=polynomial(sides[0]), right=polynomial(sides[1]);
    const p=sum(left,right,true), a=at(p,2), b=at(p,1), c=at(p,0);
    if(p.length>3 || (p.length===3 && level==='c9')) reject(level==='c9'?'Class 9 practice handles linear equations. Choose Class 10 for a quadratic.':'This equation is above degree two. Try a linear or quadratic equation.');
    if(p.length===1){
      const all=c.n===0n;
      return worked('Linear equation',all?'Every real value of x':'No solution',[
        'Collect the variable terms and constants on each side.',
        'Taking everything to the left gives '+show(p)+' = 0.',
        all?'Both sides are equal for every x.':'This statement is false for every x.'
      ]);
    }
    if(p.length===2){
      const ans=c.negative().div(b);
      return worked('Linear equation','x = '+ans,[
        'Expand brackets and collect like terms. The two sides simplify to '+show(left)+' = '+show(right)+'.',
        'Collect the x terms on the left and the constants on the right to get '+show([ZERO,b])+' = '+c.negative()+'.',
        'Divide both sides by '+b+' to get x = '+ans+'.'
      ]);
    }
    const d=a.d*b.d*c.d;
    let A=a.n*(d/a.d),B=b.n*(d/b.d),C=c.n*(d/c.d);
    const g=gcd(gcd(A,B),C)*(A<0n?-1n:1n);
    A/=g;B/=g;C/=g;
    const disc=B*B-4n*A*C;
    const steps=['Move all terms to one side and simplify to '+show([integer(C),integer(B),integer(A)])+' = 0.',
      'The discriminant b² − 4ac is ('+B+')² − 4('+A+')('+C+') = '+disc+'.'];
    let answer;
    if(disc<0n){
      answer='No real roots';
      steps.push('A negative discriminant has no real square root, so there is no real value of x.');
    } else {
      steps.push('Substitute into the quadratic formula x = (−b ± √D) / (2a).');
      const q=isqrt(disc);
      if(disc===0n) answer='x = '+new Q(-B,2n*A)+' (repeated root)';
      else if(q*q===disc) answer='x = '+new Q(-B-q,2n*A)+' or x = '+new Q(-B+q,2n*A);
      else answer='x = '+radicalRoot(-B,disc,2n*A);
      steps.push('Simplify both branches to get '+answer+'.');
    }
    return worked('Quadratic equation',answer,steps);
  }
  function scalar(text) {
    const p=polynomial(text);
    if(p.length!==1) reject('Use a numerical value for this bound or angle.');
    return p[0];
  }
  function evaluate(p,x){
    return p.reduceRight((total,coefficient)=>total.mul(x).add(coefficient),ZERO);
  }
  function derivative(text){
    const s=text.replace(/^(?:differentiate|(?:find\s+)?(?:the\s+)?(?:first\s+)?derivative\s+of|(?:find\s+)?d\s*y?\s*\/\s*d\s*x(?:\s+(?:if|of|when))?)\s*[:;,]?\s*/,'')
      .replace(/\s+with respect to x\.?$/,'').replace(/^(?:y|f\s*\(x\))\s*=\s*/,'').replace(/\.$/,'');
    const p=polynomial(s);
    const dp=p.length===1?[ZERO]:p.slice(1).map((q,i)=>q.mul(integer(i+1)));
    return worked('Polynomial derivative','dy/dx = '+show(dp),[
      'Write the polynomial in descending powers of x: '+show(p)+'.',
      'Apply the power rule to each term. The derivative of axⁿ is an·xⁿ⁻¹, and the derivative of a constant is 0.',
      'Combine the differentiated terms to get '+show(dp)+'.'
    ]);
  }
  function integral(text){
    let s=text.replace(/^(?:integrate|(?:find\s+|evaluate\s+)?(?:the\s+)?(?:(?:definite|indefinite)\s+)?integral\s+of|(?:evaluate\s+)?∫)\s*[:]?\s*/,'').replace(/\.$/,'');
    const bound='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:\\s*\\/\\s*\\d+)?';
    let lower, upper;
    // Written integral notation, e.g. ∫_{-2}^{3} or ∫_0^2.
    const notation=s.match(new RegExp('^_\\s*(?:\\{('+bound+')\\}|('+bound+'))\\s*\\^\\s*(?:\\{('+bound+')\\}|('+bound+'))\\s*'));
    if(notation) { lower=notation[1]||notation[2];upper=notation[3]||notation[4];s=s.slice(notation[0].length); }
    else {
      const prefix=s.match(new RegExp('^from\\s+('+bound+')\\s+to\\s+('+bound+')\\s+(?:of\\s+)?'));
      const suffix=s.match(new RegExp('\\s+(?:from\\s+('+bound+')\\s+to\\s+('+bound+')|between\\s+('+bound+')\\s+and\\s+('+bound+'))$'));
      if(prefix){lower=prefix[1];upper=prefix[2];s=s.slice(prefix[0].length);}
      else if(suffix){lower=suffix[1]||suffix[3];upper=suffix[2]||suffix[4];s=s.slice(0,suffix.index);}
    }
    s=s.replace(/\s+with respect to x$/,'').trim();
    s=/^d\s*x$/.test(s) ? '1' : s.replace(/\s*d\s*x\s*$/,'').trim();
    const p=polynomial(s);
    const antiderivative=trim([ZERO,...p.map((q,i)=>q.div(integer(i+1)))]);
    const F=show(antiderivative);
    const steps=['Write the integrand as '+show(p)+'.','Increase each exponent by 1, then divide the coefficient by that new exponent. One antiderivative is F(x) = '+F+'.'];
    if(lower===undefined){
      const answer=F==='0'?'C':F+' + C';
      steps.push('Add an arbitrary constant C, since its derivative is zero.');
      return worked('Indefinite polynomial integral',answer,steps);
    }
    const lo=scalar(lower),hi=scalar(upper),Flo=evaluate(antiderivative,lo),Fhi=evaluate(antiderivative,hi);
    steps.push('At the upper bound, F('+hi+') = '+Fhi+'. At the lower bound, F('+lo+') = '+Flo+'.');
    steps.push('Subtract the lower value from the upper value: ('+Fhi+') − ('+Flo+') = '+Fhi.sub(Flo)+'.');
    return worked('Definite polynomial integral',String(Fhi.sub(Flo)),steps);
  }
  function specialTrig(fn,angle){
    let degree;
    if(angle.includes('π')){
      const m=/^([+-]?\d*)π(?:\/(\d+))?$/.exec(angle.replace(/\s/g,''));
      if(!m) reject('Write a radian angle as a multiple of π, such as π/6.');
      const numerator=m[1]==='-'?-1n:m[1]===''||m[1]==='+'?1n:BigInt(m[1]);
      degree=new Q(180n*numerator,BigInt(m[2]||'1'));
    } else degree=scalar(angle.replace(/(?:degrees?|deg|°)/g,''));
    if(degree.d!==1n) reject('Try a standard angle such as 30°, 45°, 60° or 90°.');
    const d=Number((degree.n%360n+360n)%360n);
    const reference=d<=90?d:d<=180?180-d:d<=270?d-180:360-d;
    if(![0,30,45,60,90].includes(reference)) reject('Use a standard angle with reference angle 0°, 30°, 45°, 60° or 90°.');
    if(fn==='tan'&&reference===90) return null;
    const sign=fn==='sin'?(d<=180?1:-1):fn==='cos'?(d<=90||d>=270?1:-1):((d<90||d>=180&&d<270)?1:-1);
    const values={
      sin: {0:[0,1,1],30:[1,2,1],45:[1,2,2],60:[1,2,3],90:[1,1,1]},
      cos: {0:[1,1,1],30:[1,2,3],45:[1,2,2],60:[1,2,1],90:[0,1,1]},
      tan: {0:[0,1,1],30:[1,3,3],45:[1,1,1],60:[1,1,3]}
    };
    const [num,den,root]=values[fn][reference];
    return {q:new Q(BigInt(sign*num),BigInt(den)),root};
  }
  function showRadicals(terms){
    let text='';
    for(const [root,q] of [...terms.entries()].sort((a,b)=>a[0]-b[0])){
      if(!q.n)continue;
      const coeff=q.magnitude();
      const body=root===1?String(coeff):(coeff.n===1n?'':String(coeff.n))+'√'+root+(coeff.d===1n?'':'/'+coeff.d);
      text+=(text?(q.n<0n?' − ':' + '):(q.n<0n?'−':''))+body;
    }
    return text||'0';
  }
  function trigonometry(text){
    let s=text.replace(/^(?:evaluate|simplify|(?:find|calculate)(?:\s+the)?(?:\s+(?:exact\s+)?value)?(?:\s+of)?)\s*[:]?\s*/,'').replace(/\.$/,'').trim();
    const trigPart=/^(?:(\d+(?:\.\d*)?|\.\d+)\s*\*?\s*)?(sin|cos|tan)\s*(\^2)?\s*(\()?\s*([+-]?(?:\d+(?:\.\d*)?|\.\d+)\s*(?:°|degrees?\b|deg\b)|[+-]?\d*\s*π(?:\s*\/\s*\d+)?)\s*(\))?/;
    const sums=new Map(),steps=[];
    let first=true, undefinedAngle=null;
    while(s){
      const sign=s[0]==='-'?-1:1;
      if(s[0]==='-'||s[0]==='+')s=s.slice(1).trim();
      else if(!first)reject('Separate trigonometric terms with + or −.');
      const m=trigPart.exec(s);
      if(!m || Boolean(m[4])!==Boolean(m[6]))reject('Use sin, cos or tan with a specified angle, such as sin(30°) or cos(π/3).');
      const [,coefficient,fn,squared,,angle]=m;
      const value=specialTrig(fn,angle);
      if(!value) undefinedAngle=angle;
      else {
        steps.push('From the standard-angle values and the quadrant sign, '+fn+'('+angle+') = '+showRadicals(new Map([[value.root,value.q]]))+'.');
        let {q,root}=value;
        if(squared){q=q.mul(q).mul(integer(root));root=1;}
        q=q.mul(Q.decimal(coefficient||'1')).mul(integer(sign));
        sums.set(root,(sums.get(root)||ZERO).add(q));
      }
      s=s.slice(m[0].length).trim();first=false;
    }
    if(first) reject('Enter a trigonometric expression.');
    if(undefinedAngle!==null) return worked('Standard-angle trigonometry','Undefined',[
      'Write tan θ as sin θ / cos θ.',
      'At '+undefinedAngle+', cos θ = 0. The expression contains division by zero.'
    ]);
    const answer=showRadicals(sums);
    steps.push('Substitute the exact values and simplify to get '+answer+'.');
    return worked('Standard-angle trigonometry',answer,steps);
  }

  const samples={
    c9:[{topic:'Linear equation',question:'Solve 3(x + 4) = 21 for x'},{topic:'Fractions',question:'(x − 2)/3 = 5/2'}],
    c10:[{topic:'Quadratic roots',question:'Solve x² − 5x + 6 = 0'},{topic:'Irrational roots',question:'Solve 2x² − 3 = 0'}],
    i1:[{topic:'Exact trigonometry',question:'Evaluate sin(30°) + cos(60°)'},{topic:'Polynomial derivative',question:'Differentiate 3x³ − 4x + 7'}],
    i2:[{topic:'Definite integral',question:'Integrate x² + 1 from 0 to 3'},{topic:'Indefinite integral',question:'Integrate 4x³ − 6x + 2'}]
  };
  const coverage={c9:'Linear equations with one variable',c10:'Linear and quadratic equations',i1:'Standard-angle trigonometry and polynomial derivatives',i2:'Definite and indefinite polynomial integrals, and polynomial derivatives'};
  const extra=typeof window!=='undefined'?window.GaltiExtra:(typeof module!=='undefined'&&module.exports?require('./extra-topics.js'):null);
  for(const id of Object.keys(samples)){
    const topics=extra?.byLevel?.[id];
    if(!topics)continue;
    for(const item of topics.items||[]) samples[id].push({topic:item.title,question:item.question});
    if(topics.coverage) coverage[id]+=', '+topics.coverage;
  }
  const levels=Object.fromEntries(Object.keys(samples).map(id=>[id,{items:samples[id],coverage:coverage[id]}]));
  function solve(input,level){
    try {
      if(!Object.hasOwn(samples,level)) reject('Choose Class 9, Class 10, Inter 1 or Inter 2.');
      const expansion = typeof window !== 'undefined' ? window.GaltiExpansion : require('./expansion.js');
      const expanded = expansion?.solve(input);
      if (expanded) return expanded;
      const english=typeof window!=='undefined' ? window.GaltiWordMaths : require('./word-maths.js');
      if (typeof input==='string' && input.length<=1200 && /[a-z]{2}/i.test(input)) {
        const result=english?.solve(input,eq=>solveEquation(normalise(eq),'c10'));
        if(result)return result.ok ? result : {...result,wordProblem:true};
      }
      const s=normalise(input);
      if (/(?:^|[^a-z])x\s*\d/.test(s) || /x\s*\*\s*(?:$|[+=)\-])/.test(s) || /[*/^]\s*(?:$|=|\))/.test(s)) {
        reject('Review the typed or scanned exponent and multiplication signs. Enter x² as x^2, x³ as x^3, and multiplication as x*(...).');
      }
      const additional=extra?.solve(input,level);
      if(additional) return additional;
      if((level==='i1'||level==='i2') && /^(?:differentiate\b|(?:find\s+)?(?:the\s+)?(?:first\s+)?derivative\b|(?:find\s+)?d\s*y?\s*\/\s*d\s*x)/.test(s))return derivative(s);
      if(level==='i2' && /^(?:integrate\b|(?:find\s+|evaluate\s+)?(?:the\s+)?(?:(?:definite|indefinite)\s+)?integral\b|(?:evaluate\s+)?∫)/.test(s))return integral(s);
      if((level==='i1'||level==='i2') && /(?:sin|cos|tan)(?=[^a-z]|$)/.test(s))return trigonometry(s);
      if((level==='c9'||level==='c10') && (s.includes('=') || /^(?:solve\b|find (?:the )?(?:roots|zeroes|zeros) of)/.test(s)))return solveEquation(s,level);
      reject('For this level, try '+coverage[level]+'. You can load an example to see the notation.');
    } catch(err) {
      if(err instanceof Unsupported) return {ok:false,message:err.message};
      throw err;
    }
  }
  const api={solve,samples,levels,coverage};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof window!=='undefined') window.GaltiSolver=api;
})();
