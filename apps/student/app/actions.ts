"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { refresh, revalidatePath } from "next/cache";
import { approveParentRequest, changeEmail, changePassword, checkLogin, createStudent, deleteAccount, removeByParent, requestParentPermission, requestPasswordReset, resetPasswordWithToken, sendConfirmation, setTimezone } from "@lemmory/db/accounts";
import { isTimeZone, isUnder13 } from "@lemmory/core/days";
import { STARTER_LEVELS, type StarterLevel } from "@lemmory/core/starter";
import { MAX_ANSWER_LENGTH } from "@lemmory/core/grade";
import { currentUser, endSession, requester, startSession, trialSource } from "@lemmory/db/auth";
import { LIMIT_MESSAGE, isLimited, noteAttempt, tooFast } from "@lemmory/db/limits";
import { PASSWORD_MIN } from "@lemmory/db/password";
import { checkoutStudent, startStudentTrial } from "@lemmory/db/billing";
import {
  type Mode,
  ReviewError,
  addStarterDeck,
  addToDeck,
  answerPick,
  canStudentReview,
  answerRecall,
  answerSolve,
  classPermissionProblem,
  findClassByCode,
  finishIfEmpty,
  joinClass,
  leaveClass,
  renameStudent,
  schoolPermissionOnly,
  studentClasses,
  promptFor,
  removeFromDeck,
} from "@lemmory/db/student";

// Server actions are public endpoints: every one checks the session and its arguments.

export type FormState = { error?: string; ok?: string; values?: Record<string, string>; school?: boolean } | undefined;

async function me() {
  const user = await currentUser("student");
  if (!user) throw new ReviewError("Signed out. Log in again.");
  return user.id;
}

/** The student, if a trial, payment or class covers them. Cards and the deck are locked otherwise. */
async function unlocked() {
  const id = await me();
  if (!(await canStudentReview(id))) throw new ReviewError("Your free trial has ended. Go to Plan & classes to keep going.");
  return id;
}

/** Like unlocked(), and also slows down a script that sends answers faster than anyone can type. */
async function answeringId() {
  const id = await unlocked();
  if (tooFast(`answers:${id}`)) throw new ReviewError("You're going too fast. Wait a moment and try again.");
  return id;
}

const str = (v: unknown, max = 200): string => {
  if (typeof v !== "string" || v.length > max) throw new ReviewError("Bad request");
  return v;
};
const strs = (v: unknown, maxLength: number, maxItems = 8): string[] => {
  if (!Array.isArray(v) || v.length > maxItems) throw new ReviewError("Bad request");
  return v.map((x) => str(x, maxLength));
};
/** Typed answers (formulas and numbers) and the ids of picked formulas, each with a sensible length cap. */
const answers = (v: unknown) => strs(v, MAX_ANSWER_LENGTH);
const ids = (v: unknown) => strs(v, 80);
const mode = (v: unknown): Mode => {
  if (v !== "review" && v !== "practice") throw new ReviewError("Bad request");
  return v;
};
const field = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) && v.length <= 200;
/** The browser's time zone from the sign-up or login form, if it's a real one. */
const zoneField = (fd: FormData) => {
  const tz = field(fd, "timezone");
  return tz && tz.length < 64 && isTimeZone(tz) ? tz : undefined;
};

// ── accounts ──

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const username = field(fd, "username");
  const { ip } = await requester();
  // Counted per account and network, so a stranger can't lock a student out of their own account.
  if (await isLimited("loginAccount", `student:${username}:${ip}`) || (await isLimited("loginAccountAny", `student:${username}`))) return { error: LIMIT_MESSAGE.loginAccount, values: { username } };
  if (await isLimited("loginNetwork", ip)) return { error: LIMIT_MESSAGE.loginNetwork, values: { username } };
  const id = await checkLogin("student", username, String(fd.get("password") ?? ""));
  if (!id) {
    await noteAttempt("loginAccount", `student:${username}:${ip}`);
    await noteAttempt("loginAccountAny", `student:${username}`);
    await noteAttempt("loginNetwork", ip);
    // The same answer whether or not the username exists, so logging in can't be used to find out.
    return { error: "That username and password don't match an account.", values: { username } };
  }
  const tz = zoneField(fd);
  if (tz) await setTimezone(id, tz);
  await forgetAge();
  await startSession(id, "student");
  redirect("/");
}

