const STUDENT_SESSION_KEY = "edu_student_user";

export interface StudentUser {
  id: string;
  name: string;
  lastName: string;
  email: string;
  mobile: string;
  role: string;
  xp: number;
  level: number;
  streakDays: number;
  avatar?: string;
  sessionToken?: string;
}

export function getStudentUser(): StudentUser | null {
  try {
    const raw = localStorage.getItem(STUDENT_SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearStudentUser() {
  localStorage.removeItem(STUDENT_SESSION_KEY);
}

export function saveStudentUser(user: StudentUser) {
  try {
    localStorage.setItem(STUDENT_SESSION_KEY, JSON.stringify(user));
  } catch { /* ignore */ }
}
