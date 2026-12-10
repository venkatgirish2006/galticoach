/* Original warm-ups for the GATE revision class. The exam questions themselves open from their source PDFs. */
(() => {
  'use strict';
  const exercises = [
    ['Virtual memory and paging', 'A byte-addressed machine uses 4 KiB pages. How many address bits choose the byte within a page?', '12 bits. A page holds 4096 = 2¹² bytes, so its offset runs from 0 to 4095.'],
    ['Cache mapping', 'A direct-mapped cache has 64 lines. Which line receives memory block 130, numbering lines from 0?', 'Line 2. The line index is the block number modulo the number of lines, and 130 mod 64 = 2.'],
    ['Binary search trees', 'In a binary search tree with distinct keys, which traversal lists the keys in increasing order?', 'Inorder traversal. Visit the left subtree, the current node and then the right subtree.'],
    ['Functional dependencies and keys', 'For R(A,B,C) with A → B and B → C, is A alone a candidate key?', 'Yes. Starting with A gives B, and B gives C. The closure of A contains every attribute, and the empty set determines none here.'],
    ['Shortest-path algorithms', 'Why can ordinary Dijkstra fail if a graph contains a negative-weight edge?', 'A vertex already settled can later be reached at a lower total cost through that edge. The argument that settling its distance is final no longer applies.'],
    ['Naive Bayes classifiers', 'In a Naive Bayes classifier, which conditional independence makes it possible to multiply feature likelihoods?', 'The features are assumed conditionally independent given the class. Multiply their class-conditional likelihoods by the class prior, then compare classes.'],
    ['Principal component analysis', 'For centred data, which eigenvector of its covariance matrix gives the first principal component direction?', 'An eigenvector for the largest eigenvalue. Projecting onto that direction retains the largest variance among unit-length directions.'],
    ['Mach number', 'An aircraft travels at 300 m/s where the local speed of sound is 340 m/s. What is its Mach number?', 'Mach ≈ 0.88. Divide the aircraft speed relative to the air by the local speed of sound.'],
    ['Reynolds number', 'Flow speed doubles while density, characteristic length and viscosity stay fixed. How does Reynolds number change?', 'It doubles because Re = ρVL/μ. Make sure to use the same definition of characteristic length in both cases.'],
    ['Crop evapotranspiration', 'If the reference evapotranspiration is 5 mm/day and the crop coefficient is 0.8, what is the standard crop evapotranspiration?', '4 mm/day. Multiply the reference value by the crop coefficient, so ETc = 0.8 × 5.'],
    ['Moisture content on wet and dry bases', 'A 100 g wet sample contains 20 g water. What is the moisture content on a dry basis?', '25%. The dry matter weighs 80 g, so the dry-basis moisture content is 20/80 × 100.'],
    ['Universal accessibility', 'A stepped entrance has an accessible ramp that ends at a locked door. Which part of the accessible route needs checking?', 'Check the whole trip to the intended destination, including the entrance, usable doorway and circulation beyond it. A ramp alone cannot provide a continuous accessible route.'],
    ['Ultrasound imaging and transducers', 'An echo returns after 40 μs from tissue with sound speed 1500 m/s. How deep is the reflector?', '3 cm. The 40 μs includes the trip out and back, so depth = 1500 × 40 × 10⁻⁶ / 2 = 0.03 m.'],
    ['Chemostats and dilution rate', 'A dilution rate is reported per hour. How do you express 0.6 per hour in inverse minutes?', '0.01 min⁻¹. One hour contains 60 minutes, so divide the numerical rate by 60.'],
    ['Michaelis–Menten enzyme kinetics', 'Under Michaelis–Menten kinetics, what is the initial rate when substrate concentration equals Km?', 'Half of Vmax. Substitute [S] = Km in v = Vmax[S]/(Km + [S]).'],
    ['Effective stress in soil', 'In saturated soil the total vertical stress is 100 kPa and the pore water pressure is 35 kPa. What is the effective vertical stress?', '65 kPa. Subtract the pore water pressure from the total stress.'],
    ['Hydrographs', 'On a discharge-versus-time graph, what does the area under the direct runoff hydrograph represent?', 'Direct runoff volume. Discharge in m³/s multiplied by time in seconds gives volume in m³.'],
    ['Heat exchangers', 'Water enters at 20 °C and leaves at 30 °C at 2 kg/s. With cp = 4.2 kJ/(kg·K), how much heat does it gain each second?', '84 kW. The temperature rises by 10 K, so the heat rate is 2 × 4.2 × 10 kJ/s.'],
    ['Residence time', 'An ideal steady-flow tank holds 2 m³ and receives 0.1 m³/s. What is its nominal residence time?', '20 seconds. Divide tank volume by volumetric flow rate and check the units.'],
    ['Nuclear magnetic resonance', 'In ordinary proton NMR in an achiral environment, how many chemically distinct proton environments does methane have?', 'One. Symmetry makes all four protons chemically equivalent.'],
    ['Transfer functions', 'For G(s) = 5/(s + 2), identify the pole and the DC gain.', 'The pole is s = −2 and the DC gain is G(0) = 2.5. Find the denominator root and evaluate at zero separately.'],
    ['Analog-to-digital conversion', 'An ideal 8-bit ADC spans 0–4.096 V. Using full-scale span divided by 2⁸, what is one step?', '16 mV. There are 256 nominal steps and 4.096/256 = 0.016 V.'],
    ['Sampling frequency', 'For a baseband signal limited to 4 kHz, what is its Nyquist rate?', '8 kHz, twice its highest frequency. Practical sampling gives the anti-alias filter room by choosing a higher sampling frequency.'],
    ['Induction motors', 'A 4-pole motor is supplied at 50 Hz and runs at 1440 rpm. Find its synchronous speed and slip.', 'Synchronous speed is 120 × 50/4 = 1500 rpm. Slip is (1500 − 1440)/1500 = 4%.'],
    ['Municipal solid waste', 'A city collects 60 tonnes of waste per day and sends 15 tonnes to composting. What fraction of the collected mass goes to composting?', '25%. Divide 15 by the collected 60 tonnes and multiply by 100. Use the same time interval for both values.'],
    ['Biochemical oxygen demand', 'In an undiluted, unseeded sample, dissolved oxygen falls from 8 to 3 mg/L during the five-day test. What is BOD₅?', '5 mg/L for this sample. Subtract final dissolved oxygen from the initial value. A diluted or seeded sample needs the corresponding corrections.'],
    ['Species richness', 'A survey records 8 sparrows, 3 mynas and 1 crow. What is the observed species richness?', 'Three species. Richness counts distinct species, while the total number of individuals here is 12.'],
    ['GNSS and GPS positioning', 'For a standard 3D pseudorange fix with an unknown receiver clock offset, how many independent satellite measurements are normally needed at minimum?', 'Four. The unknowns are three position coordinates and the receiver clock offset. Satellite geometry also matters.'],
    ['Seismic wave propagation', 'A station detects the first P wave before the first S wave from the same earthquake. Which travels faster in the same ordinary elastic rock?', 'The P wave. Its faster propagation brings its first arrival to the station before the S wave.'],
    ['Stratigraphic sequences', 'In an undisturbed sequence of sedimentary strata, which is older: the upper bed or the bed immediately below it?', 'The lower bed. The principle of superposition assumes the sequence has not been overturned.'],
    ['Eigenvalues', 'What are the eigenvalues of an upper triangular matrix whose diagonal entries are 2, −1 and 4?', '2, −1 and 4, counting multiplicity. The characteristic determinant of a triangular matrix is the product of its diagonal terms after subtracting λ.'],
    ['Bending moments', 'A simply supported beam carries a central point load P over span L. What is the bending moment magnitude at midspan?', 'PL/4. Each support reaction is P/2, so the left reaction acting over L/2 gives the midspan moment.'],
    ['Natural frequencies', 'For an undamped, single-degree-of-freedom mass–spring system, what happens to its natural angular frequency when mass quadruples at fixed stiffness?', 'It halves. The angular frequency is √(k/m).'],
    ['Mine ventilation', 'Air moves through a 5 m² airway at a mean speed of 2 m/s. What is the volumetric airflow?', '10 m³/s. Use Q = mean velocity × cross-sectional area.'],
    ['Dislocation mechanics', 'An edge dislocation moves by glide. How is its Burgers vector oriented relative to its dislocation line?', 'Perpendicular to the line for a pure edge dislocation. A pure screw dislocation instead has its Burgers vector parallel to the line.'],
    ['Phase diagrams and the lever rule', 'A two-phase tie line ends at 20 and 80 wt% B. At 50 wt% B overall, what are the two phase mass fractions?', 'Each is 0.5. The overall composition lies halfway between the endpoints, so the opposite lever arms are equal.'],
    ['Ship metacentric stability', 'For a conventional upright floating ship at small heel, what does positive initial GM imply?', 'A restoring tendency for a small displacement in heel. Use GM = KM − KG, and distinguish initial stability from stability at large angles.'],
    ['Porosity and pore volume', 'A core has a bulk volume of 100 cm³ and pore volume of 18 cm³. What is the total porosity?', '18%. Porosity is pore volume divided by bulk volume.'],
    ['Angular momentum', 'If the net external torque about a fixed inertial origin is zero, what happens to the total angular momentum about that origin?', 'It remains constant. Net external torque equals the time derivative of total angular momentum about that origin.'],
    ['Economic order quantities', 'In the basic EOQ model, annual demand quadruples while ordering and holding costs per unit stay fixed. What happens to EOQ?', 'It doubles. EOQ = √(2DS/H), so the order quantity scales with the square root of annual demand.'],
    ['Hypothesis-test errors and power', 'A test has Type II error probability β = 0.2 under a specified alternative. What is its power there?', '0.8. Power is 1 − β, the probability of rejecting the null under that alternative.'],
    ['Shear stress', 'A 300 N tangential force acts uniformly over 0.01 m². What is the average shear stress?', '30 kPa. Average shear stress is tangential force divided by area, giving 30,000 N/m².'],
    ['Yarn drafting and linear density', 'Neglecting material loss, a 20 tex strand is drafted by a factor of 2. What is its outgoing linear density?', '10 tex. Draft doubles the length for the same mass, so mass per unit length halves.'],
    ['Competitive markets', 'At a given price, buyers demand 120 units and sellers offer 90 units. What is excess demand?', '30 units. Subtract quantity supplied from quantity demanded at the same price.'],
    ['Literary narration', 'A narrator says “I” and describes only their own experiences. What narrative perspective does that suggest?', 'First person. The grammatical perspective alone does not establish whether the narrator is reliable.'],
    ['Psychology of conditioning', 'A behaviour becomes more frequent after it produces a reward. Which conditioning process does this illustrate?', 'Positive reinforcement in operant conditioning. A consequence is added after the behaviour, and the behaviour becomes more frequent.'],
    ['Social stratification', 'What distinguishes social stratification from variation in individual tastes?', 'Stratification describes structured inequality between social groups, such as systematic differences in access to income, power or status.'],
    ['Mendelian inheritance', 'For Aa × Aa with complete dominance, what fraction of offspring is expected to show the recessive trait?', 'One quarter. The expected genotype ratio is 1 AA : 2 Aa : 1 aa, and only aa shows the recessive trait.']
  ];
  const api = Object.fromEntries(exercises.map(([topic, ask, answer]) => [topic, {ask, answer}]));
  // Each description was checked against the corresponding page of the organizer's paper.
  const comparisons = {
    'Virtual memory and paging': [
      [2025, 'CS-1', '14', 'Split a logical address into a page number and offset to count possible page-table entries.'],
      [2026, 'CS-2', '54', 'Use the page size again, this time to find how many translations fit in the given TLB reach and how many bits each entry stores.']
    ],
    'Bending moments': [
      [2025, 'ME', '57', 'Find a moment at the midpoint of a simply supported beam under a distributed couple.'],
      [2026, 'ME', '40', 'Choose the shear and moment diagrams for a cantilever with both a point load and an applied couple.']
    ],
    'Effective stress in soil': [
      [2023, 'CE-2', '61', 'Work out how closing a drainage valve and measuring pore pressure changes the interpretation of a triaxial test.'],
      [2025, 'CE-1', '38', 'Decide how a new load on saturated clay is shared between effective stress and excess pore pressure immediately after loading.']
    ],
    'Induction motors': [
      [2025, 'EE', '26', 'Compare possible paths on a torque–speed diagram for an accelerating motor and its load.'],
      [2026, 'EE', '59', 'Use two steady operating speeds under the same load to infer rotor resistance after an external resistor is added.']
    ],
    'Naive Bayes classifiers': [
      [2025, 'DA', '35', 'Use the two priors and feature likelihoods to calculate the chance of a wrong classification.'],
      [2026, 'DA', '23', 'Identify which machine-learning tasks can use the listed algorithms, including Naive Bayes.']
    ]
  };
  for (const [topic, rows] of Object.entries(comparisons)) {
    api[topic].comparisons = rows.map(([year, code, n, detail]) => ({year, code, n, detail}));
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.GaltiClassNotes = api;
})();
