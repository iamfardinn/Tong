import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { useStore } from "./data/store";
import { Nav } from "./components/Nav";
import SignIn from "./screens/SignIn";
import Home from "./screens/Home";

// Screens other than the first two load on demand, to keep the first download small.
const ChatsSplit = lazy(() => import("./screens/ChatsSplit"));
const Notes = lazy(() => import("./screens/Notes"));
const NoteView = lazy(() => import("./screens/NoteView"));
const Help = lazy(() => import("./screens/Help"));
const Practice = lazy(() => import("./screens/Practice"));
const Focus = lazy(() => import("./screens/Focus"));
const Cards = lazy(() => import("./screens/Cards"));
const Quiz = lazy(() => import("./screens/Quiz"));
const Planner = lazy(() => import("./screens/Planner"));
const Tutor = lazy(() => import("./screens/Tutor"));
const ClassView = lazy(() => import("./screens/ClassView"));
const Welcome = lazy(() => import("./screens/Welcome"));

export default function App() {
  const { me, welcomed } = useStore();
  if (!me) return <SignIn />;
  if (!welcomed)
    return (
      <Suspense fallback={null}>
        <Welcome />
      </Suspense>
    );
  return (
    <div className="app shell">
      <div className="content">
        <Suspense fallback={null}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/chats" element={<ChatsSplit />} />
            <Route path="/chats/:id" element={<ChatsSplit />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/notes/:id" element={<NoteView />} />
            <Route path="/help" element={<Help />} />
            <Route path="/practice" element={<Practice />} />
            <Route path="/practice/focus" element={<Focus />} />
            <Route path="/practice/cards" element={<Cards />} />
            <Route path="/practice/quiz" element={<Quiz />} />
            <Route path="/practice/plan" element={<Planner />} />
            <Route path="/tutor" element={<Tutor />} />
            <Route path="/class" element={<ClassView />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      <Nav />
    </div>
  );
}
