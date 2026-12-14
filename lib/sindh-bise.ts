export type SindhBoard =
  | "Karachi"
  | "Hyderabad"
  | "Sukkur"
  | "Larkana"
  | "Mirpurkhas"
  | "Shaheed Benazirabad";

export type BiseGroup =
  | "Science (Biology)"
  | "Computer Science"
  | "General"
  | "Pre-Medical"
  | "Pre-Engineering"
  | "Commerce";

export const SINDH_BOARDS: Array<{ id: SindhBoard; name: string; fullName: string }> = [
  { id: "Karachi", name: "Karachi (BSEK / BIEK)", fullName: "Board of Secondary & Intermediate Education, Karachi" },
  { id: "Hyderabad", name: "BISE Hyderabad", fullName: "Board of Intermediate & Secondary Education, Hyderabad" },
  { id: "Sukkur", name: "BISE Sukkur", fullName: "Board of Intermediate & Secondary Education, Sukkur" },
  { id: "Larkana", name: "BISE Larkana", fullName: "Board of Intermediate & Secondary Education, Larkana" },
  { id: "Mirpurkhas", name: "BISE Mirpurkhas", fullName: "Board of Intermediate & Secondary Education, Mirpurkhas" },
  { id: "Shaheed Benazirabad", name: "BISE SBA (Nawabshah)", fullName: "Board of Intermediate & Secondary Education, Shaheed Benazirabad" },
];

export interface BiseSubjectSpec {
  name: string;
  theoryMax: number;
  practicalMax: number;
}

export const BISE_GROUP_SUBJECTS: Record<BiseGroup, BiseSubjectSpec[]> = {
  "Science (Biology)": [
    { name: "English", theoryMax: 100, practicalMax: 0 },
    { name: "Sindhi / Urdu", theoryMax: 100, practicalMax: 0 },
    { name: "Islamiat / Ethics", theoryMax: 50, practicalMax: 0 },
    { name: "Pakistan Studies", theoryMax: 50, practicalMax: 0 },
    { name: "Mathematics", theoryMax: 100, practicalMax: 0 },
    { name: "Physics", theoryMax: 85, practicalMax: 15 },
    { name: "Chemistry", theoryMax: 85, practicalMax: 15 },
    { name: "Biology", theoryMax: 85, practicalMax: 15 },
  ],
  "Computer Science": [
    { name: "English", theoryMax: 100, practicalMax: 0 },
    { name: "Sindhi / Urdu", theoryMax: 100, practicalMax: 0 },
    { name: "Islamiat / Ethics", theoryMax: 50, practicalMax: 0 },
    { name: "Pakistan Studies", theoryMax: 50, practicalMax: 0 },
    { name: "Mathematics", theoryMax: 100, practicalMax: 0 },
    { name: "Physics", theoryMax: 85, practicalMax: 15 },
    { name: "Chemistry", theoryMax: 85, practicalMax: 15 },
    { name: "Computer Science", theoryMax: 75, practicalMax: 25 },
  ],
  General: [
    { name: "English", theoryMax: 100, practicalMax: 0 },
    { name: "Sindhi / Urdu", theoryMax: 100, practicalMax: 0 },
    { name: "Islamiat / Ethics", theoryMax: 50, practicalMax: 0 },
    { name: "Pakistan Studies", theoryMax: 50, practicalMax: 0 },
    { name: "General Mathematics", theoryMax: 100, practicalMax: 0 },
    { name: "General Science", theoryMax: 100, practicalMax: 0 },
    { name: "Civics", theoryMax: 100, practicalMax: 0 },
  ],
  "Pre-Medical": [
    { name: "English", theoryMax: 100, practicalMax: 0 },
    { name: "Urdu / Sindhi", theoryMax: 100, practicalMax: 0 },
    { name: "Islamiat / Ethics", theoryMax: 50, practicalMax: 0 },
    { name: "Pakistan Studies", theoryMax: 50, practicalMax: 0 },
    { name: "Physics", theoryMax: 85, practicalMax: 15 },
    { name: "Chemistry", theoryMax: 85, practicalMax: 15 },
    { name: "Biology", theoryMax: 85, practicalMax: 15 },
  ],
  "Pre-Engineering": [
    { name: "English", theoryMax: 100, practicalMax: 0 },
    { name: "Urdu / Sindhi", theoryMax: 100, practicalMax: 0 },
    { name: "Islamiat / Ethics", theoryMax: 50, practicalMax: 0 },
    { name: "Pakistan Studies", theoryMax: 50, practicalMax: 0 },
    { name: "Mathematics", theoryMax: 100, practicalMax: 0 },
    { name: "Physics", theoryMax: 85, practicalMax: 15 },
    { name: "Chemistry", theoryMax: 85, practicalMax: 15 },
  ],
  Commerce: [
    { name: "English", theoryMax: 100, practicalMax: 0 },
    { name: "Urdu / Sindhi", theoryMax: 100, practicalMax: 0 },
    { name: "Islamiat / Ethics", theoryMax: 50, practicalMax: 0 },
    { name: "Principles of Accounting", theoryMax: 100, practicalMax: 0 },
    { name: "Principles of Commerce", theoryMax: 100, practicalMax: 0 },
    { name: "Business Mathematics", theoryMax: 100, practicalMax: 0 },
  ],
};

export const MATRIC_GROUPS: BiseGroup[] = ["Science (Biology)", "Computer Science", "General"];
export const INTER_GROUPS: BiseGroup[] = ["Pre-Medical", "Pre-Engineering", "Computer Science", "Commerce"];

/** Computes Sindh BISE standard letter grade & pass status. */
export function computeBiseGrade(pct: number): { grade: string; remarks: string } {
  if (pct >= 80) return { grade: "A-1", remarks: "Outstanding" };
  if (pct >= 70) return { grade: "A", remarks: "Excellent" };
  if (pct >= 60) return { grade: "B", remarks: "Very Good" };
  if (pct >= 50) return { grade: "C", remarks: "Good" };
  if (pct >= 40) return { grade: "D", remarks: "Fair" };
  if (pct >= 33) return { grade: "E", remarks: "Pass" };
  return { grade: "F", remarks: "Fail" };
}
