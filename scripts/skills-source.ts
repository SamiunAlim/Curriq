// id | English | Bangla | synonyms (English and Bangla, separated by ;) | BNQF level
// 160 skills in 8 groups. Groupings are inspired by ESCO and O*NET; the list itself is written for this demo.
export const SKILL_SOURCE: Record<string, string> = {
  software: `
python|Python programming|পাইথন প্রোগ্রামিং|Python;Python3;Django;পাইথন|6
java|Java programming|জাভা প্রোগ্রামিং|Java;Spring Boot;Core Java;জাভা|6
javascript|JavaScript|জাভাস্ক্রিপ্ট|Javascript;JS;ES6;Vanilla JS;জাভাস্ক্রিপ্ট|6
typescript|TypeScript|টাইপস্ক্রিপ্ট|Typescript;TS;টাইপস্ক্রিপ্ট|6
react|React|রিয়্যাক্ট|React;ReactJS;React.js;React JS;রিয়্যাক্ট|6
nodejs|Node.js backend|নোড জেএস|Node.js;NodeJS;Node JS;Express.js;ExpressJS;নোড জেএস|6
php-laravel|PHP and Laravel|পিএইচপি ও লারাভেল|PHP;Laravel;পিএইচপি;লারাভেল|6
html-css|HTML and CSS|এইচটিএমএল ও সিএসএস|HTML;CSS;HTML5;CSS3;HTML/CSS;Tailwind CSS;এইচটিএমএল|5
git|Git version control|গিট ভার্সন কন্ট্রোল|Git;GitHub;GitLab;version control;গিট;গিটহাব|6
rest-api|REST API design|রেস্ট এপিআই ডিজাইন|REST API;RESTful API;API integration;API development;রেস্ট এপিআই|6
docker|Docker containers|ডকার কনটেইনার|Docker;Docker Compose;containerisation;Kubernetes;ডকার|7
cloud|Cloud basics|ক্লাউডের মৌলিক ধারণা|AWS;Azure;Google Cloud;GCP;cloud computing;cloud basics;Amazon Web Services;ক্লাউড কম্পিউটিং;ক্লাউড|6
linux|Linux administration|লিনাক্স অ্যাডমিনিস্ট্রেশন|Linux;Ubuntu server;shell scripting;Bash scripting;লিনাক্স|6
software-testing|Software testing|সফটওয়্যার টেস্টিং|software testing;QA testing;unit testing;test automation;Selenium;Playwright testing;সফটওয়্যার টেস্টিং|6
ci-cd|CI/CD pipelines|সিআই/সিডি পাইপলাইন|CI/CD;CI CD;Jenkins;GitHub Actions;continuous integration;সিআই/সিডি|7
mobile-android|Mobile app development|মোবাইল অ্যাপ ডেভেলপমেন্ট|Android;Android development;Kotlin;Flutter;mobile app development;মোবাইল অ্যাপ|6
dotnet|C# and .NET|সি শার্প ও ডট নেট|C#;ASP.NET;.NET Core;.NET;ডট নেট|6
cybersecurity|Cybersecurity basics|সাইবার নিরাপত্তার মৌলিক ধারণা|cybersecurity;cyber security;OWASP;network security;সাইবার নিরাপত্তা|7
system-design|System design|সিস্টেম ডিজাইন|system design;software architecture;microservices;সিস্টেম ডিজাইন|7
agile|Agile and Scrum|এজাইল ও স্ক্রাম|Agile;Scrum;Kanban;Jira;এজাইল;স্ক্রাম|6`,
  data: `
sql|SQL querying|এসকিউএল কোয়েরি|SQL;MySQL;PostgreSQL;Postgres;MS SQL Server;T-SQL;এসকিউএল|6
power-bi|Power BI dashboards|পাওয়ার বিআই ড্যাশবোর্ড|Power BI;PowerBI;পাওয়ার বিআই|6
tableau|Tableau|ট্যাবলো|Tableau;ট্যাবলো|6
statistics|Applied statistics|ফলিত পরিসংখ্যান|statistics;statistical analysis;SPSS;পরিসংখ্যান|6
machine-learning|Machine learning|মেশিন লার্নিং|machine learning;ML models;scikit-learn;মেশিন লার্নিং|7
data-cleaning|Data cleaning|ডেটা ক্লিনিং|data cleaning;data cleansing;data preparation;ডেটা ক্লিনিং|5
pandas|Pandas and NumPy|পান্ডাস ও নামপাই|Pandas;NumPy;পান্ডাস|6
r-language|R for analysis|বিশ্লেষণে আর|R programming;RStudio;R language;আর প্রোগ্রামিং|6
data-warehouse|Data warehousing|ডেটা ওয়্যারহাউজিং|data warehouse;data warehousing;BigQuery;Snowflake;ডেটা ওয়্যারহাউজ|7
etl|ETL pipelines|ইটিএল পাইপলাইন|ETL;data pipeline;data pipelines;Airflow;ইটিএল|7
big-data|Big data tools|বিগ ডেটা টুলস|big data;Hadoop;Apache Spark;বিগ ডেটা|7
data-modelling|Data modelling|ডেটা মডেলিং|data modelling;data modeling;database design;ER diagram;ডেটাবেজ ডিজাইন|6
nosql|NoSQL databases|নোএসকিউএল ডেটাবেজ|NoSQL;MongoDB;Redis;Firebase;মঙ্গোডিবি|6
deep-learning|Deep learning|ডিপ লার্নিং|deep learning;TensorFlow;PyTorch;ডিপ লার্নিং|7
nlp|Language AI|ভাষা প্রযুক্তি|natural language processing;NLP;LLM integration;ভাষা প্রক্রিয়াকরণ|7
data-viz|Data visualisation|ডেটা ভিজ্যুয়ালাইজেশন|data visualisation;data visualization;dashboard design;ডেটা ভিজ্যুয়ালাইজেশন|6
ab-testing|A/B testing|এ/বি টেস্টিং|A/B testing;AB testing;split testing;এ/বি টেস্টিং|6
survey-research|Survey research|জরিপ গবেষণা|survey design;KoboToolbox;field survey;জরিপ পরিচালনা|5
gis|GIS mapping|জিআইএস ম্যাপিং|GIS;ArcGIS;QGIS;জিআইএস|6
data-governance|Data governance|ডেটা গভর্ন্যান্স|data governance;data privacy;data quality management;ডেটা সুরক্ষা|7`,
  business: `
project-management|Project management|প্রকল্প ব্যবস্থাপনা|project management;MS Project;project coordination;প্রকল্প ব্যবস্থাপনা|6
supply-chain|Supply chain management|সাপ্লাই চেইন ব্যবস্থাপনা|supply chain;supply chain management;SCM;সাপ্লাই চেইন|6
procurement|Procurement|ক্রয় ব্যবস্থাপনা|procurement;purchasing;vendor sourcing;ক্রয় ব্যবস্থাপনা|6
import-export|Import and export documents|আমদানি-রপ্তানি নথিপত্র|import export;import-export;customs clearance;shipping documents;আমদানি-রপ্তানি|5
inventory|Inventory control|মজুদ নিয়ন্ত্রণ|inventory control;inventory management;stock control;মজুদ নিয়ন্ত্রণ|5
erp|ERP systems|ইআরপি সিস্টেম|ERP;SAP;Odoo;ইআরপি|6
crm|CRM tools|সিআরএম টুলস|CRM;Salesforce;HubSpot CRM;সিআরএম|5
sales|Sales|বিক্রয়|direct sales;B2B sales;field sales;sales target;বিক্রয় দক্ষতা|5
hr-management|HR management|মানবসম্পদ ব্যবস্থাপনা|HR management;human resource management;recruitment;মানবসম্পদ ব্যবস্থাপনা|6
business-analysis|Business analysis|ব্যবসায় বিশ্লেষণ|business analysis;requirement gathering;requirements analysis;ব্যবসায় বিশ্লেষণ|6
operations|Operations management|অপারেশনস ব্যবস্থাপনা|operations management;production planning;উৎপাদন পরিকল্পনা|6
merchandising|Garments merchandising|গার্মেন্টস মার্চেন্ডাইজিং|merchandising;garments merchandising;buyer follow-up;মার্চেন্ডাইজিং|5
quality-management|Quality management|মান ব্যবস্থাপনা|quality management;ISO 9001;quality assurance system;মান নিয়ন্ত্রণ|6
logistics|Logistics|লজিস্টিকস|logistics;freight forwarding;transport planning;লজিস্টিকস|5
entrepreneurship|Entrepreneurship|উদ্যোক্তা দক্ষতা|entrepreneurship;startup experience;উদ্যোক্তা উন্নয়ন|6
market-research|Market research|বাজার গবেষণা|market research;competitor analysis;consumer research;বাজার গবেষণা|6
negotiation|Negotiation|দর-কষাকষি|negotiation;negotiation skills;price negotiation;দর-কষাকষি|5
contract-management|Contract management|চুক্তি ব্যবস্থাপনা|contract management;tender documents;e-GP tender;চুক্তি ব্যবস্থাপনা|6
compliance|Business compliance|ব্যবসায়িক কমপ্লায়েন্স|social compliance;factory compliance;regulatory compliance;কমপ্লায়েন্স|6
lean|Lean methods|লিন পদ্ধতি|lean manufacturing;Six Sigma;Kaizen;লিন পদ্ধতি|6`,
  finance: `
excel-modelling|Excel modelling|এক্সেল মডেলিং|advanced Excel;Excel modelling;Excel modeling;pivot tables;VLOOKUP;financial modelling;এক্সেল মডেলিং;অ্যাডভান্সড এক্সেল|6
accounting|Financial accounting|আর্থিক হিসাববিজ্ঞান|accounting;bookkeeping;general ledger;হিসাবরক্ষণ|5
tally|Tally software|ট্যালি সফটওয়্যার|Tally;Tally ERP;TallyPrime;ট্যালি|5
financial-analysis|Financial analysis|আর্থিক বিশ্লেষণ|financial analysis;ratio analysis;financial statement analysis;আর্থিক বিশ্লেষণ|6
budgeting|Budgeting|বাজেট প্রণয়ন|budgeting;budget preparation;forecasting;বাজেট প্রণয়ন|6
taxation|Tax and VAT|কর ও ভ্যাট|VAT;income tax;tax return;taxation;ভ্যাট ও কর|6
auditing|Auditing|নিরীক্ষা|internal audit;auditing;audit support;নিরীক্ষা|6
banking-ops|Banking operations|ব্যাংকিং কার্যক্রম|banking operations;general banking;branch banking;ব্যাংকিং কার্যক্রম|6
credit-risk|Credit risk|ঋণ ঝুঁকি|credit risk;credit appraisal;loan assessment;ঋণ ঝুঁকি|7
ifrs|IFRS reporting|আইএফআরএস প্রতিবেদন|IFRS;financial reporting standards;আইএফআরএস|7
treasury|Treasury and cash flow|ট্রেজারি ও নগদ প্রবাহ|treasury;cash flow management;cash management;নগদ প্রবাহ|6
payroll|Payroll|বেতন ব্যবস্থাপনা|payroll;salary processing;বেতন প্রস্তুত|5
mfs|Mobile financial services|মোবাইল আর্থিক সেবা|mobile financial services;MFS;agent banking;মোবাইল ব্যাংকিং|5
trade-finance|Trade finance|বাণিজ্য অর্থায়ন|trade finance;letter of credit;LC processing;এলসি প্রক্রিয়াকরণ|6
cost-accounting|Cost accounting|ব্যয় হিসাববিজ্ঞান|cost accounting;product costing;cost control;ব্যয় হিসাব|6
investment|Investment analysis|বিনিয়োগ বিশ্লেষণ|investment analysis;portfolio management;capital market;বিনিয়োগ বিশ্লেষণ|7
insurance|Insurance operations|বীমা কার্যক্রম|insurance operations;underwriting;claims processing;বীমা কার্যক্রম|5
quickbooks|QuickBooks and Xero|কুইকবুকস ও জিরো|QuickBooks;Xero;কুইকবুকস|5
aml-kyc|AML and KYC checks|এএমএল ও কেওয়াইসি যাচাই|AML;KYC;anti-money laundering;কেওয়াইসি|6
islamic-banking|Islamic banking|ইসলামী ব্যাংকিং|Islamic banking;Shariah finance;ইসলামী ব্যাংকিং|6`,
  electrical: `
plc|PLC programming|পিএলসি প্রোগ্রামিং|PLC;PLC programming;ladder logic;Siemens S7;Delta PLC;পিএলসি|5
scada|SCADA and HMI|স্ক্যাডা ও এইচএমআই|SCADA;HMI;WinCC;স্ক্যাডা|5
autocad-electrical|AutoCAD Electrical|অটোক্যাড ইলেকট্রিক্যাল|AutoCAD;AutoCAD Electrical;electrical drawing;অটোক্যাড|5
motor-control|Motor control|মোটর কন্ট্রোল|motor control;motor winding;star-delta starter;মোটর কন্ট্রোল|4
switchgear|Switchgear and protection|সুইচগিয়ার ও সুরক্ষা|switchgear;protection relay;circuit breaker;সুইচগিয়ার|5
solar-pv|Solar PV systems|সোলার পিভি সিস্টেম|solar PV;solar power;solar installation;rooftop solar;সোলার প্যানেল|5
wiring|Building wiring|ভবনের ওয়্যারিং|house wiring;industrial wiring;cable laying;ওয়্যারিং|3
power-systems|Power systems|পাওয়ার সিস্টেম|power systems;load flow;power distribution;বিদ্যুৎ বিতরণ|6
transformer|Transformer maintenance|ট্রান্সফরমার রক্ষণাবেক্ষণ|transformer;transformer maintenance;ট্রান্সফরমার|5
vfd|Variable frequency drives|ভেরিয়েবল ফ্রিকোয়েন্সি ড্রাইভ|VFD;variable frequency drive;inverter drive;ভিএফডি|5
electrical-safety|Electrical safety|বৈদ্যুতিক নিরাপত্তা|electrical safety;lockout tagout;earthing;বৈদ্যুতিক নিরাপত্তা|4
preventive-maintenance|Preventive maintenance|প্রতিরোধমূলক রক্ষণাবেক্ষণ|preventive maintenance;machine maintenance;troubleshooting of machines;মেশিন রক্ষণাবেক্ষণ|4
instrumentation|Instrumentation|ইনস্ট্রুমেন্টেশন|instrumentation;sensor calibration;process instruments;ইনস্ট্রুমেন্টেশন|5
generator|Generator operation|জেনারেটর পরিচালনা|generator operation;diesel generator;gas generator;জেনারেটর|4
hvac|HVAC systems|এইচভিএসি সিস্টেম|HVAC;chiller maintenance;air conditioning;এইচভিএসি|4
industrial-iot|Industrial IoT|শিল্প আইওটি|industrial IoT;IIoT;IoT gateway;শিল্প আইওটি|6
pcb-design|PCB design|পিসিবি ডিজাইন|PCB design;Proteus;circuit design;পিসিবি|5
embedded|Embedded systems|এমবেডেড সিস্টেম|Arduino;embedded systems;microcontroller;আরডুইনো|6
energy-audit|Energy audit|জ্বালানি নিরীক্ষা|energy audit;energy efficiency;power factor improvement;জ্বালানি সাশ্রয়|6
substation|Substation operation|সাবস্টেশন পরিচালনা|substation;33/11 kV;substation operation;সাবস্টেশন|5`,
  communication: `
english-communication|English communication|ইংরেজিতে যোগাযোগ|English communication;fluent English;spoken English;communication skills;ইংরেজিতে যোগাযোগ;যোগাযোগ দক্ষতা|6
presentation|Presentation|উপস্থাপনা|presentation skills;PowerPoint presentation;pitch presentation;উপস্থাপনা দক্ষতা|6
report-writing|Report writing|প্রতিবেদন লেখা|report writing;business reports;MIS report;প্রতিবেদন লেখা|6
email-writing|Business email|ব্যবসায়িক ইমেইল|email writing;business email;email correspondence;ইমেইল লেখা|5
customer-service|Customer service|গ্রাহক সেবা|customer service;customer support;client handling;গ্রাহক সেবা|4
public-speaking|Public speaking|জনসমক্ষে বক্তব্য|public speaking;event hosting;জনসমক্ষে বক্তব্য|5
technical-writing|Technical writing|কারিগরি লেখা|technical writing;technical documentation;API documentation;কারিগরি নথি|6
stakeholder|Stakeholder management|অংশীজন ব্যবস্থাপনা|stakeholder management;client communication;stakeholder communication;অংশীজন ব্যবস্থাপনা|6
active-listening|Active listening|মনোযোগ দিয়ে শোনা|active listening;listening skills;মনোযোগী শ্রোতা|4
storytelling|Storytelling|গল্প বলার দক্ষতা|storytelling;narrative writing;গল্প বলা|5
translation|Translation|অনুবাদ|translation;Bangla to English translation;অনুবাদ|6
meeting-facilitation|Meeting facilitation|সভা পরিচালনা|meeting facilitation;meeting minutes;workshop facilitation;সভা পরিচালনা|5
telephone-skills|Telephone skills|টেলিফোনে কথা বলা|telephone etiquette;call handling;call centre;টেলিফোন শিষ্টাচার|4
proposal-writing|Proposal writing|প্রস্তাবনা লেখা|proposal writing;grant writing;প্রস্তাবনা লেখা|6
cross-cultural|Cross-cultural work|আন্তঃসাংস্কৃতিক কাজ|cross-cultural communication;foreign buyer communication;বিদেশি ক্রেতার সাথে যোগাযোগ|6
conflict-resolution|Conflict resolution|বিরোধ নিষ্পত্তি|conflict resolution;complaint handling;বিরোধ নিষ্পত্তি|5
copy-editing|Copy editing|সম্পাদনা|copy editing;proofreading;প্রুফ রিডিং|5
bangla-writing|Bangla writing|বাংলা লেখা|Bangla writing;Bangla content;বাংলা কনটেন্ট|4
interviewing|Interviewing people|সাক্ষাৎকার গ্রহণ|interviewing;key informant interview;সাক্ষাৎকার গ্রহণ|5
training-delivery|Training delivery|প্রশিক্ষণ প্রদান|training delivery;staff training;training facilitation;প্রশিক্ষণ প্রদান|6`,
  marketing: `
seo|Search engine optimisation|সার্চ ইঞ্জিন অপটিমাইজেশন|SEO;search engine optimisation;search engine optimization;এসইও|5
social-media|Social media marketing|সোশ্যাল মিডিয়া মার্কেটিং|social media marketing;Facebook page management;social media management;সোশ্যাল মিডিয়া মার্কেটিং|5
content-writing|Content writing|কনটেন্ট রাইটিং|content writing;blog writing;content creation;কনটেন্ট রাইটিং|5
google-ads|Google Ads|গুগল অ্যাডস|Google Ads;PPC;search ads;গুগল অ্যাডস|5
facebook-ads|Meta Ads|মেটা অ্যাডস|Facebook Ads;Meta Ads;boosting campaigns;ফেসবুক অ্যাডস|5
email-marketing|Email marketing|ইমেইল মার্কেটিং|email marketing;Mailchimp;ইমেইল মার্কেটিং|5
google-analytics|Web analytics|ওয়েব অ্যানালিটিকস|Google Analytics;GA4;web analytics;গুগল অ্যানালিটিকস|6
graphic-design|Graphic design|গ্রাফিক ডিজাইন|graphic design;Adobe Photoshop;Adobe Illustrator;গ্রাফিক ডিজাইন|5
video-editing|Video editing|ভিডিও এডিটিং|video editing;Premiere Pro;CapCut;ভিডিও এডিটিং|5
canva|Canva design|ক্যানভা ডিজাইন|Canva;poster design;ক্যানভা|3
ecommerce|E-commerce operations|ই-কমার্স পরিচালনা|e-commerce;ecommerce;Shopify;online store;ই-কমার্স|5
affiliate|Affiliate marketing|অ্যাফিলিয়েট মার্কেটিং|affiliate marketing;affiliate network;অ্যাফিলিয়েট মার্কেটিং|5
brand-management|Brand management|ব্র্যান্ড ব্যবস্থাপনা|brand management;branding;ব্র্যান্ড ব্যবস্থাপনা|6
copywriting|Copywriting|কপিরাইটিং|copywriting;ad copy;কপিরাইটিং|5
marketing-automation|Marketing automation|মার্কেটিং অটোমেশন|marketing automation;lead nurturing;মার্কেটিং অটোমেশন|6
influencer|Influencer campaigns|ইনফ্লুয়েন্সার ক্যাম্পেইন|influencer marketing;creator partnerships;ইনফ্লুয়েন্সার মার্কেটিং|5
wordpress|WordPress|ওয়ার্ডপ্রেস|WordPress;Elementor;ওয়ার্ডপ্রেস|4
photography|Product photography|পণ্যের আলোকচিত্র|product photography;photography;ফটোগ্রাফি|4
community|Community management|কমিউনিটি ব্যবস্থাপনা|community management;community engagement;কমিউনিটি ব্যবস্থাপনা|5
campaign-planning|Campaign planning|ক্যাম্পেইন পরিকল্পনা|campaign planning;media planning;ক্যাম্পেইন পরিকল্পনা|6`,
  readiness: `
ms-office|Office software|অফিস সফটওয়্যার|MS Office;Microsoft Office;MS Word;Google Workspace;এমএস অফিস|3
problem-solving|Problem solving|সমস্যা সমাধান|problem solving;problem-solving;analytical ability;সমস্যা সমাধান|6
time-management|Time management|সময় ব্যবস্থাপনা|time management;meeting deadlines;সময় ব্যবস্থাপনা|4
teamwork|Teamwork|দলগত কাজ|teamwork;team player;team collaboration;দলগত কাজ|4
leadership|Leadership|নেতৃত্ব|leadership;team leading;supervising staff;নেতৃত্ব|6
critical-thinking|Critical thinking|সমালোচনামূলক চিন্তা|critical thinking;logical reasoning;যৌক্তিক চিন্তা|6
adaptability|Adaptability|অভিযোজন ক্ষমতা|adaptability;flexible working;অভিযোজন ক্ষমতা|4
work-ethics|Work ethics|কর্মনৈতিকতা|work ethics;professional ethics;কর্মনৈতিকতা|4
typing|Bangla and English typing|বাংলা ও ইংরেজি টাইপিং|Bangla typing;English typing;data entry;বাংলা টাইপিং|3
planning|Work planning|কাজের পরিকল্পনা|work planning;task scheduling;কাজের পরিকল্পনা|5
attention-detail|Attention to detail|খুঁটিনাটিতে মনোযোগ|attention to detail;accuracy in work;খুঁটিনাটিতে মনোযোগ|4
workplace-5s|Workplace safety and 5S|কর্মস্থলের নিরাপত্তা ও ফাইভ এস|5S;workplace safety;PPE use;ফাইভ এস|3
self-learning|Self learning|স্ব-শিক্ষা|self learning;self-learning;learning new tools;নিজে শেখার আগ্রহ|5
decision-making|Decision making|সিদ্ধান্ত গ্রহণ|decision making;decision-making;সিদ্ধান্ত গ্রহণ|6
work-under-pressure|Working under pressure|চাপের মধ্যে কাজ|work under pressure;multitasking;চাপের মধ্যে কাজ|4
job-search|CV and interview skills|সিভি ও সাক্ষাৎকার দক্ষতা|CV writing;interview preparation;সিভি তৈরি|4
cyber-hygiene|Safe computer use|নিরাপদ কম্পিউটার ব্যবহার|cyber hygiene;password safety;নিরাপদ ইন্টারনেট ব্যবহার|3
freelancing|Freelancing|ফ্রিল্যান্সিং|freelancing;Upwork;Fiverr;ফ্রিল্যান্সিং|4
initiative|Initiative|উদ্যোগী মনোভাব|initiative;ownership mindset;উদ্যোগী মনোভাব|5
record-keeping|Record keeping|নথি সংরক্ষণ|record keeping;log book;filing;নথি সংরক্ষণ|3`,
};
