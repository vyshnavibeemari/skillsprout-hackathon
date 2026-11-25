// 42-course catalog modeled on a typical AICTE/UGC CS & IT syllabus.
// waiveAt: coding level (0 none, 1 beginner, 2 intermediate, 3 advanced) at which the course is waived.
const C = (code, title, credits, difficulty, prereqs = [], o = {}) => ({
  code, title, credits, difficulty, prereqs,
  tracks: o.tracks || [], core: !!o.core, waiveAt: o.waiveAt ?? null, tags: o.tags || [],
});
const WEB = 'Full-Stack Web', DATA = 'Data Science & AI', SEC = 'Cybersecurity', SYS = 'Systems & Embedded';
const TRACKS = [WEB, DATA, SEC, SYS];
const BRANCHES = ['CSE', 'IT', 'ECE', 'EEE', 'Mechanical', 'Civil'];

const COURSES = [
  // Foundations and core (every student)
  C('MA101', 'Calculus I', 4, 'Beginner', [], { core: true, tags: ['math'] }),
  C('PH101', 'Engineering Physics', 3, 'Beginner', [], { core: true, tags: ['science'] }),
  C('MA201', 'Discrete Mathematics', 4, 'Intermediate', ['MA101'], { core: true, tags: ['math', 'logic'] }),
  C('MA102', 'Linear Algebra', 3, 'Intermediate', ['MA101'], { tags: ['math'] }),
  C('MA202', 'Probability & Statistics', 3, 'Intermediate', ['MA101'], { tags: ['math', 'stats'] }),
  C('CS101', 'Programming Fundamentals', 4, 'Beginner', [], { core: true, waiveAt: 3, tags: ['python', 'c'] }),
  C('CS102', 'Problem Solving Lab', 2, 'Beginner', ['CS101'], { core: true, waiveAt: 3, tags: ['practice'] }),
  C('CS201', 'Data Structures', 4, 'Intermediate', ['CS101'], { core: true, tags: ['dsa'] }),
  C('CS202', 'Object-Oriented Programming', 3, 'Intermediate', ['CS101'], { core: true, tags: ['java', 'oop'] }),
  C('CS203', 'Digital Logic', 3, 'Intermediate', [], { core: true, tags: ['hardware'] }),
  C('CS204', 'Computer Organization', 3, 'Intermediate', ['CS203'], { core: true, tags: ['hardware'] }),
  C('CS205', 'Algorithms', 4, 'Advanced', ['CS201', 'MA201'], { core: true, tags: ['dsa'] }),
  C('CS206', 'Database Systems', 3, 'Intermediate', ['CS201'], { core: true, tags: ['sql'] }),
  C('CS207', 'Operating Systems', 4, 'Advanced', ['CS201', 'CS204'], { core: true, tags: ['systems'] }),
  C('CS208', 'Computer Networks', 3, 'Intermediate', ['CS204'], { core: true, tags: ['networks'] }),
  C('CS209', 'Software Engineering', 3, 'Intermediate', ['CS202'], { core: true, tags: ['agile'] }),
  C('CS210', 'Theory of Computation', 3, 'Advanced', ['MA201'], { tracks: [SYS], tags: ['theory'] }),
  // Full-Stack Web
  C('WD101', 'HTML & CSS Foundations', 2, 'Beginner', [], { tracks: [WEB], waiveAt: 2, tags: ['html', 'css'] }),
  C('WD201', 'JavaScript Essentials', 3, 'Beginner', ['WD101'], { tracks: [WEB], tags: ['javascript'] }),
  C('WD202', 'Frontend Frameworks with React', 3, 'Intermediate', ['WD201'], { tracks: [WEB], tags: ['react'] }),
  C('WD203', 'Backend with Node & Express', 3, 'Intermediate', ['WD201'], { tracks: [WEB], tags: ['node'] }),
  C('WD301', 'REST API Design', 3, 'Intermediate', ['WD203', 'CS206'], { tracks: [WEB], tags: ['api'] }),
  C('WD302', 'Full-Stack Project Studio', 4, 'Advanced', ['WD202', 'WD203'], { tracks: [WEB], tags: ['capstone'] }),
  C('WD303', 'Web Security Basics', 2, 'Intermediate', ['WD203', 'CS208'], { tracks: [WEB], tags: ['security'] }),
  C('WD304', 'Cloud & DevOps Basics', 3, 'Intermediate', ['WD203'], { tracks: [WEB], tags: ['devops'] }),
  // Data Science & AI
  C('DS201', 'Python for Data Analysis', 3, 'Beginner', ['CS101'], { tracks: [DATA], tags: ['python', 'pandas'] }),
  C('DS202', 'Data Visualization', 2, 'Beginner', ['DS201'], { tracks: [DATA], tags: ['charts'] }),
  C('DS301', 'Machine Learning', 4, 'Advanced', ['DS201', 'MA102', 'MA202'], { tracks: [DATA], tags: ['ml'] }),
  C('DS302', 'Deep Learning', 3, 'Advanced', ['DS301'], { tracks: [DATA], tags: ['neural-nets'] }),
  C('DS303', 'Data Engineering & SQL', 3, 'Intermediate', ['CS206', 'DS201'], { tracks: [DATA], tags: ['sql', 'etl'] }),
  C('DS304', 'NLP Foundations', 3, 'Advanced', ['DS301'], { tracks: [DATA], tags: ['nlp'] }),
  C('DS305', 'AI Capstone', 4, 'Advanced', ['DS301', 'DS202'], { tracks: [DATA], tags: ['capstone'] }),
  // Cybersecurity
  C('SE201', 'Intro to Cybersecurity', 3, 'Intermediate', ['CS101'], { tracks: [SEC], tags: ['security'] }),
  C('SE202', 'Cryptography Fundamentals', 3, 'Advanced', ['MA201', 'SE201'], { tracks: [SEC], tags: ['crypto'] }),
  C('SE301', 'Ethical Hacking Lab', 3, 'Advanced', ['SE201', 'CS207'], { tracks: [SEC], tags: ['pentest'] }),
  C('SE302', 'Secure Software Development', 3, 'Intermediate', ['CS209', 'SE201'], { tracks: [SEC], tags: ['appsec'] }),
  C('SE303', 'Security Capstone', 4, 'Advanced', ['SE301', 'SE302'], { tracks: [SEC], tags: ['capstone'] }),
  // Systems & Embedded
  C('SY201', 'Embedded C', 3, 'Intermediate', ['CS101', 'CS203'], { tracks: [SYS], tags: ['c', 'embedded'] }),
  C('SY301', 'Microcontrollers & IoT', 3, 'Intermediate', ['SY201', 'CS204'], { tracks: [SYS], tags: ['iot'] }),
  C('SY302', 'Real-Time Systems', 3, 'Advanced', ['SY301', 'CS207'], { tracks: [SYS], tags: ['rtos'] }),
  C('SY303', 'Compiler Design', 3, 'Advanced', ['CS205', 'CS210'], { tracks: [SYS], tags: ['compilers'] }),
  C('SY304', 'Systems Capstone', 4, 'Advanced', ['SY302'], { tracks: [SYS], tags: ['capstone'] }),
];

module.exports = { COURSES, TRACKS, BRANCHES };