/**
 * Remembers an under-13 birthday for a day. "1" is an answer that can be corrected once, for a slip
 * in the year list; "back" means it was; "2" is a second under-13 answer, which can't be changed.
 */
const UNDER_13_COOKIE = "lemmory_under13";
const setUnder13 = async (value: string) =>
  (await cookies()).set(UNDER_13_COOKIE, value, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 86_400 });
const under13Answer = async () => (await cookies()).get(UNDER_13_COOKIE)?.value;

/** Returns whether the answer can still be corrected. */
export async function noteUnder13() {
  const was = await under13Answer();
  const now = was === "back" || was === "2" ? "2" : "1";
  await setUnder13(now);
  return now === "1";
}
/** A finished sign-up, a login or a logout ends the age check, so the next person on this device starts fresh. */
const forgetAge = async () => (await cookies()).delete(UNDER_13_COOKIE);

export async function changeBirthday() {
  if ((await under13Answer()) === "1") await setUnder13("back");
}
const SCHOOL_ONLY = "Your school's permission covers your school's classes. Ask a parent to email support@lemmory.com.";

/**
 * Student sign-up. With a class code the student joins that class. "On your own" (own=1)
 * skips the code; they land on My classes to get the individual plan. Under 13, the class needs a
 * school's approval; otherwise we keep only a first name and a parent's email, and the parent
 * finishes the account from their email. The birthday itself is never stored.
 */
