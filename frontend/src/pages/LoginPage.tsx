import { useState } from "react";
import { useAuth, UserRole } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bot, ShieldCheck, Sparkles, BookOpen, Users, FileSearch } from "lucide-react";
import collegeLogo from "@/assets/college-logo.png";

const features = [
  { icon: Sparkles, title: "AI-Powered Answers", desc: "Instant, accurate responses from your college knowledge base" },
  { icon: BookOpen, title: "Policy & Document Search", desc: "Find regulations, syllabi and institutional documents instantly" },
  { icon: FileSearch, title: "RAG Technology", desc: "Retrieval-Augmented Generation for grounded, factual responses" },
  { icon: Users, title: "Multi-Role Access", desc: "Tailored experience for Students, Staff and Administrators" },
];

const LoginPage = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("Student");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 600)); // brief visual feedback
    login(email, password, role);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex bg-background">
      {/* ── Left panel: branding ── */}
      <div className="hidden lg:flex lg:w-[52%] relative overflow-hidden bg-[hsl(224,71%,8%)] flex-col justify-between p-12">
        {/* Decorative background circles */}
        <div className="absolute -top-32 -left-32 w-[500px] h-[500px] rounded-full bg-[hsl(221,83%,53%)] opacity-10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] rounded-full bg-[hsl(234,70%,40%)] opacity-10 blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full border border-white/5 pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border border-white/5 pointer-events-none" />

        {/* Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
            <img src={collegeLogo} alt="Logo" className="w-7 h-7 object-contain" />
          </div>
          <span className="text-white font-bold text-lg tracking-tight">CampusHive</span>
        </div>

        {/* Main copy */}
        <div className="relative z-10 space-y-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur px-3 py-1.5 rounded-full text-xs text-white/70 font-medium">
              <Sparkles className="h-3 w-3 text-yellow-400" />
              Powered by Cerebras + Weaviate
            </div>
            <h1 className="text-5xl font-bold text-white leading-[1.1] tracking-tight">
              Your campus,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-sky-300">
                intelligently answered
              </span>
            </h1>
            <p className="text-white/55 text-base leading-relaxed max-w-md">
              Ask any question about admissions, courses, policies, facilities or events and get precise, sourced answers in seconds.
            </p>
          </div>

          {/* Feature grid */}
          <div className="grid grid-cols-2 gap-3">
            {features.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-white/5 backdrop-blur border border-white/8 rounded-xl p-4 hover:bg-white/8 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 flex items-center justify-center mb-3">
                  <Icon className="h-4 w-4 text-blue-400" />
                </div>
                <p className="text-white font-semibold text-xs mb-1">{title}</p>
                <p className="text-white/45 text-xs leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center gap-2 text-white/30 text-xs">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Enterprise-grade security · Encrypted · Private</span>
        </div>
      </div>

      {/* ── Right panel: login form ── */}
      <div className="flex-1 flex items-center justify-center p-6 lg:p-12">
        <div className="w-full max-w-md animate-slide-up">
          {/* Mobile logo */}
          <div className="flex items-center gap-3 mb-8 lg:hidden">
            <img src={collegeLogo} alt="Logo" className="w-9 h-9 object-contain" />
            <span className="font-bold text-xl tracking-tight">CampusHive</span>
          </div>

          <div className="mb-8">
            <h2 className="text-3xl font-bold text-foreground tracking-tight">Welcome back</h2>
            <p className="text-muted-foreground mt-1.5 text-sm">Sign in to access your campus assistant</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role Selector */}
            <div className="space-y-2">
              <Label htmlFor="role" className="text-sm font-semibold text-foreground">Role</Label>
              <Select value={role} onValueChange={(v) => setRole(v as UserRole)}>
                <SelectTrigger id="role" className="h-11 bg-white border-border/80 shadow-sm focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm font-medium">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="shadow-xl border-border/60">
                  <SelectItem value="Student">
                    <span className="flex items-center gap-2"><span>🎓</span><span className="font-medium">Student</span></span>
                  </SelectItem>
                  <SelectItem value="Staff">
                    <span className="flex items-center gap-2"><span>👨‍🏫</span><span className="font-medium">Staff</span></span>
                  </SelectItem>
                  <SelectItem value="Admin">
                    <span className="flex items-center gap-2"><span>🛡️</span><span className="font-medium">Administrator</span></span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm font-semibold text-foreground">Email address</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11 bg-white border-border/80 shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary text-sm"
                required
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-sm font-semibold text-foreground">Password</Label>
                <button type="button" className="text-xs text-primary hover:underline font-medium">Forgot password?</button>
              </div>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11 bg-white border-border/80 shadow-sm focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary text-sm"
                required
              />
            </div>

            <Button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full h-12 text-sm font-semibold gradient-primary text-primary-foreground rounded-xl shadow-[0_4px_14px_-4px_hsl(221,83%,53%,0.5)] hover:shadow-[0_6px_20px_-4px_hsl(221,83%,53%,0.6)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-60"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Signing in…
                </div>
              ) : (
                "Sign in to CampusHive"
              )}
            </Button>
          </form>

          <div className="mt-8 pt-6 border-t border-border/50 flex items-center justify-center gap-2 text-muted-foreground text-xs">
            <Bot className="h-3.5 w-3.5" />
            <span>CampusHive · AI Campus Assistant · Powered by RAG</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
