import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { authService } from './services/AuthService';
import { useAuthStore } from './stores/authStore';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Home from './pages/Home';
import CreateTeam from './pages/CreateTeam';
import JoinTeam from './pages/JoinTeam';
import TeamDashboard from './pages/TeamDashboard';
import CreateRace from './pages/CreateRace';
import RaceDashboard from './pages/RaceDashboard';
import 'leaflet/dist/leaflet.css';

function App() {
  const { user } = useAuthStore();

  useEffect(() => {
    // Initialize auth listener
    authService.initialize();

    // Cleanup on unmount
    return () => {
      authService.cleanup();
    };
  }, []);

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/home" /> : <Login />}
        />
        <Route
          path="/signup"
          element={user ? <Navigate to="/home" /> : <Signup />}
        />
        <Route
          path="/home"
          element={user ? <Home /> : <Navigate to="/login" />}
        />
        <Route
          path="/create-team"
          element={user ? <CreateTeam /> : <Navigate to="/login" />}
        />
        <Route
          path="/join-team"
          element={user ? <JoinTeam /> : <Navigate to="/login" />}
        />
        <Route
          path="/team/:teamId"
          element={user ? <TeamDashboard /> : <Navigate to="/login" />}
        />
        <Route
          path="/create-race/:teamId"
          element={user ? <CreateRace /> : <Navigate to="/login" />}
        />
        <Route
          path="/race/:raceId"
          element={user ? <RaceDashboard /> : <Navigate to="/login" />}
        />
        <Route
          path="/"
          element={<Navigate to={user ? "/home" : "/login"} />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
