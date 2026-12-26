import { Dumbbell, LogOut, User as UserIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { useWeightUnit } from "@/contexts/WeightUnitContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

export function Header() {
  const { user, signOut } = useAuth();
  const { firstName } = useProfile();
  const { unit, setUnit } = useWeightUnit();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="container flex h-16 items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="icon-badge">
            <Dumbbell className="h-4 w-4" />
          </span>
          <span className="text-xl font-bold tracking-tight">
            <span className="gradient-text">Lift</span> Calc
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-1 rounded-xl border border-border/60 bg-card/40 p-1 backdrop-blur-xl"
            role="group"
            aria-label="Weight unit"
          >
            <Button
              size="sm"
              variant={unit === "kg" ? "default" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setUnit("kg")}
            >
              KG
            </Button>
            <Button
              size="sm"
              variant={unit === "lb" ? "default" : "ghost"}
              className="h-7 px-2.5 text-xs"
              onClick={() => setUnit("lb")}
            >
              LB
            </Button>
          </div>

          {user ? (
            <div className="flex items-center gap-3">
              {firstName && (
                <span className="hidden text-sm text-muted-foreground sm:inline">Hi, {firstName}</span>
              )}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-secondary text-secondary-foreground">
                        <UserIcon className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="glass-card">
                  <DropdownMenuItem onClick={() => signOut()}>
                    <LogOut className="mr-2 h-4 w-4" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <Button size="sm" onClick={() => navigate("/auth")}>
              Log in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
