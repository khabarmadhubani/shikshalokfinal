import { db, usersTable, coursesTable, testsTable, testQuestionsTable, courseLessonsTable } from "@workspace/db";
import { logger } from "./lib/logger";

export async function seed() {
  try {
    const existingUsers = await db.select().from(usersTable).limit(1);
    const isFirstSeed = existingUsers.length === 0;

    if (isFirstSeed) {
      const users = [
        { name: "Priya Sharma", email: "priya@example.com", role: "student", status: "active", xp: 3450, level: 7, streakDays: 14, enrolledCourses: 4, passwordHash: "hash" },
        { name: "Rahul Verma", email: "rahul@example.com", role: "student", status: "active", xp: 5200, level: 10, streakDays: 21, enrolledCourses: 6, passwordHash: "hash" },
        { name: "Dr. Ananya Singh", email: "ananya@example.com", role: "educator", status: "active", xp: 12000, level: 24, streakDays: 45, enrolledCourses: 0, passwordHash: "hash" },
        { name: "Arjun Patel", email: "arjun@example.com", role: "student", status: "active", xp: 1800, level: 4, streakDays: 7, enrolledCourses: 2, passwordHash: "hash" },
        { name: "Kavya Nair", email: "kavya@example.com", role: "student", status: "suspended", xp: 900, level: 2, streakDays: 0, enrolledCourses: 1, passwordHash: "hash" },
        { name: "Prof. Raj Kumar", email: "raj@example.com", role: "educator", status: "active", xp: 8500, level: 17, streakDays: 30, enrolledCourses: 0, passwordHash: "hash" },
        { name: "Admin User", email: "admin@shikshaalok.com", role: "admin", status: "active", xp: 99999, level: 99, streakDays: 365, enrolledCourses: 0, passwordHash: "hash" },
      ];
      const courses = [
        { title: "Complete Mathematics for JEE 2025", instructor: "Dr. Priya Sharma", category: "Mathematics", status: "published", rating: 4.9, studentsCount: 45200, lessonsCount: 180, duration: "120h 30m", price: 2999, isFree: false, isPremium: true, tags: ["JEE", "Mathematics", "Calculus"], description: "Comprehensive JEE Mathematics covering all chapters with detailed solutions and 500+ practice problems.", revenue: 87500 },
        { title: "Physics Mechanics Mastery", instructor: "Prof. Raj Kumar", category: "Physics", status: "published", rating: 4.8, studentsCount: 32100, lessonsCount: 140, duration: "90h 15m", price: 1999, isFree: false, isPremium: false, tags: ["Physics", "Mechanics", "NEET"], description: "Master Newton laws, work-energy theorem, and rotational dynamics.", revenue: 54000 },
        { title: "Organic Chemistry Fundamentals", instructor: "Dr. Ananya Singh", category: "Chemistry", status: "published", rating: 4.7, studentsCount: 28500, lessonsCount: 120, duration: "80h 0m", price: 1499, isFree: false, isPremium: false, tags: ["Chemistry", "Organic", "NEET"], description: "In-depth organic chemistry with reaction mechanisms and named reactions.", revenue: 42000 },
        { title: "Python for Data Science", instructor: "Rahul Gupta", category: "CS", status: "published", rating: 4.6, studentsCount: 18200, lessonsCount: 95, duration: "60h 0m", price: 0, isFree: true, isPremium: false, tags: ["Python", "Data Science", "CS"], description: "Free introductory Python programming course covering basics through data analysis.", revenue: 0 },
        { title: "Biology Cell Theory & Genetics", instructor: "Dr. Sunita Rao", category: "Biology", status: "draft", rating: 0, studentsCount: 0, lessonsCount: 60, duration: "45h 0m", price: 999, isFree: false, isPremium: false, tags: ["Biology", "NEET", "Genetics"], description: "Complete NEET Biology covering cell biology and genetics.", revenue: 0 },
        { title: "English Grammar Masterclass", instructor: "Ms. Prerna Shah", category: "English", status: "pending", rating: 4.5, studentsCount: 5400, lessonsCount: 50, duration: "30h 0m", price: 499, isFree: false, isPremium: false, tags: ["English", "Grammar"], description: "Advanced English grammar and writing skills for competitive exams.", revenue: 2700 },
      ];
      const tests = [
        { title: "JEE Main Full Mock Test - Set 1", subject: "Physics, Chemistry, Mathematics", questionCount: 90, duration: 180, difficulty: "hard", negativeMarking: true, maxScore: 300, attemptedBy: 12400, avgScore: 187, status: "active" },
        { title: "NEET Biology Quick Test", subject: "Biology", questionCount: 45, duration: 45, difficulty: "medium", negativeMarking: true, maxScore: 180, attemptedBy: 8200, avgScore: 120, status: "active" },
        { title: "Mathematics Speed Test", subject: "Mathematics", questionCount: 30, duration: 30, difficulty: "easy", negativeMarking: false, maxScore: 90, attemptedBy: 5600, avgScore: 65, status: "active" },
        { title: "Chemistry Inorganic Test", subject: "Chemistry", questionCount: 60, duration: 60, difficulty: "medium", negativeMarking: true, maxScore: 240, attemptedBy: 3200, avgScore: 155, status: "draft" },
      ];

      for (const u of users) await db.insert(usersTable).values(u);
      const insertedCourses = await Promise.all(courses.map((c) => db.insert(coursesTable).values(c).returning()));
      const insertedTests = await Promise.all(tests.map((t) => db.insert(testsTable).values(t).returning()));
      const courseIds = insertedCourses.map((r) => r[0].id);
      const testIds = insertedTests.map((r) => r[0].id);
      await seedLessons(courseIds);
      await seedQuestions(testIds);
      logger.info("Database seeded successfully!");
    } else {
      const existingCourses = await db.select().from(coursesTable).limit(1);
      const existingTests = await db.select().from(testsTable).limit(1);
      const existingQuestions = await db.select().from(testQuestionsTable).limit(1);
      const existingLessons = await db.select().from(courseLessonsTable).limit(1);

      let courseIds: number[] = [];
      let testIds: number[] = [];

      if (existingCourses.length === 0) {
        const courses = [
          { title: "Complete Mathematics for JEE 2025", instructor: "Dr. Priya Sharma", category: "Mathematics", status: "published", rating: 4.9, studentsCount: 45200, lessonsCount: 180, duration: "120h 30m", price: 2999, isFree: false, isPremium: true, tags: ["JEE", "Mathematics", "Calculus"], description: "Comprehensive JEE Mathematics covering all chapters with detailed solutions and 500+ practice problems.", revenue: 87500 },
          { title: "Physics Mechanics Mastery", instructor: "Prof. Raj Kumar", category: "Physics", status: "published", rating: 4.8, studentsCount: 32100, lessonsCount: 140, duration: "90h 15m", price: 1999, isFree: false, isPremium: false, tags: ["Physics", "Mechanics", "NEET"], description: "Master Newton laws, work-energy theorem, and rotational dynamics.", revenue: 54000 },
          { title: "Organic Chemistry Fundamentals", instructor: "Dr. Ananya Singh", category: "Chemistry", status: "published", rating: 4.7, studentsCount: 28500, lessonsCount: 120, duration: "80h 0m", price: 1499, isFree: false, isPremium: false, tags: ["Chemistry", "Organic", "NEET"], description: "In-depth organic chemistry with reaction mechanisms and named reactions.", revenue: 42000 },
          { title: "Python for Data Science", instructor: "Rahul Gupta", category: "CS", status: "published", rating: 4.6, studentsCount: 18200, lessonsCount: 95, duration: "60h 0m", price: 0, isFree: true, isPremium: false, tags: ["Python", "Data Science", "CS"], description: "Free introductory Python programming course covering basics through data analysis.", revenue: 0 },
          { title: "Biology Cell Theory & Genetics", instructor: "Dr. Sunita Rao", category: "Biology", status: "draft", rating: 0, studentsCount: 0, lessonsCount: 60, duration: "45h 0m", price: 999, isFree: false, isPremium: false, tags: ["Biology", "NEET", "Genetics"], description: "Complete NEET Biology covering cell biology and genetics.", revenue: 0 },
          { title: "English Grammar Masterclass", instructor: "Ms. Prerna Shah", category: "English", status: "pending", rating: 4.5, studentsCount: 5400, lessonsCount: 50, duration: "30h 0m", price: 499, isFree: false, isPremium: false, tags: ["English", "Grammar"], description: "Advanced English grammar and writing skills for competitive exams.", revenue: 2700 },
        ];
        const inserted = await Promise.all(courses.map((c) => db.insert(coursesTable).values(c).returning()));
        courseIds = inserted.map((r) => r[0].id);
        logger.info("Re-seeded missing courses.");
      } else {
        courseIds = (await db.select().from(coursesTable).orderBy(coursesTable.id)).map((c) => c.id);
      }

      if (existingTests.length === 0) {
        const tests = [
          { title: "JEE Main Full Mock Test - Set 1", subject: "Physics, Chemistry, Mathematics", questionCount: 90, duration: 180, difficulty: "hard", negativeMarking: true, maxScore: 300, attemptedBy: 12400, avgScore: 187, status: "active" },
          { title: "NEET Biology Quick Test", subject: "Biology", questionCount: 45, duration: 45, difficulty: "medium", negativeMarking: true, maxScore: 180, attemptedBy: 8200, avgScore: 120, status: "active" },
          { title: "Mathematics Speed Test", subject: "Mathematics", questionCount: 30, duration: 30, difficulty: "easy", negativeMarking: false, maxScore: 90, attemptedBy: 5600, avgScore: 65, status: "active" },
          { title: "Chemistry Inorganic Test", subject: "Chemistry", questionCount: 60, duration: 60, difficulty: "medium", negativeMarking: true, maxScore: 240, attemptedBy: 3200, avgScore: 155, status: "draft" },
        ];
        const inserted = await Promise.all(tests.map((t) => db.insert(testsTable).values(t).returning()));
        testIds = inserted.map((r) => r[0].id);
        logger.info("Re-seeded missing tests.");
      } else {
        testIds = (await db.select().from(testsTable).orderBy(testsTable.id)).map((t) => t.id);
      }

      if (existingQuestions.length === 0 && testIds.length > 0) {
        await seedQuestions(testIds);
        logger.info("Seeded test questions.");
      }
      if (existingLessons.length === 0 && courseIds.length > 0) {
        await seedLessons(courseIds);
        logger.info("Seeded course lessons.");
      }
      if (existingCourses.length > 0 && existingTests.length > 0 && existingQuestions.length > 0 && existingLessons.length > 0) {
        logger.info("Database already seeded, skipping.");
      }
    }
  } catch (err) {
    logger.error({ err }, "Seed failed");
  }
}

