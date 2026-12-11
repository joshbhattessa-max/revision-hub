/* Content for the admin-only games (/games). Original lists written for this site. */
window.GM_DATA = {
  // Fivefold answers: five-letter revision words
  five: ('atoms ionic bonds acids bases salts metal oxide alloy anion moles titre fuels ester amide amine radon xenon argon ozone steam gases solid ' +
    'cells genes codon virus fungi plant stoma xylem liver lungs heart brain nerve spore genus trait clone sepal petal style ovary ovule larva villi aorta veins niche lipid ' +
    'force power watts joule volts waves light sound pitch laser radar field speed prism motor diode relay fuses solar tidal comet stars orbit lever torus ' +
    'angle slope prime ratio roots cubed proof graph chord digit range scale sigma value index solve limit terms order ' +
    'river delta coral cliff beach canal magma crust basin globe ocean north south taiga flood dunes stack urban rural plain ridge levee tides slums ' +
    'bytes logic loops array queue float input debug pixel route cache token nodes trees adder stack').split(' '),
  // Linkup: terms to chain (each starts with the last letter of the one before)
  terms: ('atom ion electron proton neutron isotope molecule compound element mixture alloy acid alkali salt oxide enzyme cell nucleus membrane cytoplasm chromosome gene allele ' +
    'protein starch glucose lipid hormone insulin neuron synapse reflex organ tissue species habitat ecosystem predator producer consumer decomposer evolution mutation ' +
    'photosynthesis respiration osmosis diffusion mitosis meiosis zygote embryo xylem phloem stomata yeast antibody vaccine pathogen virus bacteria fungus ' +
    'force energy power work pressure density velocity acceleration momentum friction gravity mass weight voltage current resistance circuit capacitor transistor diode ' +
    'magnet generator transformer wave frequency amplitude wavelength spectrum reflection refraction lens prism echo ultrasound radiation fission fusion nucleus orbit planet comet galaxy ' +
    'angle triangle circle radius diameter chord tangent sector polygon vertex gradient intercept parabola quadratic equation inequality fraction decimal ratio percentage ' +
    'integer prime factor multiple index surd probability median mean mode range sequence vector matrix function derivative integral locus proof theorem hypotenuse ' +
    'river delta estuary meander tributary watershed glacier moraine valley plateau mountain volcano crater magma lava earthquake epicentre tsunami plate fault ' +
    'erosion deposition weathering cliff beach spit stack arch headland coast tide flood drought desert savanna tundra taiga rainforest monsoon climate weather ' +
    'urban rural migration population census settlement suburb slum agriculture quarry tourism trade export import ' +
    'algorithm array binary byte cache compiler database debug encryption function hardware input kernel loop memory network output pixel processor queue router server software stack variable ' +
    'quartz quadrant xenon zinc zero yield krypton jupiter helium hydrogen oxygen nitrogen carbon sodium potassium calcium magnesium copper iron sulfur chlorine ' +
    'ethanol methane ethene polymer catalyst electrolysis distillation filtration titration reactivity oxidation reduction neutralisation').split(' ')
    .filter(function (w, i, a) { return a.indexOf(w) === i; }),
  // Whereabouts: [name, latitude, longitude]
  countries: [
    ['Afghanistan', 33.9, 67.7], ['Algeria', 28.0, 1.7], ['Angola', -11.2, 17.9], ['Argentina', -38.4, -63.6], ['Australia', -25.3, 133.8], ['Austria', 47.5, 14.6],
    ['Bangladesh', 23.7, 90.4], ['Belarus', 53.7, 27.9], ['Belgium', 50.5, 4.5], ['Bolivia', -16.3, -63.6], ['Botswana', -22.3, 24.7], ['Brazil', -14.2, -51.9],
    ['Bulgaria', 42.7, 25.5], ['Cambodia', 12.6, 105.0], ['Cameroon', 7.4, 12.4], ['Canada', 56.1, -106.3], ['Chad', 15.5, 18.7], ['Chile', -35.7, -71.5],
    ['China', 35.9, 104.2], ['Colombia', 4.6, -74.3], ['Costa Rica', 9.7, -83.8], ['Croatia', 45.1, 15.2], ['Cuba', 21.5, -77.8], ['Czechia', 49.8, 15.5],
    ['DR Congo', -4.0, 21.8], ['Denmark', 56.3, 9.5], ['Ecuador', -1.8, -78.2], ['Egypt', 26.8, 30.8], ['Ethiopia', 9.1, 40.5], ['Finland', 61.9, 25.7],
    ['France', 46.2, 2.2], ['Germany', 51.2, 10.5], ['Ghana', 7.9, -1.0], ['Greece', 39.1, 21.8], ['Hungary', 47.2, 19.5], ['Iceland', 64.9, -19.0],
    ['India', 20.6, 79.0], ['Indonesia', -0.8, 113.9], ['Iran', 32.4, 53.7], ['Iraq', 33.2, 43.7], ['Ireland', 53.4, -8.2], ['Israel', 31.0, 34.9],
    ['Italy', 41.9, 12.6], ['Jamaica', 18.1, -77.3], ['Japan', 36.2, 138.3], ['Jordan', 30.6, 36.2], ['Kazakhstan', 48.0, 66.9], ['Kenya', 0.0, 37.9],
    ['Laos', 19.9, 102.5], ['Libya', 26.3, 17.2], ['Madagascar', -18.8, 46.9], ['Malaysia', 4.2, 101.9], ['Mali', 17.6, -4.0], ['Mexico', 23.6, -102.6],
    ['Mongolia', 46.9, 103.8], ['Morocco', 31.8, -7.1], ['Mozambique', -18.7, 35.5], ['Myanmar', 21.9, 96.0], ['Namibia', -23.0, 18.5], ['Nepal', 28.4, 84.1],
    ['Netherlands', 52.1, 5.3], ['New Zealand', -40.9, 174.9], ['Nigeria', 9.1, 8.7], ['Norway', 60.5, 8.5], ['Oman', 21.5, 55.9], ['Pakistan', 30.4, 69.3],
    ['Panama', 8.5, -80.8], ['Papua New Guinea', -6.3, 144.0], ['Paraguay', -23.4, -58.4], ['Peru', -9.2, -75.0], ['Philippines', 12.9, 121.8], ['Poland', 51.9, 19.1],
    ['Portugal', 39.4, -8.2], ['Romania', 45.9, 25.0], ['Russia', 61.5, 105.3], ['Saudi Arabia', 23.9, 45.1], ['Senegal', 14.5, -14.5], ['Serbia', 44.0, 21.0],
    ['Somalia', 5.2, 46.2], ['South Africa', -30.6, 22.9], ['South Korea', 35.9, 127.8], ['Spain', 40.5, -3.7], ['Sri Lanka', 7.9, 80.8], ['Sudan', 12.9, 30.2],
    ['Sweden', 60.1, 18.6], ['Switzerland', 46.8, 8.2], ['Syria', 34.8, 39.0], ['Tanzania', -6.4, 34.9], ['Thailand', 15.9, 101.0], ['Tunisia', 33.9, 9.5],
    ['Turkey', 39.0, 35.2], ['Uganda', 1.4, 32.3], ['Ukraine', 48.4, 31.2], ['United Kingdom', 55.4, -3.4], ['United States', 37.1, -95.7], ['Uruguay', -32.5, -55.8],
    ['Uzbekistan', 41.4, 64.6], ['Venezuela', 6.4, -66.6], ['Vietnam', 14.1, 108.3], ['Yemen', 15.6, 48.5], ['Zambia', -13.1, 27.8], ['Zimbabwe', -19.0, 29.2]
  ],
  // Quizzer: [question, right answer, wrong, wrong, wrong]
  quiz: [
    ['What is the chemical symbol for sodium?', 'Na', 'So', 'S', 'Sd'],
    ['Which gas makes up most of the Earth\'s atmosphere?', 'Nitrogen', 'Oxygen', 'Carbon dioxide', 'Argon'],
    ['What is the pH of a neutral solution at 25 °C?', '7', '0', '10', '14'],
    ['Which particles have a negative charge?', 'Electrons', 'Protons', 'Neutrons', 'Nuclei'],
    ['What is the name of the bond formed by sharing electron pairs?', 'Covalent', 'Ionic', 'Metallic', 'Hydrogen'],
    ['Which group of the periodic table contains the noble gases?', 'Group 0 (8)', 'Group 1', 'Group 7', 'Group 2'],
    ['What is produced when a metal reacts with an acid?', 'A salt and hydrogen', 'A salt and water', 'Carbon dioxide', 'An alkali'],
    ['Which process separates a liquid from a mixture using differences in boiling point?', 'Distillation', 'Filtration', 'Chromatography', 'Crystallisation'],
    ['What is the formula of methane?', 'CH4', 'C2H6', 'CO2', 'CH3OH'],
    ['Which organelle is the site of respiration in a cell?', 'Mitochondria', 'Ribosome', 'Nucleus', 'Chloroplast'],
    ['What is the word equation for photosynthesis?', 'Carbon dioxide + water → glucose + oxygen', 'Glucose + oxygen → carbon dioxide + water', 'Water + oxygen → glucose', 'Glucose → ethanol + carbon dioxide'],
    ['Which blood vessels carry blood away from the heart?', 'Arteries', 'Veins', 'Capillaries', 'Venules'],
    ['What type of cell division produces gametes?', 'Meiosis', 'Mitosis', 'Binary fission', 'Budding'],
    ['Which hormone lowers blood glucose?', 'Insulin', 'Glucagon', 'Adrenaline', 'Thyroxine'],
    ['What are the building blocks of proteins?', 'Amino acids', 'Fatty acids', 'Sugars', 'Nucleotides'],
    ['Movement of water across a partially permeable membrane is called…', 'Osmosis', 'Diffusion', 'Active transport', 'Transpiration'],
    ['Which molecule carries the genetic code?', 'DNA', 'ATP', 'Haemoglobin', 'Amylase'],
    ['What is the SI unit of force?', 'Newton', 'Joule', 'Watt', 'Pascal'],
    ['What is the equation linking speed, distance and time?', 'speed = distance ÷ time', 'speed = distance × time', 'speed = time ÷ distance', 'speed = distance + time'],
    ['Which type of wave needs a medium to travel through?', 'Sound', 'Light', 'Radio', 'X-rays'],
    ['What is the unit of electrical resistance?', 'Ohm', 'Volt', 'Ampere', 'Coulomb'],
    ['In a series circuit, the current is…', 'The same everywhere', 'Shared between branches', 'Zero', 'Highest at the cell'],
    ['Which has the greatest frequency?', 'Gamma rays', 'Microwaves', 'Visible light', 'Radio waves'],
    ['What is the approximate acceleration due to gravity on Earth?', '9.8 m/s²', '1.6 m/s²', '98 m/s²', '3.0 m/s²'],
    ['What is the name for the energy an object has because of its movement?', 'Kinetic energy', 'Gravitational potential energy', 'Elastic energy', 'Thermal energy'],
    ['What is the value of 7 × 8?', '56', '54', '48', '63'],
    ['How many degrees do the angles of a triangle add up to?', '180°', '90°', '360°', '270°'],
    ['What is the square root of 144?', '12', '14', '11', '16'],
    ['What is the formula for the area of a circle?', 'πr²', '2πr', 'πd²', 'πr'],
    ['What is the name of the longest side of a right-angled triangle?', 'Hypotenuse', 'Adjacent', 'Opposite', 'Tangent'],
    ['Which of these is a prime number?', '29', '27', '33', '39'],
    ['What is the median of 3, 9, 4, 7, 5?', '5', '4', '6', '7'],
    ['What is the gradient of the line y = 3x + 2?', '3', '2', '5', '1/3'],
    ['What is 20% of 150?', '30', '20', '25', '35'],
    ['Which is the longest river in the world by most measures?', 'The Nile', 'The Thames', 'The Danube', 'The Severn'],
    ['What is the name of the boundary where two tectonic plates move apart?', 'Constructive', 'Destructive', 'Conservative', 'Collision'],
    ['Which type of rainfall is caused by hot air rising?', 'Convectional', 'Relief', 'Frontal', 'Orographic only'],
    ['What is a meander?', 'A bend in a river', 'A river mouth', 'A waterfall', 'A flood plain'],
    ['Which biome has the greatest biodiversity?', 'Tropical rainforest', 'Tundra', 'Hot desert', 'Temperate grassland'],
    ['What do we call the line of 0° longitude?', 'The Prime Meridian', 'The Equator', 'The Tropic of Cancer', 'The Date Line'],
    ['Which is the largest continent by area?', 'Asia', 'Africa', 'North America', 'Europe'],
    ['What is the capital of Australia?', 'Canberra', 'Sydney', 'Melbourne', 'Perth'],
    ['What do we call the process of rocks being broken down in place?', 'Weathering', 'Erosion', 'Deposition', 'Transportation'],
    ['What does CPU stand for?', 'Central Processing Unit', 'Central Program Utility', 'Computer Personal Unit', 'Control Processing Utility'],
    ['How many bits are in a byte?', '8', '4', '16', '10'],
    ['Which of these is a high-level programming language?', 'Python', 'Machine code', 'Assembly', 'Binary'],
    ['Which data structure works first-in, first-out?', 'Queue', 'Stack', 'Tree', 'Array'],
    ['What is the binary number 1010 in denary?', '10', '12', '8', '5'],
    ['What does a loop do in a program?', 'Repeats instructions', 'Stores a value', 'Stops the program', 'Names a variable'],
    ['What does the "S" in HTTPS stand for?', 'Secure', 'Simple', 'Server', 'Standard'],
    ['What is the capital of Spain?', 'Madrid', 'Barcelona', 'Seville', 'Valencia'],
    ['In what year did the Second World War end?', '1945', '1918', '1939', '1950'],
    ['Who wrote "Romeo and Juliet"?', 'William Shakespeare', 'Charles Dickens', 'Jane Austen', 'Christopher Marlowe'],
    ['What is "thank you" in French?', 'Merci', 'Gracias', 'Danke', 'Grazie']
  ]
};
