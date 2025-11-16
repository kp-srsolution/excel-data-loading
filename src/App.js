import './App.css';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link
} from "react-router-dom";

import React from "react"

import LoginPage from "./pages/LoginPage.tsx";
import RegisterPage from "./pages/RegisterPage.tsx";
import UserDashboard from "./pages/TempUserDashboard.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import Table from "./pages/Table.tsx";
import LogoAnimation from './pages/LogoAnimation.tsx';
import MotionAnimation from  "./components/MotionAnimation.tsx"
import RechatsJs from "./pages/RechartsJs.jsx"

function App() {
  return (
    <Router>
      <Routes>
        <Route
          exact
          path="/"
          element={
            <div style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              alignItems: "center",
              width: "100vw",
              height: "100vh",
            }} >
              <RechatsJs />
            </div>
          }
        />
        <Route
          exact
          path="/CreateAccount"
          element={<RegisterPage />}
        />
        <Route
          exact
          path="/login"
          element={<LoginPage />}
        />
        <Route
          exact
          path="/dashboard"
          element={<UserDashboard />}
        />
        <Route
          exact
          path="/admin"
          element={<AdminDashboard />}
        />
      </Routes>
    </Router>
  );
}

export default App;