async function seedQuestions(testIds: number[]) {
  const questions: Array<{ testId: number; text: string; options: string[]; correctIndex: number; explanation?: string; subject?: string; orderIndex: number }> = [];
  if (testIds[0]) {
    questions.push(
      { testId: testIds[0], text: "What is the derivative of sin(x)?", options: ["cos(x)", "-cos(x)", "-sin(x)", "tan(x)"], correctIndex: 0, explanation: "The derivative of sin(x) is cos(x) by definition.", subject: "Mathematics", orderIndex: 0 },
      { testId: testIds[0], text: "A body of mass 10 kg moves at 5 m/s. What is its kinetic energy?", options: ["50 J", "125 J", "25 J", "250 J"], correctIndex: 1, explanation: "KE = ½mv² = ½ × 10 × 25 = 125 J", subject: "Physics", orderIndex: 1 },
      { testId: testIds[0], text: "What is the hybridization of carbon in ethylene (C₂H₄)?", options: ["sp³", "sp²", "sp", "dsp²"], correctIndex: 1, explanation: "Carbon in ethylene forms a double bond and is sp² hybridized.", subject: "Chemistry", orderIndex: 2 },
      { testId: testIds[0], text: "Acceleration due to gravity on Earth's surface is approximately:", options: ["8.9 m/s²", "9.8 m/s²", "10.8 m/s²", "11.2 m/s²"], correctIndex: 1, explanation: "g ≈ 9.8 m/s² at Earth's surface.", subject: "Physics", orderIndex: 3 },
      { testId: testIds[0], text: "∫e^x dx = ?", options: ["e^x + C", "xe^x + C", "e^(x+1)/(x+1) + C", "e^x/x + C"], correctIndex: 0, explanation: "The integral of e^x is e^x + C.", subject: "Mathematics", orderIndex: 4 },
      { testId: testIds[0], text: "Which of the following is an aromatic compound?", options: ["Cyclohexane", "Benzene", "Cyclopentane", "1-Hexene"], correctIndex: 1, explanation: "Benzene has 6π electrons and satisfies Hückel's rule.", subject: "Chemistry", orderIndex: 5 },
    );
  }
  if (testIds[1]) {
    questions.push(
      { testId: testIds[1], text: "Which organelle is known as the powerhouse of the cell?", options: ["Nucleus", "Ribosome", "Mitochondria", "Golgi apparatus"], correctIndex: 2, explanation: "Mitochondria produces ATP through cellular respiration.", subject: "Biology", orderIndex: 0 },
      { testId: testIds[1], text: "DNA replication is said to be:", options: ["Conservative", "Semi-conservative", "Dispersive", "Non-conservative"], correctIndex: 1, explanation: "Each new molecule has one old and one new strand — semi-conservative.", subject: "Biology", orderIndex: 1 },
      { testId: testIds[1], text: "Which type of cell division occurs in somatic cells?", options: ["Meiosis I", "Meiosis II", "Mitosis", "Amitosis"], correctIndex: 2, explanation: "Mitosis produces identical daughter cells in somatic cells.", subject: "Biology", orderIndex: 2 },
      { testId: testIds[1], text: "Photosynthesis takes place in:", options: ["Mitochondria", "Nucleus", "Chloroplasts", "Ribosomes"], correctIndex: 2, explanation: "Chloroplasts contain chlorophyll for photosynthesis.", subject: "Biology", orderIndex: 3 },
      { testId: testIds[1], text: "Which blood group is the universal donor?", options: ["AB+", "O-", "A+", "B-"], correctIndex: 1, explanation: "O- red blood cells can be given to anyone.", subject: "Biology", orderIndex: 4 },
    );
  }
  if (testIds[2]) {
    questions.push(
      { testId: testIds[2], text: "sin(90°) = ?", options: ["0", "1", "√2/2", "√3/2"], correctIndex: 1, explanation: "sin(90°) = 1 on the unit circle.", subject: "Mathematics", orderIndex: 0 },
      { testId: testIds[2], text: "Sum of interior angles in a triangle?", options: ["90°", "180°", "270°", "360°"], correctIndex: 1, explanation: "Interior angles of any triangle always sum to 180°.", subject: "Mathematics", orderIndex: 1 },
      { testId: testIds[2], text: "f(x) = x², then f'(x) = ?", options: ["2x²", "x", "2x", "x/2"], correctIndex: 2, explanation: "d/dx(x²) = 2x by the power rule.", subject: "Mathematics", orderIndex: 2 },
      { testId: testIds[2], text: "log₁₀(1000) = ?", options: ["2", "3", "4", "10"], correctIndex: 1, explanation: "log₁₀(10³) = 3.", subject: "Mathematics", orderIndex: 3 },
      { testId: testIds[2], text: "Which of the following is a prime number?", options: ["1", "4", "9", "13"], correctIndex: 3, explanation: "13 is divisible only by 1 and itself.", subject: "Mathematics", orderIndex: 4 },
    );
  }
  if (testIds[3]) {
    questions.push(
      { testId: testIds[3], text: "Electronic configuration of Na (Z=11)?", options: ["2,8,1", "2,8,2", "2,7,2", "2,9"], correctIndex: 0, explanation: "Na: 1s²2s²2p⁶3s¹ → shells: 2,8,1", subject: "Chemistry", orderIndex: 0 },
      { testId: testIds[3], text: "Acid present in vinegar?", options: ["HCl", "Citric acid", "Acetic acid", "H₂SO₄"], correctIndex: 2, explanation: "Vinegar contains acetic acid (CH₃COOH).", subject: "Chemistry", orderIndex: 1 },
      { testId: testIds[3], text: "pH of a neutral solution at 25°C?", options: ["0", "7", "14", "6"], correctIndex: 1, explanation: "Neutral solution has equal H⁺ and OH⁻, giving pH = 7.", subject: "Chemistry", orderIndex: 2 },
    );
  }
  for (const q of questions) await db.insert(testQuestionsTable).values(q);
}

