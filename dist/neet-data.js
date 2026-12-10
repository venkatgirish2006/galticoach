// NEET-UG booklet references, official answer keys, and original GaltiCoach practice.
(function () {
  'use strict';
  const drills = {
  "Current electricity": [
    {
      "prompt": "A torch bulb has 3 V across it and carries a steady current of 0.25 A. What is its resistance at that moment?",
      "choices": [
        "0.75 Ω",
        "1.33 Ω",
        "12 Ω",
        "24 Ω"
      ],
      "answer": 3,
      "hint": "Start with V = IR and isolate R.",
      "explanation": "Dividing 3 V by 0.25 A gives 12 Ω."
    },
    {
      "prompt": "A copper wire is replaced by another copper wire of the same length and temperature but twice the cross-sectional area. How does its resistance change?",
      "choices": [
        "It halves.",
        "It doubles.",
        "It stays the same.",
        "It falls to one quarter."
      ],
      "answer": 1,
      "hint": "Write resistance in terms of resistivity, length and cross-sectional area.",
      "explanation": "R = ρL/A. With the material, temperature and length fixed, doubling A halves R."
    },
    {
      "prompt": "A current of 0.30 A flows through a lamp for 20 seconds. How much charge passes through the lamp?",
      "choices": [
        "0.015 C",
        "0.60 C",
        "60 C",
        "6.0 C"
      ],
      "answer": 4,
      "hint": "An ampere is one coulomb of charge per second.",
      "explanation": "The charge transferred is It = 0.30 × 20 = 6.0 C."
    }
  ],
  "Ray optics": [
    {
      "prompt": "A ray crosses from air into glass at an angle of 40° to the normal. Which description fits the refracted ray?",
      "choices": [
        "It makes an angle greater than 40° to the normal.",
        "It makes an angle smaller than 40° to the normal.",
        "It runs along the boundary.",
        "It keeps its original direction."
      ],
      "answer": 2,
      "hint": "Glass has a higher refractive index than air. Imagine the normal drawn perpendicular to the surface.",
      "explanation": "Light entering the higher-index medium bends towards the normal. Its angle to the normal becomes less than 40°."
    },
    {
      "prompt": "You stand 1.2 m in front of a plane mirror. How far are you from your image?",
      "choices": [
        "0.6 m",
        "1.2 m",
        "2.4 m",
        "4.8 m"
      ],
      "answer": 3,
      "hint": "Place the image the same distance behind the mirror as you stand in front of it.",
      "explanation": "The distance from you to the image is 1.2 m to the mirror plus 1.2 m behind it, or 2.4 m."
    },
    {
      "prompt": "A camera with a single converging lens is focused on a very distant tree. Where should its sensor be?",
      "choices": [
        "Close to the focal plane on the side opposite the tree",
        "At the lens centre",
        "Close to the focal plane on the tree’s side",
        "An equal distance behind the lens as the tree is in front"
      ],
      "answer": 1,
      "hint": "Rays arriving from one point on a very distant object are almost parallel when they reach the lens.",
      "explanation": "The lens brings these rays together near its focal plane on the far side. The sensor records the real image there."
    }
  ],
  "Electrostatics": [
    {
      "prompt": "Two small charged spheres exert a force of 12 mN on each other. Their separation doubles while their charges stay fixed. What is the new force?",
      "choices": [
        "24 mN",
        "6 mN",
        "48 mN",
        "3 mN"
      ],
      "answer": 4,
      "hint": "Use the inverse-square dependence on separation.",
      "explanation": "Doubling the distance divides the force by 2². The new force is 12/4 = 3 mN."
    },
    {
      "prompt": "A 4 μC positive charge moves through a potential rise of 5 V. By how much does its electric potential energy increase?",
      "choices": [
        "0.8 μJ",
        "20 μJ",
        "1.25 μJ",
        "9 μJ"
      ],
      "answer": 2,
      "hint": "Each volt is one joule of potential energy per coulomb of charge.",
      "explanation": "The increase is qΔV = 4 μC × 5 V = 20 μJ."
    },
    {
      "prompt": "A small positive test charge is released from rest in a uniform electric field directed east. With no other force acting, which way does it initially accelerate?",
      "choices": [
        "East",
        "West",
        "North",
        "South"
      ],
      "answer": 1,
      "hint": "The direction of an electric field is defined using a positive test charge.",
      "explanation": "For positive q, the force qE points in the field direction. The charge therefore accelerates east."
    }
  ],
  "Modern physics": [
    {
      "prompt": "A photon of wavelength 450 nm is compared with one of wavelength 900 nm. How much energy does the 450 nm photon have?",
      "choices": [
        "Half as much",
        "The same amount",
        "Four times as much",
        "Twice as much"
      ],
      "answer": 4,
      "hint": "Write the photon energy in terms of its wavelength.",
      "explanation": "E = hc/λ, so halving wavelength doubles the energy per photon."
    },
    {
      "prompt": "Carbon-12 and carbon-14 both have six protons. What accounts for their different mass numbers?",
      "choices": [
        "A different number of electrons in neutral atoms",
        "A different proton charge",
        "A different number of neutrons",
        "A different electron mass"
      ],
      "answer": 3,
      "hint": "Mass number counts the particles in a nucleus.",
      "explanation": "Carbon-12 has 6 neutrons and carbon-14 has 8. In each case the neutron count plus the six protons gives the mass number."
    },
    {
      "prompt": "A photon with energy 4.5 eV releases an electron from a metal with work function 2.0 eV. What is the maximum kinetic energy of the electron?",
      "choices": [
        "6.5 eV",
        "2.5 eV",
        "9.0 eV",
        "0.44 eV"
      ],
      "answer": 2,
      "hint": "The work function is the energy needed for the electron to escape.",
      "explanation": "Subtract the escape energy from the photon energy. The largest possible kinetic energy is 4.5 − 2.0 = 2.5 eV."
    }
  ],
  "Chemical bonding": [
    {
      "prompt": "In a Lewis structure of NH₃, how many lone pairs are on nitrogen?",
      "choices": [
        "One",
        "Two",
        "Three",
        "Zero"
      ],
      "answer": 1,
      "hint": "Nitrogen has five valence electrons. Account for the electron it contributes to each N–H bond.",
      "explanation": "Nitrogen contributes three electrons to the three bonds. The two remaining valence electrons form one lone pair."
    },
    {
      "prompt": "A nitrogen molecule, N₂, has a triple bond. How many electron pairs do its two atoms share?",
      "choices": [
        "One",
        "Two",
        "Six",
        "Three"
      ],
      "answer": 4,
      "hint": "One covalent bond represents one shared pair of electrons.",
      "explanation": "A triple bond contains three shared pairs, or six shared electrons."
    },
    {
      "prompt": "Which change gives a sodium atom the charge it has in solid sodium chloride?",
      "choices": [
        "It gains one electron.",
        "It loses one electron.",
        "It gains one proton.",
        "It loses one proton."
      ],
      "answer": 2,
      "hint": "Compare the numbers of protons and electrons in Na⁺.",
      "explanation": "A neutral sodium atom has 11 protons and 11 electrons. Losing one electron leaves 11 protons and 10 electrons, producing Na⁺."
    }
  ],
  "Electrochemistry": [
    {
      "prompt": "In a zinc–copper galvanic cell, zinc atoms turn into Zn²⁺ ions. What is the zinc electrode called while the cell supplies current?",
      "choices": [
        "Cathode",
        "Salt bridge",
        "Anode",
        "Electrolyte"
      ],
      "answer": 3,
      "hint": "Turning Zn into Zn²⁺ releases two electrons. Identify the electrode where oxidation occurs.",
      "explanation": "Zinc loses electrons, so it undergoes oxidation. Oxidation takes place at the anode."
    },
    {
      "prompt": "A salt bridge connects two half-cells in a working galvanic cell. What moves through the bridge to balance the charge in each solution?",
      "choices": [
        "Ions",
        "Electrons from the metal wire",
        "Neutral copper atoms",
        "Gas bubbles"
      ],
      "answer": 1,
      "hint": "The external wire and the salt bridge carry charge in different ways.",
      "explanation": "Ions migrate through the salt bridge as the cell operates. This keeps excess positive or negative charge from building up in either half-cell."
    },
    {
      "prompt": "In electrolysis, copper forms by Cu²⁺ + 2e⁻ → Cu. If 0.40 mol of electrons goes entirely into this reaction, how many moles of copper form?",
      "choices": [
        "0.80 mol",
        "0.40 mol",
        "0.10 mol",
        "0.20 mol"
      ],
      "answer": 4,
      "hint": "Use the electron-to-copper ratio in the equation.",
      "explanation": "Two moles of electrons deposit one mole of copper. Dividing 0.40 by 2 gives 0.20 mol."
    }
  ],
  "Solutions": [
    {
      "prompt": "A student dissolves 0.15 mol of glucose and makes the final solution volume up to 0.50 L. What is the molarity?",
      "choices": [
        "0.075 M",
        "0.30 M",
        "3.3 M",
        "0.65 M"
      ],
      "answer": 2,
      "hint": "Molarity is moles of solute per litre of final solution.",
      "explanation": "Molarity = 0.15 mol / 0.50 L = 0.30 mol/L."
    },
    {
      "prompt": "You add water to 20 mL of a 0.60 M salt solution until its final volume is 60 mL. What is its new concentration?",
      "choices": [
        "1.80 M",
        "0.60 M",
        "0.20 M",
        "0.02 M"
      ],
      "answer": 3,
      "hint": "The amount of dissolved salt stays fixed as the total volume changes.",
      "explanation": "The final volume is three times larger, so the concentration is one third of 0.60 M, or 0.20 M."
    },
    {
      "prompt": "Equal masses of water are used to prepare four dilute solutions. Which has the largest boiling-point elevation? Assume complete dissociation and ideal behaviour.",
      "choices": [
        "0.10 mol CaCl₂",
        "0.10 mol glucose",
        "0.05 mol NaCl",
        "0.05 mol glucose"
      ],
      "answer": 1,
      "hint": "Compare the number of dissolved particles. CaCl₂ produces three ions per formula unit and NaCl produces two.",
      "explanation": "The CaCl₂ gives 0.30 mol of particles. Each other solution has 0.10 mol of particles or less in the same mass of water."
    }
  ],
  "Chemical kinetics": [
    {
      "prompt": "An uncatalysed reaction and its catalysed version start with the same reactants and end with the same products. Which quantity does the catalyst lower?",
      "choices": [
        "The equilibrium constant",
        "The molar mass of the products",
        "The enthalpy change of the reaction",
        "The activation energy"
      ],
      "answer": 4,
      "hint": "A catalyst makes a different reaction pathway available.",
      "explanation": "The alternative pathway has a lower activation energy. More reacting particles can overcome this barrier at the same temperature."
    },
    {
      "prompt": "In a first-order reaction, the reactant concentration drops from 80 mmol/L to 40 mmol/L in 5 minutes. At the same temperature, when will it reach 20 mmol/L?",
      "choices": [
        "7.5 minutes from the start",
        "10 minutes from the start",
        "15 minutes from the start",
        "20 minutes from the start"
      ],
      "answer": 2,
      "hint": "For a first-order reaction, every halving takes the same amount of time.",
      "explanation": "The first half-life takes 5 minutes. A second half-life takes the concentration from 40 to 20 mmol/L, at 10 minutes in total."
    },
    {
      "prompt": "The concentration of a reactant falls from 0.70 mol/L to 0.50 mol/L over 10 seconds. What is its average rate of disappearance?",
      "choices": [
        "0.12 mol L⁻¹ s⁻¹",
        "0.20 mol L⁻¹ s⁻¹",
        "0.020 mol L⁻¹ s⁻¹",
        "2.0 mol L⁻¹ s⁻¹"
      ],
      "answer": 3,
      "hint": "Calculate how much concentration was lost, then divide by the elapsed time.",
      "explanation": "The loss is 0.20 mol/L in 10 s. Its average rate of disappearance is 0.020 mol L⁻¹ s⁻¹."
    }
  ],
  "Inheritance": [
    {
      "prompt": "In peas, tallness (T) is dominant over dwarfness (t). A tall plant of unknown genotype is crossed with a tt plant, and some offspring are dwarf. What was the tall parent’s genotype?",
      "choices": [
        "TT",
        "tt",
        "Tt",
        "Either TT or tt"
      ],
      "answer": 3,
      "hint": "A dwarf offspring needs a t allele from each parent.",
      "explanation": "The tall parent must supply t to produce a dwarf offspring. Its tall phenotype means it also has T, giving the genotype Tt."
    },
    {
      "prompt": "A red-flowered plant crossed with a white-flowered plant produces only pink offspring. Assume one gene controls colour and both parents breed true. Which pattern fits this result?",
      "choices": [
        "Incomplete dominance",
        "Complete dominance of red",
        "Complete dominance of white",
        "Sex-linked inheritance"
      ],
      "answer": 1,
      "hint": "Compare the appearance of the heterozygote with each parent.",
      "explanation": "The heterozygote has an intermediate flower colour. That is the pattern called incomplete dominance."
    },
    {
      "prompt": "A person with blood-group genotype Iᴬi and a person with genotype ii have a child. What is the probability that the child has blood group O?",
      "choices": [
        "0%",
        "25%",
        "75%",
        "50%"
      ],
      "answer": 4,
      "hint": "A child with group O needs two i alleles. Consider what each parent can pass on.",
      "explanation": "The ii parent always contributes i. The Iᴬi parent contributes i half the time, so the probability of ii is 50%."
    }
  ],
  "Human reproduction": [
    {
      "prompt": "Which hormone normally shows a sharp surge shortly before ovulation?",
      "choices": [
        "Prolactin",
        "Luteinising hormone (LH)",
        "Oxytocin",
        "Thyroxine"
      ],
      "answer": 2,
      "hint": "Think about the pituitary signal that triggers release of the oocyte from a mature follicle.",
      "explanation": "A rise in LH triggers the mature ovarian follicle to rupture and release its oocyte."
    },
    {
      "prompt": "In a diagram of early pregnancy, the embryo is attached to the inner lining of the uterus. Which tissue should be labelled at the attachment site?",
      "choices": [
        "Ovarian cortex",
        "Myometrium",
        "Endometrium",
        "Cervical cartilage"
      ],
      "answer": 3,
      "hint": "Identify the uterine lining that thickens during the menstrual cycle.",
      "explanation": "The blastocyst implants in the endometrium. The myometrium is the muscular wall beneath that lining."
    },
    {
      "prompt": "Which structure provides the main exchange surface for oxygen and nutrients between maternal and fetal circulations?",
      "choices": [
        "Placenta",
        "Amniotic fluid",
        "Cervix",
        "Ovary"
      ],
      "answer": 1,
      "hint": "Look for the organ where fetal chorionic villi lie close to maternal blood.",
      "explanation": "The placenta provides the exchange surface. Oxygen and nutrients cross into the fetal circulation there."
    }
  ],
  "Ecology": [
    {
      "prompt": "In a simplified food chain, plants store 8,000 kJ and about 10% of energy passes to each next trophic level. Roughly how much reaches the secondary consumers?",
      "choices": [
        "800 kJ",
        "8 kJ",
        "4,000 kJ",
        "80 kJ"
      ],
      "answer": 4,
      "hint": "Count the two transfers from plants to primary consumers and then to secondary consumers.",
      "explanation": "Primary consumers receive about 800 kJ. A further 10% of 800 kJ is 80 kJ."
    },
    {
      "prompt": "A plant species and its pollinator both gain a reproductive benefit from their interaction. Which ecological term describes this?",
      "choices": [
        "Parasitism",
        "Mutualism",
        "Competition",
        "Amensalism"
      ],
      "answer": 2,
      "hint": "Assign a plus, minus or zero to the effect on each species.",
      "explanation": "The plant gains pollination and the pollinator gains a resource such as nectar. A benefit to each partner is mutualism."
    },
    {
      "prompt": "A wetland has 150 frogs at the start of a season. There are 20 births and 8 deaths, with no migration. How many frogs are present at the end?",
      "choices": [
        "122",
        "142",
        "162",
        "178"
      ],
      "answer": 3,
      "hint": "Start with the original count, add births and subtract deaths.",
      "explanation": "The population rises by 20 − 8 = 12 frogs, giving 150 + 12 = 162."
    }
  ],
  "Photosynthesis": [
    {
      "prompt": "A plant receives water containing a labelled oxygen isotope while the carbon dioxide has ordinary oxygen. Which gas released in the light reactions can carry the label?",
      "choices": [
        "Oxygen (O₂)",
        "Hydrogen (H₂)",
        "Nitrogen (N₂)",
        "Methane (CH₄)"
      ],
      "answer": 1,
      "hint": "Consider which molecule supplies electrons in the water-splitting step of photosystem II.",
      "explanation": "Water splitting releases molecular oxygen. Oxygen atoms from the labelled water can therefore appear in O₂."
    },
    {
      "prompt": "During the Calvin cycle, Rubisco adds carbon dioxide to which acceptor molecule?",
      "choices": [
        "Glucose",
        "Chlorophyll a",
        "Pyruvate",
        "Ribulose-1,5-bisphosphate (RuBP)"
      ],
      "answer": 4,
      "hint": "Recall the five-carbon sugar regenerated at the end of the cycle.",
      "explanation": "Rubisco attaches CO₂ to RuBP. The unstable six-carbon product splits into two three-carbon molecules."
    },
    {
      "prompt": "Which pair correctly matches a photosynthetic process to its location in a chloroplast?",
      "choices": [
        "Calvin cycle — thylakoid lumen",
        "Light-driven electron transport — thylakoid membrane",
        "Water splitting — outer chloroplast membrane",
        "Calvin cycle — inner envelope membrane"
      ],
      "answer": 2,
      "hint": "The photosystems and their electron carriers are embedded in a membrane inside the chloroplast.",
      "explanation": "The thylakoid membrane holds the electron transport chain used in the light reactions. The Calvin cycle takes place in the surrounding stroma."
    }
  ],
  "Cell division": [
    {
      "prompt": "A diploid plant cell has 16 chromosomes before meiosis. After normal meiosis, how many chromosomes does each resulting haploid cell contain?",
      "choices": [
        "4",
        "16",
        "8",
        "32"
      ],
      "answer": 3,
      "hint": "Meiosis reduces the chromosome number from two sets to one.",
      "explanation": "The diploid number is 2n = 16. Each haploid product has n = 8 chromosomes."
    },
    {
      "prompt": "A cell completes S phase and is ready for G₂. What has happened to each chromosome during S phase?",
      "choices": [
        "It now consists of two sister chromatids.",
        "It has moved to a spindle pole.",
        "It has paired with a homologous chromosome.",
        "Its centromere has split in two."
      ],
      "answer": 1,
      "hint": "S stands for synthesis. Think about what DNA replication creates.",
      "explanation": "DNA replication produces a sister copy of each chromatid. The two sister chromatids remain joined at their centromere region."
    },
    {
      "prompt": "During prophase I, a chromosome exchanges matching segments with its homologous partner. Which chromatids normally take part in one such exchange?",
      "choices": [
        "The two sister chromatids of a single chromosome",
        "Two chromatids from unrelated chromosome pairs",
        "Any two chromatids already in separate daughter cells",
        "Two non-sister chromatids of a homologous pair"
      ],
      "answer": 4,
      "hint": "Each homologous chromosome has two sister chromatids. Crossing over links the two homologues.",
      "explanation": "One chromatid from each homologous chromosome exchanges corresponding DNA segments. These are non-sister chromatids."
    }
  ]
};
  const editions = [
    {
      "id": "neet-2020-e3-assamese",
      "year": 2020,
      "code": "E3",
      "language": "Assamese",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021541.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=9",
      "keyPage": 9,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f3-assamese",
      "year": 2020,
      "code": "F3",
      "language": "Assamese",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021571.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=10",
      "keyPage": 10,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g3-assamese",
      "year": 2020,
      "code": "G3",
      "language": "Assamese",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021554.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=11",
      "keyPage": 11,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h3-assamese",
      "year": 2020,
      "code": "H3",
      "language": "Assamese",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021548.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=12",
      "keyPage": 12,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e5-bengali",
      "year": 2020,
      "code": "E5",
      "language": "Bengali",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021511.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=17",
      "keyPage": 17,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f5-bengali",
      "year": 2020,
      "code": "F5",
      "language": "Bengali",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021565.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=18",
      "keyPage": 18,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g5-bengali",
      "year": 2020,
      "code": "G5",
      "language": "Bengali",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021515.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=19",
      "keyPage": 19,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h5-bengali",
      "year": 2020,
      "code": "H5",
      "language": "Bengali",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021587.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=20",
      "keyPage": 20,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e1-eng-hindi",
      "year": 2020,
      "code": "E1",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021530.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=1",
      "keyPage": 1,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e2-eng-hindi",
      "year": 2020,
      "code": "E2",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021575.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=5",
      "keyPage": 5,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e3-eng-hindi",
      "year": 2020,
      "code": "E3",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021562.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=9",
      "keyPage": 9,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e4-eng-hindi",
      "year": 2020,
      "code": "E4",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/20220215100.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=13",
      "keyPage": 13,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f1-eng-hindi",
      "year": 2020,
      "code": "F1",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021551.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=2",
      "keyPage": 2,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f2-eng-hindi",
      "year": 2020,
      "code": "F2",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021595.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=6",
      "keyPage": 6,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f3-eng-hindi",
      "year": 2020,
      "code": "F3",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021531.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=10",
      "keyPage": 10,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f4-eng-hindi",
      "year": 2020,
      "code": "F4",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021545.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=14",
      "keyPage": 14,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g1-eng-hindi",
      "year": 2020,
      "code": "G1",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021572.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=3",
      "keyPage": 3,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g2-eng-hindi",
      "year": 2020,
      "code": "G2",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021577.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=7",
      "keyPage": 7,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g3-eng-hindi",
      "year": 2020,
      "code": "G3",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021540.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=11",
      "keyPage": 11,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g4-eng-hindi",
      "year": 2020,
      "code": "G4",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021527.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=15",
      "keyPage": 15,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h1-eng-hindi",
      "year": 2020,
      "code": "H1",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021542.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=4",
      "keyPage": 4,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h2-eng-hindi",
      "year": 2020,
      "code": "H2",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021597.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=8",
      "keyPage": 8,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h3-eng-hindi",
      "year": 2020,
      "code": "H3",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021573.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=12",
      "keyPage": 12,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h4-eng-hindi",
      "year": 2020,
      "code": "H4",
      "language": "English & Hindi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021569.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=16",
      "keyPage": 16,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e1-english",
      "year": 2020,
      "code": "E1",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021555.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=1",
      "keyPage": 1,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": [
        {"n":1,"page":2,"subject":"Biology","topic":"Ecology","answer":4,"hint":"Look for a property that requires two species.","explanation":"Birth and death rates and the sex ratio describe one population. An interaction between species describes a relationship in a community.","drillIndex":0},
        {"n":6,"page":2,"subject":"Biology","topic":"Inheritance","answer":3,"hint":"Consider what happens when both A and B alleles are present.","explanation":"The A and B alleles are codominant. They lead to different surface sugars, both of which are expressed in blood group AB.","drillIndex":0},
        {"n":31,"page":5,"subject":"Biology","topic":"Human reproduction","answer":4,"hint":"Recall which event releases the secondary oocyte from its pause in meiosis II.","explanation":"Sperm entry triggers the secondary oocyte to finish meiosis II and form the second polar body.","drillIndex":0},
        {"n":61,"page":8,"subject":"Biology","topic":"Inheritance","answer":3,"hint":"Count the two contrasting true-breeding lines for each trait.","explanation":"Mendel studied seven contrasting pairs of traits. Two varieties per pair give fourteen varieties.","drillIndex":1},
        {"n":65,"page":8,"subject":"Biology","topic":"Photosynthesis","answer":1,"hint":"Follow electrons from photosystem II toward photosystem I.","explanation":"Plastoquinone carries electrons from photosystem II to the cytochrome b₆f complex.","drillIndex":0},
        {"n":105,"page":13,"subject":"Chemistry","topic":"Solutions","answer":3,"hint":"For a non-electrolyte, multiply molality by the freezing-point depression constant.","explanation":"The freezing point falls by 5.12 × 0.078 K, which rounds to 0.40 K.","drillIndex":0},
        {"n":106,"page":13,"subject":"Chemistry","topic":"Electrochemistry","answer":1,"hint":"Start with the moles of calcium and count the electrons each ion needs.","explanation":"20 g is half a mole of calcium. Each Ca²⁺ needs two electrons, so one mole of electrons, or one faraday, is required.","drillIndex":0},
        {"n":109,"page":14,"subject":"Chemistry","topic":"Chemical kinetics","answer":4,"hint":"Think about what changes when more reactant particles occupy the same volume.","explanation":"At the same temperature, a higher concentration increases the frequency of collisions.","drillIndex":0},
        {"n":136,"page":17,"subject":"Physics","topic":"Modern physics","answer":4,"hint":"Count the electrons in each atom or ion.","explanation":"The simple Bohr model describes one-electron systems. Singly ionised neon still has nine electrons.","drillIndex":0},
        {"n":140,"page":17,"subject":"Physics","topic":"Ray optics","answer":3,"hint":"Start at the face where the ray exits along the normal.","explanation":"The internal ray has zero angle at the second face, so its angle to the first normal is the prism angle A. For small angles, Snell’s law gives i ≈ μA.","drillIndex":0},
        {"n":157,"page":19,"subject":"Physics","topic":"Modern physics","answer":4,"hint":"Compare the new light frequency with the threshold.","explanation":"Halving 1.5 times the threshold gives 0.75 times the threshold. The photons can no longer eject electrons, even at the higher intensity.","drillIndex":1},
        {"n":164,"page":20,"subject":"Physics","topic":"Current electricity","answer":4,"hint":"Read the first two bands as digits and the third as the multiplier.","explanation":"Yellow and violet give 4 and 7. Brown multiplies by ten, and gold indicates 5% tolerance, giving 470 Ω ±5%.","drillIndex":0},
        {"n":166,"page":20,"subject":"Physics","topic":"Electrostatics","answer":3,"hint":"Use the capacitance ratio to find the relative permittivity.","explanation":"The dielectric increases capacitance fivefold. Its permittivity is 5ε₀, approximately 4.43 × 10⁻¹¹ F/m.","drillIndex":0}
      ],
      "mock": {
        "minutes": 180,
        "answers": [4,1,1,2,1,3,1,3,2,2,4,4,4,3,3,2,3,2,3,1,1,4,4,1,3,4,2,3,3,1,4,4,3,4,3,1,1,1,1,2,3,2,1,3,3,3,3,2,3,2,1,2,4,1,1,2,2,4,2,1,3,3,1,2,1,1,4,2,2,4,4,2,2,3,3,1,1,2,3,3,1,2,4,4,2,3,2,1,2,2,1,1,4,1,3,4,1,4,2,3,3,1,2,1,3,1,4,2,4,3,4,4,3,1,1,1,4,2,1,3,3,4,4,1,3,4,4,3,2,1,2,3,3,3,1,4,2,3,2,3,2,2,2,4,1,3,2,3,3,3,2,1,2,3,2,4,4,1,3,3,4,2,3,4,3,3,4,1,3,2,1,1,2,1,4,2,4,3,2,1],
        "pages": [2,2,2,2,2,2,2,2,2,2,3,3,3,3,3,3,3,3,3,3,3,4,4,4,4,4,4,4,5,5,5,5,5,5,5,5,5,6,6,6,6,6,6,6,6,6,6,7,7,7,7,7,7,7,7,8,8,8,8,8,8,8,8,8,8,9,9,9,9,9,9,9,9,9,10,10,10,10,10,10,10,10,10,11,11,11,11,11,11,11,11,11,11,12,12,12,12,12,12,13,13,13,13,13,13,13,13,13,14,14,14,14,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,15,16,16,16,16,16,16,17,17,17,17,17,17,17,17,17,18,18,18,18,18,18,18,18,18,18,19,19,19,19,19,19,19,19,19,20,20,20,20,20,20,20,20,21,21,21,21,21,21,21,21,21,21],
        "subjects": ["Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics"]
      }
    },
    {
      "id": "neet-2020-e2-english",
      "year": 2020,
      "code": "E2",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021525.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=5",
      "keyPage": 5,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e3-english",
      "year": 2020,
      "code": "E3",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021543.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=9",
      "keyPage": 9,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e4-english",
      "year": 2020,
      "code": "E4",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021575-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=13",
      "keyPage": 13,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e5-english",
      "year": 2020,
      "code": "E5",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021519.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=17",
      "keyPage": 17,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e6-english",
      "year": 2020,
      "code": "E6",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021581.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=21",
      "keyPage": 21,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f1-english",
      "year": 2020,
      "code": "F1",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021671.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=2",
      "keyPage": 2,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f3-english",
      "year": 2020,
      "code": "F3",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021659.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=10",
      "keyPage": 10,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f4-english",
      "year": 2020,
      "code": "F4",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021694.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=14",
      "keyPage": 14,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f5-english",
      "year": 2020,
      "code": "F5",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021619.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=18",
      "keyPage": 18,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f6-english",
      "year": 2020,
      "code": "F6",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021613.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=22",
      "keyPage": 22,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g1-english",
      "year": 2020,
      "code": "G1",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021698.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=3",
      "keyPage": 3,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g2-english",
      "year": 2020,
      "code": "G2",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021667.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=7",
      "keyPage": 7,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g3-english",
      "year": 2020,
      "code": "G3",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021627.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=11",
      "keyPage": 11,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g4-english",
      "year": 2020,
      "code": "G4",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021682.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=15",
      "keyPage": 15,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g5-english",
      "year": 2020,
      "code": "G5",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021660.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=19",
      "keyPage": 19,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g6-english",
      "year": 2020,
      "code": "G6",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021642.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=23",
      "keyPage": 23,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h1-english",
      "year": 2020,
      "code": "H1",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021698-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=4",
      "keyPage": 4,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h2-english",
      "year": 2020,
      "code": "H2",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021628.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=8",
      "keyPage": 8,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h3-english",
      "year": 2020,
      "code": "H3",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021677.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=12",
      "keyPage": 12,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h4-english",
      "year": 2020,
      "code": "H4",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021685.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=16",
      "keyPage": 16,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h5-english",
      "year": 2020,
      "code": "H5",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/20220216100.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=20",
      "keyPage": 20,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h6-english",
      "year": 2020,
      "code": "H6",
      "language": "English",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/20220216100-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=24",
      "keyPage": 24,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e6-gujarati",
      "year": 2020,
      "code": "E6",
      "language": "Gujarati",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021662.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=21",
      "keyPage": 21,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f6-gujarati",
      "year": 2020,
      "code": "F6",
      "language": "Gujarati",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021673.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=22",
      "keyPage": 22,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g6-gujarati",
      "year": 2020,
      "code": "G6",
      "language": "Gujarati",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021640.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=23",
      "keyPage": 23,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h6-gujarati",
      "year": 2020,
      "code": "H6",
      "language": "Gujarati",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021695.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=24",
      "keyPage": 24,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e1-kannada",
      "year": 2020,
      "code": "E1",
      "language": "Kannada",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021693.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=1",
      "keyPage": 1,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f1-kannada",
      "year": 2020,
      "code": "F1",
      "language": "Kannada",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021656.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=2",
      "keyPage": 2,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g1-kannada",
      "year": 2020,
      "code": "G1",
      "language": "Kannada",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021635.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=3",
      "keyPage": 3,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h1-kannada",
      "year": 2020,
      "code": "H1",
      "language": "Kannada",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021662-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=4",
      "keyPage": 4,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e3-marathi",
      "year": 2020,
      "code": "E3",
      "language": "Marathi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021698-2.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=9",
      "keyPage": 9,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f3-marathi",
      "year": 2020,
      "code": "F3",
      "language": "Marathi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021642-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=10",
      "keyPage": 10,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g3-marathi",
      "year": 2020,
      "code": "G3",
      "language": "Marathi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021685-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=11",
      "keyPage": 11,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h3-marathi",
      "year": 2020,
      "code": "H3",
      "language": "Marathi",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021650.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=12",
      "keyPage": 12,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e3-odia",
      "year": 2020,
      "code": "E3",
      "language": "Odia",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021635-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=9",
      "keyPage": 9,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f3-odia",
      "year": 2020,
      "code": "F3",
      "language": "Odia",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021635-2.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=10",
      "keyPage": 10,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g3-odia",
      "year": 2020,
      "code": "G3",
      "language": "Odia",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021630.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=11",
      "keyPage": 11,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h3-odia",
      "year": 2020,
      "code": "H3",
      "language": "Odia",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021637.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=12",
      "keyPage": 12,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e4-tamil",
      "year": 2020,
      "code": "E4",
      "language": "Tamil",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021697.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=13",
      "keyPage": 13,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f4-tamil",
      "year": 2020,
      "code": "F4",
      "language": "Tamil",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021651.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=14",
      "keyPage": 14,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g4-tamil",
      "year": 2020,
      "code": "G4",
      "language": "Tamil",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021680.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=15",
      "keyPage": 15,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h4-tamil",
      "year": 2020,
      "code": "H4",
      "language": "Tamil",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021650-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=16",
      "keyPage": 16,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e2-telugu",
      "year": 2020,
      "code": "E2",
      "language": "Telugu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021675.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=5",
      "keyPage": 5,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f2-telugu",
      "year": 2020,
      "code": "F2",
      "language": "Telugu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021686.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=6",
      "keyPage": 6,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g2-telugu",
      "year": 2020,
      "code": "G2",
      "language": "Telugu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021619-1.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=7",
      "keyPage": 7,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h2-telugu",
      "year": 2020,
      "code": "H2",
      "language": "Telugu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021611.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=8",
      "keyPage": 8,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-e5-urdu",
      "year": 2020,
      "code": "E5",
      "language": "Urdu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021641.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=17",
      "keyPage": 17,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-f5-urdu",
      "year": 2020,
      "code": "F5",
      "language": "Urdu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021685-2.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=18",
      "keyPage": 18,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-g5-urdu",
      "year": 2020,
      "code": "G5",
      "language": "Urdu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021635-3.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=19",
      "keyPage": 19,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2020-h5-urdu",
      "year": 2020,
      "code": "H5",
      "language": "Urdu",
      "examDate": "2020-09-13",
      "paperSource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021622.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20201016104324.pdf#page=20",
      "keyPage": 20,
      "sourceLabel": "National Testing Agency",
      "previewRemote": true,
      "keyRemote": false,
      "questions": []
    },
    {
      "id": "neet-2021-m4",
      "year": 2021,
      "code": "M4",
      "language": "English",
      "examDate": "2021-09-12",
      "paperSource": "https://nta.ac.in/Download/ExamPaper/Paper_20211218095515.pdf",
      "keySource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/02/2022021699.pdf#page=13",
      "sourceLabel": "National Testing Agency",
      "keyPage": 13,
      "previewRemote": false,
      "keyRemote": true,
      "questions": [
        {"n":16,"page":4,"subject":"Physics","topic":"Electrostatics","answer":3,"hint":"Multiply the energy per unit volume of the electric field by the volume between the plates.","explanation":"The field stores ½ε₀E² per unit volume. The volume between the plates is Ad, so the energy is ½ε₀E²Ad.","drillIndex":1},
        {"n":18,"page":4,"subject":"Physics","topic":"Ray optics","answer":4,"hint":"Think about both the amount of light collected and the detail the telescope can resolve.","explanation":"A wide objective collects more light and lets the telescope distinguish closer points. Both effects improve the image, so all three statements apply.","drillIndex":1},
        {"n":33,"page":6,"subject":"Physics","topic":"Current electricity","answer":4,"hint":"Find the resistance of one identical wire from the parallel combination first.","explanation":"Four identical wires in parallel give R/4 = 0.25 Ω. Each wire is 1 Ω, so four in series give 4 Ω.","drillIndex":1},
        {"n":34,"page":6,"subject":"Physics","topic":"Modern physics","answer":2,"hint":"Count the elapsed time in half-lives, then raise one half to that power.","explanation":"150 hours is 1.5 half-lives. The remaining activity fraction is (½)¹·⁵ = 1/(2√2).","drillIndex":2},
        {"n":56,"page":9,"subject":"Chemistry","topic":"Chemical bonding","answer":3,"hint":"Count the bonds and lone pairs around boron in BF₃.","explanation":"Boron forms three bonds with no lone pairs. Its three sp² orbitals form a plane, and the three shared electron pairs put six electrons around boron.","drillIndex":0},
        {"n":67,"page":11,"subject":"Chemistry","topic":"Solutions","answer":1,"hint":"For equal masses in the same water volume, compare the number of solute particles.","explanation":"Urea has the smallest molar mass, followed by glucose and then sucrose. The particle concentration and osmotic pressure decrease in that same order.","drillIndex":1},
        {"n":77,"page":12,"subject":"Chemistry","topic":"Chemical bonding","answer":1,"hint":"Use the number of bonds and lone pairs on each central atom to predict its shape.","explanation":"PCl₅ is trigonal bipyramidal and SF₆ is octahedral. One lone pair makes BrF₅ square pyramidal, while BF₃ has three bonds in a plane.","drillIndex":1},
        {"n":97,"page":15,"subject":"Chemistry","topic":"Chemical kinetics","answer":1,"hint":"For a plot of ln k against 1/T, relate the slope to activation energy.","explanation":"The slope equals −Eₐ/R. Multiplying 5,000 K by 8.314 J mol⁻¹ K⁻¹ gives about 41.6 kJ/mol, closest to 41.5.","drillIndex":1},
        {"n":105,"page":16,"subject":"Biology","topic":"Inheritance","answer":3,"hint":"Which grid lists each parent’s possible gametes along its edges?","explanation":"A Punnett square pairs the gametes in its rows and columns. Each cell shows a possible offspring genotype.","drillIndex":2},
        {"n":123,"page":17,"subject":"Biology","topic":"Ecology","answer":2,"hint":"Read the question for the incorrect statement. Think about how quickly marine producers reproduce.","explanation":"Phytoplankton can support greater consumer biomass because they grow and turn over rapidly. The marine biomass pyramid is commonly inverted.","drillIndex":1},
        {"n":170,"page":22,"subject":"Biology","topic":"Inheritance","answer":3,"hint":"Draw a two-by-two grid for two heterozygous parents and count the offspring with two disease alleles.","explanation":"Each parent passes on the sickle-cell allele half the time. The probability of inheriting it from both parents is ½ × ½ = ¼, or 25%.","drillIndex":0},
        {"n":180,"page":23,"subject":"Biology","topic":"Human reproduction","answer":4,"hint":"Look for the glycoprotein coat immediately outside the oocyte membrane.","explanation":"Sperm bind to the zona pellucida, the glycoprotein coat surrounding the mammalian oocyte.","drillIndex":1},
        {"n":115,"page":17,"subject":"Biology","topic":"Cell division","answer":3,"hint":"Think about when sister chromatids actually move apart in meiosis.","explanation":"In anaphase II the centromeres divide and the sister chromatids move to opposite poles.","drillIndex":0}
      ]
    },
    {
      "id": "neet-2022-q5",
      "year": 2022,
      "code": "Q5",
      "language": "English",
      "examDate": "2022-07-17",
      "paperSource": "https://vidyamandir.com/neet2022/NEET_Paper_2022_Questions_Paper%28Code%20Q5%29.pdf",
      "keySource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2022/09/2022090743.pdf#page=28",
      "sourceLabel": "Vidyamandir Classes (reformatted paper); NTA final key",
      "keyPage": 28,
      "previewRemote": false,
      "keyRemote": true,
      "questions": [
        {"n":7,"page":3,"subject":"Physics","topic":"Current electricity","answer":2,"hint":"Parallel resistors have the same voltage. Write the energy released in time t using V and R.","explanation":"Energy is V²t/R. Halving the resistance doubles the heat over the same time, giving a 2 to 1 ratio.","drillIndex":2},
        {"n":11,"page":3,"subject":"Physics","topic":"Electrostatics","answer":3,"hint":"Consider how much work is done when a charge moves along an equipotential surface.","explanation":"The potential stays constant along the surface, so the field has no component along it. The angle between the field and the surface is 90°.","drillIndex":2},
        {"n":23,"page":4,"subject":"Physics","topic":"Modern physics","answer":4,"hint":"The first excited state is n = 2. Write the energy for n = 2 and n = 3.","explanation":"Hydrogen energy levels are proportional to −1/n². Dividing the n = 2 energy by the n = 3 energy gives 9/4.","drillIndex":0},
        {"n":26,"page":4,"subject":"Physics","topic":"Ray optics","answer":3,"hint":"Use the lensmaker formula with the two radii in metres and opposite signs.","explanation":"For a thin glass lens in air, P = (1.5 − 1) × (1/0.20 − 1/(−0.20)) = +5 dioptres.","drillIndex":2},
        {"n":64,"page":11,"subject":"Chemistry","topic":"Solutions","answer":2,"hint":"Molality counts moles of solute per kilogram of solvent.","explanation":"At 1 mol/kg, 0.5 mol of solute needs 0.5 kg of solvent, which is 500 g.","drillIndex":2},
        {"n":81,"page":14,"subject":"Chemistry","topic":"Chemical bonding","answer":4,"hint":"Draw the Lewis structures and count lone pairs on the central atom.","explanation":"XeF₂ has three lone pairs on xenon. The other central atoms listed have at most two, so XeF₂ has the most lone-pair pairs.","drillIndex":2},
        {"n":87,"page":15,"subject":"Chemistry","topic":"Chemical kinetics","answer":2,"hint":"Use the first-order expression k = ln(initial concentration / final concentration) divided by time.","explanation":"The concentration falls by a factor of 100 in 5 minutes, so k = ln(100)/5 ≈ 0.921 min⁻¹.","drillIndex":2},
        {"n":116,"page":18,"subject":"Biology","topic":"Ecology","answer":3,"hint":"Think about the common effect of losing habitat, overharvesting and introducing invasive species.","explanation":"All four pressures can cause species to disappear, reducing biodiversity.","drillIndex":2},
        {"n":128,"page":20,"subject":"Biology","topic":"Inheritance","answer":3,"hint":"In an XO system, the male carries a single X and no second sex chromosome.","explanation":"Grasshoppers are a standard example. Females have XX sex chromosomes, while males have XO.","drillIndex":1},
        {"n":147,"page":23,"subject":"Biology","topic":"Photosynthesis","answer":2,"hint":"In C₄ plants, distinguish the first carbon-fixing step in mesophyll from the Calvin cycle.","explanation":"Bundle sheath cells contain many chloroplasts. CO₂ released there enters the Calvin cycle, where Rubisco fixes it.","drillIndex":1},
        {"n":176,"page":26,"subject":"Biology","topic":"Ecology","answer":1,"hint":"Use deaths divided by the starting population over the stated week.","explanation":"Eight deaths among 80 flies gives 8/80 = 0.1 deaths per individual for that week.","drillIndex":0},
        {"n":184,"page":27,"subject":"Biology","topic":"Human reproduction","answer":2,"hint":"Distinguish the start of egg-cell development from when the menstrual cycle begins.","explanation":"Oogenesis starts during fetal development. Primary oocytes enter meiosis before birth and later resume it after puberty.","drillIndex":2},
        {"n":124,"page":19,"subject":"Biology","topic":"Cell division","answer":3,"hint":"Compare the behaviour of homologous pairs in meiosis I with the behaviour of chromosomes in mitosis.","explanation":"Homologous chromosomes pair during prophase I of meiosis. Condensation, spindle attachment and separation of the poles occur during mitosis.","drillIndex":1}
      ]
    },
    {
      "id": "neet-2023-e1",
      "year": 2023,
      "code": "E1",
      "language": "English",
      "examDate": "2023-05-07",
      "paperSource": "https://nta.ac.in/Download/ExamPaper/Paper_20231108004734.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20230615172159.pdf#page=1",
      "sourceLabel": "National Testing Agency",
      "keyPage": 1,
      "previewRemote": false,
      "keyRemote": false,
      "questions": [
        {"n":3,"page":2,"subject":"Physics","topic":"Electrostatics","answer":1,"hint":"Combine the two capacitors connected across the same pair of points first.","explanation":"The parallel pair gives 3 + 3 = 6 μF. Combining 6 μF in series with 3 μF gives (6 × 3)/(6 + 3) = 2 μF.","drillIndex":0},
        {"n":11,"page":3,"subject":"Physics","topic":"Current electricity","answer":3,"hint":"Write the resistance as two significant digits times a power of ten. The third band gives the multiplier.","explanation":"22,000 Ω is 22 × 10³ Ω. The resistor colour for the multiplier 10³ is orange.","drillIndex":0},
        {"n":27,"page":5,"subject":"Physics","topic":"Modern physics","answer":1,"hint":"Compare the energy of one incident photon with each metal’s minimum energy for emission.","explanation":"The 2.20 eV photons exceed the 2.14 eV work function of caesium. Potassium and sodium both require more energy.","drillIndex":1},
        {"n":36,"page":6,"subject":"Physics","topic":"Ray optics","answer":4,"hint":"Add lens powers and keep track of the signs for converging and diverging lenses.","explanation":"The two powers are +1/f and −1/f. Their sum is zero, giving an infinite focal length for the combination.","drillIndex":0},
        {"n":55,"page":8,"subject":"Chemistry","topic":"Electrochemistry","answer":3,"hint":"Conductivity equals the cell constant divided by resistance. Rearrange before putting in the numbers.","explanation":"The cell constant is conductivity × resistance = 0.0210 × 60 = 1.26 cm⁻¹.","drillIndex":1},
        {"n":64,"page":10,"subject":"Chemistry","topic":"Chemical bonding","answer":1,"hint":"Sketch the bonds and lone pairs around the central atom of each molecule.","explanation":"Al in AlCl₃ has six electrons around it, Be in BeCl₂ has four, and P in PCl₅ has ten. Those three central atoms fall outside the octet.","drillIndex":0},
        {"n":84,"page":13,"subject":"Chemistry","topic":"Chemical kinetics","answer":3,"hint":"Find the exponent on A in the rate law. Only the concentration of A changes.","explanation":"The rate depends on the square of the concentration of A, so tripling A multiplies the rate by 3² = 9.","drillIndex":0},
        {"n":105,"page":17,"subject":"Biology","topic":"Inheritance","answer":3,"hint":"Count how many genes and traits are involved in pleiotropy.","explanation":"Pleiotropy occurs when one gene influences multiple traits. A change in that gene can therefore have several observable effects.","drillIndex":2},
        {"n":107,"page":17,"subject":"Biology","topic":"Ecology","answer":1,"hint":"Think about what happens to a population when its habitat shrinks and splits into smaller patches.","explanation":"Habitat loss and fragmentation remove resources and isolate populations. Among the four causes listed, they are the leading driver of species extinctions.","drillIndex":1},
        {"n":109,"page":17,"subject":"Biology","topic":"Photosynthesis","answer":1,"hint":"Recall the metal in the oxygen-evolving complex of photosystem II.","explanation":"The water-splitting complex contains manganese. It takes electrons from water during the light reactions and releases oxygen.","drillIndex":2},
        {"n":124,"page":19,"subject":"Biology","topic":"Cell division","answer":3,"hint":"Compare the separation of homologous chromosomes with the later separation of sister chromatids.","explanation":"Sister chromatids move apart when their centromeres divide during anaphase II.","drillIndex":2},
        {"n":127,"page":19,"subject":"Biology","topic":"Ecology","answer":3,"hint":"Consider how producers use some of their own fixed carbon to power their cells.","explanation":"Subtract the carbon producers use in respiration from gross primary production to obtain net primary production.","drillIndex":2},
        {"n":162,"page":24,"subject":"Biology","topic":"Human reproduction","answer":2,"hint":"Check whether the reason explains the need for a lining during implantation.","explanation":"The endometrium provides the implantation site. Corpus luteum regression explains why this lining breaks down when pregnancy does not occur, so both statements are true but the reason explains a different event.","drillIndex":0}
      ]
    },
    {
      "id": "neet-2024-t1",
      "year": 2024,
      "code": "T1",
      "language": "English",
      "examDate": "2024-05-05",
      "paperSource": "https://nta.ac.in/Download/ExamPaper/Paper_20250124132822.pdf",
      "keySource": "https://nta.ac.in/Download/Notice/Notice_20240726171027.pdf#page=19",
      "sourceLabel": "National Testing Agency",
      "keyPage": 19,
      "previewRemote": false,
      "keyRemote": false,
      "questions": [
        {"n":4,"page":2,"subject":"Physics","topic":"Current electricity","answer":4,"hint":"Find the resistance of one tenth of the wire, then work on each group separately.","explanation":"Each piece has 10 Ω resistance. Five in series give 50 Ω, and five in parallel give 2 Ω. Connecting the groups in series gives 52 Ω.","drillIndex":1},
        {"n":5,"page":2,"subject":"Physics","topic":"Electrostatics","answer":3,"hint":"Compare the voltages at the two ends of the middle capacitor.","explanation":"Symmetry gives the middle capacitor zero voltage. Each remaining branch has two 2 µF capacitors in series, giving 1 µF. The two branches in parallel give 2 µF.","drillIndex":1},
        {"n":10,"page":3,"subject":"Physics","topic":"Modern physics","answer":4,"hint":"Check each claim against the relations for photon energy, speed and momentum in vacuum.","explanation":"A photon has energy hν, speed c and momentum hν/c. Total energy and momentum are conserved during a collision. A photon carries zero electric charge.","drillIndex":2},
        {"n":36,"page":6,"subject":"Physics","topic":"Ray optics","answer":4,"hint":"For a distant object viewed with a relaxed eye, divide the objective’s focal length by the eyepiece’s.","explanation":"Both focal lengths use centimetres. Dividing 140 by 5 gives a magnification of 28.","drillIndex":1},
        {"n":66,"page":10,"subject":"Chemistry","topic":"Chemical bonding","answer":3,"hint":"Draw bonds and lone pairs around each central atom.","explanation":"NH₃ has a trigonal pyramidal shape and BrF₅ is square pyramidal. XeF₄ is square planar, while SF₆ has six equivalent bonds in an octahedral arrangement.","drillIndex":1},
        {"n":68,"page":11,"subject":"Chemistry","topic":"Chemical bonding","answer":3,"hint":"Look for a hydrogen donor and acceptor close together within a single molecule.","explanation":"In ortho-nitrophenol the OH and nitro groups are neighbours on the ring. The OH hydrogen can bond to an oxygen on the adjacent nitro group.","drillIndex":2},
        {"n":77,"page":12,"subject":"Chemistry","topic":"Solutions","answer":4,"hint":"Use Henry’s law in the form p = Kₕx and compare the gases at equal pressure.","explanation":"A smaller Kₕ gives a larger dissolved mole fraction x. Gas B has the smallest constant, followed by C and A, so the solubility order is B, C, A.","drillIndex":0},
        {"n":85,"page":13,"subject":"Chemistry","topic":"Electrochemistry","answer":3,"hint":"One faraday transfers one mole of electrons. Compare oxidation states for each conversion.","explanation":"One mole of water releases two moles of electrons and one mole of permanganate gains five. Depositing 1.5 mol of calcium needs three. Each Fe in FeO loses one electron on forming Fe₂O₃.","drillIndex":2},
        {"n":122,"page":18,"subject":"Biology","topic":"Inheritance","answer":4,"hint":"Treat pink as the heterozygous form under incomplete dominance.","explanation":"Crossing a pink heterozygote with a red homozygote gives equal chances of pink and red offspring. Each offspring receives a red allele from the red parent.","drillIndex":0},
        {"n":127,"page":18,"subject":"Biology","topic":"Photosynthesis","answer":1,"hint":"Think of the carbon source and the two products supplied by the light reactions.","explanation":"The Calvin cycle incorporates CO₂ into organic molecules. ATP supplies energy and NADPH supplies reducing power.","drillIndex":0},
        {"n":128,"page":18,"subject":"Biology","topic":"Ecology","answer":3,"hint":"Consider how environmental stability, time and available sunlight support diversification.","explanation":"Long periods of relative stability give species time to diversify and specialise. More solar energy is also available in the tropics. The claim about greater seasonality is incorrect.","drillIndex":0},
        {"n":131,"page":19,"subject":"Biology","topic":"Inheritance","answer":4,"hint":"Choose a parent that can pass on only a recessive allele.","explanation":"A bb parent contributes b to every offspring. White offspring therefore reveal that the black-seeded parent carries b.","drillIndex":1}
      ]
    },
    {
      "id": "neet-2025-45",
      "year": 2025,
      "code": "45",
      "language": "English",
      "examDate": "2025-05-04",
      "paperSource": "https://nta.ac.in/Download/ExamPaper/Paper_20251004204701_227d5d1f.pdf",
      "keySource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2025/06/2025061450.pdf#page=1",
      "sourceLabel": "National Testing Agency",
      "keyPage": 1,
      "previewRemote": false,
      "keyRemote": true,
      "questions": [
        {"n":2,"page":2,"subject":"Physics","topic":"Ray optics","answer":2,"hint":"For normal adjustment, multiply the objective factor L/fₒ by the eyepiece factor D/fₑ.","explanation":"The objective factor is 40/2 = 20 and the eyepiece factor is 25/4 = 6.25. Their product gives a magnification of 125.","drillIndex":2},
        {"n":34,"page":8,"subject":"Physics","topic":"Modern physics","answer":2,"hint":"For a Bohr orbit, n wavelengths fit around a circumference of 2πr. Use r = n²a₀.","explanation":"At n = 2 the orbit radius is 4 × 0.052 nm. Half its circumference gives a wavelength of about 0.65 nm, closest to 0.67 nm.","drillIndex":0},
        {"n":35,"page":8,"subject":"Physics","topic":"Electrostatics","answer":2,"hint":"The energy of a dipole at angle θ to the field is −pE cos θ. Subtract the initial energy.","explanation":"The product of dipole moment and field is 2 J. Turning from 0° to 60° changes the energy from −2 J to −1 J, an increase of 1 J.","drillIndex":2},
        {"n":36,"page":8,"subject":"Physics","topic":"Current electricity","answer":2,"hint":"The link puts C and D at the same voltage. Reduce the parallel pair on each side first.","explanation":"The left and right pairs give 0.75 Ω and 4/3 Ω, so the battery supplies 24 A. The left pair drops 18 V and the right pair 32 V. At C, 18 A arrives and 16 A leaves through 2 Ω, sending 2 A through CD.","drillIndex":2},
        {"n":56,"page":12,"subject":"Chemistry","topic":"Chemical kinetics","answer":4,"hint":"Convert percentage completion to the fraction remaining. After n half-lives it is (½)ⁿ.","explanation":"At 99.9% completion, one thousandth remains. Ten halvings leave 1/1024, close to one thousandth. Ten one-minute half-lives take about 10 minutes.","drillIndex":1},
        {"n":61,"page":12,"subject":"Chemistry","topic":"Electrochemistry","answer":3,"hint":"Add the two limiting ionic conductivities, then divide the measured molar conductivity by that sum.","explanation":"The limiting conductivity is 349.6 + 50.4 = 400 S cm²/mol. The degree of dissociation is 90/400 = 0.225.","drillIndex":0},
        {"n":62,"page":13,"subject":"Chemistry","topic":"Chemical bonding","answer":2,"hint":"Ask what zero net bonding means, then consider how bond length changes as a bond strengthens.","explanation":"Zero bond order gives no net bond in this model. Increasing bond order generally shortens a bond between the same atoms. Both statements in the paper are false.","drillIndex":0},
        {"n":64,"page":13,"subject":"Chemistry","topic":"Chemical bonding","answer":1,"hint":"Start with XeF₂. Its three lone pairs leave the two bonded fluorines opposite one another.","explanation":"XeF₂ is linear and XeO₃ is pyramidal. XeOF₄ has a square pyramidal shape. XeF₆ has six bonds and one lone pair, giving a distorted octahedral arrangement.","drillIndex":1},
        {"n":97,"page":18,"subject":"Biology","topic":"Ecology","answer":1,"hint":"Work out what the epiphyte gains and what happens to the host tree.","explanation":"The branch supports the epiphyte while the mango tree experiences no appreciable benefit or harm. This interaction is commensalism.","drillIndex":1},
        {"n":99,"page":19,"subject":"Biology","topic":"Ecology","answer":3,"hint":"The prefix ex situ means outside the original place.","explanation":"Zoos and botanical gardens maintain organisms outside their natural habitats. National parks and wildlife sanctuaries protect species where they live.","drillIndex":2},
        {"n":110,"page":20,"subject":"Biology","topic":"Human reproduction","answer":1,"hint":"Locate the nucleus first. Then identify which region provides the energy for movement.","explanation":"The head contains the nucleus. Mitochondria in the middle piece supply energy, the acrosome contains enzymes, and the tail propels the sperm.","drillIndex":1},
        {"n":130,"page":23,"subject":"Biology","topic":"Inheritance","answer":2,"hint":"Break down the word polygenic. How many genes contribute to the trait?","explanation":"Several genes influence a polygenic trait. Their combined effects can produce a range of phenotypes, so the trait does not follow a simple single-gene Mendelian ratio.","drillIndex":2}
      ],
      "mock": {
        "minutes": 180,
        "answers": [2,2,2,4,2,2,4,4,1,1,4,1,3,3,2,2,4,2,3,1,4,2,2,3,3,3,1,4,2,3,1,2,3,2,2,2,3,1,3,[1,2],2,3,3,4,2,4,2,2,1,1,3,3,2,4,1,4,2,4,4,4,3,2,[1,2],1,1,2,3,2,2,3,3,1,3,1,4,1,1,2,3,3,2,2,2,1,1,3,1,4,1,4,2,2,1,4,1,1,1,1,3,3,4,2,3,4,4,3,4,4,2,1,1,1,2,4,3,1,3,1,3,4,4,2,4,4,2,4,3,1,2,2,4,2,2,3,2,1,3,1,4,1,1,1,3,1,3,1,2,4,3,4,1,1,1,3,3,4,2,1,2,2,2,2,1,2,2,2,2,2,4,3,4,1,1,3,3,2,2,1,4,2],
        "pages": [2,2,2,2,2,3,3,3,3,3,4,4,4,4,4,4,5,5,5,5,5,5,6,6,6,6,7,7,7,7,7,7,7,8,8,8,8,8,9,9,9,9,10,10,10,10,10,10,11,11,11,11,11,12,12,12,12,12,12,12,12,13,13,13,13,13,14,14,14,14,14,15,15,15,15,15,15,16,16,16,16,16,16,17,17,17,17,17,17,17,18,18,18,18,18,18,18,18,19,19,19,19,19,19,20,20,20,20,20,20,20,20,21,21,21,21,21,21,21,22,22,22,22,22,22,23,23,23,23,23,23,24,24,24,24,24,24,25,25,25,25,25,25,26,26,26,26,26,26,26,26,26,27,27,27,27,27,27,27,28,28,28,28,28,28,28,28,29,29,29,29,29,29,29,29,30,30,30,30,30],
        "subjects": ["Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology"]
      }
    },
    {
      "id": "neet-2026-50",
      "year": 2026,
      "code": "50",
      "language": "English",
      "examDate": "2026-06-21",
      "paperSource": "https://nta.ac.in/Download/ExamPaper/Paper_20260623154909.pdf",
      "keySource": "https://cdnbbsr.s3waas.gov.in/s37bc1ec1d9c3426357e69acd5bf320061/uploads/2026/07/20260716131467523.pdf#page=1",
      "sourceLabel": "National Testing Agency",
      "keyPage": 1,
      "previewRemote": false,
      "keyRemote": true,
      "questions": [
        {"n":8,"page":5,"subject":"Physics","topic":"Modern physics","answer":1,"hint":"Separate what light intensity changes from what light frequency changes.","explanation":"At fixed frequency, reducing the incident power produces fewer photoelectrons each second, lowering the current. Each photon still has the same energy, so the stopping potential stays constant.","drillIndex":1},
        {"n":9,"page":5,"subject":"Physics","topic":"Electrostatics","answer":4,"hint":"Determine the voltage across each capacitor before applying ½CV².","explanation":"Each series capacitor has V/2 across it and stores CV²/8. The single parallel capacitor stores CV²/2. The total is 3CV²/4, so P stores one sixth.","drillIndex":0},
        {"n":22,"page":8,"subject":"Physics","topic":"Ray optics","answer":2,"hint":"Near normal incidence, multiply the real depth by the observer medium’s refractive index divided by the object medium’s index.","explanation":"The object is 2.5 cm from either boundary. Its apparent depths are 2.5 × 1/1.25 = 2 cm and 2.5 × 1.5/1.25 = 3 cm. The difference is 1 cm.","drillIndex":0},
        {"n":36,"page":12,"subject":"Physics","topic":"Current electricity","answer":1,"hint":"Add the two resistances in series. For the parallel circuit, add their reciprocals.","explanation":"The equal and opposite resistance changes cancel in series, giving constant current. In parallel the total conductance rises, so the current increases at the same battery voltage.","drillIndex":0},
        {"n":54,"page":15,"subject":"Chemistry","topic":"Solutions","answer":3,"hint":"Think about the relative strengths of like and unlike molecular attractions.","explanation":"In an ideal solution, unlike neighbours attract one another about as strongly as like neighbours. Mixing gives zero enthalpy and volume changes even though molecular interactions are present.","drillIndex":1},
        {"n":56,"page":15,"subject":"Chemistry","topic":"Electrochemistry","answer":2,"hint":"Multiply each potential by the number of electrons in its half-reaction before combining the steps.","explanation":"The three-electron reduction to iron comprises one electron to form Fe²⁺ followed by two to form Fe. Thus 3(−0.04) = E° + 2(−0.44), which gives +0.76 V.","drillIndex":1},
        {"n":62,"page":16,"subject":"Chemistry","topic":"Electrochemistry","answer":1,"hint":"Use the line’s slope to work back to its intercept at zero concentration.","explanation":"At √c = 0.1, the conductivity is 9 below the intercept because the slope is −90. The intercept is 154. Subtracting 74 for the cation leaves 80 S cm²/mol for the anion.","drillIndex":2},
        {"n":64,"page":16,"subject":"Chemistry","topic":"Chemical kinetics","answer":3,"hint":"Read the vertical intercept, then use ln k = ln A − Eₐ/(RT).","explanation":"The intercept gives ln A = 6. Setting ln k = 2 gives 4 = 6640/(8.3T), hence T = 200 K.","drillIndex":2},
        {"n":102,"page":22,"subject":"Biology","topic":"Photosynthesis","answer":2,"hint":"P700 names the special reaction-centre pigment in photosystem I by its absorption peak.","explanation":"The reaction centre of photosystem I contains a special pair of chlorophyll a molecules that absorb near 700 nm.","drillIndex":1},
        {"n":140,"page":26,"subject":"Biology","topic":"Human reproduction","answer":1,"hint":"Identify the long, whip-like structure of a sperm cell.","explanation":"The tail is a flagellum. Its bending movements propel the sperm through fluid.","drillIndex":2},
        {"n":146,"page":27,"subject":"Biology","topic":"Ecology","answer":3,"hint":"Start with plants or other producers and move one feeding step up.","explanation":"Herbivores feed directly on producers. That places them at the primary consumer level of the food chain.","drillIndex":0},
        {"n":147,"page":27,"subject":"Biology","topic":"Inheritance","answer":1,"hint":"At Hardy–Weinberg equilibrium, square the frequency of allele A to obtain the frequency of AA.","explanation":"Each copy of A has frequency 0.1. The probability of two copies is 0.1 × 0.1 = 0.01, or 1%.","drillIndex":0},
        {"n":175,"page":30,"subject":"Biology","topic":"Inheritance","answer":1,"hint":"Consider a cross between homozygous tall and dwarf pea plants.","explanation":"All first-generation offspring receive one tall allele and one dwarf allele. The tall allele is dominant, so each heterozygous offspring is tall.","drillIndex":1}
      ],
      "mock": {
        "minutes": 180,
        "answers": [4,4,4,3,1,3,1,1,4,4,1,1,3,2,2,2,3,1,3,3,4,2,3,3,4,"all",2,2,2,1,3,2,2,3,3,1,1,[2,3],3,4,1,3,3,3,1,3,3,1,1,3,3,4,3,3,3,2,1,1,4,2,1,1,1,3,4,1,4,4,1,1,1,4,1,1,2,4,1,1,2,2,2,1,1,1,1,4,3,3,4,4,3,1,1,4,4,1,2,2,2,2,1,2,1,3,1,2,3,1,4,1,1,4,1,2,2,4,4,4,1,4,4,2,2,2,3,4,2,3,1,3,3,3,3,1,3,1,1,2,2,1,2,3,4,2,3,3,1,2,2,1,1,1,1,2,4,3,4,4,3,4,3,3,1,2,2,4,2,1,4,1,3,1,3,4,1,1,3,2,4,1],
        "pages": [4,4,4,4,5,5,5,5,5,6,6,6,6,7,7,7,7,7,8,8,8,8,9,9,9,9,10,10,10,10,10,11,11,11,11,12,12,12,12,12,13,13,13,13,14,14,14,14,14,14,14,15,15,15,15,15,15,15,15,15,16,16,16,16,16,16,17,17,17,17,17,18,18,18,18,18,19,19,19,19,19,20,20,20,20,20,20,21,21,21,21,21,21,21,21,21,21,22,22,22,22,22,22,22,22,22,22,23,23,23,23,23,23,23,23,23,24,24,24,24,24,24,24,24,24,24,25,25,25,25,25,25,25,25,25,25,26,26,26,26,26,26,26,26,26,27,27,27,27,27,27,27,27,27,27,27,28,28,28,28,28,28,28,29,29,29,29,29,29,29,29,29,30,30,30,30,30,30,30,30],
        "subjects": ["Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Physics","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Chemistry","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology","Biology"]
      }
    },
  ];
  for (const edition of editions) {
    for (const question of edition.questions) {
      question.drill = drills[question.topic]?.[question.drillIndex];
    }
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = editions;
  if (typeof window !== 'undefined') window.GaltiNeetData = editions;
})();