export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const onOwn = fd.get("own") === "1";
  const birthYear = Number(field(fd, "birthYear"));
  const birthMonth = Number(field(fd, "birthMonth"));
  const answer = await under13Answer();
  const under13 = answer === "1" || answer === "2" || (birthYear > 0 && birthMonth > 0 && isUnder13(birthYear, birthMonth));
  const values = {
    code: field(fd, "code").toUpperCase(),
    firstName: field(fd, "firstName"),
    lastName: field(fd, "lastName"),
    username: field(fd, "username").toLowerCase(),
    email: field(fd, "email").toLowerCase(),
    parentEmail: field(fd, "parentEmail").toLowerCase(),
    birthYear: field(fd, "birthYear"),
    birthMonth: field(fd, "birthMonth"),
  };
  const name = `${values.firstName} ${values.lastName}`.trim();
  const password = String(fd.get("password") ?? "");
  let school = false;
  const fail = (error: string) => ({ error, values, school });
  if (!under13 && !(birthYear > 0 && birthMonth > 0)) return fail("Enter your birth month and year.");
  const { ip, device } = await requester();
  if ((await isLimited("signup", device)) || (await isLimited("signupNetwork", ip))) return fail(LIMIT_MESSAGE.signup);
  if (!onOwn && ((await isLimited("classCode", device)) || (await isLimited("classCodeNetwork", ip)))) return fail(LIMIT_MESSAGE.classCode);
  const klass = onOwn ? null : await findClassByCode(values.code);
  if (!onOwn && !klass) {
    await noteAttempt("classCode", device);
    await noteAttempt("classCodeNetwork", ip);
    return fail("No class has that code. Check with your teacher.");
  }
  if (under13) {
    await noteUnder13();
    school = Boolean(klass?.schoolApprovedAt);
    if (!school) {
      if (!/^[\p{L}\p{M}' -]{1,40}$/u.test(values.firstName)) return fail("Enter your first name.");
      if (!validEmail(values.parentEmail)) return fail("Enter your parent or guardian's email.");
      const problem = await requestParentPermission(values.firstName, values.parentEmail, klass?.id, zoneField(fd));
      if (problem) return fail(problem);
      await noteAttempt("signup", device);
      await noteAttempt("signupNetwork", ip);
      return { ok: values.parentEmail };
    }
    // They started on the parent form, and this class turned out to be covered by the school.
    if (!fd.has("username")) return { school, values };
  }
  if (!values.firstName || !values.lastName || name.length > 60) return fail("Enter your first and last name.");
  if (!/^[a-z0-9_.-]{3,30}$/.test(values.username)) return fail("Usernames are 3–30 letters, numbers, dots, dashes or underscores.");
  if (!validEmail(values.email)) return fail("Enter a valid email. A parent's works.");
  if (password.length < PASSWORD_MIN || password.length > 200) return fail(`Passwords need at least ${PASSWORD_MIN} characters.`);
  const id = await createStudent(name, values.username, password, zoneField(fd), values.email, school ? { consent: "school" } : undefined);
  if (!id) return fail("That username is taken. Try another.");
  await sendConfirmation(id, "student", values.email);
  await noteAttempt("signup", device);
  await noteAttempt("signupNetwork", ip);
  if (klass) await joinClass(id, klass.id);
  await forgetAge();
  await startSession(id, "student");
  // Home sends them to Plan & classes first if nothing covers them yet.
  redirect("/");
}

/** A parent agrees from their email and sets up the account. */
export async function approveChild(token: string, _: FormState, fd: FormData): Promise<FormState> {
  const values = { lastName: field(fd, "lastName"), username: field(fd, "username").toLowerCase(), signature: field(fd, "signature") };
  const password = String(fd.get("password") ?? "");
  const fail = (error: string) => ({ error, values });
  if (fd.get("agree") !== "on") return fail("Tick the box to give your permission.");
  if (!/\S\s+\S/.test(values.signature) || values.signature.length > 80) return fail("Type your full name to sign.");
  if (!values.lastName || values.lastName.length > 40) return fail("Enter their last name.");
  if (!/^[a-z0-9_.-]{3,30}$/.test(values.username)) return fail("Usernames are 3–30 letters, numbers, dots, dashes or underscores.");
  if (password.length < PASSWORD_MIN || password.length > 200) return fail(`Passwords need at least ${PASSWORD_MIN} characters.`);
  const done = await approveParentRequest(str(token), values.lastName, values.username, password, values.signature);
  if (!done) return fail("This link has expired. Ask your child to sign up again.");
  if (done === "taken") return fail("That username is taken. Try another.");
  if (done.classId) await joinClass(done.id, done.classId);
  return { ok: `${done.firstName} can now log in with the username ${values.username}.` };
}

/** A parent takes back permission, from the link in their follow-up email. */
export async function removeChild(token: string) {
  await removeByParent(str(token));
  redirect("/parent/remove?done=1");
}

const CLASS_COOKIE = "lemmory_class";
const showClass = async (classId: string) =>
  (await cookies()).set(CLASS_COOKIE, classId, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 365 * 86_400 });

/** A signed-in student joins another class, and the app switches to it. */
export async function joinWithCode(_: FormState, fd: FormData): Promise<FormState> {
  const studentId = await me();
  const code = field(fd, "code").toUpperCase();
  const { ip, device } = await requester();
  if ((await isLimited("classCode", studentId, device)) || (await isLimited("classCodeNetwork", ip))) return { error: LIMIT_MESSAGE.classCode, values: { code } };
  const klass = await findClassByCode(code);
  if (!klass) {
    await noteAttempt("classCode", studentId, device);
    await noteAttempt("classCodeNetwork", ip);
    return { error: "No class has that code. Check with your teacher.", values: { code } };
  }
  const blocked = await classPermissionProblem(studentId, klass);
  if (blocked) return { error: blocked, values: { code } };
  await joinClass(studentId, klass.id);
  await showClass(klass.id);
  redirect("/");
}

