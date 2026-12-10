"""Index recurring named concepts in officially keyed exam questions.

Requires PyMuPDF. The downloader/locator is scripts/index-question-pages.py.
Provide --keys a JSON file or the bundled dist/official-keys.js. Example:
  python3 scripts/index-recurrence.py --keys dist/official-keys.js --cache ../questions \
    --pages dist/gate-pages.js --out dist/gate-recurrence.js --audit ../recurrence-audit.json
Only original paper references, never the question text, enter the browser payload.
"""
import argparse
import collections
import hashlib
import importlib.util
import json
from pathlib import Path
import re
import unicodedata

import pymupdf

LOCATOR_PATH = Path(__file__).with_name('index-question-pages.py')
spec = importlib.util.spec_from_file_location('gate_page_locator', LOCATOR_PATH)
locator = importlib.util.module_from_spec(spec)
spec.loader.exec_module(locator)

# paper codes :: named concept :: whole-phrase patterns. Exclude GA. Keep
# distinctive technical terms rather than generic words such as "system" or "probability".
VOCABULARY = r"""
AE CH ME NM XE :: Reynolds number :: reynolds (?:number|numbers)
AE ME XE :: Mach number :: mach number|free[- ]stream mach
AE :: Normal shocks :: normal shock(?:s| wave)?
AE :: Boundary layers :: boundary[- ]layer
AE :: Airfoil lift coefficients :: lift coefficient|coefficient of lift
AE ME :: Isentropic flow :: isentropic (?:flow|compression|expansion|efficiency|process)
AE :: Orbital motion :: circular orbit|orbital (?:speed|velocity|period)
AE ME NM XE :: Bending moments :: bending moment
AG CE ES :: Infiltration and infiltration capacity :: infiltration (?:rate|capacity|index)|horton.?s infiltration
AG :: Crop evapotranspiration :: evapotranspiration
AG :: Soil field capacity and wilting point :: permanent wilting point|soil.{0,55}field capacity|field capacity.{0,45}wilting point
AG :: Farm machinery field capacity :: (?:effective|theoretical) field capacity
AG :: Irrigation efficiency :: (?:irrigation|water application|field application) efficiency
AG :: Moisture content on wet and dry bases :: dry basis|wet basis
AG ME :: Specific fuel consumption :: specific fuel consumption
AG CH ME NM XE :: Heat exchangers :: heat exchanger|heat-exchanger
AR :: Floor area ratio :: floor (?:area|space) (?:ratio|index)
AR :: Thermal transmittance :: thermal transmittance|overall heat transfer coefficient
AR :: Daylighting :: daylight factor|daylighting|daylight illuminance
AR :: Reverberation time :: reverberation time|sabine.?s formula
AR :: Universal accessibility :: universal design|wheelchair|barrier[- ]free
AR :: Development plans and zoning :: master plan|zoning regulation|development plan
AR :: Critical path scheduling :: critical path|critical activities
BM :: Electrocardiography :: electrocardiogram|electrocardiograph|ecg signal|ecg waveform
BM :: Computed tomography :: computed tomography|computed tomograph|ct scanner
BM :: Magnetic resonance imaging :: magnetic resonance imaging|mri (?:signal|scanner|system)
BM :: Ultrasound imaging and transducers :: ultrasound|ultrasonic transducer
BM :: Optical absorption and Beer–Lambert law :: beer[- ]lambert|absorbance
BM EC IN :: Operational amplifiers :: operational amplifier|op[- ]amp
BM EC IN :: Sampling frequency :: sampling (?:frequency|rate)|nyquist (?:frequency|sampling rate|rate)
BT XL :: Michaelis–Menten enzyme kinetics :: michaelis[- ]menten|michaelis constant
BT XL :: Protein secondary structure :: alpha helix|α[- ]helix|beta sheet|β[- ]sheet|secondary structure of (?:a )?protein
BT XL :: Amino acid isoelectric points :: isoelectric point
BT XL :: Mendelian inheritance :: mendelian|heterozygous|homozygous
BT XL :: Protein chromatography :: (?:ion[- ]exchange|affinity|size[- ]exclusion|gel filtration) chromatography
BT XL :: Mitochondrial respiration :: electron transport chain|oxidative phosphorylation
BT :: Chemostats and dilution rate :: chemostat|dilution rate
BT CH :: Residence time :: residence time distribution|residence time
CE :: Effective stress in soil :: effective (?:vertical )?stress|pore water pressure
CE :: Soil consolidation :: coefficient of consolidation|consolidation settlement|primary consolidation
CE :: Open-channel critical flow :: critical depth|froude number
CE :: Hydrographs :: unit hydrograph|flood hydrograph
CE :: Concrete mix proportioning :: water[- ]cement ratio|water[- ]to[- ]cement ratio
CE :: Traffic flow and density :: traffic (?:flow|density)|space mean speed
CE ES :: Biochemical oxygen demand :: biochemical oxygen demand|biological oxygen demand|\bbod(?:5|₅)?\b
CE ES :: Activated sludge treatment :: activated sludge
CH :: Continuous stirred-tank reactors :: continuous(?:ly)? stirred[- ]tank|\bcstr\b
CH :: Plug-flow reactors :: plug[- ]flow reactor|\bpfr\b
CH :: Vapour–liquid equilibrium :: vapou?r[- ]liquid equilibrium|relative volatility|raoult.?s law
CH :: Distillation reflux :: reflux ratio|minimum reflux
CH :: Fickian diffusion :: diffusivity|fick.?s (?:first|second) law
CH ME XE :: Prandtl number :: prandtl number
CH ME XE :: Nusselt number :: nusselt number
CH :: Chemical reaction order :: first[- ]order reaction|second[- ]order reaction
CS DA :: Functional dependencies and keys :: functional dependenc(?:y|ies)|candidate key
CS :: Cache mapping :: direct[- ]mapped cache|set[- ]associative cache|cache (?:miss|hit|line|block)
CS DA :: Binary search trees :: binary search tree
CS DA :: Minimum spanning trees :: minimum (?:cost )?spanning tree
CS DA :: Shortest-path algorithms :: shortest path|dijkstra.?s algorithm|bellman[- ]ford
CS :: Context-free grammars :: context[- ]free grammar|context[- ]free language
CS :: Finite automata :: finite automaton|finite automata
CS :: Virtual memory and paging :: page (?:fault|table|replacement)|virtual address
CS :: TCP congestion control :: congestion window|slow start
CS :: Relational algebra :: relational algebra|natural join
CY :: Molecular point groups :: point group
CY :: Crystal field splitting :: crystal field|ligand field
CY :: Nuclear magnetic resonance :: nmr (?:spectrum|spectra|signal|spectroscopy)|chemical shift
CY :: Aromaticity :: aromaticity|antiaromatic|aromatic compound
CY :: Reaction stereochemistry :: enantiomeric|enantiomers|diastereomers|stereoisomers
CY :: Molecular orbitals and bond order :: molecular orbital|bond order
CY :: Electron counting in complexes :: electron count|18[- ]electron rule
CY PH :: Perturbation theory :: perturbation theory|first[- ]order perturbation
DA ST :: Conditional independence :: conditionally independent|conditional independence
DA :: Principal component analysis :: principal component(?:s| analysis)?
DA :: Ridge regression :: ridge regression
DA :: Linear regression :: linear regression|least[- ]squares regression
DA :: Logistic regression :: logistic regression
DA :: K-means clustering :: k[- ]means
DA :: Neural network activation :: activation function|rectified linear unit|\brelu\b
DA :: Decision trees :: decision tree|information gain
DA :: Naive Bayes classifiers :: naive bayes|naïve bayes
DA ST :: Covariance matrices :: covariance matr(?:ix|ices)
EC EE IN :: Transfer functions :: transfer function
EC EE IN :: Steady-state control errors :: steady[- ]state error
EC :: MOSFET devices and circuits :: mosfet|nmos transistor|pmos transistor
EC :: Transmission line matching :: characteristic impedance|reflection coefficient
EC :: Digital modulation :: phase shift keying|quadrature amplitude modulation|\bbpsk\b|\bqpsk\b
EC IN :: Analog-to-digital conversion :: analog[- ]to[- ]digital|analogue[- ]to[- ]digital|\badc\b
EC EE IN :: Discrete Fourier transforms :: discrete fourier transform
EC EE :: Laplace transforms :: laplace transform
EE :: Induction motors :: induction motor|induction machine
EE :: Synchronous machines :: synchronous (?:machine|motor|generator)|synchronous reactance
EE :: Transformer equivalent circuits :: ideal transformer|single[- ]phase transformer|three[- ]phase transformer
EE :: Power-factor correction :: power factor correction|power factor (?:(?:is )?improved|improvement)|improve (?:the )?power factor
EE :: Per-unit systems :: per[- ]unit (?:value|impedance|reactance)
EE :: Buck converters :: buck (?:converter|regulator)
EE :: Three-phase inverters :: three[- ]phase (?:voltage source |voltage-source )?inverter
ES :: Dissolved oxygen :: dissolved oxygen
ES :: Particulate matter :: particulate matter|\bpm2[.]5\b|\bpm10\b
ES :: Municipal solid waste :: municipal solid waste|sanitary landfill
ES :: Chemical oxygen demand :: chemical oxygen demand|\bcod\b
ES :: Air-pollution dispersion :: gaussian plume|lapse rate
ES :: Water hardness :: water hardness|hardness (?:of|as)|carbonate hardness
EY :: Hardy–Weinberg equilibrium :: hardy[- ]weinberg
EY :: Population growth :: logistic growth|intrinsic (?:rate of increase|growth rate)|carrying capacity
EY :: Natural selection :: natural selection|directional selection|stabilizing selection
EY :: Species richness :: species richness|species[- ]area
EY :: Population genetics :: allele frequenc(?:y|ies)|genetic drift
EY :: Phylogenetic trees :: phylogenetic tree|phylogeny|phylogenies
EY :: Foraging ecology :: foraging|forager
GE :: GNSS and GPS positioning :: global navigation satellite|\bgnss\b|global positioning system|\bgps\b
GE :: Remote-sensing resolution :: spatial resolution|spectral resolution|radiometric resolution
GE :: Image classification :: supervised classification|unsupervised classification|confusion matrix
GE :: Map projections :: map projection|transverse mercator|lambert conformal
GE :: Photogrammetric stereo :: stereoscopic|stereopair|stereo pair|parallax
GE :: Coordinate reference systems :: reference ellipsoid|geodetic datum|geocentric
GG :: Seismic wave propagation :: seismic wav(?:e|es)|seismic velocity|p[- ]wave|s[- ]wave
GG :: Stratigraphic sequences :: stratigraphic|stratigraphy
GG :: Structural folding :: anticline|syncline|fold axis|axial plane
GG :: Metamorphic facies :: metamorphic facies|metamorphic grade|granulite facies
GG :: Gravity anomalies :: bouguer|gravity anomaly
GG :: Resistivity sounding :: apparent resistivity|resistivity sounding|schlumberger array
IN :: Strain gauges :: strain gau(?:g|dg)e|strain gage|gauge factor
IN :: Wheatstone bridges :: wheatstone bridge
IN :: Thermocouples :: thermocouple
IN :: RTD temperature measurement :: resistance temperature detector|platinum resistance|\brtd\b
IN :: Capacitive sensing :: capacitive (?:sensor|transducer)
IN :: Measurement uncertainty :: measurement uncertainty|standard uncertainty
MA :: Eigenvalues :: eigenvalues?|characteristic polynomial
MA :: Compactness :: compact (?:set|subset|space|operator)|compactness
MA :: Uniform convergence :: uniformly convergent|uniform convergence|converges uniformly
MA :: Normal subgroups :: normal subgroup|quotient group
MA :: Metric spaces :: metric space
MA :: Lebesgue integration :: lebesgue (?:integral|measure|integrable|measurable)
MA :: Analytic functions :: analytic function|holomorphic function
ME :: Ideal cycle analysis :: otto cycle|diesel cycle|brayton cycle|rankine cycle
ME XE :: Entropic properties :: change in entropy|entropy change|entropy generation
ME :: Cutting-tool life :: tool life|taylor.?s tool
ME :: Beam deflections :: cantilever beam|simply supported beam
ME :: Natural frequencies :: natural frequenc(?:y|ies)
ME PI :: Orthogonal machining :: orthogonal (?:cutting|machining)
ME PI :: Economic order quantities :: economic order quantity|\beoq\b
MN :: Mine ventilation :: ventilation (?:network|system|air|pressure)|mine ventilation|mine airway
MN :: Rock quality designation :: rock quality designation|\brqd\b
MN :: Rock mass rating :: rock mass rating|\brmr\b
MN :: Mine surveying :: traverse survey|survey traverse|theodolite|levelling
MN :: Pillar loading and strength :: pillar (?:strength|load|stress|width)
MN :: Stripping ratios :: stripping ratio|strip ratio
MN :: Mineral beneficiation :: (?:froth )?flotation|shaking table
MT :: Phase diagrams and the lever rule :: phase diagram|lever rule
MT :: Dislocation mechanics :: burgers vector|edge dislocation|screw dislocation|dislocation density
MT :: Grain size and strengthening :: hall[- ]petch|grain size
MT :: Gibbs free energy :: gibbs (?:free )?energy
MT :: Steel transformations :: martensit(?:e|ic)|austenite|pearlite
MT :: Crystallographic diffraction :: bragg.?s law|x[- ]ray diffraction
NM :: Ship metacentric stability :: metacentric height|metacentr(?:e|ic)|righting (?:arm|moment)
NM :: Hydrostatic geometry :: waterplane area|block coefficient|coefficient of fineness|prismatic coefficient
NM :: Propulsion coefficients :: wake fraction|thrust deduction|propeller (?:thrust|efficiency|diameter)
NM :: Wave period and wavelength :: wave length|wavelength|wave period
NM :: Ship resistance :: frictional resistance|residuary resistance|total resistance
PE :: Porosity and pore volume :: porosity|pore volume
PE :: Reservoir pressure and fluids :: bubble[- ]point pressure|formation volume factor
PE :: Darcy flow in reservoirs :: darcy.?s law|absolute permeability|relative permeability
PE :: Drilling hydraulics :: drilling (?:mud|fluid)|mud weight
PE :: Well-logging resistivity :: formation resistivity|archie.?s|resistivity log
PH :: Harmonic oscillators :: harmonic oscillator
PH :: Partition functions :: partition function
PH :: Angular momentum :: angular momentum
PH :: Fermi energy :: fermi (?:energy|level)
PH :: Crystal reciprocal lattices :: reciprocal lattice|brillouin zone
PH :: Magnetic moments :: magnetic moment
PI :: Inventory models :: reorder (?:level|point)|holding cost
PI :: Line balancing :: assembly line|line balancing
PI :: Statistical process control :: control chart|process capability
PI :: Machining surface finish :: surface roughness
PI :: Metal casting :: solidification time|riser design|casting modulus
ST :: Maximum likelihood estimators :: maximum likelihood|maximum[- ]likelihood
ST :: Sufficient statistics :: sufficient statistic|sufficiency
ST :: Hypothesis-test errors and power :: power (?:of|function)|type (?:i|ii|1|2) error
ST :: Markov chains :: markov chain|transition probability matrix
ST :: Poisson distributions :: poisson distribution|poisson random
ST :: Order statistics :: order statistic
ST :: Unbiased estimation :: unbiased estimator|unbiased estimate
TF :: Yarn drafting and linear density :: linear density|yarn count|draw frame|drawframe
TF :: Twist in yarn :: twist factor|twist multiplier|turns per metre|turns per meter
TF :: Loom production :: loom (?:speed|efficiency|production)
TF :: Fabric structure :: plain weave|twill weave|satin weave
TF :: Fibre moisture regain :: moisture regain
XE :: Polymer molecular weights :: number[- ]average molecular|weight[- ]average molecular|degree of polymerization
XE :: Shear stress :: shear stress
XE :: Bending stress :: bending stress
XE :: Eigenvalues :: eigenvalues?|characteristic polynomial
XH :: Linguistic phonemes :: phonemes?|allophones?
XH :: Syntactic structure :: syntactic|constituent structure
XH :: Literary narration :: narrator|narrative voice|free indirect discourse
XH :: Elasticity of demand :: price elasticity|elasticity of demand
XH :: Competitive markets :: perfectly competitive|perfect competition
XH :: Psychology of conditioning :: classical conditioning|operant conditioning
XH :: Social stratification :: social stratification|caste system
XH :: Formal logic :: propositional logic|truth table|logical equivalence
XL :: Enzyme inhibition :: competitive inhibitor|competitive inhibition|noncompetitive inhibition
XL :: Ecological interactions :: food web|trophic level
XL :: Osmotic pressure :: osmotic pressure
XL :: Amino acid side chains :: amino acid side chain|side chain of (?:an? |the )?amino acid
"""

