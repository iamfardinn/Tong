// Log in and sign up, with an email and a password, for both portals.
// Live: Supabase email auth. Demo (npm run demo): two built-in accounts plus any
// accounts made on this device, kept in localStorage. Screens only use these.
import type { User } from "./types";
import { IS_LIVE } from "./store";

export type AuthError = "bad-login" | "not-teacher" | "email-taken" | "weak-password" | "confirm-email" | "network" | "wrong-password" | "same-password" | "link-expired" | "too-many";

/** The two test accounts in the demo. The live ones are made in Supabase (see supabase/006). */
export const DEMO_ACCOUNTS = {
  student: { email: "student@tong.test", password: "tong1234" },
  teacher: { email: "teacher@tong.test", password: "tong1234" },
};

const KEY = "tong-demo-accounts";
const CURRENT = "tong-demo-current"; // demo: which account is signed in, for "Change password"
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
    localStorage.setItem(CURRENT, email);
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
    localStorage.setItem(CURRENT, email);
    return a!.user;
  }
  const L = await import("./live");
  return L.logInWithEmail(email, password, portal);
}

// ---- Passwords ----

/** Read once, before anything else touches the address: did the person just open a reset-password email link?
 *  "ok" with the link's tokens, "expired" if Supabase says the link is old or used, or null. */
export const RECOVERY: { state: "ok"; tokens: { access_token: string; refresh_token: string } } | { state: "expired" } | null = (() => {
  if (typeof location === "undefined" || !location.hash) return null;
  const h = new URLSearchParams(location.hash.slice(1));
  if (h.get("type") === "recovery" && h.get("access_token") && h.get("refresh_token")) {
    history.replaceState(null, "", location.pathname + location.search); // keep the tokens out of the address bar
    return { state: "ok", tokens: { access_token: h.get("access_token")!, refresh_token: h.get("refresh_token")! } };
  }
  if (h.get("error_code") === "otp_expired" || (h.get("error") && /expired|invalid/i.test(h.get("error_description") ?? ""))) {
    history.replaceState(null, "", location.pathname + location.search);
    return { state: "expired" };
  }
  return null;
})();

/** "Forgot password?": email a reset link. In the demo nothing is sent. */
export async function sendResetLink(emailRaw: string): Promise<void> {
  const email = emailRaw.trim().toLowerCase();
  if (!IS_LIVE) return;
  const L = await import("./live");
  // the link comes back to the app's main page, which then asks for the new password
  return L.sendResetLink(email, location.origin + import.meta.env.BASE_URL);
}

/** The page opened from the email: save the new password and sign the person in. */
export async function setPasswordFromLink(password: string): Promise<User> {
  if (password.length < 8) fail("weak-password");
  if (RECOVERY?.state !== "ok") fail("link-expired");
  const L = await import("./live");
  return L.setPasswordFromLink((RECOVERY as { tokens: { access_token: string; refresh_token: string } }).tokens, password);
}

/** Profile → Change password: the old one first, then the new one. */
export async function changePassword(current: string, next: string): Promise<void> {
  if (next.length < 8) fail("weak-password");
  if (next === current) fail("same-password");
  if (!IS_LIVE) {
    const email = localStorage.getItem(CURRENT) ?? "";
    const a = demoAccounts()[email];
    if (!a || a.password !== current) fail("wrong-password");
    const mine = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    localStorage.setItem(KEY, JSON.stringify({ ...mine, [email]: { ...a!, password: next } }));
    return;
  }
  const L = await import("./live");
  return L.changePassword(current, next);
}

export function authMessage(code: unknown, bn: boolean): string {
  const m: Record<AuthError, [string, string]> = {
    "bad-login": ["ইমেইল বা পাসওয়ার্ড মিলছে না।", "That email and password don't match."],
    "not-teacher": ["এটা শিক্ষকের অ্যাকাউন্ট না। শিক্ষার্থীরা সাধারণ পেজ থেকে লগইন করো।", "This isn't a teacher account. Students log in on the main page."],
    "email-taken": ["এই ইমেইলে আগেই অ্যাকাউন্ট আছে। লগইন করো।", "There's already an account with this email. Log in instead."],
    "weak-password": ["পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।", "Use a password of at least 8 characters."],
    "confirm-email": ["ইমেইলে একটা লিংক পাঠানো হয়েছে। সেটায় চাপ দিয়ে তারপর লগইন করো।", "We sent you an email. Tap the link in it, then log in."],
    "wrong-password": ["এখনকার পাসওয়ার্ডটা ঠিক হয়নি।", "Your current password isn't right."],
    "same-password": ["নতুন পাসওয়ার্ড আগেরটা থেকে আলাদা হতে হবে।", "The new password must be different from the old one."],
    "link-expired": ["এই লিংকের মেয়াদ শেষ বা আগেই ব্যবহার হয়েছে। আবার \"পাসওয়ার্ড ভুলে গেছ?\" চাপো।", "This link has expired or was already used. Tap \"Forgot password?\" again."],
    "too-many": ["একটু আগেই লিংক পাঠানো হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করো।", "A link was sent a moment ago. Wait a little and try again."],
    network: ["কাজ হলো না। ইন্টারনেট দেখে আবার চেষ্টা করো।", "That didn't work. Check your internet and try again."],
  };
  const pair = m[(typeof code === "string" && code in m ? code : "network") as AuthError];
  return bn ? pair[0] : pair[1];
}
