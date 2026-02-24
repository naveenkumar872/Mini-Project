import { ScrollText } from "lucide-react";

const policies = [
  { title: "Academic Integrity Policy", summary: "Guidelines on plagiarism, cheating, and academic dishonesty. All students must adhere to the honor code.", updated: "Jan 2025" },
  { title: "Attendance & Leave Policy", summary: "Minimum 75% attendance required. Medical and emergency leave procedures outlined.", updated: "Dec 2024" },
  { title: "Data Privacy Policy", summary: "How student and staff data is collected, stored, and protected in compliance with regulations.", updated: "Feb 2025" },
  { title: "Anti-Harassment Policy", summary: "Zero tolerance for harassment. Reporting mechanisms and grievance redressal procedures.", updated: "Nov 2024" },
  { title: "Examination Policy", summary: "Rules for examinations including conduct, grading criteria, and re-evaluation procedures.", updated: "Jan 2025" },
  { title: "IT Usage Policy", summary: "Acceptable use of college IT resources, network access, and cybersecurity guidelines.", updated: "Feb 2025" },
];

const PoliciesPage = () => (
  <div className="p-4 md:p-6 space-y-6 animate-fade-in">
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
        <ScrollText className="h-5 w-5 text-primary-foreground" />
      </div>
      <div>
        <h2 className="font-display font-semibold text-xl">Policies</h2>
        <p className="text-muted-foreground text-sm">Institutional policies and guidelines</p>
      </div>
    </div>

    <div className="grid gap-4 sm:grid-cols-2">
      {policies.map((p, i) => (
        <div key={p.title} className="glass-card rounded-xl p-5 hover:shadow-lg transition-shadow animate-fade-in" style={{ animationDelay: `${i * 60}ms` }}>
          <h3 className="font-display font-semibold text-base mb-2">{p.title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{p.summary}</p>
          <p className="text-xs text-muted-foreground mt-3">Updated: {p.updated}</p>
        </div>
      ))}
    </div>
  </div>
);

export default PoliciesPage;
