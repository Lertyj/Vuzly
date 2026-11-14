import React, { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import MainLayout from "./layouts/MainLayout";
import Home from "./pages/Home/Home";
import Login from "./pages/LoginRegister/Login";
import Register from "./pages/LoginRegister/Register";
import CreatePost from "./pages/CreatePost/CreatePost";
import Profile from "./pages/Profile/Profile";
import UserProfile from "./pages/UserProfile/UserProfile";
import { NotificationsProvider } from "./context/NotificationsContext";
import Notifications from "./pages/Notifications/Notifications";
import PostPage from "./pages/PostPage/PostPage";
import AdminPage from "./pages/AdminPage/AdminPage";
import SavedPosts from "./pages/SavedPosts/SavedPosts";
import Messages from "./pages/Messages/Messages";
import ChatRoom from "./pages/ChatRoom/ChatRoom";
import { SocketProvider } from "./context/SocketContext";
import { ThemeProvider } from "./context/ThemeContext";
import Verify from "./pages/Verify/Verify";
import SecretAdmin from "./pages/SecretAdmin/SecretAdmin";
import Settings from "./pages/Settings/Settings";
import PrivacyPolicy from "./pages/Legal/PrivacyPolicy";
import TermsOfService from "./pages/Legal/TermsOfService";
import CookieConsent from "./components/CookieConsent/CookieConsent";
import Roommate from "./pages/Roommate/Roommate"; // <-- ИМПОРТ
import MapPage from "./pages/MapPage/MapPage";
function App() {
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const target = e.target as HTMLInputElement;
      // Если крутим колесико над полем с цифрами — снимаем с него фокус
      if (target && target.type === "number") {
        target.blur();
      }
    };
    document.addEventListener("wheel", handleWheel, { passive: true });
    return () => document.removeEventListener("wheel", handleWheel);
  }, []);
  return (
    <ThemeProvider>
      <BrowserRouter>
        <CookieConsent />
        <AuthProvider>
          <SocketProvider>
            <NotificationsProvider>
              <Routes>
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route
                  path="/"
                  element={
                    <MainLayout>
                      <Home />
                    </MainLayout>
                  }
                />
                <Route
                  path="/create"
                  element={
                    <MainLayout>
                      <CreatePost />
                    </MainLayout>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <MainLayout>
                      <Profile />
                    </MainLayout>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
                <Route
                  path="/profile/:id"
                  element={
                    <MainLayout>
                      <UserProfile />
                    </MainLayout>
                  }
                />
                <Route
                  path="/notifications"
                  element={
                    <MainLayout>
                      <Notifications />
                    </MainLayout>
                  }
                />
                <Route
                  path="/post/:id"
                  element={
                    <MainLayout>
                      <PostPage />
                    </MainLayout>
                  }
                />

                <Route
                  path="/admin"
                  element={
                    <MainLayout>
                      <AdminPage />
                    </MainLayout>
                  }
                />
                <Route
                  path="/saved"
                  element={
                    <MainLayout>
                      <SavedPosts />
                    </MainLayout>
                  }
                />
                <Route
                  path="/messages"
                  element={
                    <MainLayout>
                      <Messages />
                    </MainLayout>
                  }
                />
                <Route
                  path="/messages/:id"
                  element={
                    <MainLayout>
                      <ChatRoom />
                    </MainLayout>
                  }
                />
                <Route path="/secretAdminPage" element={<SecretAdmin />} />
                <Route path="/verify" element={<Verify />} />
                <Route
                  path="/settings"
                  element={
                    <MainLayout>
                      <Settings />
                    </MainLayout>
                  }
                />
                <Route
                  path="/roommate"
                  element={
                    <MainLayout>
                      <Roommate />
                    </MainLayout>
                  }
                />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route
                  path="/map"
                  element={
                    <MainLayout>
                      <MapPage />
                    </MainLayout>
                  }
                />
              </Routes>
            </NotificationsProvider>
          </SocketProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
