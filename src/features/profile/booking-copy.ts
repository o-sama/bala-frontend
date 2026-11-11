import type { SupportedLanguage } from "@/features/profile/translations"

interface BookingCopy {
  otherAllergies: string
  copy: string
  copying: string
  copied: string
  description: string
  error: string
  summary: string
  heading: string
  profileLink: string
}

export const bookingCopy: Record<SupportedLanguage, BookingCopy> = {
  en: {
    otherAllergies: "Other food allergies",
    copy: "Copy booking summary", copying: "Copying…", copied: "Summary copied",
    description: "Copies dining requirements and a link to the full public profile.",
    error: "Couldn’t copy automatically. Select the summary below and copy it manually.",
    summary: "Booking summary", heading: "Dining requirements for", profileLink: "Full Bala profile",
  },
  fr: {
    otherAllergies: "Autres allergies alimentaires",
    copy: "Copier le résumé de réservation", copying: "Copie…", copied: "Résumé copié",
    description: "Copie les besoins alimentaires et un lien vers le profil public complet.",
    error: "La copie automatique a échoué. Sélectionnez le résumé ci-dessous et copiez-le manuellement.",
    summary: "Résumé de réservation", heading: "Besoins alimentaires de", profileLink: "Profil Bala complet",
  },
  es: {
    otherAllergies: "Otras alergias alimentarias",
    copy: "Copiar resumen de reserva", copying: "Copiando…", copied: "Resumen copiado",
    description: "Copia las necesidades alimentarias y un enlace al perfil público completo.",
    error: "No se pudo copiar automáticamente. Seleccione el resumen y cópielo manualmente.",
    summary: "Resumen de reserva", heading: "Necesidades alimentarias de", profileLink: "Perfil completo de Bala",
  },
  ar: {
    otherAllergies: "حساسيات غذائية أخرى",
    copy: "نسخ ملخص الحجز", copying: "جارٍ النسخ…", copied: "تم نسخ الملخص",
    description: "ينسخ الاحتياجات الغذائية ورابطًا للملف العام الكامل.",
    error: "تعذّر النسخ تلقائيًا. حدد الملخص أدناه وانسخه يدويًا.",
    summary: "ملخص الحجز", heading: "الاحتياجات الغذائية لـ", profileLink: "ملف بالا الكامل",
  },
  tr: {
    otherAllergies: "Diğer gıda alerjileri",
    copy: "Rezervasyon özetini kopyala", copying: "Kopyalanıyor…", copied: "Özet kopyalandı",
    description: "Beslenme gereksinimlerini ve herkese açık profilin tamamına giden bağlantıyı kopyalar.",
    error: "Otomatik kopyalama başarısız oldu. Aşağıdaki özeti seçip elle kopyalayın.",
    summary: "Rezervasyon özeti", heading: "Beslenme gereksinimleri", profileLink: "Tam Bala profili",
  },
}
