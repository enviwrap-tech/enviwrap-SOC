export type FarmerLang = 'en' | 'ta';

export function speakFarmerText(text: string, lang: FarmerLang) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'ta' ? 'ta-IN' : 'en-IN';
    utterance.rate = 0.92;
    const voices = window.speechSynthesis.getVoices();
    const preferred = voices.find(v =>
      v.lang.toLowerCase().startsWith(lang === 'ta' ? 'ta' : 'en-in')
    );
    if (preferred) utterance.voice = preferred;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Graceful fallback if speech synthesis is restricted
  }
}

export function stopFarmerSpeech() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
