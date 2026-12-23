// Curated Turkish word bank with accurate uppercase Turkish characters (İ/I, Ç, Ğ, Ö, Ş, Ü)
// Every word is single-word, unambiguous, and tagged by category and difficulty (1: Kolay, 2: Orta, 3: Zor)

export const TR_ALPHABET_ROWS = [
  ['A', 'B', 'C', 'Ç', 'D', 'E', 'F', 'G', 'Ğ', 'H'],
  ['I', 'İ', 'J', 'K', 'L', 'M', 'N', 'O', 'Ö', 'P'],
  ['R', 'S', 'Ş', 'T', 'U', 'Ü', 'V', 'Y', 'Z']
];

export const TR_LETTERS = new Set(TR_ALPHABET_ROWS.flat());

export const CATEGORIES = [
  { id: 'karisik', label: 'Karışık', icon: '🎲' },
  { id: 'hayvanlar', label: 'Hayvanlar', icon: '🦊' },
  { id: 'sehirler', label: 'Şehirler', icon: '🏛️' },
  { id: 'doga', label: 'Doğa & Uzay', icon: '🌿' },
  { id: 'esyalar', label: 'Eşyalar', icon: '🧭' },
  { id: 'yemek', label: 'Yemek & İçecek', icon: '☕' },
  { id: 'sanat', label: 'Sanat & Oyun', icon: '🎭' },
  { id: 'meslek', label: 'Meslek & Bilim', icon: '🔭' }
];

export const DIFFICULTY_LABELS = {
  1: 'Kolay',
  2: 'Orta',
  3: 'Zor'
};

