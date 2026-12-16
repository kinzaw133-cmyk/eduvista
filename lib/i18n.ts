export type AppLanguage = "en" | "ur" | "sd";

export const LANG_COOKIE = "eduvista_lang";

export const LANGUAGE_META: Record<
  AppLanguage,
  { label: string; nativeLabel: string; dir: "ltr" | "rtl" }
> = {
  en: { label: "English", nativeLabel: "EN", dir: "ltr" },
  ur: { label: "Urdu", nativeLabel: "اردو", dir: "rtl" },
  sd: { label: "Sindhi", nativeLabel: "سنڌي", dir: "rtl" },
};

export function normalizeLanguage(value?: string | null): AppLanguage {
  if (value === "ur" || value === "sd") return value;
  return "en";
}

export const TRANSLATIONS: Record<
  AppLanguage,
  {
    schoolTagline: string;
    switchPortal: string;
    portalLogin: string;
    nav: Record<string, string>;
    dashboard: {
      welcomeBack: string;
      heroHeadline: string;
      manageStudents: string;
      rolesPermissions: string;
      pieSectionTitle: string;
      pieSectionSub: string;
      feeShare: string;
      attendanceMix: string;
      enrollmentByClass: string;
      examGrades: string;
      facultyDept: string;
    };
    announcements: {
      title: string;
      postNew: string;
      publish: string;
      visible: string;
      postedBy: string;
    };
    challan: {
      bankCopy: string;
      schoolCopy: string;
      studentCopy: string;
      title: string;
      dueDate: string;
      lateFine: string;
      payableBefore: string;
      payableAfter: string;
      paymentMethods: string;
      grNumber: string;
      fatherName: string;
      classLabel: string;
      printChallan: string;
    };
    reportCard: {
      title: string;
      studentDashboard: string;
      parentPortal: string;
      printReport: string;
      attendance: string;
      fees: string;
      examResults: string;
      overallAvg: string;
      announcements: string;
    };
  }