OPTION = re.compile(r'^\(?([A-D])\)$')
FOOTER = re.compile(r'organ[iz]s?ing institute|organizing institute|organising institute|^page\s+\d+\s+of\s+\d+|^end of (?:the )?question paper', re.I)
FIGURE = re.compile(r'\b(?:fig(?:ure)?s?|diagram|graph shown|drawing|sketch|image|plot|circuits? shown|following table|matrix|matrices|reaction scheme|column [i123])\b',re.I)


def paper_family(code):
    if code == 'TF':
        return 'XE'
    for prefix in ('CE','CS','XH','GG'):
        if code == prefix or code.startswith(prefix+'-'):
            return prefix
    return code


def patterns():
    result = collections.defaultdict(list)
    for line in VOCABULARY.strip().splitlines():
        codes, topic, rule = line.split(' :: ')
        search = re.compile(r'(?<!\w)(?:' + rule + r')(?!\w)',re.I)
        for paper in codes.split():
            result[paper].append((topic,search))
    return result


def topic_match(label, pattern, text):
    # Prestressed concrete tendons also have an "effective stress". The soil
    # lesson needs geotechnical context, or a direct reference to pore water.
    if label == 'Effective stress in soil' and not re.search(
        r'\b(?:soil|clay|sand|pore|phreatic|consolidation|triaxial|seepage|water table)\b', text
    ):
        return None
    return pattern.search(text)