export const WORD_BANK = [
  // HAYVANLAR
  { word: 'KEDİ', category: 'hayvanlar', diff: 1 },
  { word: 'TİLKİ', category: 'hayvanlar', diff: 1 },
  { word: 'PANDA', category: 'hayvanlar', diff: 1 },
  { word: 'ASLAN', category: 'hayvanlar', diff: 1 },
  { word: 'KARTAL', category: 'hayvanlar', diff: 1 },
  { word: 'YUNUS', category: 'hayvanlar', diff: 1 },
  { word: 'TAVŞAN', category: 'hayvanlar', diff: 1 },
  { word: 'KİRPİ', category: 'hayvanlar', diff: 1 },
  { word: 'PENGUEN', category: 'hayvanlar', diff: 2 },
  { word: 'BAYKUŞ', category: 'hayvanlar', diff: 2 },
  { word: 'ZÜRAFA', category: 'hayvanlar', diff: 2 },
  { word: 'KAPLUMBAĞA', category: 'hayvanlar', diff: 2 },
  { word: 'KELEBEK', category: 'hayvanlar', diff: 2 },
  { word: 'AHTAPOT', category: 'hayvanlar', diff: 2 },
  { word: 'FOKBALIĞI', category: 'hayvanlar', diff: 2 },
  { word: 'FLAMİNGO', category: 'hayvanlar', diff: 2 },
  { word: 'SİNCAP', category: 'hayvanlar', diff: 2 },
  { word: 'BUKALEMUN', category: 'hayvanlar', diff: 3 },
  { word: 'ORNİTORENK', category: 'hayvanlar', diff: 3 },
  { word: 'KARINCAYİYEN', category: 'hayvanlar', diff: 3 },
  { word: 'KÖPEKBALIĞI', category: 'hayvanlar', diff: 3 },
  { word: 'KANGURU', category: 'hayvanlar', diff: 2 },
  { word: 'PELİKAN', category: 'hayvanlar', diff: 2 },
  { word: 'GÜVERCİN', category: 'hayvanlar', diff: 2 },
  { word: 'PAPAĞAN', category: 'hayvanlar', diff: 2 },
  { word: 'ÇİTA', category: 'hayvanlar', diff: 1 },
  { word: 'KUNDUZ', category: 'hayvanlar', diff: 2 },
  { word: 'ŞAHİN', category: 'hayvanlar', diff: 2 },
  { word: 'MİRKET', category: 'hayvanlar', diff: 3 },
  { word: 'ALBATROS', category: 'hayvanlar', diff: 3 },
  { word: 'ŞEMPANZE', category: 'hayvanlar', diff: 3 },
  { word: 'KARAKULAK', category: 'hayvanlar', diff: 3 },
  { word: 'PORSUK', category: 'hayvanlar', diff: 3 },
  { word: 'VAŞAK', category: 'hayvanlar', diff: 3 },
  { word: 'ARMADİLLO', category: 'hayvanlar', diff: 3 },
  { word: 'AKSOLOTL', category: 'hayvanlar', diff: 3 },
  { word: 'KIZILGERDAN', category: 'hayvanlar', diff: 3 },
  { word: 'DENİZATI', category: 'hayvanlar', diff: 3 },
  { word: 'GERGEDAN', category: 'hayvanlar', diff: 3 },
  { word: 'KERTENKELE', category: 'hayvanlar', diff: 3 },
  { word: 'AĞAÇKAKAN', category: 'hayvanlar', diff: 3 },
  { word: 'PİRANA', category: 'hayvanlar', diff: 3 },
  { word: 'YUSUFÇUK', category: 'hayvanlar', diff: 3 },

  // ŞEHİRLER
  { word: 'ANKARA', category: 'sehirler', diff: 1 },
  { word: 'İZMİR', category: 'sehirler', diff: 1 },
  { word: 'BURSA', category: 'sehirler', diff: 1 },
  { word: 'ADANA', category: 'sehirler', diff: 1 },
  { word: 'KONYA', category: 'sehirler', diff: 1 },
  { word: 'ANTALYA', category: 'sehirler', diff: 1 },
  { word: 'İSTANBUL', category: 'sehirler', diff: 1 },
  { word: 'TRABZON', category: 'sehirler', diff: 2 },
  { word: 'ESKİŞEHİR', category: 'sehirler', diff: 2 },
  { word: 'GAZİANTEP', category: 'sehirler', diff: 2 },
  { word: 'MARDİN', category: 'sehirler', diff: 2 },
  { word: 'KAPADOKYA', category: 'sehirler', diff: 2 },
  { word: 'ÇANAKKALE', category: 'sehirler', diff: 2 },
  { word: 'NEVŞEHİR', category: 'sehirler', diff: 2 },
  { word: 'PARİS', category: 'sehirler', diff: 1 },
  { word: 'ROMA', category: 'sehirler', diff: 1 },
  { word: 'TOKYO', category: 'sehirler', diff: 1 },
  { word: 'LONDRA', category: 'sehirler', diff: 1 },
  { word: 'VİYANA', category: 'sehirler', diff: 2 },
  { word: 'LİZBON', category: 'sehirler', diff: 2 },
  { word: 'BARSELONA', category: 'sehirler', diff: 2 },
  { word: 'AMSTERDAM', category: 'sehirler', diff: 2 },
  { word: 'REYKJAVİK', category: 'sehirler', diff: 3 },
  { word: 'KOPENHAG', category: 'sehirler', diff: 3 },
  { word: 'MARAKEŞ', category: 'sehirler', diff: 3 },
  { word: 'BUDAPEŞTE', category: 'sehirler', diff: 3 },
  { word: 'EDİNBURG', category: 'sehirler', diff: 3 },
  { word: 'FLORANSA', category: 'sehirler', diff: 2 },
  { word: 'SELANİK', category: 'sehirler', diff: 2 },
  { word: 'SİNGAPUR', category: 'sehirler', diff: 3 },
  { word: 'LÜKSEMBURG', category: 'sehirler', diff: 3 },
  { word: 'STOKHOLM', category: 'sehirler', diff: 3 },
  { word: 'BRÜKSEL', category: 'sehirler', diff: 3 },
  { word: 'HELSİNKİ', category: 'sehirler', diff: 3 },
  { word: 'KAHİRE', category: 'sehirler', diff: 3 },
  { word: 'KATMANDU', category: 'sehirler', diff: 3 },
  { word: 'SEMERKANT', category: 'sehirler', diff: 3 },
  { word: 'DUBROVNİK', category: 'sehirler', diff: 3 },
  { word: 'MÜNİH', category: 'sehirler', diff: 3 },
  { word: 'ZÜRİH', category: 'sehirler', diff: 3 },
  { word: 'TİFLİS', category: 'sehirler', diff: 3 },
  { word: 'ŞANLIURFA', category: 'sehirler', diff: 3 },
  { word: 'DİYARBAKIR', category: 'sehirler', diff: 3 },

  // DOĞA & UZAY
  { word: 'GÜNEŞ', category: 'doga', diff: 1 },
  { word: 'YILDIZ', category: 'doga', diff: 1 },
  { word: 'BULUT', category: 'doga', diff: 1 },
  { word: 'DENİZ', category: 'doga', diff: 1 },
  { word: 'ORMAN', category: 'doga', diff: 1 },
  { word: 'NEHİR', category: 'doga', diff: 1 },
  { word: 'RÜZGAR', category: 'doga', diff: 1 },
  { word: 'YAĞMUR', category: 'doga', diff: 1 },
  { word: 'GÖKKUŞAĞI', category: 'doga', diff: 2 },
  { word: 'GEZEGEN', category: 'doga', diff: 2 },
  { word: 'YANARDAĞ', category: 'doga', diff: 2 },
  { word: 'ŞELALE', category: 'doga', diff: 2 },
  { word: 'GALAKSİ', category: 'doga', diff: 2 },
  { word: 'BUZUL', category: 'doga', diff: 2 },
  { word: 'OKYANUS', category: 'doga', diff: 2 },
  { word: 'DEPREM', category: 'doga', diff: 2 },
  { word: 'KANYON', category: 'doga', diff: 2 },
  { word: 'MAĞARA', category: 'doga', diff: 2 },
  { word: 'TAKIMYILDIZ', category: 'doga', diff: 3 },
  { word: 'KARADELİK', category: 'doga', diff: 3 },
  { word: 'ATMOSFER', category: 'doga', diff: 3 },
  { word: 'METEORİT', category: 'doga', diff: 3 },
  { word: 'EKİNOKS', category: 'doga', diff: 3 },
  { word: 'TSUNAMİ', category: 'doga', diff: 3 },
  { word: 'YÖRÜNGE', category: 'doga', diff: 2 },
  { word: 'TUTULMA', category: 'doga', diff: 2 },
  { word: 'VOLKAN', category: 'doga', diff: 2 },
  { word: 'ÇÖL', category: 'doga', diff: 1 },
  { word: 'MEVSİM', category: 'doga', diff: 2 },
  { word: 'NEBULA', category: 'doga', diff: 3 },
  { word: 'STRATOSFER', category: 'doga', diff: 3 },
  { word: 'İYONOSFER', category: 'doga', diff: 3 },
  { word: 'FİYORT', category: 'doga', diff: 3 },
  { word: 'GAYZER', category: 'doga', diff: 3 },
  { word: 'SARKIT', category: 'doga', diff: 3 },
  { word: 'OBRUK', category: 'doga', diff: 3 },
  { word: 'KRATER', category: 'doga', diff: 3 },
  { word: 'KUASAR', category: 'doga', diff: 3 },
  { word: 'PULSAR', category: 'doga', diff: 3 },
  { word: 'TAKIMADA', category: 'doga', diff: 3 },
  { word: 'YARIMADA', category: 'doga', diff: 3 },
  { word: 'GÖKTAŞI', category: 'doga', diff: 3 },
  { word: 'GÖKADA', category: 'doga', diff: 3 },

  // EŞYALAR
  { word: 'KİTAP', category: 'esyalar', diff: 1 },
  { word: 'KALEM', category: 'esyalar', diff: 1 },
  { word: 'SAAT', category: 'esyalar', diff: 1 },
  { word: 'GÖZLÜK', category: 'esyalar', diff: 1 },
  { word: 'ŞEMSİYE', category: 'esyalar', diff: 1 },
  { word: 'ANAHTAR', category: 'esyalar', diff: 1 },
  { word: 'LAMBA', category: 'esyalar', diff: 1 },
  { word: 'ÇANTA', category: 'esyalar', diff: 1 },
  { word: 'PUSULA', category: 'esyalar', diff: 2 },
  { word: 'BİSİKLET', category: 'esyalar', diff: 2 },
  { word: 'KULAKLIK', category: 'esyalar', diff: 2 },
  { word: 'DÜRBÜN', category: 'esyalar', diff: 2 },
  { word: 'TERMOS', category: 'esyalar', diff: 2 },
  { word: 'MİKROSKOP', category: 'esyalar', diff: 3 },
  { word: 'TELESKOP', category: 'esyalar', diff: 2 },
  { word: 'HARİTA', category: 'esyalar', diff: 1 },
  { word: 'FENER', category: 'esyalar', diff: 1 },
  { word: 'SANDIK', category: 'esyalar', diff: 2 },
  { word: 'BAVUL', category: 'esyalar', diff: 1 },
  { word: 'KLAVYE', category: 'esyalar', diff: 2 },
  { word: 'KUMSAATİ', category: 'esyalar', diff: 3 },
  { word: 'PERGEL', category: 'esyalar', diff: 3 },
  { word: 'METRONOM', category: 'esyalar', diff: 3 },
  { word: 'KALEİDOSKOP', category: 'esyalar', diff: 3 },
  { word: 'GRAMOFON', category: 'esyalar', diff: 3 },
  { word: 'DENİZALTI', category: 'esyalar', diff: 2 },
  { word: 'YELKENLİ', category: 'esyalar', diff: 2 },
  { word: 'HAMAK', category: 'esyalar', diff: 2 },
  { word: 'BÜYÜTEÇ', category: 'esyalar', diff: 2 },
  { word: 'SÜRAHİ', category: 'esyalar', diff: 2 },
  { word: 'BAROMETRE', category: 'esyalar', diff: 3 },
  { word: 'KRONOMETRE', category: 'esyalar', diff: 3 },
  { word: 'PERİSKOP', category: 'esyalar', diff: 3 },
  { word: 'JİROSKOP', category: 'esyalar', diff: 3 },
  { word: 'PROJEKTÖR', category: 'esyalar', diff: 3 },
  { word: 'SEKSTANT', category: 'esyalar', diff: 3 },
  { word: 'HİGROMETRE', category: 'esyalar', diff: 3 },
  { word: 'SİSMOGRAF', category: 'esyalar', diff: 3 },
  { word: 'MANCINIK', category: 'esyalar', diff: 3 },
  { word: 'ŞAMDAN', category: 'esyalar', diff: 3 },
  { word: 'ABAJUR', category: 'esyalar', diff: 3 },
  { word: 'ÇINGIRAK', category: 'esyalar', diff: 3 },
  { word: 'MENGENE', category: 'esyalar', diff: 3 },

  // YEMEK & İÇECEK
  { word: 'KAHVE', category: 'yemek', diff: 1 },
  { word: 'SİMİT', category: 'yemek', diff: 1 },
  { word: 'BÖREK', category: 'yemek', diff: 1 },
  { word: 'PİZZA', category: 'yemek', diff: 1 },
  { word: 'ELMA', category: 'yemek', diff: 1 },
  { word: 'ÇİLEK', category: 'yemek', diff: 1 },
  { word: 'MANTI', category: 'yemek', diff: 1 },
  { word: 'AYRAN', category: 'yemek', diff: 1 },
  { word: 'BAKLAVA', category: 'yemek', diff: 2 },
  { word: 'LİMONATA', category: 'yemek', diff: 2 },
  { word: 'KÜNEFE', category: 'yemek', diff: 2 },
  { word: 'MENEMEN', category: 'yemek', diff: 2 },
  { word: 'ÇİKOLATA', category: 'yemek', diff: 2 },
  { word: 'DONDURMA', category: 'yemek', diff: 2 },
  { word: 'KARPUZ', category: 'yemek', diff: 1 },
  { word: 'PORTAKAL', category: 'yemek', diff: 2 },
  { word: 'ZEYTİN', category: 'yemek', diff: 2 },
  { word: 'KESTANE', category: 'yemek', diff: 2 },
  { word: 'TARÇIN', category: 'yemek', diff: 2 },
  { word: 'SAHLEP', category: 'yemek', diff: 3 },
  { word: 'ENGİNAR', category: 'yemek', diff: 3 },
  { word: 'KRUASAN', category: 'yemek', diff: 3 },
  { word: 'TİRAMİSU', category: 'yemek', diff: 3 },
  { word: 'AVOKADO', category: 'yemek', diff: 2 },
  { word: 'FISTIK', category: 'yemek', diff: 2 },
  { word: 'PEKMEZ', category: 'yemek', diff: 2 },
  { word: 'İSKENDER', category: 'yemek', diff: 2 },
  { word: 'SÜTLAÇ', category: 'yemek', diff: 2 },
  { word: 'ZENCEFİL', category: 'yemek', diff: 3 },
  { word: 'KAKULE', category: 'yemek', diff: 3 },
  { word: 'KUŞKONMAZ', category: 'yemek', diff: 3 },
  { word: 'KARNABAHAR', category: 'yemek', diff: 3 },
  { word: 'BÖĞÜRTLEN', category: 'yemek', diff: 3 },
  { word: 'FRAMBUAZ', category: 'yemek', diff: 3 },
  { word: 'ZEYTİNYAĞI', category: 'yemek', diff: 3 },
  { word: 'ŞAMFISTIĞI', category: 'yemek', diff: 3 },
  { word: 'ZERDEÇAL', category: 'yemek', diff: 3 },
  { word: 'KARABİBER', category: 'yemek', diff: 3 },
  { word: 'KİŞNİŞ', category: 'yemek', diff: 3 },
  { word: 'MERCANKÖŞK', category: 'yemek', diff: 3 },
  { word: 'MANDALİNA', category: 'yemek', diff: 3 },
  { word: 'GREYFURT', category: 'yemek', diff: 3 },
  { word: 'PROFİTEROL', category: 'yemek', diff: 3 },

  // SANAT & OYUN
  { word: 'MÜZİK', category: 'sanat', diff: 1 },
  { word: 'RESİM', category: 'sanat', diff: 1 },
  { word: 'GİTAR', category: 'sanat', diff: 1 },
  { word: 'PİYANO', category: 'sanat', diff: 1 },
  { word: 'ROMAN', category: 'sanat', diff: 1 },
  { word: 'SAHNE', category: 'sanat', diff: 1 },
  { word: 'FİLM', category: 'sanat', diff: 1 },
  { word: 'TAVLA', category: 'sanat', diff: 1 },
  { word: 'SATRANÇ', category: 'sanat', diff: 2 },
  { word: 'BULMACA', category: 'sanat', diff: 2 },
  { word: 'ORKESTRA', category: 'sanat', diff: 2 },
  { word: 'TİYATRO', category: 'sanat', diff: 2 },
  { word: 'HEYKEL', category: 'sanat', diff: 2 },
  { word: 'KEMAN', category: 'sanat', diff: 1 },
  { word: 'BAĞLAMA', category: 'sanat', diff: 2 },
  { word: 'SENFONİ', category: 'sanat', diff: 3 },
  { word: 'MOZAİK', category: 'sanat', diff: 2 },
  { word: 'SİNEMA', category: 'sanat', diff: 1 },
  { word: 'KUKLA', category: 'sanat', diff: 2 },
  { word: 'LABİRENT', category: 'sanat', diff: 2 },
  { word: 'ORİGAMİ', category: 'sanat', diff: 3 },
  { word: 'SERAMİK', category: 'sanat', diff: 2 },
  { word: 'KALİGRAFİ', category: 'sanat', diff: 3 },
  { word: 'AKORDEON', category: 'sanat', diff: 3 },
  { word: 'KARİKATÜR', category: 'sanat', diff: 3 },
  { word: 'PALET', category: 'sanat', diff: 2 },
  { word: 'MELODİ', category: 'sanat', diff: 2 },
  { word: 'BALE', category: 'sanat', diff: 1 },
  { word: 'OPERA', category: 'sanat', diff: 2 },
  { word: 'VİTRİN', category: 'sanat', diff: 2 },
  { word: 'VİOLONSEL', category: 'sanat', diff: 3 },
  { word: 'SAKSOFON', category: 'sanat', diff: 3 },
  { word: 'TROMBON', category: 'sanat', diff: 3 },
  { word: 'PANTOMİM', category: 'sanat', diff: 3 },
  { word: 'KOREOGRAFİ', category: 'sanat', diff: 3 },
  { word: 'MİNYATÜR', category: 'sanat', diff: 3 },
  { word: 'FÜTÜRİZM', category: 'sanat', diff: 3 },
  { word: 'SÜRREALİZM', category: 'sanat', diff: 3 },
  { word: 'KLARNET', category: 'sanat', diff: 3 },
  { word: 'KSİLOFON', category: 'sanat', diff: 3 },
  { word: 'MONOLOG', category: 'sanat', diff: 3 },
  { word: 'VİRTÜÖZ', category: 'sanat', diff: 3 },
  { word: 'KOMPOZİTÖR', category: 'sanat', diff: 3 },

  // MESLEK & BİLİM
  { word: 'DOKTOR', category: 'meslek', diff: 1 },
  { word: 'MİMAR', category: 'meslek', diff: 1 },
  { word: 'PİLOT', category: 'meslek', diff: 1 },
  { word: 'AŞÇI', category: 'meslek', diff: 1 },
  { word: 'YAZAR', category: 'meslek', diff: 1 },
  { word: 'KAPTAN', category: 'meslek', diff: 1 },
  { word: 'AVUKAT', category: 'meslek', diff: 1 },
  { word: 'RESSAM', category: 'meslek', diff: 1 },
  { word: 'MÜHENDİS', category: 'meslek', diff: 2 },
  { word: 'ÖĞRETMEN', category: 'meslek', diff: 2 },
  { word: 'ASTRONOT', category: 'meslek', diff: 2 },
  { word: 'KÜTÜPHANE', category: 'meslek', diff: 2 },
  { word: 'KİMYAGER', category: 'meslek', diff: 2 },
  { word: 'ARKEOLOG', category: 'meslek', diff: 3 },
  { word: 'ECZACI', category: 'meslek', diff: 2 },
  { word: 'GAZETECİ', category: 'meslek', diff: 2 },
  { word: 'DEDEKTİF', category: 'meslek', diff: 2 },
  { word: 'VETERİNER', category: 'meslek', diff: 2 },
  { word: 'BOTANİK', category: 'meslek', diff: 3 },
  { word: 'FELSEFE', category: 'meslek', diff: 2 },
  { word: 'ALGORİTMA', category: 'meslek', diff: 3 },
  { word: 'MOLEKÜL', category: 'meslek', diff: 3 },
  { word: 'DENEY', category: 'meslek', diff: 1 },
  { word: 'FORMÜL', category: 'meslek', diff: 2 },
  { word: 'LABORATUVAR', category: 'meslek', diff: 3 },
  { word: 'HİPOTEZ', category: 'meslek', diff: 3 },
  { word: 'GEOMETRİ', category: 'meslek', diff: 2 },
  { word: 'TERCÜMAN', category: 'meslek', diff: 3 },
  { word: 'MARANGOZ', category: 'meslek', diff: 2 },
  { word: 'HEYKELTRAŞ', category: 'meslek', diff: 3 },
  { word: 'PALEONTOLOG', category: 'meslek', diff: 3 },
  { word: 'KARDİYOLOG', category: 'meslek', diff: 3 },
  { word: 'ASTRONOMİ', category: 'meslek', diff: 3 },
  { word: 'MİTOLOJİ', category: 'meslek', diff: 3 },
  { word: 'PARADOKS', category: 'meslek', diff: 3 },
  { word: 'DİPLOMASİ', category: 'meslek', diff: 3 },
  { word: 'KRİPTOLOJİ', category: 'meslek', diff: 3 },
  { word: 'BİYOTEKNOLOJİ', category: 'meslek', diff: 3 },
  { word: 'JEOLOJİ', category: 'meslek', diff: 3 },
  { word: 'FİLOZOF', category: 'meslek', diff: 3 },
  { word: 'SOSYOLOG', category: 'meslek', diff: 3 },
  { word: 'KATALİZÖR', category: 'meslek', diff: 3 },
  { word: 'ELEKTRON', category: 'meslek', diff: 3 },
  { word: 'TERMODİNAMİK', category: 'meslek', diff: 3 }
];

