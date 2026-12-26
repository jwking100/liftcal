import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/contexts/AuthContext";
import { WeightUnitProvider } from "@/contexts/WeightUnitContext";
import Index from "@/pages/Index";
import AuthPage from "@/pages/Auth";
import NotFound from "@/pages/NotFound";

function App() {
  return (
    <WeightUnitProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </WeightUnitProvider>
  );
}

export default App;
