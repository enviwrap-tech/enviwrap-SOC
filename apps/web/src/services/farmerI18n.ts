import React, { createContext, useContext, useEffect, useState } from 'react';
import { UserRole } from '@enviwrap/shared-types';

export type FarmerLang = 'en' | 'ta';

interface LanguageContextValue {
  lang: FarmerLang;
  setLang: (lang: FarmerLang) => void;
  toggleLang: () => void;
  isTa: boolean;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'en',
  setLang: () => {},
  toggleLang: () => {},
  isTa: false
});

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<FarmerLang>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('enviwrap_lang');
      if (saved === 'ta' || saved === 'en') return saved;
    }
    return 'en';
  });

  const setLang = (next: FarmerLang) => {
    setLangState(next);
    if (typeof window !== 'undefined') {
      localStorage.setItem('enviwrap_lang', next);
    }
  };

  const toggleLang = () => setLang(lang === 'ta' ? 'en' : 'ta');

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  return React.createElement(
    LanguageContext.Provider,
    { value: { lang, setLang, toggleLang, isTa: lang === 'ta' } },
    children
  );
};

export function useAppLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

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

export interface RemoteSensingIndexTranslation {
  nameTa: string;
  applicationTa: string;
  interpretationTa: string;
}

export const REMOTE_SENSING_INDEX_TA: Record<string, RemoteSensingIndexTranslation> = {
  NDVI: {
    nameTa: 'இயல்பாக்கப்பட்ட வேறுபாடு தாவர குறியீடு',
    applicationTa: 'பயிர் ஆரோக்கியம், பசுமை அடர்த்தி மற்றும் வளர்ச்சி கண்காணிப்பு',
    interpretationTa: 'அடர்த்தியான, சுறுசுறுப்பான ஒளிச்சேர்க்கை வளர்ச்சி'
  },
  EVI: {
    nameTa: 'மேம்படுத்தப்பட்ட தாவர வளர்ச்சி குறியீடு',
    applicationTa: 'அடர்த்தியான பயிர் கண்காணிப்பு மற்றும் உயிரி நிறை (Biomass) மதிப்பீடு',
    interpretationTa: 'அதிக அளவு பயிர் வளர்ச்சி மற்றும் மகசூல் திறன்'
  },
  SAVI: {
    nameTa: 'மண் சரிசெய்யப்பட்ட தாவர குறியீடு',
    applicationTa: 'வெற்று மண் தெரியும் ஆரம்பகால பயிர் பகுதிகளில் துல்லிய கண்காணிப்பு',
    interpretationTa: 'மண் பின்னணியை தாண்டி ஆரோக்கியமான பயிர் தழைப்பு'
  },
  MSAVI: {
    nameTa: 'திருத்தப்பட்ட மண் சரிசெய்யப்பட்ட தாவர குறியீடு',
    applicationTa: 'இடைவெளி அதிகம் உள்ள அல்லது இளம் விவசாய நிலங்களில் வளர்ச்சி அளவீடு',
    interpretationTa: 'ஆரம்ப வளர்ச்சி நிலையில் சீரான பசுமைப் போர்வை'
  },
  GNDVI: {
    nameTa: 'பசுமை வேறுபாடு தாவர குறியீடு',
    applicationTa: 'இலை பச்சையம் (குளோரோபில்) மதிப்பீடு மற்றும் பயிர் வலிமை',
    interpretationTa: 'இலைகளில் வலுவான பச்சையம் மற்றும் தழைச்சத்து செயல்பாடு'
  },
  NDRE: {
    nameTa: 'சிவப்பு-விளிம்பு வேறுபாடு குறியீடு',
    applicationTa: 'அடர்த்தியான நடுவயது/முதிர் பயிர்களில் தழைச்சத்து (நைட்ரஜன்) பரிசோதனை',
    interpretationTa: 'நிறைந்த இலைச்சத்து மற்றும் தழைச்சத்து சமநிலை'
  },
  CIgreen: {
    nameTa: 'பசுமை குளோரோபில் குறியீடு',
    applicationTa: 'பயிரில் உள்ள மொத்த பச்சைய அளவை துல்லியமாக மதிப்பீடு செய்தல்',
    interpretationTa: 'அதிக பச்சைய செறிவு; இலை மஞ்சளாகும் குறைபாடு இல்லை'
  },
  'CIred-edge': {
    nameTa: 'சிவப்பு-விளிம்பு குளோரோபில் குறியீடு',
    applicationTa: 'தழைச்சத்து (யூரியா/நைட்ரஜன்) பற்றாக்குறையை முன்கூட்டியே கண்டறிதல்',
    interpretationTa: 'பயிருக்கு போதுமான நைட்ரஜன் ஊட்டச்சத்து கிடைத்துள்ளது'
  },
  MTCI: {
    nameTa: 'மெரிஸ் நிலப்பரப்பு குளோரோபில் குறியீடு',
    applicationTa: 'உயர் நிலை பயிர் விதானத்தில் பச்சைய சத்து கண்காணிப்பு',
    interpretationTa: 'நெருக்கமான பயிர் இலைகளில் சீரான ஊட்டச்சத்து'
  },
  MCARI: {
    nameTa: 'திருத்தப்பட்ட குளோரோபில் உறிஞ்சுதல் விகித குறியீடு',
    applicationTa: 'இலைகளில் பச்சையம் மற்றும் தழைச்சத்து மாற்றங்களை உடனே கண்டறிதல்',
    interpretationTa: 'சீரான ஒளிச்சேர்க்கை திறன் மற்றும் இலை ஆரோக்கியம்'
  },
  NDMI: {
    nameTa: 'இயல்பாக்கப்பட்ட ஈரப்பத வேறுபாடு குறியீடு',
    applicationTa: 'பயிர் இலைகளில் உள்ள நீர் அளவு மற்றும் ஈரப்பத கண்காணிப்பு',
    interpretationTa: 'பயிருக்கு போதுமான ஈரப்பதம் உள்ளது; வாடல் இல்லை'
  },
  MSI: {
    nameTa: 'ஈரப்பத அழுத்த குறியீடு',
    applicationTa: 'பயிரில் வறட்சி மற்றும் நீர் பற்றாக்குறை அழுத்தத்தை ஆரம்பத்தில் அறிதல்',
    interpretationTa: 'குறைந்த நீர் அழுத்தம்; சீரான பாசன ஈரப்பதம்'
  },
  CWSI: {
    nameTa: 'பயிர் நீர் அழுத்த குறியீடு',
    applicationTa: 'இலை வெப்பநிலை மூலம் பாசனத் தேவை மற்றும் வறட்சி அழுத்தம் அளவீடு',
    interpretationTa: 'பயிர் குளிர்ச்சியாக உள்ளது; அவசர பாசன அழுத்தம் இல்லை'
  },
  VHI: {
    nameTa: 'தாவர ஆரோக்கிய குறியீடு',
    applicationTa: 'வறட்சி தாக்கம், வெப்ப அழுத்தம் மற்றும் ஒட்டுமொத்த பயிர் ஆரோக்கியம்',
    interpretationTa: 'சிறந்த வளர்ச்சி மற்றும் வறட்சி எதிர்ப்புத் திறன்'
  }
};