// Clean up any typo/duplicate words at import time
export function getWordsByCategory(categoryId) {
  if (!categoryId || categoryId === 'karisik') {
    return WORD_BANK;
  }
  const filtered = WORD_BANK.filter(item => item.category === categoryId);
  return filtered.length > 0 ? filtered : WORD_BANK;
}

export function getCategoryLabel(categoryId) {
  const found = CATEGORIES.find(c => c.id === categoryId);
  return found ? found.label : 'Karışık';
}

/**
 * Picks a word with progressive difficulty escalation across rounds and a strong bias toward Hard (diff=3) words.
 * - Round 1:         15% Kolay, 40% Orta, 45% Zor
 * - Middle rounds:    5% Kolay, 25% Orta, 70% Zor
 * - Final round(s):   0% Kolay, 15% Orta, 85% Zor
 */
export function getDifficultyWeights(round = 1, totalRounds = 3) {
  const progress = totalRounds <= 1 ? 1 : Math.min(1, Math.max(0, (round - 1) / (totalRounds - 1)));
  if (progress <= 0.15) {
    return { 1: 0.15, 2: 0.40, 3: 0.45 };
  }
  if (progress < 0.7) {
    return { 1: 0.05, 2: 0.25, 3: 0.70 };
  }
  return { 1: 0.0, 2: 0.15, 3: 0.85 };
}

