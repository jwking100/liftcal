import { useState } from "react";
import { Calculator, Disc3, History as HistoryIcon, Lock, NotebookPen, Settings as SettingsIcon, Video } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { SelectedExerciseProvider } from "@/contexts/SelectedExerciseContext";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CalculatorTab } from "@/components/calculator/CalculatorTab";
import { PlatesTab } from "@/components/plates/PlatesTab";
import { LogWorkoutTab } from "@/components/log/LogWorkoutTab";
import { HistoryTab } from "@/components/history/HistoryTab";
import { SettingsTab } from "@/components/settings/SettingsTab";
import { FormCheckTab } from "@/components/formcheck/FormCheckTab";

const AUTH_ONLY_TABS = new Set(["log", "history", "settings", "form-check"]);

export default function Index() {
  const { user } = useAuth();
  const [tab, setTab] = useState("calculator");

  const handleTabChange = (value: string) => {
    if (!user && AUTH_ONLY_TABS.has(value)) {
      toast.info("Sign in to unlock this tab");
      return;
    }
    setTab(value);
  };

  return (
    <div className="flex min-h-svh flex-col">
      <Header />

      <main className="container flex-1 py-6">
        <Tabs value={tab} onValueChange={handleTabChange} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 sm:grid-cols-6">
            <TabsTrigger value="calculator" aria-label="Calculator">
              <Calculator className="h-4 w-4" />
              <span className="hidden sm:inline">Calculator</span>
            </TabsTrigger>
            <TabsTrigger value="plates" aria-label="Plates">
              <Disc3 className="h-4 w-4" />
              <span className="hidden sm:inline">Plates</span>
            </TabsTrigger>
            <TabsTrigger value="log" aria-label="Log">
              {user ? <NotebookPen className="h-4 w-4" /> : <Lock className="h-3 w-3" />}
              <span className="hidden sm:inline">Log</span>
            </TabsTrigger>
            <TabsTrigger value="history" aria-label="History">
              {user ? <HistoryIcon className="h-4 w-4" /> : <Lock className="h-3 w-3" />}
              <span className="hidden sm:inline">History</span>
            </TabsTrigger>
            <TabsTrigger value="form-check" aria-label="Form Check">
              {user ? <Video className="h-4 w-4" /> : <Lock className="h-3 w-3" />}
              <span className="hidden sm:inline">Form Check</span>
            </TabsTrigger>
            <TabsTrigger value="settings" aria-label="Settings">
              {user ? <SettingsIcon className="h-4 w-4" /> : <Lock className="h-3 w-3" />}
              <span className="hidden sm:inline">Settings</span>
            </TabsTrigger>
          </TabsList>

          <SelectedExerciseProvider>
            <TabsContent value="calculator">
              <CalculatorTab />
            </TabsContent>
            <TabsContent value="plates">
              <PlatesTab />
            </TabsContent>
          </SelectedExerciseProvider>
          {user && (
            <>
              <TabsContent value="log">
                <LogWorkoutTab />
              </TabsContent>
              <TabsContent value="history">
                <HistoryTab />
              </TabsContent>
              <TabsContent value="form-check">
                <FormCheckTab />
              </TabsContent>
              <TabsContent value="settings">
                <SettingsTab />
              </TabsContent>
            </>
          )}
        </Tabs>
      </main>

      <Footer />
    </div>
  );
}
