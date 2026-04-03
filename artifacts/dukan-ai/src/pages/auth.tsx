import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store, Eye, EyeOff, UserPlus, LogIn } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Auth() {
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();

  const [isLogin, setIsLogin] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId.trim()) {
      toast({ title: "User ID required", description: "Please enter your User ID.", variant: "destructive" });
      return;
    }
    if (!password) {
      toast({ title: "Password required", description: "Please enter your password.", variant: "destructive" });
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const result = signIn(userId.trim(), password);
      setLoading(false);
      if (!result.success) {
        toast({ title: "Login Failed", description: result.error, variant: "destructive" });
      }
    }, 400);
  };

  const handleSignUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName.trim()) {
      toast({ title: "Name required", description: "Please enter your full name.", variant: "destructive" });
      return;
    }
    if (!shopName.trim()) {
      toast({ title: "Shop name required", description: "Please enter your shop name.", variant: "destructive" });
      return;
    }
    if (!userId.trim() || userId.trim().length < 3) {
      toast({ title: "Invalid User ID", description: "User ID must be at least 3 characters.", variant: "destructive" });
      return;
    }
    if (/\s/.test(userId)) {
      toast({ title: "Invalid User ID", description: "User ID cannot contain spaces.", variant: "destructive" });
      return;
    }
    if (!password || password.length < 6) {
      toast({ title: "Weak Password", description: "Password must be at least 6 characters.", variant: "destructive" });
      return;
    }
    if (password !== confirmPassword) {
      toast({ title: "Passwords don't match", description: "Please re-enter your password correctly.", variant: "destructive" });
      return;
    }
    if (whatsapp && whatsapp.replace(/\D/g, "").length < 10) {
      toast({ title: "Invalid WhatsApp Number", description: "Please enter a valid 10-digit WhatsApp number.", variant: "destructive" });
      return;
    }
    setLoading(true);
    setTimeout(() => {
      const result = signUp(userId.trim(), password, ownerName.trim(), shopName.trim(), whatsapp.replace(/\D/g, ""));
      setLoading(false);
      if (!result.success) {
        toast({ title: "Sign Up Failed", description: result.error, variant: "destructive" });
      } else {
        toast({ title: "Account created!", description: "Welcome to DukanAI." });
      }
    }, 400);
  };

  const switchMode = () => {
    setIsLogin(!isLogin);
    setUserId("");
    setPassword("");
    setConfirmPassword("");
    setOwnerName("");
    setShopName("");
    setWhatsapp("");
    setShowPassword(false);
    setShowConfirm(false);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-primary/5">
      <div className="w-full max-w-sm bg-card rounded-2xl shadow-lg border overflow-hidden">

        {/* Header */}
        <div className="bg-primary px-6 py-8 flex flex-col items-center text-primary-foreground">
          <div className="h-14 w-14 bg-white/20 rounded-2xl flex items-center justify-center mb-3 shadow-inner">
            <Store className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">DukanAI</h1>
          <p className="text-sm text-primary-foreground/80 mt-1">Your Smart Shop Assistant</p>
        </div>

        {/* Tab switcher */}
        <div className="flex border-b">
          <button
            type="button"
            onClick={() => setIsLogin(true)}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              isLogin
                ? "text-primary border-b-2 border-primary bg-primary/5"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <LogIn className="inline h-4 w-4 mr-1.5 mb-0.5" />
            Sign In
          </button>
          <button
            type="button"
            onClick={() => setIsLogin(false)}
            className={`flex-1 py-3 text-sm font-semibold transition-colors ${
              !isLogin
                ? "text-primary border-b-2 border-primary bg-primary/5"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <UserPlus className="inline h-4 w-4 mr-1.5 mb-0.5" />
            Create Account
          </button>
        </div>

        <div className="p-6">
          {/* ─── SIGN IN ─── */}
          {isLogin && (
            <form onSubmit={handleLogin} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="space-y-1.5">
                <Label htmlFor="userId">User ID</Label>
                <Input
                  id="userId"
                  type="text"
                  placeholder="Enter your user ID"
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  autoFocus
                  autoComplete="username"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                </div>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" className="w-full mt-2" size="lg" disabled={loading}>
                {loading ? "Signing in…" : "Sign In"}
              </Button>

              <p className="text-center text-sm text-muted-foreground pt-1">
                New here?{" "}
                <button type="button" onClick={switchMode} className="text-primary font-medium hover:underline">
                  Create an account
                </button>
              </p>
            </form>
          )}

          {/* ─── CREATE ACCOUNT ─── */}
          {!isLogin && (
            <form onSubmit={handleSignUp} className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="space-y-1.5">
                <Label htmlFor="ownerName">Full Name</Label>
                <Input
                  id="ownerName"
                  type="text"
                  placeholder="e.g. Rahul Kumar"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="shopName">Shop Name</Label>
                <Input
                  id="shopName"
                  type="text"
                  placeholder="e.g. Sri Sai Kirana Store"
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="whatsapp">
                  WhatsApp Number
                  <span className="ml-1.5 text-xs text-muted-foreground font-normal">(for stock & payment alerts)</span>
                </Label>
                <div className="flex">
                  <span className="inline-flex items-center px-3 rounded-l-md border border-r-0 bg-muted text-muted-foreground text-sm">
                    +91
                  </span>
                  <Input
                    id="whatsapp"
                    type="tel"
                    placeholder="10-digit WhatsApp number"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="rounded-l-none"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  You'll get alerts for low stock and pending payments on WhatsApp.
                </p>
              </div>

              <div className="border-t pt-4 space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="newUserId">
                    Choose a User ID
                    <span className="ml-1.5 text-xs text-muted-foreground font-normal">(no spaces)</span>
                  </Label>
                  <Input
                    id="newUserId"
                    type="text"
                    placeholder="e.g. rahul123"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value.replace(/\s/g, "").toLowerCase())}
                    autoComplete="username"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="newPassword">Password</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirm Password</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirm ? "text" : "password"}
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm(!showConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </div>

              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? "Creating account…" : "Create Account"}
              </Button>

              <p className="text-center text-sm text-muted-foreground">
                Already have an account?{" "}
                <button type="button" onClick={switchMode} className="text-primary font-medium hover:underline">
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>

      <p className="mt-6 text-xs text-muted-foreground text-center">
        DukanAI · Smart Shop Assistant for Kirana Owners
      </p>
    </div>
  );
}
