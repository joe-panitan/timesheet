import { getDashboardSummary } from "@/lib/api";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Clock, FolderKanban, FileText, TrendingUp } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  let summary;
  try {
    summary = await getDashboardSummary();
  } catch {
    summary = null;
  }

  if (!summary) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <p className="text-muted-foreground">Unable to load dashboard data.</p>
          <p className="text-sm text-muted-foreground/60 mt-1">
            Make sure the API server is running on port 8080.
          </p>
        </div>
      </div>
    );
  }

  const stats = [
    {
      title: "Hours This Week",
      value: summary.total_hours_this_week.toFixed(1),
      description: "Total tracked hours",
      icon: Clock,
      gradient: "from-blue-500/10 to-cyan-500/10",
      iconColor: "text-blue-500",
      borderColor: "border-blue-500/20",
    },
    {
      title: "Hours This Month",
      value: summary.total_hours_this_month.toFixed(1),
      description: "Monthly total",
      icon: TrendingUp,
      gradient: "from-emerald-500/10 to-teal-500/10",
      iconColor: "text-emerald-500",
      borderColor: "border-emerald-500/20",
    },
    {
      title: "Total Projects",
      value: summary.total_projects,
      description: "Active projects",
      icon: FolderKanban,
      gradient: "from-violet-500/10 to-purple-500/10",
      iconColor: "text-violet-500",
      borderColor: "border-violet-500/20",
    },
    {
      title: "Total Entries",
      value: summary.total_entries,
      description: "Timesheet records",
      icon: FileText,
      gradient: "from-amber-500/10 to-orange-500/10",
      iconColor: "text-amber-500",
      borderColor: "border-amber-500/20",
    },
  ];

  const statusColors: Record<string, string> = {
    draft: "bg-zinc-500/10 text-zinc-400 border-zinc-500/20",
    submitted: "bg-blue-500/10 text-blue-400 border-blue-500/20",
    approved: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  };

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card
            key={stat.title}
            className={`relative overflow-hidden border ${stat.borderColor} bg-gradient-to-br ${stat.gradient}`}
          >
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">{stat.title}</p>
                  <p className="text-3xl font-bold mt-2 tracking-tight">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stat.description}</p>
                </div>
                <div className={`p-2.5 rounded-xl bg-background/50 ${stat.iconColor}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Entries */}
        <Card className="lg:col-span-2 border-border/50">
          <CardHeader>
            <CardTitle className="text-lg">Recent Entries</CardTitle>
            <CardDescription>Your latest timesheet submissions</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.recent_entries && summary.recent_entries.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/50">
                    <TableHead>Date</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Hours</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {summary.recent_entries.map((entry) => (
                    <TableRow key={entry.id} className="border-border/50">
                      <TableCell className="font-mono text-sm">
                        {new Date(entry.date).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })}
                      </TableCell>
                      <TableCell className="font-medium">{entry.project_name}</TableCell>
                      <TableCell>
                        <span className="font-mono">{entry.hours.toFixed(1)}</span>
                        <span className="text-muted-foreground text-xs ml-1">hrs</span>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-xs capitalize ${statusColors[entry.status] || ""}`}
                        >
                          {entry.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No recent entries found.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Hours by Project */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="text-lg">Hours by Project</CardTitle>
            <CardDescription>Total hours distribution</CardDescription>
          </CardHeader>
          <CardContent>
            {summary.hours_by_project && summary.hours_by_project.length > 0 ? (
              <div className="space-y-4">
                {summary.hours_by_project.map((project, idx) => {
                  const maxHours = Math.max(
                    ...summary.hours_by_project.map((p) => p.total_hours)
                  );
                  const percentage = (project.total_hours / maxHours) * 100;
                  const colors = [
                    "bg-blue-500",
                    "bg-emerald-500",
                    "bg-violet-500",
                    "bg-amber-500",
                    "bg-rose-500",
                  ];
                  return (
                    <div key={project.project_id} className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium truncate mr-4">
                          {project.project_name}
                        </span>
                        <span className="font-mono text-muted-foreground shrink-0">
                          {project.total_hours.toFixed(1)}h
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-muted overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${colors[idx % colors.length]}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">
                No project data available.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