/** Show a different one of the student's classes (leaderboard, contest). Their deck is shared. */
export async function switchClass(classId: unknown) {
  const studentId = await me();
  const id = str(classId);
  if (!(await studentClasses(studentId)).some((c) => c.id === id)) throw new ReviewError("Not in that class");
  await showClass(id);
  refresh();
}

/** Leave one of the student's classes. Their deck and progress stay. */
export async function leaveClassAction(classId: unknown) {
  const studentId = await me();
  await leaveClass(studentId, str(classId));
  (await cookies()).delete(CLASS_COOKIE);
  revalidatePath("/", "layout");
  redirect("/class");
}

/** Start the free trial of the individual plan. One per person: see trialProblem in billing. */
export async function startTrialAction(): Promise<FormState> {
  if (await schoolPermissionOnly(await me())) return { error: SCHOOL_ONLY };
  const error = await startStudentTrial(await me(), await trialSource());
  if (error) return { error };
  // The sidebar unlocks too, so re-render the layout, not just the page.
  revalidatePath("/", "layout");
  // Home, where a student with an empty deck picks a starter deck.
  redirect("/");
}

/** Simulated checkout for the individual plan, with a parent or guardian for the receipt. Nothing is charged. */
export async function buyStudentPlan(_: FormState, fd: FormData): Promise<FormState> {
  const values = { billingName: field(fd, "billingName"), billingEmail: field(fd, "billingEmail") };
  if (values.billingName.length < 2 || values.billingName.length > 80) return { error: "Enter a parent or guardian's name.", values };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.billingEmail) || values.billingEmail.length > 200) return { error: "Enter a valid email for the receipt.", values };
  if (await schoolPermissionOnly(await me())) return { error: SCHOOL_ONLY, values };
  await checkoutStudent(await me(), values.billingName, values.billingEmail);
  revalidatePath("/", "layout");
  redirect("/");
}

/** Fix the name shown to teachers and classmates. */
export async function renameMe(_: FormState, fd: FormData): Promise<FormState> {
  const id = await me();
  const name = field(fd, "name");
  if (name.length < 2 || name.length > 60) return { error: "Enter your first and last name." };
  await renameStudent(id, name);
  revalidatePath("/", "layout");
  return { ok: "Saved." };
}

/** Add or change the contact email. It's confirmed by a link, so nothing changes until that's clicked. */
export async function changeMyEmail(_: FormState, fd: FormData): Promise<FormState> {
  const id = await me();
  if (await isLimited("emailSend", id)) return { error: LIMIT_MESSAGE.emailSend };
  const email = field(fd, "email");
  if (!validEmail(email)) return { error: "Enter a valid email. A parent's works." };
  await noteAttempt("emailSend", id);
  const error = await changeEmail(id, "student", email, String(fd.get("password") ?? ""));
  if (error) return { error };
  revalidatePath("/", "layout");
  return { ok: "Link sent. Check that inbox, and its spam folder." };
}

/** Send the confirmation link again. */
export async function resendConfirmation(): Promise<FormState> {
  const user = await currentUser("student");
  if (!user?.contactEmail) return { error: "Add your email on the Account page." };
  if (await isLimited("emailSend", user.id)) return { error: LIMIT_MESSAGE.emailSend };
  await noteAttempt("emailSend", user.id);
  await sendConfirmation(user.id, "student", user.contactEmail);
  return { ok: "Sent." };
}

/** Email a reset link. The answer is the same whether or not the account exists. */
export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  const login = field(fd, "login");
  const { ip } = await requester();
  if ((await isLimited("resetLogin", `student:${login}`)) || (await isLimited("resetNetwork", ip))) return { error: LIMIT_MESSAGE.resetLogin, values: { login } };
  await noteAttempt("resetLogin", `student:${login}`);
  await noteAttempt("resetNetwork", ip);
  await requestPasswordReset("student", login);
  return { ok: "If that matches an account with a confirmed email, a link is on its way. Check your spam folder too." };
}

