export type CourseModule = {
  title: string
  lessons: string[]
}

export type Course = {
  id: string
  title: string
  category: string
  description: string
  level: string
  outcomes: string[]
  modules: CourseModule[]
}

export const COURSE_CATALOG: Course[] = [
  {
    id: 'upsc',
    title: 'UPSC',
    category: 'Civil services',
    description: 'Build a clear foundation for the Civil Services Examination with a guided, self-paced learning path.',
    level: 'Beginner friendly',
    outcomes: ['Understand the exam structure', 'Build a consistent study routine', 'Practise core general studies concepts'],
    modules: [
      { title: 'Start with a clear roadmap', lessons: ['How the Civil Services Examination works', 'Create a realistic weekly study plan'] },
      { title: 'Indian polity and governance', lessons: ['Constitutional foundations and key institutions', 'Fundamental rights, duties and governance'] },
      { title: 'History, geography and society', lessons: ['Modern India and the freedom movement', 'Indian geography and social change'] },
      { title: 'Economy and answer practice', lessons: ['Economic ideas in everyday news', 'Turn a prompt into a structured answer'] },
    ],
  },
  {
    id: 'bpsc',
    title: 'BPSC',
    category: 'Bihar civil services',
    description: 'Explore general studies alongside Bihar-focused history, geography and current affairs.',
    level: 'Beginner friendly',
    outcomes: ['Map the BPSC exam stages', 'Strengthen Bihar-specific general studies', 'Practise objective and written questions'],
    modules: [
      { title: 'BPSC exam roadmap', lessons: ['Stages, syllabus and preparation rhythm', 'Plan revision around your target date'] },
      { title: 'Bihar history and culture', lessons: ['Historic places and important movements', 'Culture, heritage and regional identity'] },
      { title: 'Bihar geography and economy', lessons: ['Rivers, regions and natural resources', 'Agriculture, economy and development'] },
      { title: 'General studies and practice', lessons: ['Connect current affairs with the syllabus', 'Practise clear, structured responses'] },
    ],
  },
  {
    id: 'state-pcs',
    title: 'State PCS',
    category: 'State civil services',
    description: 'A flexible preparation path for state public service exams, with space for state-specific topics.',
    level: 'Beginner friendly',
    outcomes: ['Break down a state PCS syllabus', 'Connect state topics with general studies', 'Build answer-writing confidence'],
    modules: [
      { title: 'Understand your state exam', lessons: ['Exam stages, syllabus and question patterns', 'Build a state-focused study calendar'] },
      { title: 'Polity and public administration', lessons: ['Constitutional structure and public bodies', 'How public services work'] },
      { title: 'State history and development', lessons: ['Regional history and cultural heritage', 'Geography, economy and development themes'] },
      { title: 'Current affairs and answer writing', lessons: ['Read news through a syllabus lens', 'Practise concise mains answers'] },
    ],
  },
  {
    id: 'ssc',
    title: 'SSC',
    category: 'Staff selection exams',
    description: 'Practise the building blocks of SSC exams with a balanced path through aptitude, reasoning and English.',
    level: 'Beginner friendly',
    outcomes: ['Refresh quantitative fundamentals', 'Use repeatable reasoning methods', 'Improve accuracy through practice'],
    modules: [
      { title: 'Build your SSC study plan', lessons: ['Understand common SSC exam patterns', 'Plan short, focused practice sessions'] },
      { title: 'Quantitative aptitude', lessons: ['Number sense and arithmetic essentials', 'Work through timed quantitative questions'] },
      { title: 'Reasoning and English', lessons: ['Recognise patterns in logical reasoning', 'Strengthen grammar and comprehension'] },
      { title: 'General awareness and revision', lessons: ['Organise static GK and current affairs', 'Review mistakes and practise a mock set'] },
    ],
  },
  {
    id: 'banking',
    title: 'Banking',
    category: 'Banking exams',
    description: 'Prepare for banking exams with structured practice in aptitude, reasoning, language and awareness.',
    level: 'Beginner friendly',
    outcomes: ['Build speed without skipping accuracy', 'Practise common reasoning patterns', 'Review banking and financial awareness'],
    modules: [
      { title: 'Banking exam foundations', lessons: ['Understand the common exam stages', 'Set up a balanced weekly routine'] },
      { title: 'Quantitative aptitude and reasoning', lessons: ['Data interpretation and arithmetic practice', 'Puzzles, arrangements and logical sets'] },
      { title: 'English language', lessons: ['Reading comprehension strategies', 'Grammar, vocabulary and usage practice'] },
      { title: 'Banking awareness and mocks', lessons: ['Core banking and financial terms', 'Use mock tests to plan revision'] },
    ],
  },
  {
    id: 'teaching-exams',
    title: 'Teaching exams',
    category: 'Teacher eligibility',
    description: 'Review teaching aptitude, child development and classroom practice through a supportive study path.',
    level: 'Beginner friendly',
    outcomes: ['Understand child development concepts', 'Explore inclusive teaching practices', 'Practise pedagogy questions'],
    modules: [
      { title: 'Teaching exam orientation', lessons: ['Understand eligibility tests and their structure', 'Make a subject-wise revision plan'] },
      { title: 'Child development and learning', lessons: ['Stages of development and learner needs', 'How children learn and build understanding'] },
      { title: 'Inclusive pedagogy and classroom practice', lessons: ['Support different learning needs', 'Plan a clear, engaging lesson'] },
      { title: 'Language, subject and practice', lessons: ['Review language and subject knowledge', 'Practise pedagogy questions thoughtfully'] },
    ],
  },
  {
    id: 'neet',
    title: 'NEET',
    category: 'Medical entrance',
    description: 'Organise a focused revision routine across Biology, Chemistry and Physics with practice built in.',
    level: 'Beginner friendly',
    outcomes: ['Break large topics into manageable sessions', 'Connect concepts across science subjects', 'Use practice to identify revision needs'],
    modules: [
      { title: 'Plan your NEET preparation', lessons: ['Read the exam structure and syllabus', 'Build a balanced revision timetable'] },
      { title: 'Biology foundations', lessons: ['Organise key ideas in living systems', 'Read diagrams and practise concept questions'] },
      { title: 'Chemistry and Physics', lessons: ['Review core chemistry concepts', 'Connect physics principles with problem solving'] },
      { title: 'Practice and revision', lessons: ['Use question practice to find gaps', 'Create a simple, repeatable revision loop'] },
    ],
  },
  {
    id: 'jee',
    title: 'JEE',
    category: 'Engineering entrance',
    description: 'Strengthen problem-solving habits across Mathematics, Physics and Chemistry in a self-paced format.',
    level: 'Beginner friendly',
    outcomes: ['Approach problems step by step', 'Connect concepts with worked examples', 'Use practice to guide revision'],
    modules: [
      { title: 'Set up a JEE study system', lessons: ['Understand the exam structure and syllabus', 'Plan concept study and problem practice'] },
      { title: 'Mathematics and Physics', lessons: ['Build a method for multi-step problems', 'Connect physical principles to equations'] },
      { title: 'Chemistry and core concepts', lessons: ['Organise concepts across chemistry topics', 'Read a question and choose a solution path'] },
      { title: 'Practice and review', lessons: ['Track errors without losing confidence', 'Use a mock set to plan your next revision'] },
    ],
  },
  {
    id: 'librarian',
    title: 'Librarian eligibility tests',
    category: 'Library science',
    description: 'Explore library science foundations, information organisation and the daily work of modern libraries.',
    level: 'Beginner friendly',
    outcomes: ['Review essential library science terms', 'Understand basic cataloguing and classification', 'Explore digital information services'],
    modules: [
      { title: 'Library science foundations', lessons: ['Purpose, types and changing role of libraries', 'Core terms used in library and information science'] },
      { title: 'Cataloguing and classification', lessons: ['Describe and organise information resources', 'Introduction to classification systems'] },
      { title: 'Information sources and digital services', lessons: ['Reference sources and information discovery', 'Digital libraries and responsible access'] },
      { title: 'Library management and practice', lessons: ['Organise library services and collections', 'Review questions and prepare for the test'] },
    ],
  },
]

export function getCourseById(courseId: string | undefined) {
  return COURSE_CATALOG.find((course) => course.id === courseId)
}

export function getCourseLessons(course: Course) {
  return course.modules.flatMap((module, moduleIndex) =>
    module.lessons.map((title, lessonIndex) => ({
      id: `${course.id}-m${moduleIndex + 1}-l${lessonIndex + 1}`,
      title,
      moduleTitle: module.title,
      duration: lessonIndex === 0 ? '18 min' : '22 min',
      isPreview: moduleIndex === 0 && lessonIndex === 0,
    })),
  )
}