def normal(s):
    s = unicodedata.normalize('NFKC',s)
    s = re.sub(r'[‐‑‒–—−]', '-', s)
    return re.sub(r'\s+',' ',s).strip().lower()


def pages_and_blocks(path):
    """Use the left question/option columns, never join text from adjacent pages."""
    seen_pages = collections.defaultdict(set)
    results = []
    opening_questions = {}
    with pymupdf.open(path) as doc:
        for page_number, page in enumerate(doc,1):
            words = page.get_text('words')
            width,height=page.rect.width,page.rect.height
            # Group words sharing a baseline, tolerating small superscript offsets.
            ordered = sorted(words,key=lambda w:((w[1]+w[3])/2,w[0]))
            lines = []
            for w in ordered:
                y=(w[1]+w[3])/2
                if not lines or y-lines[-1][0]>2.5:
                    lines.append((y,[w]))
                else:
                    lines[-1][1].append(w)
            entries=[]
            for y,group in lines:
                group.sort(key=lambda w:w[0])
                left=group[0][0]
                text=' '.join(w[4] for w in group).strip()
                marker=locator.QUESTION.match(text) if left<=width*.20 else None
                if marker and not locator.RANGE.match(marker[2]) and 0<int(marker[1])<=250:
                    seen_pages[int(marker[1])].add(page_number)
                    entries.append(('question', int(marker[1]), marker[2], y))
                elif marker or FOOTER.search(text) or y>height*.966:
                    entries.append(('stop',None,'',y))
                else:
                    option=OPTION.fullmatch(group[0][4]) if left<width*.35 else None
                    kind='option' if option else 'text'
                    entries.append((kind,option[1] if option else None,text,y))
            for first_index, (first_kind, first_q, _, first_y) in enumerate(entries):
                if first_kind != 'question':
                    continue
                # Permit one short running title above the next question. Reject
                # continuations of an earlier page's option or question body.
                lead = [line for kind, _, line, _ in entries[:first_index] if kind == 'text']
                if first_y <= height*.25 and len(lead)<=1 and all(len(t)<110 and not OPTION.match(t) for t in lead):
                    opening_questions[page_number] = first_q
                break
            for i,(kind,q,start,start_y) in enumerate(entries):
                if kind!='question': continue
                stem=[(start_y,start)]; full=[start]; options=[]; stop_kind=None; after_last_option=[]
                for k,key,text,y in entries[i+1:]:
                    if k in ('question','stop'):
                        stop_kind=k
                        if k=='question' and not options:
                            stem=[(sy,t) for sy,t in stem if sy==start_y or sy<y-22]
                        break
                    if k=='option':
                        if not options:
                            # Option labels may be vertically centred on multi-line answers.
                            # Withhold nearby preceding text unless the question has already closed.
                            stem=[(sy,t) for sy,t in stem if sy==start_y or sy<y-27 or '?' in t]
                        options.append(key)
                        after_last_option=[]
                    full.append(text)
                    if options: after_last_option.append(text)
                    else: stem.append((y,text))
                body=' '.join(t for _,t in stem).strip().split('?',1)[0]
                # Check for all four ordered options and a nonempty final option.
                # A question at page end needs a confirmed next-page boundary below.
                complete=(options==list('ABCD') and bool(after_last_option)
                          and bool(re.sub(r'^\(?D\)\s*','',' '.join(after_last_option)).strip())
                          )
                exact = re.sub(r'\s+',' ',' '.join(full)).strip() if complete else None
                if exact and (len(exact)<130 or len(exact.split())<25 or
                              not exact.isascii() or FIGURE.search(exact)):
                    exact=None
                results.append((q,page_number,body,exact,stop_kind!='question'))
    if sum(len(ps)>1 for ps in seen_pages.values())>=3:
        return []
    unique={q:next(iter(ps)) for q,ps in seen_pages.items() if len(ps)==1}
    # Same conservative question-order test used by the page index.
    clean={q:pg for q,pg in unique.items() if all((other-q)*(p-pg)>=0 for other,p in unique.items())}
    counts=collections.Counter((q,pg) for q,pg,_,_,_ in results)
    return [(q,pg,b,e if not need_next or opening_questions.get(pg+1)==q+1 else None)
            for q,pg,b,e,need_next in results if clean.get(q)==pg and counts[q,pg]==1]


