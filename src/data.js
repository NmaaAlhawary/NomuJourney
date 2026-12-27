// Pathways offered free through Nomu AlGhurair (from htux.org listing).
// Clinical Engineering Professional is excluded (separate paid track) — adjust if the final list differs.
export const PATHWAYS = {
  data: {
    area: 'biz', icon: '📊', url: 'https://htux.org/product-category/business-technology/dataanalyticsandbusinessintelligencetechnology-business/',
    ar: { name: 'تحليل البيانات وذكاء الأعمال', desc: 'اجمع البيانات وحلّلها وحوّلها إلى لوحات وتقارير تساعد على اتخاذ القرار.', jobs: ['محلل بيانات', 'محلل أعمال', 'مطوّر تقارير'] },
    en: { name: 'Data Analytics and Business Intelligence', desc: 'Gather and analyse data, then turn it into dashboards and reports that drive decisions.', jobs: ['Data Analyst', 'Business Analyst', 'BI Report Developer'] },
  },
  freelance: {
    area: 'biz', icon: '💼', url: 'https://htux.org/product-category/business-technology/astepintotheworldoffreelancing-business-2/',
    ar: { name: 'خطوة إلى عالم العمل الحر', desc: 'ابنِ ملفك المهني، واعثر على عملائك الأوائل، وأدِر عملك الحر باحتراف.', jobs: ['مستقل', 'رائد أعمال رقمي', 'مدير مشاريع عن بُعد'] },
    en: { name: 'A Step into the World of Freelancing', desc: 'Build your profile, land your first clients and run freelance work professionally.', jobs: ['Freelancer', 'Digital Entrepreneur', 'Remote Project Coordinator'] },
  },
  fullstack: {
    area: 'comp', icon: '🌐', url: 'https://htux.org/product-category/computingandinformatics/fullstackwebdevelopment/',
    ar: { name: 'تطوير الويب الشامل', desc: 'HTML وCSS وJavaScript وReact وNode.js — من الواجهة إلى قاعدة البيانات، وتنتهي بموقع منشور.', jobs: ['مطوّر Full-stack', 'مطوّر واجهات', 'مطوّر خلفيات'] },
    en: { name: 'Full Stack Web Development', desc: 'HTML, CSS, JavaScript, React and Node.js — front end to database, ending with a live website.', jobs: ['Full-stack Developer', 'Front-end Developer', 'Back-end Developer'] },
  },
  python: {
    area: 'comp', icon: '🐍', url: 'https://htux.org/product-category/computingandinformatics/python-power-up-mastering-coding-with-replits-magic/',
    ar: { name: 'انطلق مع بايثون', desc: 'تعلّم البرمجة ببايثون خطوة بخطوة وابنِ مشاريع صغيرة حقيقية.', jobs: ['مبرمج بايثون', 'مساعد تحليل بيانات', 'مطوّر أتمتة'] },
    en: { name: "Python Power-Up: Mastering Coding with Replit's Magic", desc: 'Learn to code in Python step by step and build real small projects.', jobs: ['Python Developer', 'Junior Data Assistant', 'Automation Developer'] },
  },
  prog: {
    area: 'comp', icon: '🚀', url: 'https://htux.org/product-category/computingandinformatics/programmingfromzerotohero/',
    ar: { name: 'البرمجة من الصفر إلى الاحتراف', desc: 'أساسيات التفكير البرمجي حتى البرمجة كائنية التوجّه، دون خبرة سابقة.', jobs: ['مبرمج مبتدئ', 'مختبر برمجيات', 'مطوّر تطبيقات'] },
    en: { name: 'Programming from Zero to Hero', desc: 'From programming logic to object-oriented programming, no experience needed.', jobs: ['Junior Programmer', 'Software Tester', 'Application Developer'] },
  },
  hydrogen: {
    area: 'eng', icon: '⚡', url: 'https://htux.org/product-category/engineering/introduction-to-green-hydrogen-and-power-to-x/',
    ar: { name: 'مقدمة في الهيدروجين الأخضر وتحويل الطاقة', desc: 'تعرّف على الهيدروجين الأخضر وتقنيات Power-to-X ومستقبل الطاقة النظيفة.', jobs: ['فني طاقة متجددة', 'مساعد مهندس مشاريع طاقة', 'محلل استدامة'] },
    en: { name: 'Introduction to Green Hydrogen and Power to X', desc: 'Discover green hydrogen, Power-to-X technologies and the future of clean energy.', jobs: ['Renewable Energy Technician', 'Energy Project Assistant', 'Sustainability Analyst'] },
  },
  elec: {
    area: 'eng', icon: '🏢', url: 'https://htux.org/product-category/engineering/electrical-building-services-engineer/',
    ar: { name: 'مهندس الخدمات الكهربائية للمباني', desc: 'تصميم وتنفيذ الأنظمة الكهربائية في المباني: الإنارة والطاقة والسلامة.', jobs: ['مهندس خدمات كهربائية', 'مشرف موقع', 'مصمم أنظمة كهربائية'] },
    en: { name: 'Electrical Building Services Engineer', desc: 'Design and deliver electrical systems in buildings: lighting, power and safety.', jobs: ['Electrical Services Engineer', 'Site Supervisor', 'Electrical Systems Designer'] },
  },
  matlab: {
    area: 'eng', icon: '📈', url: 'https://htux.org/product-category/engineering/handymatlab-engineering/',
    ar: { name: 'ماتلاب العملي', desc: 'استخدم MATLAB للحسابات والمحاكاة ورسم البيانات الهندسية.', jobs: ['مهندس محاكاة', 'مساعد باحث', 'محلل بيانات هندسية'] },
    en: { name: 'Handy Matlab', desc: 'Use MATLAB for engineering calculations, simulation and plotting.', jobs: ['Simulation Engineer', 'Research Assistant', 'Engineering Data Analyst'] },
  },
  robotix: {
    area: 'eng', icon: '🤖', url: 'https://htux.org/product-category/engineering/mobilerobotix-engineering/',
    ar: { name: 'الروبوتات المتحركة', desc: 'صمّم وبرمج روبوتات متحركة وطائرات بدون طيار، من الحساسات إلى التحكم.', jobs: ['مهندس روبوتات', 'فني أنظمة مدمجة', 'مشغّل طائرات مسيّرة'] },
    en: { name: 'Mobile RobotiX', desc: 'Design and program mobile robots and drones, from sensors to control.', jobs: ['Robotics Engineer', 'Embedded Systems Technician', 'Drone Operator'] },
  },
  proto: {
    area: 'eng', icon: '🖨️', url: 'https://htux.org/product-category/engineering/rapidprototypingandadvancedmanufacturingtechnology-engineering/',
    ar: { name: 'النمذجة السريعة والتصنيع المتقدم', desc: 'من الفكرة إلى النموذج: التصميم ثلاثي الأبعاد والطباعة ثلاثية الأبعاد والتصنيع الحديث.', jobs: ['مصمم منتجات', 'فني تصنيع رقمي', 'مهندس نمذجة'] },
    en: { name: 'Rapid Prototyping and Advanced Manufacturing', desc: 'From idea to prototype: 3D design, 3D printing and modern manufacturing.', jobs: ['Product Designer', 'Digital Fabrication Technician', 'Prototyping Engineer'] },
  },
};

