// code | title | credits | R(equired) or E(lective) | outcome text @ skills @ POs [@ lab] ; ...
export const CURRICULA: Record<string, string> = {
  cse: `
CSE101|Structured Programming|3|R|Write and debug small programs in Python@python,problem-solving@PO1,PO5;Explain types, memory and control flow@critical-thinking@PO1
CSE201|Object Oriented Programming|3|R|Build a desktop application in Java@java@PO3,PO5;Apply classes and inheritance to a given problem@@PO2
CSE203|Data Structures and Algorithms|3|R|Compare the cost of common algorithms@problem-solving@PO2;Choose a data structure and defend the choice@critical-thinking@PO2
CSE205|Database Management Systems|3|R|Design a normalised schema@data-modelling@PO3;Write joins and aggregates in one lab session@sql@PO5@lab;Explain transactions and recovery@@PO1
CSE207|Operating Systems|3|R|Use the Linux shell in one lab session@linux@PO5@lab;Explain scheduling and memory management@@PO1;Compare virtual machines with bare metal@@PO2
CSE301|Web Programming|3|R|Build responsive pages with HTML and CSS@html-css@PO3;Add behaviour with JavaScript@javascript@PO5;Write server pages in PHP@php-laravel@PO5
CSE303|Software Engineering|3|R|Compare process models and run a Scrum sprint@agile@PO11;Write a design document@technical-writing@PO10;Draw UML diagrams by hand@@PO3
CSE305|Computer Networks|3|R|Measure and explain network behaviour@@PO4;Harden a small network in one lab session@cybersecurity@PO5@lab;Describe the OSI layers from memory@@PO1
CSE307|Microprocessors|3|R|Program a microcontroller board@embedded@PO5;Write assembly routines@@PO1
HUM201|Engineering Ethics and Society|2|R|Judge cases with a code of ethics@work-ethics@PO8;Explain how computing affects society@@PO6;Estimate the energy cost of computing@@PO7
ENG101|English Composition|3|R|Hold a short spoken English task in one lab session@english-communication@PO10@lab;Write a structured essay@@PO10
CSE401|Final Year Project|6|R|Work in a team of three@teamwork@PO9;Present and report the result@presentation,report-writing@PO10;Plan time and budget@project-management@PO11;Learn a new tool without help@self-learning@PO12
CSE411|Modern Web Frameworks|3|E|Build a single page app in React@react@PO5;Build an API in Node.js@nodejs,rest-api@PO3
CSE413|Software Quality Assurance|3|E|Write unit and browser tests@software-testing@PO4
CSE415|Machine Learning|3|E|Train and evaluate a simple model@machine-learning,pandas@PO4
CSE417|Mobile App Development|3|E|Publish a small Android app@mobile-android@PO3`,
  bba: `
ACT101|Principles of Accounting|3|R|Prepare a ledger and trial balance@accounting@PO1;Explain accounting concepts@@PO1
ACT203|Taxation in Bangladesh|3|R|Prepare an individual tax return@taxation@PO5;Discuss ethics in tax practice@work-ethics@PO8
FIN201|Business Finance|3|R|Analyse a company with ratios@financial-analysis@PO2;Prepare an annual budget@budgeting@PO11
FIN305|Bank and Insurance Management|3|R|Describe branch banking work@banking-ops@PO1;Describe insurance products@insurance@PO6
MGT101|Principles of Management|3|R|Explain planning and control@planning@PO11;Lead a small group task@leadership@PO9
MGT305|Human Resource Management|3|R|Plan a recruitment process@hr-management@PO3
MKT201|Principles of Marketing|3|R|Run a small market study@market-research@PO4;Write a brand plan@brand-management@PO3
CSC100|Computer Applications|3|R|Use word processing and slides@ms-office@PO5;Build a sheet with formulas in one lab session@excel-modelling@PO5@lab
BUS203|Business Communication|3|R|Present to a class audience@presentation@PO10;Write a business report@report-writing@PO10;Take part in one spoken English lab@english-communication@PO10@lab
BUS301|Business Statistics|3|R|Test a claim with data@statistics@PO4
ENT405|Entrepreneurship|3|R|Write a business plan@entrepreneurship@PO3;Assess the environmental effect of a business@@PO7
BUS499|Internship|6|R|Work in an office team@teamwork@PO9;Reflect on own learning needs@self-learning@PO12
MKT307|Digital Marketing|3|E|Run a social media page@social-media@PO5;Improve search ranking@seo@PO5
SCM401|Supply Chain Basics|3|E|Map a supply chain@supply-chain@PO2;Set reorder levels@inventory@PO2`,
  eet: `
EET101|Basic Electricity|4|R|Wire a two-room model house@wiring@PO3;Follow a lockout procedure@electrical-safety@PO6
EET203|Electrical Machines|4|R|Test and connect three-phase motors@motor-control@PO4;Test a distribution transformer@transformer@PO4
EET205|Generation and Distribution|4|R|Explain a distribution network@power-systems@PO1;Read a substation diagram@substation@PO2
EET207|Switchgear and Protection|3|R|Select and test a breaker@switchgear@PO3
EET301|Industrial Electronics|4|R|Build a rectifier circuit@@PO1;Explain thyristor control@@PO1;Repair a bench power supply@problem-solving@PO2
EET303|Electrical Drafting|2|R|Draw a panel layout in one lab session@autocad-electrical@PO5@lab;Draw a wiring plan by hand@@PO5
EET305|Measurement and Instruments|3|R|Calibrate a sensor@instrumentation@PO4
EET307|Maintenance Practice|3|R|Prepare a maintenance schedule@preventive-maintenance@PO11;Run and service a generator@generator@PO5
HUM101|Workplace English and Ethics|2|R|Hold a short workplace talk in one lab session@english-communication@PO10@lab;Judge cases with a code of ethics@work-ethics@PO8;Describe waste and energy use on site@@PO7
EET399|Industrial Attachment|6|R|Work in a shift team@teamwork@PO9;Keep a log and write a report@report-writing@PO10;Learn a new machine on site@self-learning@PO12
EET411|Industrial Automation|3|E|Program a small PLC@plc@PO5;Build a SCADA screen@scada@PO5
EET413|Renewable Energy|3|E|Size a rooftop solar system@solar-pv@PO7;Carry out a simple energy audit@energy-audit@PO7`,
}

