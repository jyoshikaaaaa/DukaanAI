import { createContext, useContext, useState, ReactNode, useEffect } from "react";

type Language = "en" | "hi" | "ta" | "te" | "mr" | "bn";

interface Translations {
  [key: string]: {
    [key in Language]: string;
  };
}

const translations: Translations = {
  dashboard: { en: "Dashboard", hi: "डैशबोर्ड", ta: "டாஷ்போர்டு", te: "డాష్‌బోర్డ్", mr: "डॅशबोर्ड", bn: "ড্যাশবোর্ড" },
  sell: { en: "Sell", hi: "बेचें", ta: "விற்க", te: "అమ్మండి", mr: "विक्री", bn: "বিক্রি" },
  buy: { en: "Buy", hi: "खरीदें", ta: "வாங்க", te: "కొనండి", mr: "खरेदी", bn: "কিনুন" },
  stock: { en: "Stock", hi: "स्टॉक", ta: "பங்கு", te: "స్టాక్", mr: "स्टॉक", bn: "স্টক" },
  more: { en: "More", hi: "अधिक", ta: "மேலும்", te: "మరింత", mr: "अधिक", bn: "আরও" },
  credit: { en: "Credit/Udhaar", hi: "उधार", ta: "கடன்", te: "అప్పు", mr: "उधार", bn: "ধার" },
  expenses: { en: "Expenses", hi: "खर्च", ta: "செலவுகள்", te: "ఖర్చులు", mr: "खर्च", bn: "খরচ" },
  insights: { en: "Insights", hi: "इनसाइट्स", ta: "உள்ளுணர்வுகள்", te: "విశ్లేషణలు", mr: "अंतर्दृष्टी", bn: "ইনসাইটস" },
  reminders: { en: "Reminders", hi: "रिमाइंडर", ta: "நினைவூட்டல்கள்", te: "రిమైండర్‌లు", mr: "स्मरणपत्रे", bn: "রিমাইন্ডার" },
  signOut: { en: "Sign Out", hi: "साइन आउट", ta: "வெளியேறு", te: "సైన్ అవుట్", mr: "साइन आउट", bn: "সাইন আউট" },
  salesToday: { en: "Sales Today", hi: "आज की बिक्री", ta: "இன்று விற்பனை", te: "నేటి అమ్మకాలు", mr: "आजची विक्री", bn: "আজকের বিক্রি" },
  expensesToday: { en: "Expenses Today", hi: "आज के खर्च", ta: "இன்று செலவுகள்", te: "నేటి ఖర్చులు", mr: "आजचे खर्च", bn: "আজকের খরচ" },
  profitToday: { en: "Profit Today", hi: "आज का लाभ", ta: "இன்று லாபம்", te: "నేటి లాభం", mr: "आजचा नफा", bn: "আজকের লাভ" },
  pendingCredit: { en: "Pending Credit", hi: "बकाया उधार", ta: "நிலுவை கடன்", te: "పెండింగ్ అప్పు", mr: "प्रलंबित उधार", bn: "বকেয়া ধার" },
};

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>(() => {
    const stored = localStorage.getItem("dukan_lang");
    return (stored as Language) || "en";
  });

  useEffect(() => {
    localStorage.setItem("dukan_lang", language);
  }, [language]);

  const t = (key: string): string => {
    if (!translations[key]) return key;
    return translations[key][language] || translations[key]["en"];
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (context === undefined) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