export const REMOTE_SENSING_STATUS_TA: Record<string, string> = {
  OPTIMAL: 'சிறந்தது',
  MODERATE: 'மிதமானது',
  STRESSED: 'கவனம் தேவை'
};

export const REMOTE_SENSING_CATEGORY_TA: Record<string, string> = {
  VEGETATION: 'தாவர வளர்ச்சி',
  CHLOROPHYLL: 'பச்சையம் & உரம்',
  MOISTURE_WATER: 'ஈரப்பதம் & நீர்',
  DROUGHT_HEALTH: 'வறட்சி & ஆரோக்கியம்'
};

export const ROLE_TITLE_TA: Partial<Record<UserRole, string>> = {
  PLATFORM_ADMIN: 'தள நிர்வாகி',
  SUPER_ADMIN: 'தலைமை நிர்வாகி',
  ENVIWRAP_ADMIN: 'ENVIWRAP நிர்வாகி',
  PROGRAMME_MGR: 'திட்ட மேலாளர்',
  CORPORATE_CUSTOMER: 'நிறுவன வாடிக்கையாளர்',
  CORPORATE_USER: 'நிறுவனப் பயனர்',
  FIELD_OFFICER: 'கள அலுவலர்',
  PARTNER_MGR: 'கூட்டாளர் / FPO மேலாளர்',
  FPO_MANAGER: 'FPO மேலாளர்',
  FIELD_MGR: 'கள மேலாளர்',
  TECHNICAL_ANALYST: 'தொழில்நுட்ப ஆய்வாளர்',
  MRV_ANALYST: 'MRV செயற்கைக்கோள் ஆய்வாளர்',
  LABORATORY_USER: 'ஆய்வக அலுவலர்',
  SOIL_SPECIALIST: 'மண் வள நிபுணர்',
  DAIRY_OPERATOR: 'பால்பண்ணை பயோகேஸ் இயக்குநர்',
  BIOMASS_OPERATOR: 'பயோமாஸ் எடைமேடை இயக்குநர்',
  AUDITOR: 'சுயாதீன தணிக்கையாளர்',
  REVIEWER: 'சரிபார்ப்பு அலுவலர்',
  FARMER: 'விவசாயி சுயசேவை தளம்'
};

export const NAV_GROUP_TA: Record<string, string> = {
  WORKSPACE: 'மையப் பணியிடம்',
  MRV_ENGINES: 'MRV & ஆய்வகம்',
  ASSURANCE: 'தணிக்கை & சான்றிதழ்',
  SYSTEM: 'அமைப்பு நிர்வாகம்'
};

export const TAB_LABEL_TA: Record<string, string> = {
  DASHBOARD: 'முகப்பு & வரைபடம்',
  PROGRAMMES: 'திட்டங்கள் & அமைப்புகள்',
  FIELD_OPERATIONS: 'விவசாயிகள் & நிலங்கள்',
  FARMER_SIGNUP: 'புதிய விவசாயி பதிவு',
  SOIL_CARBON_INTELLIGENCE: 'மண் கார்பன் & செயற்கைக்கோள் (SOC)',
  SCOPE3_CARBON: 'Scope 3 கார்பன் சான்றிதழ்',
  BIOMASS_OPERATIONS: 'பயோமாஸ் விநியோகம்',
  WEIGHBRIDGE_SLIPS: 'எடைமேடை ரசீதுகள்',
  EVIDENCE_CENTRE: 'ஆவணங்கள் & பட்டா',
  TECHNICAL_WORKSPACE: 'செயற்கைக்கோள் & GIS',
  LABORATORY_WORKSPACE: 'மண் ஆய்வகம் (SOC Lab)',
  REVIEW_APPROVALS: 'சரிபார்ப்பு & ஒப்புதல்',
  REPORTS_AUDIT: 'அறிக்கைகள் & தணிக்கை',
  ADMINISTRATION: 'பயனர் & அமைப்பு நிர்வாகம்'
};
