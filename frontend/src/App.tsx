import {
  BrowserRouter as Router,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";
import AdminLayout from "./layout/AdminLayout";
import Layout from "./layout/Layout";
import AgentDashboard from "./pages/AgentDashboard";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import PageNotFound from "./pages/PageNotFound";
import AdminsPage from "./pages/admin/AdminsPage";
import AgentsPage from "./pages/admin/AgentsPage";
import TasksPage from "./pages/admin/TasksPage";
import UploadPage from "./pages/admin/UploadPage";
import ProtectedRoute from "./routes/ProtectedRoute";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Landing />} />
          <Route path="/login/admin" element={<Login role="admin" />} />
          <Route path="/login/agent" element={<Login role="agent" />} />
          <Route
            path="/agent"
            element={
              <ProtectedRoute role="agent">
                <AgentDashboard />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<PageNotFound />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="agents" replace />} />
          <Route path="agents" element={<AgentsPage />} />
          <Route path="tasks" element={<TasksPage />} />
          <Route path="upload" element={<UploadPage />} />
          <Route path="admins" element={<AdminsPage />} />
          <Route path="*" element={<PageNotFound />} />
        </Route>
      </Routes>
    </Router>
  );
}
