import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClipboardList, CheckCircle, AlertTriangle } from "lucide-react";

interface QueryLog {
  id: string;
  query: string;
  role: string;
  timestamp: string;
  status: "Answered" | "Escalated";
}

const sampleLogs: QueryLog[] = [
  { id: "1", query: "What are the admission requirements for CS?", role: "Student", timestamp: "2025-02-22 10:23 AM", status: "Answered" },
  { id: "2", query: "How do I reset my faculty portal password?", role: "Staff", timestamp: "2025-02-22 09:45 AM", status: "Escalated" },
  { id: "3", query: "What is the refund policy for dropped courses?", role: "Student", timestamp: "2025-02-21 04:12 PM", status: "Answered" },
  { id: "4", query: "When is the next faculty meeting?", role: "Staff", timestamp: "2025-02-21 02:30 PM", status: "Answered" },
  { id: "5", query: "Can I transfer credits from another university?", role: "Student", timestamp: "2025-02-21 11:05 AM", status: "Answered" },
  { id: "6", query: "What is the process for academic probation appeal?", role: "Student", timestamp: "2025-02-20 03:18 PM", status: "Escalated" },
  { id: "7", query: "How to update course syllabus on the portal?", role: "Staff", timestamp: "2025-02-20 01:42 PM", status: "Answered" },
  { id: "8", query: "Hostel allotment schedule for next semester?", role: "Student", timestamp: "2025-02-19 09:00 AM", status: "Answered" },
];

const QueryLogsPage = () => {
  return (
    <div className="p-4 md:p-6 space-y-6 animate-fade-in">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center">
          <ClipboardList className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h2 className="font-display font-semibold text-xl">Query Logs</h2>
          <p className="text-muted-foreground text-sm">History of all chatbot interactions</p>
        </div>
      </div>

      <div className="glass-card rounded-xl overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-secondary/50">
              <TableHead className="font-semibold">Query</TableHead>
              <TableHead className="font-semibold">Role</TableHead>
              <TableHead className="font-semibold">Timestamp</TableHead>
              <TableHead className="font-semibold">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sampleLogs.map((log, i) => (
              <TableRow key={log.id} className="animate-fade-in" style={{ animationDelay: `${i * 50}ms` }}>
                <TableCell className="font-medium text-sm max-w-xs truncate">{log.query}</TableCell>
                <TableCell>
                  <Badge variant="secondary" className="text-xs font-medium">
                    {log.role}
                  </Badge>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{log.timestamp}</TableCell>
                <TableCell>
                  {log.status === "Answered" ? (
                    <Badge className="bg-success/10 text-success hover:bg-success/20 border-0 gap-1">
                      <CheckCircle className="h-3 w-3" /> Answered
                    </Badge>
                  ) : (
                    <Badge className="bg-warning/10 text-warning hover:bg-warning/20 border-0 gap-1">
                      <AlertTriangle className="h-3 w-3" /> Escalated
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default QueryLogsPage;
