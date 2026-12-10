/* Offline school-level numericals. Every calculation starts with dimensioned input. */
(function () {
  'use strict';
  class QuestionError extends Error {}
  function ask(message) { throw new QuestionError(message); }
  const units = new Map();
  function unit(kind, factor, display, ...names) {
    const entry = {kind, factor, display, name:names[0]};
    for (const name of names) units.set(name, entry);
  }
  unit('distance',1,'m','m','metre','metres','meter','meters');
  unit('distance',1000,'km','km','kilometre','kilometres','kilometer','kilometers');
  unit('distance',0.01,'cm','cm','centimetre','centimetres','centimeter','centimeters');
  unit('time',1,'s','s','sec','secs','second','seconds');
  unit('time',60,'min','min','mins','minute','minutes');
  unit('time',3600,'h','h','hr','hrs','hour','hours');
  unit('speed',1,'m/s','m/s','metres per second','meters per second');
  unit('speed',1/3.6,'km/h','km/h','km/hr','kmph','kph','kilometres per hour','kilometers per hour');
  unit('voltage',1,'V','v','volt','volts');
  unit('voltage',0.001,'mV','mv','millivolt','millivolts');
  unit('current',1,'A','a','amp','amps','ampere','amperes');
  unit('current',0.001,'mA','ma','milliamp','milliamps','milliamperes');
  unit('resistance',1,'Ω','ohm','ohms','ω');
  unit('resistance',1000,'kΩ','kohm','kohms','kω');
  // Use grams as the common mass unit and convert to kilograms for F = ma.
  unit('mass',1,'g','g','gram','grams','gramme','grammes');
  unit('mass',1000,'kg','kg','kilogram','kilograms');
  unit('mass',0.001,'mg','mg','milligram','milligrams');
  unit('acceleration',1,'m/s²','m/s^2','m/s2','m/s/s','metres per second squared','meters per second squared');
  unit('acceleration',0.01,'cm/s²','cm/s^2','cm/s2');
  unit('force',1,'N','n','newton','newtons');
  unit('force',1000,'kN','kn','kilonewton','kilonewtons');
  unit('capacitance',1,'F','f','farad','farads');
  unit('capacitance',0.001,'mF','mf','millifarad','millifarads');
  unit('capacitance',1e-6,'µF','uf','microfarad','microfarads');
  unit('capacitance',1e-9,'nF','nf','nanofarad','nanofarads');
  unit('capacitance',1e-12,'pF','pf','picofarad','picofarads');
  unit('charge',1,'C','c','coulomb','coulombs');
  unit('charge',0.001,'mC','mc','millicoulomb','millicoulombs');
  unit('charge',1e-6,'µC','uc','microcoulomb','microcoulombs');
  unit('charge',1e-9,'nC','nc','nanocoulomb','nanocoulombs');
  unit('amount',1,'mol','mol','mole','moles');
  unit('amount',0.001,'mmol','mmol','millimole','millimoles');
  unit('molarMass',1,'g/mol','g/mol','grams per mole');
  unit('molarMass',1000,'kg/mol','kg/mol','kilograms per mole');
  unit('volume',1,'L','l','litre','litres','liter','liters','dm^3','dm3');
  unit('volume',0.001,'mL','ml','millilitre','millilitres','milliliter','milliliters','cm^3','cm3','cc');
  unit('molarity',1,'mol/L','mol/l','mol per litre','mol per liter','molar');
  unit('molarity',0.001,'mmol/L','mmol/l','millimolar');
  unit('percentage',1,'%','%','percent','per cent');
  const escape = s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
  const names=[...units.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|');
  const number='[+-]?(?:\\d+(?:\\.\\d*)?|\\.\\d+)(?:e[+-]?\\d+)?';
  const token=new RegExp('('+number+')\\s*('+names+')(?![a-z0-9/^])','g');
  const unsupportedUnits='Give every measurement a supported unit, such as 12 km, 30 min, 2 mol or 500 mL. Use one question at a time.';
  const format=x=>String(Number(x.toPrecision(10)));
  const topics={
    physics:{
      c9:'Average speed, distance and travel time',
      c10:'Voltage, current and resistance using Ohm’s law',
      i1:'Net force, mass and acceleration',
      i2:'Capacitor charge, capacitance and voltage'
    },
    chemistry:{
      c9:'Mass percentage and mass fraction of a solution',
      c10:'Conservation of mass in a closed reaction',
      i1:'Amount in moles, sample mass and molar mass',
      i2:'Molarity, solute amount and solution volume'
    }
  };
  const samples={
    physics:{
      c9:[{topic:'Average speed',question:'A cyclist travels 12 km in 40 min. Find the average speed in km/h.'},{topic:'Time taken',question:'A runner covers 600 m at 5 m/s. Find the time in minutes.'}],
      c10:[{topic:'Current',question:'A 12 V battery is connected across a 6 Ω resistor. Find the current.'},{topic:'Resistance',question:'An ohmic resistor carries 200 mA at 4 V. Find its resistance.'}],
      i1:[{topic:'Net force',question:'A 3 kg cart accelerates at 2 m/s². Find the net force.'},{topic:'Acceleration',question:'A 250 g block experiences a net force of 2 N. Find its acceleration.'}],
      i2:[{topic:'Capacitor charge',question:'A 4 µF capacitor is connected across 3 V. Find its charge in µC.'},{topic:'Capacitance',question:'A capacitor stores 36 µC at 12 V. Find its capacitance in µF.'}]
    },
    chemistry:{
      c9:[{topic:'Mass percentage',question:'A solution contains 10 g of sugar and 90 g of water. Find the mass percentage of sugar.'},{topic:'Mass fraction',question:'A 250 g solution contains 25 g of solute. Find the mass fraction of the solute.'}],
      c10:[{topic:'Product mass',question:'In a closed reaction, 12 g and 32 g of reactants form a single product. Find the mass of the product.'},{topic:'Missing product',question:'In a closed reaction the total reactant mass is 50 g. One product has mass 18 g. Find the mass of the other product.'}],
      i1:[{topic:'Amount of substance',question:'A sample has mass 18 g and molar mass 18 g/mol. Find the amount in moles.'},{topic:'Sample mass',question:'A sample contains 250 mmol of sucrose with molar mass 342 g/mol. Find the mass in grams.'}],
      i2:[{topic:'Molarity',question:'A solution contains 0.2 mol of solute in 500 mL of solution. Find its molarity.'},{topic:'Concentration from mass',question:'A 180 mL solution contains 3.24 g of glucose with molar mass 180 g/mol. Find its molarity.'}]
    }
  };
  function normalise(input) {
    if(typeof input!=='string' || !input.trim()) ask('Enter the question first.');
    if(input.length>1200) ask('Enter one short numerical question at a time.');
    return input.replace(/[−–—]/g,'-').replace(/[µμ]/g,'u').replace(/⁻¹/g,'^-1').replace(/⁻²/g,'^-2')
      .replace(/²/g,'^2').replace(/³/g,'^3')
      .replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1').replace(/(\d|\.)\s*[×x*]\s*10\s*\^\s*([+-]?\d+)/g,'$1e$2')
      .replace(/\bmM\b|(?<=\d)mM\b/g,'mmol/l').replace(/\bM\b|(?<=\d)M\b/g,'mol/l')
      .toLowerCase().replace(/([a-z]+)\s*\/\s*([a-z]+)/g,'$1/$2')
      .replace(/\b(k?g)\s*mol\s*\^?\s*-1\b/g,'$1/mol').replace(/\b(m?mol)\s*l\s*\^?\s*-1\b/g,'$1/l')
      .replace(/\b(cm|m|km)\s*(s|h)\s*\^?\s*-(1|2)\b/g,(_,a,b,p)=>a+'/'+b+(p==='2'?'^2':''))
      .replace(/\s+/g,' ').trim();
  }
  function measurements(s) {
    const items=[];
    const mask=s.replace(token,(match,value,name,index)=>{
      const u=units.get(name), val=Number(value)*u.factor;
      if(!Number.isFinite(val) || Math.abs(val)>1e24) ask('Use finite school-scale measurements below 10²⁴ in base units.');
      items.push({kind:u.kind,base:val,raw:match,at:index,end:index+match.length});
      return ' '.repeat(match.length);
    });
    // Catch extra numbers, compound units that only partially matched, or omitted units.
    if(/\d/.test(mask.replace(/\b(?:cm|dm)\^?3\b|\b(?:cm|m)\/s\^?2\b/g,''))) ask(unsupportedUnits);
    return items;
  }
  function requestText(s) {
    const questions=[...s.matchAll(/\b(?:find|calculate|determine|what (?:is|are)|work out|compute)\s+/g)];
    if(!questions.length) ask('State what to find, for example “Find the current” or “Calculate the molarity”.');
    return s.slice(questions[questions.length-1].index+questions[questions.length-1][0].length)
      .split(/\b(?:if|when|given|using)\b|[?.;]|\s+for\s+(?=(?:a|an|the|\d+))/)[0].trim();
  }
  function outputUnit(query,kind,defaultName) {
    const requested=query.match(/\bin\s+([a-zω%][a-z0-9/^ω% ]*)$/);
    if(!requested) return units.get(defaultName);
    const name=requested[1].trim();
    const u=units.get(name);
    if(!u || u.kind!==kind) ask('Check the requested output unit. It should measure '+(kind==='molarMass'?'molar mass':kind)+'.');
    return u;
  }
  function solved(topic,value,u,label,steps) {
    if(!Number.isFinite(value))ask('The given measurements do not produce a finite answer.');
    const selected=format(value/u.factor)+(u.display==='%'?'':' ')+u.display;
    const aliases=new Set([selected]);
    const allowed=new Set();
    // /L and M are interchangeable for concentration, as are µ and μ for micro.
    for(const item of units.values()){
      if(item.kind!==u.kind || allowed.has(item.display))continue;
      allowed.add(item.display);
      const n=format(value/item.factor), unitText=item.display;
      aliases.add(n+(unitText==='%'?'':' ')+unitText);
      if(unitText==='mol/L')aliases.add(n+' M');
      if(unitText==='mmol/L')aliases.add(n+' mM');
      if(unitText.includes('µ'))aliases.add(n+' '+unitText.replace('µ','μ'));
      if(unitText==='Ω')aliases.add(n+' ohm');
    }
    return {ok:true,topic,answer:label+' = '+selected,steps,optionAnswers:[...aliases]};
  }
  function display(item,baseUnit) {
    const u=units.get(baseUnit);
    return item.raw+' = '+format(item.base/u.factor)+' '+u.display;
  }
  function findTarget(query,options) {
    const hits=Object.entries(options).map(([k,regex])=>[k,regex.exec(query)]).filter(([,m])=>m).sort((a,b)=>a[1].index-b[1].index);
    if(!hits.length) ask('State which quantity to find. Try one of the examples for this topic.');
    return hits[0][0];
  }
  function getMap(items) {
    const map={};
    for(const item of items){
      if(map[item.kind])ask('Use a single given value for each quantity in this formula.');
      map[item.kind]=item;
    }
    return map;
  }
  const need=(map,k)=>{if(!map[k])ask('Check that the given quantities match the formula. A value for '+(k==='molarMass'?'molar mass':k)+' with its unit is needed.');return map[k];};
  const positive=(n,label)=>{if(n<=0)ask(label+' must be greater than zero.');};
  const nonnegative=(n,label)=>{if(n<0)ask(label+' cannot be negative for this question.');};
  // Internally form product = factor A × factor B. Unit scale supplies the
  // physical base associated with each named quantity in the displayed formula.
  const equations={
    'physics.c9':{k:['distance','speed','time'],units:['m','m/s','s'],symbol:['d','v','t'],title:['Distance','Average speed','Time'],match:{distance:/\bdistance\b/,speed:/\bspeed\b/,time:/\b(?:time|duration)\b/},nonneg:['distance','speed'],pos:['time'],topic:'Average speed'},
    'physics.c10':{k:['voltage','current','resistance'],units:['v','a','ohm'],symbol:['V','I','R'],title:['Voltage','Current','Resistance'],match:{voltage:/\b(?:voltage|potential difference)\b/,current:/\bcurrent\b/,resistance:/\bresistance\b/},nonneg:['resistance'],topic:'Ohm’s law'},
    'physics.i1':{k:['force','mass','acceleration'],units:['n','kg','m/s^2'],symbol:['F','m','a'],title:['Net force','Mass','Acceleration'],match:{force:/\bforce\b/,mass:/\bmass\b/,acceleration:/\bacceleration\b/},pos:['mass'],topic:'Newton’s second law'},
    'physics.i2':{k:['charge','capacitance','voltage'],units:['c','f','v'],symbol:['Q','C','V'],title:['Charge','Capacitance','Voltage'],match:{charge:/\bcharge\b/,capacitance:/\bcapacitance\b/,voltage:/\b(?:voltage|potential difference)\b/},pos:['capacitance'],topic:'Capacitor charge'},
    'chemistry.i1':{k:['mass','amount','molarMass'],units:['g','mol','g/mol'],symbol:['m','n','M'],title:['Sample mass','Amount','Molar mass'],match:{molarMass:/\bmolar mass\b/,mass:/\b(?:sample mass|mass)\b/,amount:/\b(?:amount|moles|number of moles)\b/},nonneg:['mass','amount'],pos:['molarMass'],topic:'Amount of substance'},
    'chemistry.i2':{k:['amount','molarity','volume'],units:['mol','mol/l','l'],symbol:['n','c','V'],title:['Amount','Molarity','Solution volume'],match:{molarity:/\b(?:molarity|molar concentration|concentration)\b/,volume:/\bvolume\b/,amount:/\b(?:amount|moles)\b/},nonneg:['amount','molarity'],pos:['volume'],topic:'Molarity'}
  };
  function equationResult(key,s,query,items){
    const rule=equations[key];
    const requested=findTarget(query,rule.match), j=rule.k.indexOf(requested), map=getMap(items);
    const steps=[];
    if(key==='chemistry.i2' && map.mass && map.molarMass && !map.amount){
      positive(map.molarMass.base,'Molar mass');nonnegative(map.mass.base,'Sample mass');
      const mol=map.mass.base/map.molarMass.base;
      steps.push('Convert mass to moles using n = m/M: '+format(map.mass.base)+' g ÷ '+format(map.molarMass.base)+' g/mol = '+format(mol)+' mol.');
      delete map.mass;delete map.molarMass;map.amount={kind:'amount',base:mol,raw:format(mol)+' mol'};
    }
    if(Object.keys(map).length!==2||map[requested]||Object.keys(map).some(k=>!rule.k.includes(k)))ask('Supply the two known quantities for '+rule.topic+' and ask for the third.');
    const values=rule.k.map((k,i)=>{
      if(i===j)return null;
      const v=need(map,k).base/units.get(rule.units[i]).factor;
      if(rule.pos?.includes(k))positive(v,rule.title[i]);
      if(rule.nonneg?.includes(k))nonnegative(v,rule.title[i]);
      return v;
    });
    const [p,a,b]=rule.symbol;
    steps.push('Use '+p+' = '+a+' × '+b+'.');
    for(let i=0;i<3;i++)if(i!==j)steps.push('Use '+rule.title[i].toLowerCase()+' in compatible units: '+display(map[rule.k[i]],rule.units[i])+'.');
    let v;
    if(j===0){v=values[1]*values[2];steps.push('Multiply: '+p+' = '+format(values[1])+' × '+format(values[2])+' = '+format(v)+' '+units.get(rule.units[0]).display+'.');}
    else {
      const denominator=j===1?2:1;
      if(values[denominator]===0)ask('The formula would require dividing by zero. These values cannot determine the requested quantity.');
      v=values[0]/values[denominator];
      steps.push('Rearrange: '+rule.symbol[j]+' = '+p+'/'+rule.symbol[denominator]+' = '+format(values[0])+' ÷ '+format(values[denominator])+' = '+format(v)+' '+units.get(rule.units[j]).display+'.');
    }
    if(rule.pos?.includes(requested))positive(v,rule.title[j]);
    if(rule.nonneg?.includes(requested))nonnegative(v,rule.title[j]);
    const base=v*units.get(rule.units[j]).factor;
    const requestedUnit=outputUnit(query,requested,rule.units[j]);
    if(requestedUnit.factor!==units.get(rule.units[j]).factor)steps.push('Convert to '+requestedUnit.display+': '+format(base/requestedUnit.factor)+' '+requestedUnit.display+'.');
    return solved(rule.topic,base,requestedUnit,rule.title[j],steps);
  }
  const substances={sugar:'solute',salt:'solute',glucose:'solute',sucrose:'solute',solute:'solute',water:'solvent',solvent:'solvent',solution:'solution'};
  function fractionResult(s,query,items) {
    if(!/\b(?:mass fraction|mass percent(?:age)?|percent(?:age)? by mass|mass by mass percentage|w\/w)\b/.test(query))ask('Ask for the mass percentage or mass fraction of a named solute.');
    if(items.length!==2||items.some(item=>item.kind!=='mass'))ask('Give the solute mass and either the solution mass or the solvent mass. Both inputs must use mass units.');
    const masses={};
    for(const item of items){
      nonnegative(item.base,'Mass');
      const after=s.slice(item.end);
      const before=s.slice(0,item.at);
      const following=after.match(/^\s*(?:of\s+(?:the\s+)?)?(?:(?:salt|sugar|glucose|sucrose)\s+)?(solute|solvent|solution|sugar|salt|glucose|sucrose|water)\b/);
      const preceding=before.match(/\b(solute|solvent|solution|water|sugar|salt|glucose|sucrose)\s*(?:mass\s*)?(?:is|of|=|:|has a mass of|weighs)?\s*$/);
      const role=substances[(following||preceding||[])[1]];
      if(!role||masses[role])ask('Label the masses clearly, for example “10 g of solute and 90 g of water”.');
      masses[role]=item;
    }
    if(!masses.solute||(!masses.solution&&!masses.solvent))ask('Name which mass belongs to the solute and which belongs to the solution or solvent.');
    const total=masses.solution?.base??masses.solute.base+masses.solvent.base;
    positive(total,'Solution mass');
    if(masses.solute.base>total)ask('The solute mass cannot exceed the solution mass.');
    const targetSolvent=/\b(?:of|for) (?:the )?(?:water|solvent)\b/.test(query);
    const targetName=targetSolvent?'solvent':'solute';
    const targetMass=targetSolvent?total-masses.solute.base:masses.solute.base;
    const fraction=targetMass/total;
    const steps=[masses.solution?'The complete solution has mass '+format(total)+' g.':
      'Add the solute and solvent masses: '+format(masses.solute.base)+' g + '+format(masses.solvent.base)+' g = '+format(total)+' g of solution.',
      'Mass fraction = '+targetName+' mass / solution mass = '+format(targetMass)+' / '+format(total)+' = '+format(fraction)+'.'];
    if(/mass fraction/.test(query)){
      return {ok:true,topic:'Mass fraction',answer:'Mass fraction = '+format(fraction),steps,optionAnswers:[format(fraction)]};
    }
    steps.push('Multiply the mass fraction by 100 to express it as a percentage.');
    return solved('Mass percentage',fraction*100,units.get('%'),'Mass percentage',steps);
  }
  function conservation(s,query,items){
    if(!/\bmass\b/.test(query) || !/\b(?:reactants?|products?)\b/.test(s))ask('Ask for a product mass or total reactant mass in a closed reaction.');
    if(items.length!==2||items.some(item=>item.kind!=='mass'))ask('Give two known masses in g, mg or kg for the closed reaction.');
    for(const item of items)nonnegative(item.base,'Mass');
    const [first,second]=items;
    const prompt=s.slice(0,s.lastIndexOf(query)).replace(/(?:find|calculate|determine|what is)\s*$/,'');
    const singleDirection = /(?:reactants?[^.?!]*?reactants?|products?[^.?!]*?products?)/.test(prompt);
    const steps=['In a closed system, total reactant mass equals total product mass.'];
    let result;
    if(/\b(?:other|remaining|missing)\s+(?:products?|reactants?)\b/.test(query)){
      function totalLabel(item){
        return /\b(?:total(?:\s+(?:product|reactant)s?)?\s+mass|total mass of (?:the )?(?:products?|reactants?)|(?:products?|reactants?)\s+(?:have\s+)?(?:a\s+)?total mass)\s*(?:is|of|=|:)?\s*$/.test(s.slice(0,item.at))
          || /^\s*(?:total(?:\s+(?:product|reactant)s?)?\s+mass|(?:of\s+)?(?:products?|reactants?)\s+in total)\b/.test(s.slice(item.end));
      }
      const whole=items.filter(totalLabel);
      if(whole.length!==1)ask('Label the total mass explicitly, such as “total reactant mass is 50 g”, and give one component mass.');
      const part=whole[0]===first?second:first;
      result=whole[0].base-part.base;
      if(result<0)ask('The known component mass exceeds the stated total mass.');
      steps.push('Subtract the known component from the total: '+format(whole[0].base)+' g − '+format(part.base)+' g = '+format(result)+' g.');
    } else {
      const targetTotal=/\b(?:total|combined) (?:mass|reactant|product)|\bmass of (?:all |both )?(?:the )?(?:products|reactants)\b/.test(query);
      const soleProduct=/\b(?:single|only|one) product\b/.test(s)&&/\bproduct\b/.test(query);
      if(/\btotal\s+(?:mass|reactant|product)|\b(?:product|reactant)\s+mass\s+(?:is|=)/.test(prompt))ask('One input is already a total. Label a component and ask for the missing product or reactant mass.');
      const sharedPair=/\b(?:reactants?|products?)\b/.test(prompt) &&
        /(?:\band\b|[+,])/.test(s.slice(first.end,second.at));
      if(!sharedPair&&!singleDirection)ask('Identify both known masses as components on the same side of the closed reaction.');
      if(/(?:reactant[^.]*?(?:produces?|yields?)|produces?|yields?)\s+[^.]*$/.test(s.slice(first.end,second.at)))ask('The two known masses are on different sides of the reaction. Label a total and a component.');
      if(!targetTotal&&!soleProduct)ask('Specify that all listed reactants form one product, or explicitly ask for their total mass.');
      result=first.base+second.base;
      steps.push('Add the two component masses: '+format(first.base)+' g + '+format(second.base)+' g = '+format(result)+' g.');
    }
    return solved('Conservation of mass',result,outputUnit(query,'mass','g'),'Mass',steps);
  }
  function solve(input,level,subject) {
    try{
      if(!Object.hasOwn(topics,subject)||!Object.hasOwn(topics[subject],level))ask('Select a supported subject and level.');
      const s=normalise(input),query=requestText(s),items=measurements(s);
      if(!items.length)ask('Include the numerical values and their units. This topic covers '+topics[subject][level]+'.');
      if(subject==='chemistry'&&level==='c9')return fractionResult(s,query,items);
      if(subject==='chemistry'&&level==='c10')return conservation(s,query,items);
      return equationResult(subject+'.'+level,s,query,items);
    }catch(error){
      if(error instanceof QuestionError)return {ok:false,message:error.message};
      throw error;
    }
  }
  const api={solve,samples,coverage:topics};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof window!=='undefined')window.GaltiScienceNumericals=api;
})();
