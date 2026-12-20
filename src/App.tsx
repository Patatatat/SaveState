import { HashRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { AuthProvider } from "@/context/auth-context";
import { ProtectedLayout } from "@/components/layout/protected-layout";
import { LandingPage } from "@/pages/landing-page";
import { LoginPage } from "@/pages/login-page";
import { SignupPage } from "@/pages/signup-page";
import { DashboardPage } from "@/pages/dashboard-page";
import { LibraryPage } from "@/pages/library-page";
import { GameDetailPage } from "@/pages/game-detail-page";
import { PlaythroughsPage } from "@/pages/playthroughs-page";
import { PlaythroughDetailPage } from "@/pages/playthrough-detail-page";
import { JournalPage } from "@/pages/journal-page";
import { SearchPage } from "@/pages/search-page";
import { SettingsPage } from "@/pages/settings-page";
import { NotFoundPage } from "@/pages/not-found-page";

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          <Route element={<ProtectedLayout />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/library/:id" element={<GameDetailPage />} />
            <Route path="/playthroughs" element={<PlaythroughsPage />} />
            <Route path="/playthroughs/:id" element={<PlaythroughDetailPage />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </HashRouter>

      <Toaster
        theme="dark"
        position="bottom-right"
        toastOptions={{
          style: {
            background: "#151a22",
            border: "1px solid #252c38",
            color: "#f3f4f6",
          },
        }}
      />
    </AuthProvider>
  );
}

export default App;
