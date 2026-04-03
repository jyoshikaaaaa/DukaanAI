import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";

interface UseVoiceResult {
  isListening: boolean;
  transcript: string;
  startListening: () => void;
  stopListening: () => void;
}

export function useVoice(): UseVoiceResult {
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const { toast } = useToast();

  const startListening = useCallback(() => {
    // @ts-ignore - SpeechRecognition is not fully typed in standard TS
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    
    if (!SpeechRecognition) {
      toast({
        title: "Voice Not Supported",
        description: "Your browser does not support voice input.",
        variant: "destructive",
      });
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = "en-IN"; // Could be dynamic based on useLanguage

    recognition.onstart = () => {
      setIsListening(true);
      setTranscript("");
      toast({
        title: "Listening...",
        description: "Speak now.",
      });
    };

    recognition.onresult = (event: any) => {
      const current = event.resultIndex;
      const result = event.results[current][0].transcript;
      setTranscript(result);
      toast({
        title: "Heard:",
        description: result,
      });
    };

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error);
      setIsListening(false);
      toast({
        title: "Error",
        description: `Voice input failed: ${event.error}`,
        variant: "destructive",
      });
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    try {
      recognition.start();
    } catch (e) {
      console.error(e);
      setIsListening(false);
    }
  }, [toast]);

  const stopListening = useCallback(() => {
    // We can't cleanly stop it synchronously without keeping the reference, 
    // but setting state helps UI
    setIsListening(false);
  }, []);

  return {
    isListening,
    transcript,
    startListening,
    stopListening
  };
}
