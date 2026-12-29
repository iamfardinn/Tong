import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { SoundWatcher } from "./components/SoundWatcher";
import { MamaWatcher } from "./components/Mama";
import { loadTheme, themeOf } from "./themes";
import { useStore } from "./data/store";
import { Nav } from "./components/Nav";
import SignIn, { NewPassword } from "./screens/SignIn";
import { RECOVERY } from "./data/auth";
import ChatsSplit from "./screens/ChatsSplit";

// Everything past sign-in and the chat list loads on demand, to keep the first download small.
const Notes = lazy(() => import("./screens/Notes"));
const NoteView = lazy(() => import("./screens/NoteView"));
const Help = lazy(() => import("./screens/Help"));
const Practice = lazy(() => import("./screens/Practice"));
const Focus = lazy(() => import("./screens/Focus"));
const Cards = lazy(() => import("./screens/Cards"));
const Quiz = lazy(() => import("./screens/Quiz"));
const Planner = lazy(() => import("./screens/Planner"));
const ClassView = lazy(() => import("./screens/ClassView"));
const Welcome = lazy(() => import("./screens/Welcome"));
const Profile = lazy(() => import("./screens/Profile"));
const Syllabus = lazy(() => import("./screens/Syllabus"));
const TeachersRoom = lazy(() => import("./screens/TeachersRoom"));
const Work = lazy(() => import("./screens/Work"));
const Marks = lazy(() => import("./screens/Marks"));
const Fees = lazy(() => import("./screens/Fees"));
const Notices = lazy(() => import("./screens/Notices"));
const Routine = lazy(() => import("./screens/Routine"));
const MyResults = lazy(() => import("./screens/MyResults"));
const Levels = lazy(() => import("./screens/Levels"));
const Attendance = lazy(() => import("./screens/Attendance"));
const Rolls = lazy(() => import("./screens/Rolls"));
const HomeworkPage = lazy(() => import("./screens/Homework"));
const MyHomework = lazy(() => import("./screens/MyHomework"));
const BatchSyllabus = lazy(() => import("./screens/BatchSyllabus"));
const Paper = lazy(() => import("./screens/Paper"));
const Tutor = lazy(() => import("./screens/Tutor"));
const MamaChat = lazy(() => import("./screens/MamaChat"));
const Khata = lazy(() => import("./screens/Khata"));
const Sky = lazy(() => import("./screens/Sky"));
const Boxes = lazy(() => import("./screens/Boxes"));

export default function App() {
  const { me, welcomed } = useStore();
  // opened from a "Forgot password?" email: ask for the new password first
  const [recovering, setRecovering] = useState(RECOVERY?.state === "ok");
  const { pathname } = useLocation();
  // my theme dresses the whole app
  const theme = themeOf(me?.theme).id;
  useEffect(() => { document.documentElement.dataset.theme = theme; loadTheme(theme); }, [theme]);
  // teachers get bigger text and buttons
  useEffect(() => { document.documentElement.dataset.role = me?.role ?? ""; }, [me?.role]);
  const teacher = me?.role === "teacher";
  const inChat = pathname.startsWith("/chats/") || pathname.startsWith("/anon/") || pathname === "/mama";
  const before = useRef(me);
  useEffect(() => { if (recovering && me && me !== before.current) setRecovering(false); }, [me, recovering]);
  if (recovering) return <NewPassword />;
  if (!me) return <SignIn portal={pathname.replace(/\/$/, "").endsWith("/teacher") ? "teacher" : "student"} />;
  if (!welcomed)
    return (
      <Suspense fallback={null}>
        <Welcome />
      </Suspense>
    );
  return (
    <div className={`app shell${inChat ? " in-chat" : ""}${inChat || pathname === "/" || pathname === "/anon" ? " on-chats" : ""}${pathname === "/ai" ? " on-ai" : ""}`}>
      <div className="content">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<ChatsSplit />} />
            <Route path="/chats" element={<Navigate to="/" replace />} />
            <Route path="/chats/:id" element={<ChatsSplit />} />
            <Route path="/anon" element={<ChatsSplit anon />} />
            <Route path="/anon/:id" element={<ChatsSplit anon />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/teacher" element={<Navigate to="/" replace />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/notes/:id" element={<NoteView />} />
            <Route path="/help" element={<Help />} />
            <Route path="/practice" element={teacher ? <Navigate to="/work" replace /> : <Practice />} />
            <Route path="/practice/results" element={<MyResults />} />
            <Route path="/levels" element={<Levels />} />
            <Route path="/work" element={<Work />} />
            <Route path="/work/marks" element={<Marks />} />
            <Route path="/work/marks/:id" element={<Marks />} />
            <Route path="/work/fees" element={<Fees />} />
            <Route path="/work/notices" element={<Notices />} />
            <Route path="/work/routine" element={<Routine />} />
            <Route path="/work/attendance" element={<Attendance />} />
            <Route path="/work/rolls" element={<Rolls />} />
            <Route path="/work/homework" element={<HomeworkPage />} />
            <Route path="/work/homework/:id" element={<HomeworkPage />} />
            <Route path="/work/syllabus" element={<BatchSyllabus />} />
            <Route path="/work/paper" element={<Paper />} />
            <Route path="/practice/homework" element={<MyHomework />} />
            <Route path="/practice/focus" element={<Focus />} />
            <Route path="/practice/cards" element={<Cards />} />
            <Route path="/practice/quiz" element={<Quiz />} />
            <Route path="/practice/plan" element={<Planner />} />
            <Route path="/practice/syllabus" element={<Syllabus />} />
            <Route path="/practice/syllabus/:subject" element={<Syllabus />} />
            <Route path="/practice/syllabus/:subject/:chapter" element={<Syllabus />} />
            <Route path="/tutor" element={<Navigate to="/ai" replace />} />
            <Route path="/ai" element={<Tutor />} />
            <Route path="/mama" element={teacher ? <Navigate to="/" replace /> : <MamaChat />} />
            <Route path="/khata" element={teacher ? <Navigate to="/" replace /> : <Khata />} />
            <Route path="/sky" element={teacher ? <Navigate to="/" replace /> : <Sky />} />
            <Route path="/class" element={<ClassView />} />
            <Route path="/teachers" element={<TeachersRoom />} />
            <Route path="/boxes" element={<Boxes />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      <SoundWatcher />
      {!teacher && <MamaWatcher />}
      <Nav />
    </div>
  );
}