// 8 interest questions — about what the applicant enjoys, never grades.
// Each option adds points: 2 = strong signal, 1 = light signal.
export const QUIZ = [
  {
    ar: 'عندك عصر فاضي… شو بتختار تعمل؟', en: 'A free afternoon… what would you rather do?',
    opts: [
      { icon: '💻', ar: 'أبني موقعاً أو تطبيقاً صغيراً', en: 'Build a small website or app', s: { fullstack: 2, prog: 1, python: 1 } },
      { icon: '🧩', ar: 'أحلّ لغزاً بالأرقام والأنماط', en: 'Crack a puzzle of numbers and patterns', s: { data: 2, matlab: 1, python: 1 } },
      { icon: '🔧', ar: 'أفكّ جهازاً وأركّبه من جديد', en: 'Take a gadget apart and rebuild it', s: { robotix: 2, proto: 1, elec: 1 } },
      { icon: '🛍️', ar: 'أبدأ مشروعاً صغيراً وأبيع شيئاً', en: 'Start a side project and sell something', s: { freelance: 2, data: 1 } },
    ],
  },
  {
    ar: 'أي مشكلة تحب تحلّها؟', en: 'Which problem would you love to solve?',
    opts: [
      { icon: '🌱', ar: 'طاقة نظيفة لمدينتي', en: 'Clean energy for my city', s: { hydrogen: 2, elec: 1 } },
      { icon: '🏪', ar: 'أساعد محلاً يفهم مبيعاته', en: 'Help a shop understand its sales', s: { data: 2, freelance: 1 } },
      { icon: '🚚', ar: 'روبوت يوصل الطلبات وحده', en: 'A robot that delivers orders by itself', s: { robotix: 2, python: 1 } },
      { icon: '📱', ar: 'خدمة إلكترونية يستخدمها الناس يومياً', en: 'An online service people use every day', s: { fullstack: 2, prog: 1 } },
    ],
  },
  {
    ar: 'اختر أداتك المفضلة', en: 'Pick your favourite tool',
    opts: [
      { icon: '📋', ar: 'جدول بيانات', en: 'A spreadsheet', s: { data: 2, freelance: 1 } },
      { icon: '⌨️', ar: 'محرّر أكواد', en: 'A code editor', s: { python: 2, prog: 2, fullstack: 1 } },
      { icon: '🪛', ar: 'مفك وكاوية لحام', en: 'A screwdriver and soldering iron', s: { robotix: 2, elec: 2 } },
      { icon: '🧊', ar: 'برنامج تصميم ثلاثي الأبعاد وطابعة', en: '3D design software and a printer', s: { proto: 2, matlab: 1 } },
    ],
  },
  {
    ar: 'كيف تحب تشتغل؟', en: 'How do you like to work?',
    opts: [
      { icon: '🏠', ar: 'من أي مكان وعلى وقتي', en: 'From anywhere, on my own schedule', s: { freelance: 2, fullstack: 1 } },
      { icon: '🦺', ar: 'في الموقع أو المختبر مع فريق', en: 'On site or in a lab with a team', s: { elec: 2, hydrogen: 1, robotix: 1 } },
      { icon: '🖥️', ar: 'في مكتب مع شاشة مليئة بالأرقام', en: 'At a desk with a screen full of numbers', s: { data: 2, matlab: 1 } },
      { icon: '🛠️', ar: 'في ورشة أصنع أشياء بيدي', en: 'In a workshop making things', s: { proto: 2, robotix: 1 } },
    ],
  },
  {
    ar: 'شو علاقتك بالبرمجة لحد الآن؟', en: 'Where are you with coding so far?',
    opts: [
      { icon: '🌱', ar: 'ولا سطر — بس متحمّس أبدأ', en: 'Never written a line — keen to start', s: { prog: 2, python: 1, freelance: 1 } },
      { icon: '📗', ar: 'جرّبت الأساسيات', en: 'Tried the basics', s: { python: 2, data: 1, matlab: 1 } },
      { icon: '🏗️', ar: 'بنيت مشروعاً أو أكثر', en: 'Built a project or more', s: { fullstack: 2, robotix: 1 } },
      { icon: '🙅', ar: 'أفضّل الشغل العملي على البرمجة', en: "I'd rather do hands-on work than code", s: { elec: 2, proto: 1, hydrogen: 1 } },
    ],
  },
  {
    ar: 'أي مادة كانت أمتع إلك؟', en: 'Which subject did you enjoy most?',
    opts: [
      { icon: '➗', ar: 'الرياضيات والإحصاء', en: 'Maths and statistics', s: { data: 2, matlab: 2 } },
      { icon: '⚛️', ar: 'الفيزياء والكيمياء', en: 'Physics and chemistry', s: { hydrogen: 2, elec: 1 } },
      { icon: '🎨', ar: 'الفن والتصميم', en: 'Art and design', s: { proto: 2, fullstack: 1 } },
      { icon: '🗣️', ar: 'الإدارة والتواصل', en: 'Business and communication', s: { freelance: 2, data: 1 } },
    ],
  },
  {
    ar: 'بعد سنة، بتشوف حالك…', en: 'A year from now, you see yourself…',
    opts: [
      { icon: '🧑‍💻', ar: 'أطوّر تطبيقات لشركة تقنية', en: 'Building apps at a tech company', s: { fullstack: 2, prog: 1, python: 1 } },
      { icon: '📊', ar: 'أقدّم تقارير تغيّر قرارات الإدارة', en: 'Presenting reports that change decisions', s: { data: 2 } },
      { icon: '🏭', ar: 'أشتغل في مصنع أو مشروع طاقة', en: 'Working in a factory or energy project', s: { hydrogen: 1, elec: 1, proto: 1, matlab: 1 } },
      { icon: '🌍', ar: 'عندي عملاء من برّا الأردن', en: 'Serving clients from outside Jordan', s: { freelance: 2, fullstack: 1 } },
    ],
  },
  {
    ar: 'شو الإنجاز اللي بخليك تفتخر أكثر؟', en: 'Which win would make you proudest?',
    opts: [
      { icon: '🚀', ar: 'موقع ينشر ويستخدمه الناس', en: 'A website that goes live and gets used', s: { fullstack: 2, prog: 1 } },
      { icon: '🤖', ar: 'آلة صنعتها تتحرك لحالها', en: 'A machine I made moving on its own', s: { robotix: 2, matlab: 1 } },
      { icon: '💰', ar: 'أول دخل من أول عميل', en: 'First income from my first client', s: { freelance: 2 } },
      { icon: '☀️', ar: 'مبنى يوفّر طاقته', en: 'A building that saves its own energy', s: { elec: 2, hydrogen: 2 } },
    ],
  },
];

