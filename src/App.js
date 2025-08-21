import './App.css';
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Link
} from "react-router-dom";

import LoginPage from "./pages/LoginPage.tsx";
import RegisterPage from "./pages/RegisterPage.tsx";
import UserDashboard from "./pages/UserDashboard.tsx";
import AdminDashboard from "./pages/AdminDashboard.tsx";
import Table from "./pages/Table.tsx";
import LogoAnimation from './pages/LogoAnimation.tsx';


function App() {
  return (
    <Router>
      <Routes>
        <Route
          exact
          path="/"
          element={<LogoAnimation />}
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
