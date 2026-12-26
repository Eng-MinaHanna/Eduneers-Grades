// إعدادات موقع درجات Eduneers — الـ Client ID ورابط الـBackend معرّفات عامة وآمنة في الكود.
// روابط شيتات الجروبات مش هنا: بتتخزن في سجل المنظومة وبتوصل للمستخدم حسب دوره وجروبه.
window.EDUNEERS_GRADES_CONFIG = {
  googleClientId: "1063537921701-5amqoj2gj4vp0ospec6i8fnm82ln9snu.apps.googleusercontent.com",
  backendUrl: "https://script.google.com/macros/s/AKfycbxC9pbr5METfO0xE-LujjCQCm_EbN3x61-st3f8PExRvCLQDaw3d1J5uI7Gx8M7ING_/exec"
};

// رابط config.js هو المرجع الموحّد؛ أي رابط Backend محفوظ مختلف من نشر قديم
// (مفتاح eduneers_backend_url المشترك على نفس النطاق) بيتمسح عشان ما يوجّهش
// أي موقع لخادم قديم ويرفض الجلسة المشتركة. الجلسة نفسها ما بتتمسش.
try {
  const savedBackend = (localStorage.getItem("eduneers_backend_url") || "").trim();
  if (savedBackend && savedBackend !== window.EDUNEERS_GRADES_CONFIG.backendUrl) {
    localStorage.removeItem("eduneers_backend_url");
  }
} catch (e) {}