export const UNIVERSITIES = [
  { id: 'ahu', ar: 'جامعة الحسين بن طلال', en: 'Al-Hussein Bin Talal University (AHU)' },
  { id: 'ttu', ar: 'جامعة الطفيلة التقنية', en: 'Tafila Technical University (TTU)' },
  { id: 'mutah', ar: 'جامعة مؤتة', en: "Mu'tah University" },
  { id: 'other', ar: 'جامعة أخرى', en: 'Other university' },
];

export const FACULTIES = [
  { id: 'eng', ar: 'الهندسة', en: 'Engineering', area: 'eng' },
  { id: 'it', ar: 'تكنولوجيا المعلومات / الحاسوب', en: 'IT / Computer Science', area: 'comp' },
  { id: 'sci', ar: 'العلوم', en: 'Science', area: 'eng' },
  { id: 'biz', ar: 'الأعمال / الاقتصاد', en: 'Business / Economics', area: 'biz' },
  { id: 'arts', ar: 'الآداب / العلوم الإنسانية', en: 'Arts / Humanities', area: 'biz' },
  { id: 'edu', ar: 'العلوم التربوية', en: 'Education', area: 'biz' },
  { id: 'other', ar: 'أخرى', en: 'Other', area: null },
];

export const GOVERNORATES = [
  ['karak', 'الكرك', 'Karak'], ['tafilah', 'الطفيلة', 'Tafilah'], ['maan', 'معان', "Ma'an"], ['aqaba', 'العقبة', 'Aqaba'],
  ['amman', 'عمّان', 'Amman'], ['irbid', 'إربد', 'Irbid'], ['zarqa', 'الزرقاء', 'Zarqa'], ['balqa', 'البلقاء', 'Balqa'],
  ['madaba', 'مادبا', 'Madaba'], ['mafraq', 'المفرق', 'Mafraq'], ['jerash', 'جرش', 'Jerash'], ['ajloun', 'عجلون', 'Ajloun'],
];