> = {
  en: {
    schoolTagline: "School Management System",
    switchPortal: "Switch Portal",
    portalLogin: "GR / Staff Login",
    nav: {
      "/admin": "Overview",
      "/admin/teachers": "Teachers",
      "/admin/students": "Students, GR & Fees",
      "/admin/classes": "Classes & Subjects",
      "/admin/timetable": "Timetable",
      "/teacher/schedule": "Teacher Daily Schedule",
      "/exams": "Exams & Student Results",
      "/bise": "Sindh BISE Exams",
      "/admin/staff-compliance": "Staff, Payroll & SEMIS",
      "/alerts": "WhatsApp / SMS Alerts",
      "/admin/permissions": "Roles & Permissions",
      "/announcements": "Announcements",
      "/queries": "Queries Chat",
      "/teacher": "Overview",
      "/teacher/attendance": "Attendance (Offline PWA)",
      "/teacher/assignments": "Assignments",
      "/teacher/results": "Gradebook & Practicals",
      "/student": "My Dashboard",
    },
    dashboard: {
      welcomeBack: "Welcome back",
      heroHeadline: "Your school is having a great week",
      manageStudents: "+ Manage GR & Students",
      rolesPermissions: "Roles & permissions",
      pieSectionTitle: "Campus Analytics & Pie Charts",
      pieSectionSub: "Hover or tap any slice to inspect live school breakdowns",
      feeShare: "Fee Collection Share",
      attendanceMix: "Attendance Distribution",
      enrollmentByClass: "Enrollment by Class",
      examGrades: "Exam Grade Distribution",
      facultyDept: "Faculty by Department",
    },
    announcements: {
      title: "Notice Board & Announcements",
      postNew: "Post New Notice",
      publish: "Publish Notice",
      visible: "notices visible",
      postedBy: "Posted by",
    },
    challan: {
      bankCopy: "BANK COPY",
      schoolCopy: "SCHOOL COPY",
      studentCopy: "STUDENT COPY",
      title: "Monthly Bank Fee Challan",
      dueDate: "Due Date",
      lateFine: "Late Fine",
      payableBefore: "Payable Within Due Date",
      payableAfter: "Payable After Due Date",
      paymentMethods: "Bank / JazzCash / Easypaisa / Raast",
      grNumber: "GR No.",
      fatherName: "Father Name",
      classLabel: "Class",
      printChallan: "Print 3-Copy Challan",
    },
    reportCard: {
      title: "Official Student Academic Report Card",
      studentDashboard: "Student Dashboard",
      parentPortal: "Parent Portal",
      printReport: "Print Report Card",
      attendance: "Attendance",
      fees: "Fees (Paid / Total)",
      examResults: "Exam Results & Report Card",
      overallAvg: "Overall",
      announcements: "School Announcements",
    },
  },
  ur: {
    schoolTagline: "اسکول مینجمنٹ سسٹم",
    switchPortal: "پورٹل تبدیل کریں",
    portalLogin: "جی آر / اسٹاف لاگ ان",
    nav: {
      "/admin": "جائزہ (ڈیش بورڈ)",
      "/admin/teachers": "اساتذہ",
      "/admin/students": "طلبہ، جی آر اور فیس",
      "/admin/classes": "کلاسز اور مضامین",
      "/admin/timetable": "ٹائم ٹیبل",
      "/teacher/schedule": "اساتذہ کا یومیہ شیڈول",
      "/exams": "امتحانات اور طلبہ کے نتائج",
      "/bise": "سندھ بورڈ امتحانات",
      "/admin/staff-compliance": "اسٹاف، تنخواہ اور سیمس",
      "/alerts": "واٹس ایپ / ایس ایم ایس الرٹس",
      "/admin/permissions": "کردار اور اختیارات",
      "/announcements": "اعلانات",
      "/queries": "سوالات چیٹ",
      "/teacher": "جائزہ",
      "/teacher/attendance": "حاضری (آف لائن پی ڈبلیو اے)",
      "/teacher/assignments": "ہوم ورک / اسائنمنٹس",
      "/teacher/results": "مارکس اور پریکٹیکل",
      "/student": "میرا ڈیش بورڈ",
    },
    dashboard: {
      welcomeBack: "خوش آمدید",
      heroHeadline: "آپ کے اسکول کا ہفتہ شاندار گزر رہا ہے",
      manageStudents: "+ طلبہ و جی آر رجسٹر",
      rolesPermissions: "اختیارات و کردار",
      pieSectionTitle: "کیمپس اینالیٹکس اور پائی چارٹس",
      pieSectionSub: "تفصیل دیکھنے کے لیے کسی بھی حصے پر کلک کریں",
      feeShare: "فیس وصولی کی شرح",
      attendanceMix: "حاضری کی تقسیم",
      enrollmentByClass: "کلاس کے لحاظ سے طلبہ",
      examGrades: "امتحانی گریڈز کی تقسیم",
      facultyDept: "شعبہ جات کے اساتذہ",
    },
    announcements: {
      title: "نوٹس بورڈ اور اعلانات",
      postNew: "نیا اعلان شائع کریں",
      publish: "اعلان شائع کریں",
      visible: "اعلانات موجود ہیں",
      postedBy: "جاری کردہ",
    },
    challan: {
      bankCopy: "بینک کاپی",
      schoolCopy: "اسکول کاپی",
      studentCopy: "طالب علم کاپی",
      title: "ماہانہ بینک فیس چالان",
      dueDate: "آخری تاریخ",
      lateFine: "لیٹ فیس جرمانہ",
      payableBefore: "مقررہ تاریخ تک واجب الادا",
      payableAfter: "تاخیر کے بعد واجب الادا",
      paymentMethods: "بینک / جاز کیش / ایزی پیسہ / راست",
      grNumber: "جی آر نمبر",
      fatherName: "والد کا نام",
      classLabel: "کلاس",
      printChallan: "3 کاپی چالان پرنٹ کریں",
    },
    reportCard: {
      title: "سرکاری تعلیمی رپورٹ کارڈ",
      studentDashboard: "طالب علم ڈیش بورڈ",
      parentPortal: "والدین پورٹل",
      printReport: "رپورٹ کارڈ پرنٹ کریں",
      attendance: "حاضری",
      fees: "فیس (ادا شدہ / کل)",
      examResults: "امتحانی نتائج اور رپورٹ کارڈ",
      overallAvg: "مجموعی اوسط",
      announcements: "اسکول کے اعلانات",
    },
  },
  sd: {
    schoolTagline: "اسڪول مئنيجمينٽ سسٽم",
    switchPortal: "پورٽل تبديل ڪريو",
    portalLogin: "جي آر / اسٽاف لاگ ان",
    nav: {
      "/admin": "جائزو (ڊيش بورڊ)",
      "/admin/teachers": "استاد",
      "/admin/students": "شاگرد، جي آر ۽ فيس",
      "/admin/classes": "ڪلاسز ۽ مضمون",
      "/admin/timetable": "ٽائيم ٽيبل",
      "/teacher/schedule": "استادن جو روزانو شيڊول",
      "/exams": "امتحان ۽ شاگردن جا نتيجا",
      "/bise": "سنڌ بورڊ امتحان",
      "/admin/staff-compliance": "اسٽاف، پگهار ۽ سيمس",
      "/alerts": "واٽس ايپ / ايس ايم ايس الرٽس",
      "/admin/permissions": "اختيار ۽ ڪردار",
      "/announcements": "اعلان",
      "/queries": "سوال چيٽ",
      "/teacher": "جائزو",
      "/teacher/attendance": "حاضري (آف لائين پي ڊبليو اي)",
      "/teacher/assignments": "هوم ورڪ / اسائنمينٽ",
      "/teacher/results": "مارڪس ۽ پريڪٽيڪل",
      "/student": "منهنجو ڊيش بورڊ",
    },
    dashboard: {
      welcomeBack: "ڀليڪار",
      heroHeadline: "توهان جي اسڪول جو هفتو بهترين گذري رهيو آهي",
      manageStudents: "+ شاگرد ۽ جي آر رجسٽر",
      rolesPermissions: "اختيار ۽ ڪردار",
      pieSectionTitle: "ڪيمپس اينالائيٽڪس ۽ پائي چارٽس",
      pieSectionSub: "تفصيل ڏسڻ لاءِ ڪنهن به حصي تي ڪلڪ ڪريو",
      feeShare: "فيس وصولي جو حصو",
      attendanceMix: "حاضري جي ورهاست",
      enrollmentByClass: "ڪلاس موجب شاگرد",
      examGrades: "امتحاني گريڊز جي ورهاست",
      facultyDept: "شعبن موجب استاد",
    },
    announcements: {
      title: "نوٽيس بورڊ ۽ اعلان",
      postNew: "نئون اعلان شايع ڪريو",
      publish: "اعلان شايع ڪريو",
      visible: "اعلان موجود آهن",
      postedBy: "پاران جاري ڪيل",
    },
    challan: {
      bankCopy: "بئنڪ ڪاپي",
      schoolCopy: "اسڪول ڪاپي",
      studentCopy: "شاگرد ڪاپي",
      title: "ماهوار بئنڪ فيس چالان",
      dueDate: "آخري تاريخ",
      lateFine: "ليٽ فيس ڏنڊ",
      payableBefore: "مقرر تاريخ تائين واجب الادا",
      payableAfter: "آخري تاريخ کان پوءِ واجب الادا",
      paymentMethods: "بئنڪ / جاز ڪيش / ايزي پيسا / راست",
      grNumber: "جي آر نمبر",
      fatherName: "پيءُ جو نالو",
      classLabel: "ڪلاس",
      printChallan: "3 ڪاپي چالان پرنٽ ڪريو",
    },
    reportCard: {
      title: "سرڪاري تعليمي رپورٽ ڪارڊ",
      studentDashboard: "شاگرد ڊيش بورڊ",
      parentPortal: "والدين پورٽل",
      printReport: "رپورٽ ڪارڊ پرنٽ ڪريو",
      attendance: "حاضري",
      fees: "فيس (ادا ٿيل / ڪل)",
      examResults: "امتحاني نتيجا ۽ رپورٽ ڪارڊ",
      overallAvg: "مجموعي شرح",
      announcements: "اسڪول جا اعلان",
    },
  },
};
