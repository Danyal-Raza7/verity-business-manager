"use client";

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Lock, User, ShieldCheck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface LoginFormProps {
  onLogin: (success: boolean) => void;
}

export function LoginForm({ onLogin }: LoginFormProps) {
  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    // Artificial delay for professional feel
    setTimeout(() => {
      if (userId === "Raza Khemji" && password === "Razakhemji@786") {
        localStorage.setItem("sabf_auth_session", "true");
        onLogin(true);
        toast({
          title: "Access Granted",
          description: "Welcome back, Raza Khemji.",
        });
      } else {
        toast({
          variant: "destructive",
          title: "Access Denied",
          description: "Incorrect User ID or Password.",
        });
      }
      setIsLoading(false);
    }, 800);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4 font-body">
      <Card className="w-full max-w-md border-none shadow-2xl rounded-[2.5rem] overflow-hidden bg-white">
        <CardHeader className="pt-10 pb-6 text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-primary/5 rounded-3xl flex items-center justify-center mb-2">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-2xl font-black text-primary tracking-tighter uppercase">SABF Chemicals</CardTitle>
          <CardDescription className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Secure Administrative Gateway</CardDescription>
        </CardHeader>
        <CardContent className="px-8 pb-10">
          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">User ID</Label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                <Input 
                  placeholder="Enter User ID" 
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  className="h-12 pl-11 rounded-2xl bg-slate-50 border-none font-bold text-sm focus-visible:ring-primary/20"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-slate-400 tracking-widest ml-1">Password</Label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                <Input 
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter Password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-12 pl-11 pr-12 rounded-2xl bg-slate-50 border-none font-bold text-sm focus-visible:ring-primary/20"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-1 text-slate-300 hover:text-primary transition-colors"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <Button 
              type="submit" 
              className="w-full h-12 rounded-2xl bg-primary text-white font-black uppercase tracking-widest hover:bg-primary/90 transition-all active:scale-[0.98] mt-4"
              disabled={isLoading}
            >
              {isLoading ? "Verifying..." : "Authorize Access"}
            </Button>
          </form>
          <p className="mt-8 text-center text-[8px] font-black text-slate-300 uppercase tracking-tighter">
            Proprietary Dashboard • SABF Chemicals © {new Date().getFullYear()}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
