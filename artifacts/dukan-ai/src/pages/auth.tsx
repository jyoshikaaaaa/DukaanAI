import { useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Store, ArrowRight, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function Auth() {
  const { signIn, signUp } = useAuth();
  const { toast } = useToast();
  
  const [isLogin, setIsLogin] = useState(true);
  const [step, setStep] = useState<"phone" | "otp" | "details">("phone");
  
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [shopName, setShopName] = useState("");

  const handlePhoneSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (phone.length < 10) {
      toast({ title: "Invalid Phone", description: "Please enter a valid 10-digit number", variant: "destructive" });
      return;
    }
    setStep("otp");
    toast({ title: "OTP Sent", description: "Use any 6-digit code for this MVP." });
  };

  const handleOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length < 6) {
      toast({ title: "Invalid OTP", description: "Please enter 6 digits", variant: "destructive" });
      return;
    }
    
    if (isLogin) {
      // In a real app, API would return user details. We mock it for login if it exists in local storage.
      const stored = localStorage.getItem("dukan_user");
      if (stored) {
        const u = JSON.parse(stored);
        if (u.phone === phone) {
          signIn(u.phone, u.ownerName);
          return;
        }
      }
      toast({ title: "Account not found", description: "Please sign up first." });
      setIsLogin(false);
      setStep("details");
    } else {
      setStep("details");
    }
  };

  const handleDetailsSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerName || (!isLogin && !shopName)) {
      toast({ title: "Missing Fields", description: "Please fill all details", variant: "destructive" });
      return;
    }
    
    if (isLogin) {
      signIn(phone, ownerName);
    } else {
      signUp(phone, ownerName, shopName);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-primary/5">
      <div className="w-full max-w-sm space-y-8 bg-card p-6 sm:p-8 rounded-xl shadow-lg border">
        <div className="flex flex-col items-center text-center space-y-2">
          <div className="h-12 w-12 bg-primary text-primary-foreground rounded-xl flex items-center justify-center shadow-inner">
            <Store className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">DukanAI</h1>
          <p className="text-sm text-muted-foreground">Your Smart Shop Assistant</p>
        </div>

        {step === "phone" && (
          <form onSubmit={handlePhoneSubmit} className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="text-lg"
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" size="lg">
              Continue <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            
            <div className="text-center pt-2">
              <button 
                type="button" 
                onClick={() => setIsLogin(!isLogin)} 
                className="text-sm text-primary font-medium"
              >
                {isLogin ? "New shop? Create account" : "Already registered? Sign in"}
              </button>
            </div>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleOtpSubmit} className="space-y-4 animate-in fade-in slide-in-from-right-4">
            <div className="space-y-2 text-center">
              <Label htmlFor="otp">Enter OTP sent to {phone}</Label>
              <Input
                id="otp"
                type="number"
                placeholder="------"
                value={otp}
                onChange={(e) => setOtp(e.target.value.slice(0, 6))}
                className="text-center text-2xl tracking-[0.5em] font-mono h-12"
                autoFocus
              />
            </div>
            <Button type="submit" className="w-full" size="lg">
              Verify OTP
            </Button>
            <Button type="button" variant="ghost" onClick={() => setStep("phone")} className="w-full text-sm">
              Back
            </Button>
          </form>
        )}

        {step === "details" && (
          <form onSubmit={handleDetailsSubmit} className="space-y-4 animate-in fade-in slide-in-from-right-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="ownerName">Your Name</Label>
                <Input
                  id="ownerName"
                  placeholder="Rahul Kumar"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  autoFocus
                />
              </div>
              
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="shopName">Shop Name</Label>
                  <Input
                    id="shopName"
                    placeholder="Sri Sai Kirana Store"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">This cannot be changed later.</p>
                </div>
              )}
            </div>
            
            <Button type="submit" className="w-full" size="lg">
              <CheckCircle2 className="mr-2 h-4 w-4" />
              {isLogin ? "Sign In" : "Complete Setup"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