/* ── Direct MP4 video URLs (hosted on Google's public CDN) ── */
const MP4 = {
  bigBuck:     "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4",
  elephants:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4",
  forBigger:   "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
  subRip:      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubRip.mp4",
  tears:       "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4",
  forFun:      "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
  forJoyrides: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
  subwaySurf:  "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/VolkswagenGTIReview.mp4",
};

async function seedLessons(courseIds: number[]) {
  type LessonRow = { courseId: number; title: string; type: "video" | "pdf" | "quiz"; videoUrl?: string; pdfUrl?: string; duration: string; orderIndex: number };
  const lessons: LessonRow[] = [];
  if (courseIds[0]) {
    lessons.push(
      { courseId: courseIds[0], title: "Introduction to JEE Mathematics", type: "video", videoUrl: MP4.bigBuck, duration: "12:30", orderIndex: 0 },
      { courseId: courseIds[0], title: "Limits & Continuity Concepts", type: "video", videoUrl: MP4.elephants, duration: "18:45", orderIndex: 1 },
      { courseId: courseIds[0], title: "Derivatives - Core Techniques", type: "video", videoUrl: MP4.forBigger, duration: "22:10", orderIndex: 2 },
      { courseId: courseIds[0], title: "Calculus Formula Sheet", type: "pdf", pdfUrl: "https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf", duration: "4 pages", orderIndex: 3 },
      { courseId: courseIds[0], title: "Calculus Practice Quiz", type: "quiz", duration: "30:00", orderIndex: 4 },
      { courseId: courseIds[0], title: "Integration Techniques", type: "video", videoUrl: MP4.tears, duration: "25:00", orderIndex: 5 },
    );
  }
  if (courseIds[1]) {
    lessons.push(
      { courseId: courseIds[1], title: "Newton's Laws of Motion", type: "video", videoUrl: MP4.forFun, duration: "15:20", orderIndex: 0 },
      { courseId: courseIds[1], title: "Work, Energy & Power", type: "video", videoUrl: MP4.forJoyrides, duration: "19:30", orderIndex: 1 },
      { courseId: courseIds[1], title: "Mechanics Formula Booklet", type: "pdf", pdfUrl: "https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf", duration: "8 pages", orderIndex: 2 },
      { courseId: courseIds[1], title: "Chapter Test - Mechanics", type: "quiz", duration: "45:00", orderIndex: 3 },
    );
  }
  if (courseIds[2]) {
    lessons.push(
      { courseId: courseIds[2], title: "IUPAC Nomenclature", type: "video", videoUrl: MP4.subwaySurf, duration: "16:00", orderIndex: 0 },
      { courseId: courseIds[2], title: "Reaction Mechanisms", type: "video", videoUrl: MP4.bigBuck, duration: "21:30", orderIndex: 1 },
      { courseId: courseIds[2], title: "Named Reactions Guide", type: "pdf", pdfUrl: "https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf", duration: "10 pages", orderIndex: 2 },
      { courseId: courseIds[2], title: "Organic Chemistry Quiz", type: "quiz", duration: "30:00", orderIndex: 3 },
    );
  }
  if (courseIds[3]) {
    lessons.push(
      { courseId: courseIds[3], title: "Python Basics & Setup", type: "video", videoUrl: MP4.elephants, duration: "14:00", orderIndex: 0 },
      { courseId: courseIds[3], title: "Data Types & Variables", type: "video", videoUrl: MP4.forBigger, duration: "18:00", orderIndex: 1 },
      { courseId: courseIds[3], title: "Python Cheatsheet PDF", type: "pdf", pdfUrl: "https://www.w3.org/WAI/WCAG21/Techniques/pdf/pdf-sample.pdf", duration: "5 pages", orderIndex: 2 },
      { courseId: courseIds[3], title: "Python Practice Quiz", type: "quiz", duration: "20:00", orderIndex: 3 },
    );
  }
  for (const l of lessons) await db.insert(courseLessonsTable).values(l);
}