// Share of in-window ads that ask for each skill.
export const DEMAND: Record<string, Record<string, number>> = {
  cse: { sql: .62, git: .58, 'english-communication': .53, cloud: .53, react: .49, javascript: .47, docker: .47, 'software-testing': .46, 'rest-api': .4, python: .38, teamwork: .35, nodejs: .33, 'problem-solving': .32, linux: .29, 'ci-cd': .26, agile: .25, java: .24, typescript: .23, 'html-css': .22, nosql: .2, 'php-laravel': .18, 'mobile-android': .15, cybersecurity: .14, 'system-design': .14, 'data-modelling': .1, 'machine-learning': .1, 'power-bi': .1, dotnet: .1, 'technical-writing': .09, presentation: .09, 'report-writing': .06, 'self-learning': .06, 'data-viz': .04, nlp: .04 },
  bba: { 'excel-modelling': .77, 'english-communication': .69, 'ms-office': .56, accounting: .44, presentation: .4, sales: .4, 'customer-service': .38, teamwork: .33, 'report-writing': .31, 'financial-analysis': .29, negotiation: .25, tally: .25, taxation: .23, 'market-research': .21, crm: .19, 'social-media': .19, 'banking-ops': .19, 'supply-chain': .17, inventory: .15, 'hr-management': .15, merchandising: .15, 'import-export': .15, 'power-bi': .13, erp: .13, budgeting: .12, 'time-management': .12, auditing: .12, 'project-management': .1, mfs: .1, 'email-writing': .1, 'trade-finance': .06, 'aml-kyc': .06, logistics: .06 },
  eet: { plc: .89, 'electrical-safety': .58, 'autocad-electrical': .55, 'preventive-maintenance': .5, 'motor-control': .47, switchgear: .42, scada: .38, 'solar-pv': .36, transformer: .33, generator: .31, vfd: .29, wiring: .28, 'english-communication': .28, teamwork: .25, substation: .25, instrumentation: .22, 'report-writing': .2, 'problem-solving': .2, 'ms-office': .19, 'power-systems': .17, 'workplace-5s': .17, 'energy-audit': .14, hvac: .14, 'industrial-iot': .11, 'record-keeping': .11, embedded: .08, 'time-management': .08, 'technical-writing': .08, 'pcb-design': .06, 'self-learning': .06 },
}
// Local colour: how much likelier a skill is in a city than elsewhere.
export const CITY_TILT: Record<string, Record<string, number>> = {
  Dhaka: { react: 1.4, docker: 1.4, 'banking-ops': 1.8, merchandising: 1.8, mfs: 2, vfd: 1.4 },
  Chattogram: { 'import-export': 4, logistics: 4, 'supply-chain': 2, inventory: 1.8, transformer: 1.5, substation: 1.6, java: 1.5, dotnet: 2 },
  Rajshahi: { 'solar-pv': 3, 'energy-audit': 2, 'php-laravel': 2.5, 'mobile-android': 1.6, sales: 1.5, generator: 1.5 },
}
export const RISING = ['cloud', 'docker', 'typescript', 'power-bi', 'plc', 'solar-pv', 'excel-modelling', 'ci-cd', 'nlp', 'industrial-iot']
export const FALLING = ['php-laravel', 'html-css', 'java', 'tally', 'wiring']