/** Set a new password from an emailed link, then log in. */
export async function resetPassword(token: string, _: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  if (password.length < PASSWORD_MIN || password.length > 200) return { error: `Passwords need at least ${PASSWORD_MIN} characters.` };
  if (password !== String(fd.get("confirm") ?? "")) return { error: "Those two passwords don't match." };
  const id = await resetPasswordWithToken(str(token), "student", password);
  if (!id) return { error: "This link doesn't work anymore. Ask for a new one." };
  await forgetAge();
  await startSession(id, "student");
  redirect("/");
}

/** Change the signed-in user's password (the current one is needed); other devices are signed out. */
export async function changeMyPassword(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser("student");
  if (!user) redirect("/login");
  const key = `student:${user.username}`;
  if (await isLimited("loginAccount", key)) return { error: LIMIT_MESSAGE.loginAccount };
  const next = String(fd.get("next") ?? "");
  if (next.length < PASSWORD_MIN || next.length > 200) return { error: `Passwords need at least ${PASSWORD_MIN} characters.` };
  if (!(await changePassword(user.id, String(fd.get("current") ?? ""), next))) {
    await noteAttempt("loginAccount", key);
    return { error: "Your current password isn't right." };
  }
  await startSession(user.id, "student");
  return { ok: "Password changed." };
}

/** Delete the student's account and everything in it, after checking their password. */
export async function deleteMyAccount(_: FormState, fd: FormData): Promise<FormState> {
  const user = await currentUser("student");
  if (!user) redirect("/login");
  // Wrong passwords here count toward the same lock as logins.
  const key = `student:${user.username}`;
  if (await isLimited("loginAccount", key)) return { error: LIMIT_MESSAGE.loginAccount };
  if (!(await deleteAccount(user.id, String(fd.get("confirm") ?? "")))) {
    await noteAttempt("loginAccount", key);
    return { error: "That password isn't right." };
  }
  await endSession("student");
  redirect("/login?deleted=1");
}

export async function logout() {
  await forgetAge();
  await endSession("student");
  redirect("/login");
}

// ── review ──

export async function getPrompt(formulaId: unknown, m: unknown) {
  return promptFor(await me(), str(formulaId), mode(m));
}

export async function checkRecall(formulaId: unknown, inputs: unknown, m: unknown, typoUsed: unknown) {
  const r = await answerRecall(await answeringId(), str(formulaId), answers(inputs), mode(m), typoUsed === true);
  if (r.outcome?.finished) refresh();
  return r;
}

export async function checkPick(formulaId: unknown, problemId: unknown, picked: unknown, m: unknown) {
  const r = await answerPick(await answeringId(), str(formulaId), str(problemId), ids(picked), mode(m));
  if (r.outcome?.finished) refresh();
  return r;
}

export async function checkSolve(formulaId: unknown, problemId: unknown, picked: unknown, input: unknown, m: unknown) {
  const r = await answerSolve(await answeringId(), str(formulaId), str(problemId), ids(picked), str(input, MAX_ANSWER_LENGTH), mode(m));
  if (r.outcome?.finished) refresh();
  return r;
}

export async function markDone() {
  await finishIfEmpty(await unlocked());
  refresh();
}

// ── deck ──

export async function addCard(formulaId: unknown) {
  await addToDeck(await unlocked(), str(formulaId));
  refresh();
}

export async function startDeck(level: unknown) {
  if (!STARTER_LEVELS.includes(level as StarterLevel)) throw new ReviewError("Bad request");
  await addStarterDeck(await unlocked(), level as StarterLevel);
  refresh();
}

export async function removeCard(formulaId: unknown) {
  await removeFromDeck(await unlocked(), str(formulaId));
  refresh();
}
