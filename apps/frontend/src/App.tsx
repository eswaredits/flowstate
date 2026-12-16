import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Signup } from "./pages/Signup";
import { Toaster } from "./components/ui/sonner";
import { Signin } from "./pages/Signin";

export function App() {
  return (
    <>
      <Toaster position="top-right" richColors />
      <BrowserRouter>
        <Routes>
          <Route path="/signup" element={<Signup />} />
          <Route path="/signin" element={<Signin/>}/>


          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard" element={<div className="p-8">Dashboard</div>} />
            <Route path="/board/:boardId" element={<div className="p-8">Board</div>} />
            <Route path="/join/:inviteToken" element={<div className="p-8">Join Org</div>} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
}

export default App;