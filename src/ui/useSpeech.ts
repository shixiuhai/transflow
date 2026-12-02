import { useEffect, useRef, useState } from 'react';

export function useSpeech() {
  const [playing, setPlaying] = useState<string | null>(null);
  const current = useRef<string | null>(null);

  const stop = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    current.current = null;
    setPlaying(null);
  };

  const speak = (key: string, text: string, lang: string) => {
    if (!text.trim()) return;
    if (!('speechSynthesis' in window)) return;
    if (current.current === key) {
      stop();
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'auto' ? 'en' : lang;
    utterance.onend = () => {
      if (current.current === key) {
        current.current = null;
        setPlaying(null);
      }
    };
    utterance.onerror = () => {
      if (current.current === key) {
        current.current = null;
        setPlaying(null);
      }
    };
    current.current = key;
    setPlaying(key);
    window.speechSynthesis.speak(utterance);
  };

  useEffect(() => () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  }, []);

  return { playing, speak, stop };
}