export function pickRandomWord(categoryId, excludeWords = new Set(), options = {}) {
  const { round = 1, totalRounds = 3, rng = Math.random } = options;
  const pool = getWordsByCategory(categoryId);
  const available = pool.filter(item => !excludeWords.has(item.word));
  const list = available.length > 0 ? available : pool;

  const weights = getDifficultyWeights(round, totalRounds);
  const byDiff = {
    1: list.filter(item => item.diff === 1),
    2: list.filter(item => item.diff === 2),
    3: list.filter(item => item.diff === 3)
  };

  // Build weighted bucket list only for non-empty difficulty tiers
  const tiers = [1, 2, 3]
    .filter(d => byDiff[d].length > 0 && weights[d] > 0)
    .map(d => ({ diff: d, weight: weights[d] }));

  if (tiers.length > 0) {
    const totalW = tiers.reduce((sum, t) => sum + t.weight, 0);
    let roll = rng() * totalW;
    let chosenDiff = tiers[tiers.length - 1].diff;
    for (const t of tiers) {
      roll -= t.weight;
      if (roll <= 0) {
        chosenDiff = t.diff;
        break;
      }
    }
    const bucket = byDiff[chosenDiff];
    return bucket[Math.floor(rng() * bucket.length)];
  }

  return list[Math.floor(rng() * list.length)];
}

/**
 * Picks 3 distinct word cards (ideally 1 Kolay, 1 Orta, 1 Zor) for zero-typing 1v1 selection.
 */
export function pickWordCards(categoryId, excludeWords = new Set()) {
  const pool = getWordsByCategory(categoryId);
  const cards = [];
  const localUsed = new Set(excludeWords);

  for (const diff of [1, 2, 3]) {
    const candidates = pool.filter(item => item.diff === diff && !localUsed.has(item.word));
    if (candidates.length > 0) {
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      cards.push(picked);
      localUsed.add(picked.word);
    }
  }

  while (cards.length < 3) {
    const remaining = pool.filter(item => !localUsed.has(item.word));
    const source = remaining.length > 0 ? remaining : pool.filter(item => !cards.some(c => c.word === item.word));
    if (source.length === 0) break;
    const picked = source[Math.floor(Math.random() * source.length)];
    cards.push(picked);
    localUsed.add(picked.word);
  }

  return cards;
}
