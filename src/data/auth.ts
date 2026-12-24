// Log in and sign up, with an email and a password, for both portals.
// Live: Supabase email auth. Demo (npm run demo): two built-in accounts plus any
// accounts made on this device, kept in localStorage. Screens only use these.
import type { User } from "./types";
import { IS_LIVE } from "./store";

export type AuthError = "bad-login" | "not-teacher" | "email-taken" | "weak-password" | "confirm-email" | "network";

/** The two test accounts in the demo. The live ones are made in Supabase (see supabase/006). */
export const DEMO_ACCOUNTS = {
  student: { email: "student@tong.test", password: "tong1234" },
  teacher: { email: "teacher@tong.test", password: "tong1234" },
};

const KEY = "tong-demo-accounts";
type Saved = Record<string, { password: string; user: User }>;
const seeded: Saved = {
  [DEMO_ACCOUNTS.student.email]: { password: DEMO_ACCOUNTS.student.password, user: { id: "me", name: "Mithila", role: "student", schoolId: "shapla", className: "Class 9", birthYear: 2006, classLevel: "9-10", group: "science" , chaPoints: 180} },
  [DEMO_ACCOUNTS.teacher.email]: { password: DEMO_ACCOUNTS.teacher.password, user: { id: "rahman", name: "Mr. Rahman", role: "teacher", schoolId: "shapla", birthYear: 1985, theme: "pitwall" } },
};
const demoAccounts = (): Saved => { try { return { ...seeded, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return seeded; } };

const fail = (code: AuthError): never => { throw code; };

/** Student portal: a new account. Returns the user, or "confirm-email" if Supabase wants the email confirmed first. */
export async function signUpStudent(p: { name: string; birthYear: number; email: string; password: string; classLevel?: string; group?: string }): Promise<User> {
  const email = p.email.trim().toLowerCase();
  if (p.password.length < 8) fail("weak-password");
  if (!IS_LIVE) {
    const all = demoAccounts();
    if (all[email]) fail("email-taken");
    const user: User = { id: "me", name: p.name, role: "student", schoolId: "shapla", className: "Class 9", birthYear: p.birthYear, classLevel: p.classLevel, group: p.group };
    const mine = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    localStorage.setItem(KEY, JSON.stringify({ ...mine, [email]: { password: p.password, user } }));
    return user;
  }
  const L = await import("./live");
  return L.signUpWithEmail(p.name, p.birthYear, email, p.password, { classLevel: p.classLevel, group: p.group });
}

/** Either portal. The teacher portal only lets teacher accounts in. */
export async function logIn(emailRaw: string, password: string, portal: "student" | "teacher"): Promise<User> {
  const email = emailRaw.trim().toLowerCase();
  if (!IS_LIVE) {
    const a = demoAccounts()[email];
    if (!a || a.password !== password) fail("bad-login");
    if (portal === "teacher" && a!.user.role !== "teacher") fail("not-teacher");
    return a!.user;
  }
  const L = await import("./live");
  return L.logInWithEmail(email, password, portal);
}

export function authMessage(code: unknown, bn: boolean): string {
  const m: Record<AuthError, [string, string]> = {
    "bad-login": ["ইমেইল বা পাসওয়ার্ড মিলছে না।", "That email and password don't match."],
    "not-teacher": ["এটা শিক্ষকের অ্যাকাউন্ট না। শিক্ষার্থীরা সাধারণ পেজ থেকে লগইন করো।", "This isn't a teacher account. Students log in on the main page."],
    "email-taken": ["এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করো।", "There's already an account with this email. Log in instead."],
    "weak-password": ["পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।", "Use a password of at least 8 characters."],
    "confirm-email": ["ইমেইলে একটা লিংক পাঠানো হয়েছে। সেটায় চাপ দিয়ে তারপর লগইন করো।", "We sent you an email. Tap the link in it, then log in."],
    network: ["কাজ হলো না। ইন্টারনেট দেখে আবার চেষ্টা করো।", "That didn't work. Check your internet and try again."],
  };
  const pair = m[(typeof code === "string" && code in m ? code : "network") as AuthError];
  return bn ? pair[0] : pair[1];
}