def load_js_or_json(path):
    source=path.read_text()
    if path.suffix=='.json':
        return json.loads(source)
    # Our viewer data assets contain a variable assignment to a JSON object.
    assignment=re.search(r'\bconst\s+\w+\s*=\s*(?=\{)',source)
    if not assignment: raise ValueError(f'No data assignment in {path}')
    return json.JSONDecoder().raw_decode(source[assignment.end():])[0]


def independently_verify(topics, cache):
    """Verify two distinct-year anchors per family, using an independent PDF engine."""
    from pypdf import PdfReader
    rules = {paper:dict(items) for paper,items in patterns().items()}
    verified = []
    for paper, groups in topics.items():
        found = {}
        for group in groups:
            label = group['topic'].split(' · ')[-1]
            for ref in group['refs']:
                if ref['year'] in found:
                    continue
                path = cache / (str(ref['year']) + '-' + ref['code'] + '.pdf')
                page = PdfReader(path).pages[ref['page'] - 1]
                stems, current = {}, None
                for line in page.extract_text(extraction_mode='layout').splitlines():
                    marker = locator.QUESTION.match(line)
                    if marker:
                        current = None if locator.RANGE.match(marker[2]) else marker[1]
                        if current: stems[current] = [marker[2]]
                    elif current:
                        if re.match(r'^\s*(?:\(?[ABCD]\)|organizing institute|organising institute)', line, re.I):
                            current = None
                        else:
                            stems[current].append(line)
                text = normal(' '.join(stems.get(ref['n'], []))).split('?')[0]
                matched = topic_match(label, rules['TF' if ref['code'] == 'TF' else paper][label], text)
                if matched:
                    found[ref['year']] = dict(ref, paper=paper, topic=group['topic'], matched=matched[0])
                if len(found) == 2: break
            if len(found) == 2: break
        verified.extend(found.values())
    return verified


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--keys',type=Path,nargs='+',required=True)
    parser.add_argument('--cache',type=Path,required=True)
    parser.add_argument('--pages',type=Path,help='Optional published question-to-page map for an additional check')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--audit',type=Path,required=True)
    parser.add_argument('--evidence',type=Path,help='Optional audit excerpts, not distributed with the app')
    parser.add_argument('--verify-sample',action='store_true',help='Cross-check two distinct years per paper with pypdf')
    parser.add_argument('--block-cache',type=Path,help='Optional extraction cache outside the app')
    args=parser.parse_args()
    if args.block_cache: args.block_cache.mkdir(parents=True,exist_ok=True)
    keys={}
    for path in args.keys: keys.update(load_js_or_json(path))
    approved_pages=load_js_or_json(args.pages) if args.pages else None
    compiled=patterns()
    hits=collections.defaultdict(lambda:collections.defaultdict(dict))
    seen_signatures=set()
    exact_groups=collections.defaultdict(list)
    audit={'editionCounts':{},'scope':'Officially scored non-GA question stems on their first physical PDF page. Historically separate TF is grouped under XE for 2027. Shared XH reasoning and GG common sections are excluded.','withheld':[]}
    excerpts=[]
    totals=collections.Counter()
    for edition,raw_rows in sorted(keys.items(),reverse=True):
        year,code=edition.split('|')
        path=args.cache/(year+'-'+code+'.pdf')
        if not path.exists():
            audit['withheld'].append(edition); continue
        index={str(row['n']):row for row in raw_rows}
        family=paper_family(code); source_group='TF' if code=='TF' else family
        stats=collections.Counter(); stats['scorable']=len(raw_rows)
        pdfhash=hashlib.sha256(path.read_bytes()).hexdigest()
        cached=args.block_cache/(pdfhash+'.json') if args.block_cache else None
        if cached and cached.exists():
            blocks=json.loads(cached.read_text())
        else:
            blocks=pages_and_blocks(path)
            if cached: cached.write_text(json.dumps(blocks,ensure_ascii=False))
        for q,page,body,exact in blocks:
            n=str(q)
            row=index.get(n)
            if not row:continue
            if approved_pages is not None and approved_pages.get(edition,{}).get(n)!=page:continue
            stats['mappedScorable']+=1
            section=row.get('section') or ''
            if section in ('GA','XH-B1','GG') or section.startswith('GA-') or int(q)<=10:continue
            stem=normal(body)
            if len(re.findall(r'[a-z]{2,}',stem))<5: continue
            ref={'year':int(year),'code':code,'n':n,'section':section,'page':page}
            if exact and row['type'] in ('MCQ','MSQ'):
                stats['exactScreenable']+=1
                exact_groups[(family,hashlib.sha256(exact.encode()).hexdigest())].append(ref)
            stats['eligibleStems']+=1
            for label,regex in compiled.get(source_group,[]):
                match=topic_match(label, regex, stem)
                if not match:continue
                # Eliminate duplicated source text within an exam year, across sessions.
                sig=(family,year,label,stem)
                if sig in seen_signatures:continue
                seen_signatures.add(sig)
                if source_group=='TF':
                    name='Textiles (historical TF) · '+label
                elif ((family in ('XE','XL','XH') and section.startswith(family+'-'))
                      or section in ('GG1','GG2','GG-1','GG-2','AR-B1','AR-B2','GE-B-SI','GE-B-SII')):
                    # Compare like optional sections, especially for multi-choice-of-section papers.
                    name=section+' · '+label
                else:
                    name=label
                hits[family][name][(year,code,n)]=ref
                excerpts.append(dict(ref,paper=family,topic=name,
                                     excerpt=stem[max(0,match.start()-50):match.end()+60]))
                stats['conceptMatches']+=1
        audit['editionCounts'][edition]=stats
        totals.update(stats)
    out={}
    for family,topic_rows in sorted(hits.items()):
        topics=[]
        for label,rows in topic_rows.items():
            refs=sorted(rows.values(),key=lambda r:(-r['year'],r['code'],int(r['n'])))
            years=sorted({r['year'] for r in refs},reverse=True)
            if len(years)<2:continue
            topics.append({'topic':label,'kind':'concept','years':years,'refs':refs})
        if topics:out[family]=sorted(topics,key=lambda t:(-len(t['years']),-len(t['refs']),t['topic']))
    audit['totals']=totals
    audit['topics']=sum(map(len,out.values()))
    audit['paperCodes']=sorted(out)
    audit['refs']=sum(len(t['refs']) for ts in out.values() for t in ts)
    audit['exactCandidates']=[refs for refs in exact_groups.values() if len({r['year'] for r in refs})>=2]
    audit['exactMethod']='Whitespace-only full-text match within a paper across years. Substantial complete ASCII MCQ/MSQ text with four options and a next-question boundary on the same page or an unambiguous consecutive question at the top of the next page. Figure cues excluded. Candidates require source review.'
    if args.verify_sample:
        audit['independentSample'] = independently_verify(out,args.cache)
    args.out.parent.mkdir(parents=True,exist_ok=True)
    args.out.write_text('/* Cross-year topic references to the official historical exams. */\n(function(){\n  const topics = '+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n  if (typeof module !== "undefined" && module.exports) module.exports=topics;\n  if (typeof window !== "undefined") window.GaltiGateRecurrence=topics;\n})();\n')
    args.audit.write_text(json.dumps(audit,ensure_ascii=False,indent=2)+'\n')
    if args.evidence:args.evidence.write_text(json.dumps(excerpts,ensure_ascii=False,separators=(',',':'))+'\n')
    print('editions',len(audit['editionCounts']),'papers',len(out),'topics',audit['topics'],'refs',audit['refs'],'screened',dict(totals),'exact candidates',len(audit['exactCandidates']))


if __name__=='__main__':
    main()