// name | sector | city | area | size | verified | families
export const EMPLOYERS = `
Meghdoot Softworks|Software|Dhaka|Gulshan|200-500|1|cse
Padmaloy Digital|Software|Dhaka|Banani|50-200|1|cse
Tilottoma Tech|Software|Dhaka|Uttara|50-200|1|cse
Nokshi Code Studio|Software|Dhaka|Mirpur|10-50|1|cse
Shapla Cloudware|Software|Dhaka|Tejgaon|50-200|0|cse
Bokul Data Labs|Software|Dhaka|Gulshan|10-50|1|cse
Doyel Telecom Services|Telecom|Dhaka|Gulshan|500+|1|cse,bba
Aloron Mobile Network|Telecom|Dhaka|Banani|500+|1|cse,bba
Shurjomukhi Bank|Banking|Dhaka|Motijheel|500+|1|bba,cse
Krishnochura Finance|Banking|Dhaka|Motijheel|200-500|1|bba
Notun Diganta Bank|Banking|Dhaka|Motijheel|500+|1|bba,cse
Jamdani Apparels|Garments|Dhaka|Ashulia/Savar|500+|1|bba,eet
Projapoti Knitwear|Garments|Dhaka|Ashulia/Savar|500+|1|bba,eet
Sonar Tari Textiles|Garments|Dhaka|Ashulia/Savar|500+|0|bba,eet
Bijoy Power Engineering|Electrical|Dhaka|Tejgaon|200-500|1|eet
Dhrubotara Automation|Electrical|Dhaka|Tejgaon|50-200|1|eet
Kashful Retail|Retail|Dhaka|Uttara|200-500|1|bba
Mohua Consumer Goods|Consumer goods|Dhaka|Tejgaon|500+|1|bba,eet
Akashneel Lifts and Generators|Electrical|Dhaka|Mirpur|50-200|0|eet
Rongdhonu Interactive|Software|Dhaka|Banani|50-200|1|cse
Karnafuli Freight Lines|Shipping|Chattogram|Agrabad|200-500|1|bba
Bandar Logistics|Logistics|Chattogram|Agrabad|200-500|1|bba
Shagorika Shipping Agency|Shipping|Chattogram|Agrabad|50-200|1|bba,cse
Patenga Steel Works|Steel|Chattogram|Sitakunda|500+|1|eet,bba
Foy's Lake Software|Software|Chattogram|GEC Circle|50-200|1|cse
Pahartali Systems|Software|Chattogram|Agrabad|10-50|1|cse
Halda EPZ Garments|Garments|Chattogram|Chattogram EPZ|500+|1|bba,eet
Sangu Electronics|Electronics|Chattogram|Chattogram EPZ|500+|1|eet,cse
Kaptai Energy Services|Electrical|Chattogram|Nasirabad|200-500|0|eet
Batighar Commerce|Trading|Chattogram|Khatunganj|50-200|1|bba,cse
Barendra Agro Processing|Agro-processing|Rajshahi|BSCIC|200-500|1|bba,eet
Silk Route Rajshahi|Silk|Rajshahi|Sapura|50-200|1|bba
Padma Outsourcing Hub|IT outsourcing|Rajshahi|Hi-Tech Park|50-200|1|cse
Aamrajjo Digital|IT outsourcing|Rajshahi|Shaheb Bazar|10-50|1|cse
Shonajhuri Solar|Solar power|Rajshahi|Godagari Road|50-200|1|eet
Gyanalok Learning|Education|Rajshahi|Kazla|50-200|0|cse,bba`
