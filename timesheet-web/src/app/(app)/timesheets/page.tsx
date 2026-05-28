"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import {
  Plus,
  Trash2,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  ArrowRight,
  Pencil
} from "lucide-react";
import { toast } from "sonner";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import type { TimesheetEntry, Project } from "@/types";

const PROJECT_ACTIVITIES: Record<string, string[]> = {
  "p1": [
    "UI Design",
    "Frontend Coding",
    "Responsiveness Testing",
    "Content Writing",
    "Client Review"
  ],
  "p2": [
    "Expo Setup",
    "React Native Development",
    "Push Notifications",
    "App Store Submission",
    "Bug Fixing"
  ],
  "p3": [
    "API Documentation Review",
    "Stripe Gateway Integration",
    "OAuth Setup",
    "Security Testing",
    "Webhooks Configuration"
  ],
  "p4": [
    "Database Backup",
    "Schema Mapping",
    "Migration Scripting",
    "Data Validation",
    "Post-Migration Sync"
  ]
};

const DEFAULT_ACTIVITIES = [
  "Requirements Gathering",
  "Analysis & Planning",
  "Development",
  "Testing & QA",
  "Deployment & Devops",
  "Meeting & Sync",
  "Administrative Tasks"
];

function getActivitiesForProject(projectId: string, projectName?: string): string[] {
  if (PROJECT_ACTIVITIES[projectId]) {
    return PROJECT_ACTIVITIES[projectId];
  }
  if (projectName) {
    const nameLower = projectName.toLowerCase();
    if (nameLower.includes("web")) return PROJECT_ACTIVITIES["p1"];
    if (nameLower.includes("mobile") || nameLower.includes("app")) return PROJECT_ACTIVITIES["p2"];
    if (nameLower.includes("api") || nameLower.includes("integration")) return PROJECT_ACTIVITIES["p3"];
    if (nameLower.includes("data") || nameLower.includes("migration")) return PROJECT_ACTIVITIES["p4"];
  }
  return DEFAULT_ACTIVITIES;
}

// Helper to parse input values like "0.30" -> 0.5 decimal hours
function parseHoursInput(valStr: string): number {
  const clean = valStr.trim();
  if (!clean) return 0;
  const num = parseFloat(clean);
  if (isNaN(num) || num <= 0) return 0;
  
  if (clean.includes('.')) {
    const parts = clean.split('.');
    const h = parseInt(parts[0]) || 0;
    let mStr = parts[1] || '0';
    
    let mins = 0;
    if (mStr.length === 1) {
      if (mStr === '5') {
        mins = 30;
      } else {
        mins = parseInt(mStr) * 10;
      }
    } else {
      mStr = mStr.substring(0, 2);
      mins = parseInt(mStr);
    }
    
    if (mins >= 60) {
      return num;
    } else {
      return h + (mins / 60);
    }
  } else {
    return num;
  }
}

// Helper to format decimal hours back to input values like 0.5 -> "0.30"
function decimalToHMM(dec: number): string {
  if (dec <= 0) return "";
  const hours = Math.floor(dec);
  const mins = Math.round((dec - hours) * 60);
  if (mins === 0) return hours.toString();
  return `${hours}.${mins.toString().padStart(2, '0')}`;
}

// Helper to format decimal hours to human-readable text e.g. 1.5 -> "1h 30m"
function formatDecimalHours(dec: number): string {
  const hours = Math.floor(dec);
  const mins = Math.round((dec - hours) * 60);
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

// Calculates dates starting on Sunday
function getWeekDates(d: Date): Date[] {
  const date = new Date(d);
  const day = date.getDay(); // Sunday is 0, Monday is 1, etc.
  const diff = date.getDate() - day; // Adjust to Sunday as start of week
  const sunday = new Date(date.setDate(diff));
  sunday.setHours(0, 0, 0, 0);

  const dates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const nextDate = new Date(sunday);
    nextDate.setDate(sunday.getDate() + i);
    dates.push(nextDate);
  }
  return dates;
}

function formatDateString(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

interface DayColors {
  text: string;
  border: string;
  ring: string;
  bg: string;
  activeBorder: string;
  todayBadge: string;
  todayBorder: string;
}

function getDayColors(idx: number): DayColors {
  switch (idx) {
    case 0: // Sun: Rose
      return {
        text: "text-rose-500 dark:text-rose-400 font-semibold",
        border: "border-rose-200 dark:border-rose-800/40",
        ring: "ring-rose-500/20 dark:ring-rose-400/20",
        bg: "bg-rose-500/5 dark:bg-rose-950/20",
        activeBorder: "border-rose-500 dark:border-rose-400 ring-2 ring-rose-500/20",
        todayBadge: "bg-rose-500 text-white shadow-rose-500/25",
        todayBorder: "border-rose-500/70"
      };
    case 1: // Mon: Yellow
      return {
        text: "text-yellow-600 dark:text-yellow-500 font-semibold",
        border: "border-yellow-200 dark:border-yellow-800/40",
        ring: "ring-yellow-500/25 dark:ring-yellow-400/20",
        bg: "bg-yellow-500/5 dark:bg-yellow-950/20",
        activeBorder: "border-yellow-500 dark:border-yellow-400 ring-2 ring-yellow-500/20",
        todayBadge: "bg-yellow-500 text-white shadow-yellow-500/25",
        todayBorder: "border-yellow-500/70"
      };
    case 2: // Tue: Pink
      return {
        text: "text-pink-500 dark:text-pink-400 font-semibold",
        border: "border-pink-200 dark:border-pink-800/40",
        ring: "ring-pink-500/20 dark:ring-pink-400/20",
        bg: "bg-pink-500/5 dark:bg-pink-950/20",
        activeBorder: "border-pink-500 dark:border-pink-400 ring-2 ring-pink-500/20",
        todayBadge: "bg-pink-500 text-white shadow-pink-500/25",
        todayBorder: "border-pink-500/70"
      };
    case 3: // Wed: Emerald
      return {
        text: "text-emerald-500 dark:text-emerald-400 font-semibold",
        border: "border-emerald-200 dark:border-emerald-800/40",
        ring: "ring-emerald-500/20 dark:ring-emerald-400/20",
        bg: "bg-emerald-500/5 dark:bg-emerald-950/20",
        activeBorder: "border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-500/20",
        todayBadge: "bg-emerald-500 text-white shadow-emerald-500/25",
        todayBorder: "border-emerald-500/70"
      };
    case 4: // Thu: Orange
      return {
        text: "text-orange-500 dark:text-orange-400 font-semibold",
        border: "border-orange-200 dark:border-orange-800/40",
        ring: "ring-orange-500/20 dark:ring-orange-400/20",
        bg: "bg-orange-500/5 dark:bg-orange-950/20",
        activeBorder: "border-orange-500 dark:border-orange-400 ring-2 ring-orange-500/20",
        todayBadge: "bg-orange-500 text-white shadow-orange-500/25",
        todayBorder: "border-orange-500/70"
      };
    case 5: // Fri: Sky Blue
      return {
        text: "text-sky-500 dark:text-sky-400 font-semibold",
        border: "border-sky-200 dark:border-sky-800/40",
        ring: "ring-sky-500/20 dark:ring-sky-400/20",
        bg: "bg-sky-500/5 dark:bg-sky-950/20",
        activeBorder: "border-sky-500 dark:border-sky-400 ring-2 ring-sky-500/20",
        todayBadge: "bg-sky-500 text-white shadow-sky-500/25",
        todayBorder: "border-sky-500/70"
      };
    case 6: // Sat: Violet
      return {
        text: "text-violet-500 dark:text-violet-400 font-semibold",
        border: "border-violet-200 dark:border-violet-800/40",
        ring: "ring-violet-500/20 dark:ring-violet-400/20",
        bg: "bg-violet-500/5 dark:bg-violet-950/20",
        activeBorder: "border-violet-500 dark:border-violet-400 ring-2 ring-violet-500/20",
        todayBadge: "bg-violet-500 text-white shadow-violet-500/25",
        todayBorder: "border-violet-500/70"
      };
    default:
      return {
        text: "text-muted-foreground",
        border: "border-border/50",
        ring: "ring-border/50",
        bg: "",
        activeBorder: "",
        todayBadge: "bg-muted text-foreground shadow-muted/25",
        todayBorder: "border-border/70"
      };
  }
}

export default function TimesheetsPage() {
  const [entries, setEntries] = useState<TimesheetEntry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Week navigation state
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

  // Edit Mode state
  const [editingEntryIds, setEditingEntryIds] = useState<string[] | null>(null);

  // Form states
  const [formProjectId, setFormProjectId] = useState("");
  const [formActivity, setFormActivity] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formHours, setFormHours] = useState<string[]>(Array(7).fill(""));
  const [activeDayIndex, setActiveDayIndex] = useState<number | null>(null);
  const [savedRowsPage, setSavedRowsPage] = useState(1);
  const [savedRowsLimit, setSavedRowsLimit] = useState("10");

  const weekDates = useMemo(() => getWeekDates(selectedDate), [selectedDate]);
  const weekDateStrings = useMemo(() => weekDates.map(formatDateString), [weekDates]);

  const fetchData = useCallback(async () => {
    try {
      const [tsRes, projRes] = await Promise.all([
        fetch("/api/proxy/timesheets"),
        fetch("/api/proxy/projects"),
      ]);
      const tsData = await tsRes.json();
      const projData = await projRes.json();

      const fetchedEntries = tsData.data || [];
      const fetchedProjects = (projData.data || []).filter((p: Project) => p.status === "active");

      setEntries(fetchedEntries);
      setProjects(fetchedProjects);
    } catch {
      toast.error("Failed to load timesheet data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Set default project and activity when projects load
  useEffect(() => {
    if (projects.length > 0 && !formProjectId) {
      setFormProjectId(projects[0].id);
      const acts = getActivitiesForProject(projects[0].id, projects[0].name);
      setFormActivity(acts[0] || "");
    }
  }, [projects, formProjectId]);

  const handleProjectChange = (projId: string) => {
    setFormProjectId(projId);
    const acts = getActivitiesForProject(projId, projects.find(p => p.id === projId)?.name);
    setFormActivity(acts[0] || "");
  };

  const handleWeekChange = (weeksOffset: number) => {
    setSelectedDate(prev => {
      const next = new Date(prev);
      next.setDate(prev.getDate() + weeksOffset * 7);
      return next;
    });
    // Reset edit mode when changing week
    handleCancelEdit();
  };

  const handleGoToToday = () => {
    setSelectedDate(new Date());
    handleCancelEdit();
  };

  // Group entries for the saved list (Sunday as index 0)
  const savedRows = useMemo(() => {
    const weekEntries = entries.filter(e => weekDateStrings.includes(e.date));

    const rowMap = new Map<string, {
      projectId: string;
      projectName: string;
      activity: string;
      description: string;
      entryIds: string[];
      hours: string[];
    }>();

    weekEntries.forEach(entry => {
      const key = `${entry.project_id}|||${entry.activity || ""}|||${entry.description}`;
      const dayIndex = weekDateStrings.indexOf(entry.date);
      if (dayIndex === -1) return;

      if (!rowMap.has(key)) {
        rowMap.set(key, {
          projectId: entry.project_id,
          projectName: entry.project_name || projects.find(p => p.id === entry.project_id)?.name || entry.project_id,
          activity: entry.activity || "",
          description: entry.description || "",
          entryIds: [],
          hours: Array(7).fill(""),
        });
      }

      const row = rowMap.get(key)!;
      row.entryIds.push(entry.id);
      row.hours[dayIndex] = decimalToHMM(entry.hours);
    });

    const rows: {
      id: string;
      projectId: string;
      projectName: string;
      activity: string;
      description: string;
      entryIds: string[];
      hours: string[];
    }[] = [];
    
    let idx = 0;
    rowMap.forEach((val) => {
      rows.push({
        id: `row-${idx++}`,
        ...val,
      });
    });

    return rows;
  }, [entries, projects, weekDateStrings]);

  const isShowingAllSavedRows = savedRowsLimit === "all";
  const savedRowsPageSize = isShowingAllSavedRows ? savedRows.length : Number(savedRowsLimit);
  const savedRowsTotalPages = isShowingAllSavedRows || savedRows.length === 0
    ? 1
    : Math.ceil(savedRows.length / savedRowsPageSize);
  const savedRowsCurrentPage = Math.min(savedRowsPage, savedRowsTotalPages);
  const savedRowsStartIndex = isShowingAllSavedRows ? 0 : (savedRowsCurrentPage - 1) * savedRowsPageSize;
  const savedRowsEndIndex = isShowingAllSavedRows
    ? savedRows.length
    : Math.min(savedRowsStartIndex + savedRowsPageSize, savedRows.length);
  const paginatedSavedRows = isShowingAllSavedRows
    ? savedRows
    : savedRows.slice(savedRowsStartIndex, savedRowsEndIndex);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formProjectId) {
      toast.error("Please select a project.");
      return;
    }
    if (!formActivity) {
      toast.error("Please select an activity.");
      return;
    }

    setSaving(true);
    try {
      const promises: Promise<any>[] = [];
      let hasHours = false;

      // In edit mode: Delete old entries of this row first to avoid duplicates
      if (editingEntryIds && editingEntryIds.length > 0) {
        editingEntryIds.forEach(id => {
          promises.push(
            fetch(`/api/proxy/timesheets/${id}`, { method: "DELETE" })
          );
        });
      }

      for (let day = 0; day < 7; day++) {
        const parsedHours = parseHoursInput(formHours[day]);
        if (parsedHours > 0) {
          hasHours = true;
          const targetDate = weekDateStrings[day];
          
          promises.push(
            fetch("/api/proxy/timesheets", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                project_id: formProjectId,
                activity: formActivity,
                date: targetDate,
                hours: parsedHours,
                description: formDescription,
                status: "draft"
              })
            })
          );
        }
      }

      if (!hasHours) {
        toast.error("Please enter hours for at least one day in the week.");
        setSaving(false);
        return;
      }

      await Promise.all(promises);
      toast.success(editingEntryIds ? "Row updated successfully!" : "Time logged successfully!");
      
      // Reset form and cancel edit mode
      setEditingEntryIds(null);
      setFormHours(Array(7).fill(""));
      setFormDescription("");
      
      await fetchData();
    } catch {
      toast.error("Failed to log timesheet.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRow = async (entryIds: string[]) => {
    if (!confirm("Are you sure you want to delete this log row?")) {
      return;
    }
    setSaving(true);
    try {
      const promises = entryIds.map(id => 
        fetch(`/api/proxy/timesheets/${id}`, { method: "DELETE" })
      );
      await Promise.all(promises);
      toast.success("Logged row deleted");
      handleCancelEdit();
      await fetchData();
    } catch {
      toast.error("Failed to delete log row.");
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (row: typeof savedRows[0]) => {
    setFormProjectId(row.projectId);
    const acts = getActivitiesForProject(row.projectId, row.projectName);
    if (acts.includes(row.activity)) {
      setFormActivity(row.activity);
    } else {
      setFormActivity(acts[0] || row.activity);
    }
    setFormDescription(row.description);
    setFormHours(row.hours);
    setEditingEntryIds(row.entryIds);
    toast.info("Editing row. Make changes in form above and submit to update.");
  };

  const handleCancelEdit = () => {
    setEditingEntryIds(null);
    setFormHours(Array(7).fill(""));
    setFormDescription("");
  };

  // Calculations for summaries
  const dayTotals = useMemo(() => {
    const totals = Array(7).fill(0);
    savedRows.forEach(row => {
      for (let i = 0; i < 7; i++) {
        totals[i] += parseHoursInput(row.hours[i]);
      }
    });
    return totals;
  }, [savedRows]);

  const weekTotal = useMemo(() => {
    return dayTotals.reduce((sum, val) => sum + val, 0);
  }, [dayTotals]);

  const weekRangeText = useMemo(() => {
    const start = weekDates[0];
    const end = weekDates[6];
    const startStr = start.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const endStr = end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    return `${startStr} – ${endStr}`;
  }, [weekDates]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Week starting on Sunday
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const previewTodayBadgeForAllDays = true;
  const currentActivities = getActivitiesForProject(formProjectId, projects.find(p => p.id === formProjectId)?.name);

  return (
    <div className="space-y-4 max-w-7xl mx-auto pb-6">
      <div className="grid grid-cols-1 gap-4">
        {/* 1. Log Time Form Card */}
        <Card className="border-border/50 backdrop-blur-xl bg-card shadow-[0_10px_30px_rgba(0,0,0,0.03)] relative overflow-hidden">
          <CardHeader className="border-b border-border/40 py-2 px-3.5 flex flex-col items-start gap-1.5">
            {/* Row 1: Title & Description inline */}
            <div className="flex flex-row items-center justify-between w-full gap-4">
              <div className="flex flex-row items-center gap-2 flex-wrap min-w-0">
                <CardTitle className="text-sm md:text-base flex items-center gap-1.5 whitespace-nowrap font-bold">
                  <Plus className="w-4 h-4 text-blue-500" />
                  Log Weekly Time
                </CardTitle>
                <span className="text-xs text-muted-foreground hidden lg:inline">—</span>
                <CardDescription className="text-xs truncate hidden md:inline">
                  Select a project and activity, key in hours, and write a description.
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 pt-3">
            <div className="mb-4 flex items-center gap-1 bg-background/50 border border-border/50 rounded-xl p-1 shadow-sm w-fit">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleWeekChange(-1)}
                className="h-7 w-7 rounded-lg hover:bg-muted"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-1.5 px-2.5 py-0.5 font-semibold text-xs text-[#0f172a] dark:text-stone-200 whitespace-nowrap justify-center hover:bg-muted rounded-lg h-7 min-w-[150px]"
                  >
                    <CalendarIcon className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>{weekRangeText}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover" align="start">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(date) => {
                      if (date) {
                        setSelectedDate(date);
                      }
                    }}
                  />
                </PopoverContent>
              </Popover>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => handleWeekChange(1)}
                className="h-7 w-7 rounded-lg hover:bg-muted"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleGoToToday}
                className="h-7 rounded-lg text-[10px] px-2.5 border-border/50"
              >
                Today
              </Button>
            </div>
            <form onSubmit={handleFormSubmit} className="space-y-4">
              {/* Row 1: Project/Activity & Description */}
              <div className="flex flex-col md:flex-row gap-4 items-start">
                <div className="w-full md:w-[40%] space-y-4">
                  <div className="space-y-1">
                    <Label htmlFor="project" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Project</Label>
                    <Select
                      value={formProjectId}
                      onValueChange={handleProjectChange}
                    >
                      <SelectTrigger id="project" className="w-full h-9 bg-background/50 border-border/50 rounded-xl focus:ring-0 text-xs">
                        <SelectValue placeholder="Select Project" />
                      </SelectTrigger>
                      <SelectContent>
                        {projects.map((p) => (
                          <SelectItem key={p.id} value={p.id} className="text-xs">
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="activity" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Activity</Label>
                    <Select
                      value={formActivity}
                      onValueChange={setFormActivity}
                    >
                      <SelectTrigger id="activity" className="w-full h-9 bg-background/50 border-border/50 rounded-xl focus:ring-0 text-xs">
                        <SelectValue placeholder="Select Activity" />
                      </SelectTrigger>
                      <SelectContent>
                        {currentActivities.map((act) => (
                          <SelectItem key={act} value={act} className="text-xs">
                            {act}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex-1 w-full space-y-1">
                  <Label htmlFor="description" className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Description</Label>
                  <textarea
                    id="description"
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    placeholder="Enter details of work accomplished"
                    rows={4}
                    className="flex min-h-[96px] w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-xs shadow-sm placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                  />
                </div>
              </div>

              {/* Row 2: Hours & Action Button */}
              <div className="flex flex-col md:flex-row md:items-end gap-4 pt-1">
                <div className="w-full md:w-[40%] space-y-1.5">
                  <Label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Hours input for this week</Label>
                  <div className="flex items-end gap-3 flex-wrap">
                    <div className="grid w-full grid-cols-7 gap-1.5">
                      {dayNames.map((name, idx) => {
                        const date = weekDates[idx];
                        const isToday = previewTodayBadgeForAllDays || formatDateString(new Date()) === formatDateString(date);
                        const colors = getDayColors(idx);
                        const isActive = activeDayIndex === idx;
                        return (
                          <div 
                              key={name} 
                              className={`flex flex-col items-center gap-1 p-1 rounded-xl transition-all duration-200 ${
                                isActive 
                                ? `${colors.bg} ring-1 ${colors.ring} shadow-sm scale-105` 
                                : "hover:bg-muted/30"
                            }`}
                            onMouseEnter={() => setActiveDayIndex(idx)}
                            onMouseLeave={() => setActiveDayIndex(null)}
                          >
                            <span className={`text-[10px] font-bold uppercase tracking-wider transition-colors ${colors.text}`}>
                              {name}
                            </span>
                            <span className={`text-[10px] font-mono flex items-center justify-center rounded-full transition-all ${
                              isToday 
                                ? `${colors.todayBadge} font-bold w-[18px] h-[18px] shadow-sm` 
                                : "text-muted-foreground/60 w-[18px] h-[18px]"
                            }`}>
                              {date.getDate()}
                            </span>
                            <Input
                              type="text"
                              placeholder="-"
                              value={formHours[idx]}
                              onFocus={() => setActiveDayIndex(idx)}
                              onBlur={() => setActiveDayIndex(null)}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFormHours(prev => {
                                  const next = [...prev];
                                  next[idx] = val;
                                  return next;
                                });
                              }}
                              className={`h-8 text-center font-mono bg-background/50 border-border/50 rounded-lg focus-visible:ring-0 w-full min-w-[48px] max-w-[56px] px-1 text-xs transition-all duration-200 ${
                                isActive ? colors.activeBorder : ""
                              } ${isToday && !isActive ? colors.todayBorder : ""}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex-1 w-full flex md:items-start md:pt-[26px]">
                  <Button
                    type="submit"
                    disabled={saving || !formProjectId}
                    className="h-8 px-6 rounded-xl gradient-bg text-[#1c1917] hover:opacity-90 font-semibold gap-1.5 text-xs md:mb-1"
                  >
                    {saving ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <ArrowRight className="w-3.5 h-3.5" />
                        Save
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* 2. Saved Entries List Table (Sunday First) */}
        <Card className="border-border/50 backdrop-blur-xl bg-card shadow-[0_10px_30px_rgba(0,0,0,0.03)] overflow-hidden">
          <CardHeader className="border-b border-border/40 py-2 px-3.5 flex flex-row items-center justify-between gap-3">
            <div className="flex flex-row items-center gap-1.5 flex-wrap flex-1 min-w-0">
              <CardTitle className="text-sm md:text-base flex items-center gap-1.5 whitespace-nowrap font-bold">
                <Clock className="w-4 h-4 text-purple-500" />
                Saved Timesheet Entries
              </CardTitle>
              <span className="text-xs text-muted-foreground hidden lg:inline">—</span>
              <CardDescription className="text-xs truncate hidden md:inline">
                Logged rows for the week of {weekRangeText}. Click the Edit icon to update a row.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto relative">
              <Table>
                <TableHeader className="bg-background/95 backdrop-blur-sm sticky top-0 z-20 shadow-[0_1px_0_0_rgba(0,0,0,0.05)]">
                  <TableRow className="border-border/40 hover:bg-transparent">
                    <TableHead className="w-[90px] text-center py-2 bg-background/95 sticky top-0 text-xs">Actions</TableHead>
                    <TableHead className="w-[50px] py-2 bg-background/95 sticky top-0 text-xs text-center">No.</TableHead>
                    <TableHead className="w-[180px] min-w-[150px] py-2 bg-background/95 sticky top-0 text-xs">Project</TableHead>
                    <TableHead className="w-[180px] min-w-[150px] py-2 bg-background/95 sticky top-0 text-xs">Activity</TableHead>
                    <TableHead className="min-w-[200px] py-2 bg-background/95 sticky top-0 text-xs">Description</TableHead>
                    {dayNames.map((name, idx) => {
                      const colors = getDayColors(idx);
                      const isActive = activeDayIndex === idx;
                      const date = weekDates[idx];
                      const isToday = previewTodayBadgeForAllDays || (date ? formatDateString(new Date()) === formatDateString(date) : false);
                      return (
                        <TableHead 
                          key={name} 
                          className={`w-[70px] text-center py-1 text-[10px] uppercase font-bold tracking-wider transition-all duration-200 cursor-pointer bg-background/95 sticky top-0 ${
                            isActive 
                              ? `${colors.bg} ring-1 ${colors.ring} text-foreground font-black scale-105` 
                              : "hover:bg-muted/20"
                          }`}
                          onMouseEnter={() => setActiveDayIndex(idx)}
                          onMouseLeave={() => setActiveDayIndex(null)}
                        >
                          <div className="flex flex-col items-center justify-center gap-0.5">
                            <span className={colors.text}>{name}</span>
                            {date && (
                              <span className={`text-[9px] font-mono flex items-center justify-center rounded-full transition-all ${
                                isToday 
                                  ? `${colors.todayBadge} font-bold w-[18px] h-[18px] shadow-sm` 
                                  : "font-normal text-muted-foreground/60 w-[18px] h-[18px]"
                              }`}>
                                {date.getDate()}
                              </span>
                            )}
                          </div>
                        </TableHead>
                      );
                    })}
                    <TableHead className="w-[80px] text-center py-2 bg-background/95 sticky top-0 text-xs">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedSavedRows.map((row, index) => {
                    const rowTotal = row.hours.reduce((sum, h) => sum + parseHoursInput(h), 0);
                    const rowNumber = savedRowsStartIndex + index + 1;
                    return (
                      <TableRow key={row.id} className="border-border/40 hover:bg-muted/10 group">
                        {/* Actions: edit row or delete */}
                        <TableCell className="py-1 px-3 text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleStartEdit(row)}
                              title="Edit this log row"
                              className="h-7 w-7 rounded-lg text-muted-foreground/70 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteRow(row.entryIds)}
                              title="Delete row"
                              className="h-7 w-7 rounded-lg text-muted-foreground/70 hover:text-destructive hover:bg-destructive/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                        <TableCell className="py-1.5 px-3 text-center text-xs text-muted-foreground font-mono">{rowNumber}</TableCell>
                        <TableCell className="py-1.5 px-3 font-medium text-xs">{row.projectName}</TableCell>
                        <TableCell className="py-1.5 px-3 text-[10px] font-semibold">
                          <Badge variant="secondary" className="rounded-lg py-0 px-1.5 text-[10px]">{row.activity}</Badge>
                        </TableCell>
                        <TableCell className="py-1.5 px-3 text-xs text-muted-foreground max-w-[280px] truncate" title={row.description}>
                          {row.description || "—"}
                        </TableCell>
                        
                        {/* Daily display */}
                        {Array(7).fill(0).map((_, dayIdx) => {
                          const colors = getDayColors(dayIdx);
                          const isActive = activeDayIndex === dayIdx;
                          return (
                            <TableCell 
                              key={dayIdx} 
                              className={`p-1 text-center font-mono text-xs transition-all duration-200 cursor-pointer ${
                                isActive 
                                  ? `${colors.bg} font-bold text-foreground border-x ${colors.border}` 
                                  : "hover:bg-muted/5"
                              }`}
                              onMouseEnter={() => setActiveDayIndex(dayIdx)}
                              onMouseLeave={() => setActiveDayIndex(null)}
                            >
                              {row.hours[dayIdx] ? row.hours[dayIdx] : "-"}
                            </TableCell>
                          );
                        })}

                        {/* Total display */}
                        <TableCell className="py-1.5 px-3 text-center font-mono font-semibold text-xs text-[#0f172a] dark:text-stone-200">
                          {rowTotal > 0 ? decimalToHMM(rowTotal) : "0"}
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {savedRows.length === 0 && (
                    <TableRow>
                      <td colSpan={13} className="text-center py-6 text-muted-foreground text-xs">
                        No entries logged for this week yet. Key in data in the form above to log hours.
                      </td>
                    </TableRow>
                  )}

                  {/* Summary Totals */}
                  {savedRows.length > 0 && (
                    <TableRow className="bg-muted/10 hover:bg-muted/10 font-bold border-border/40">
                      <TableCell></TableCell>
                      <TableCell colSpan={4} className="py-1.5 px-3 text-right text-xs text-[#0f172a] dark:text-stone-200">
                        Daily Totals:
                      </TableCell>
                      {dayTotals.map((total, idx) => {
                        const colors = getDayColors(idx);
                        const isActive = activeDayIndex === idx;
                        return (
                          <TableCell 
                            key={idx} 
                            className={`p-1 text-center font-mono text-xs text-[#0f172a] dark:text-stone-200 transition-all duration-200 cursor-pointer ${
                              isActive 
                                ? `${colors.bg} font-extrabold border-x ${colors.border}` 
                                : "hover:bg-muted/5"
                            }`}
                            onMouseEnter={() => setActiveDayIndex(idx)}
                            onMouseLeave={() => setActiveDayIndex(null)}
                          >
                            {total > 0 ? decimalToHMM(total) : "-"}
                          </TableCell>
                        );
                      })}
                      <TableCell className="py-1.5 px-3 text-center font-mono text-xs text-[#0f172a] dark:text-stone-200 font-extrabold">
                        {weekTotal > 0 ? decimalToHMM(weekTotal) : "0"}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
            {savedRows.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-border/40 px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span>Rows per page</span>
                  <Select
                    value={savedRowsLimit}
                    onValueChange={(value) => {
                      setSavedRowsLimit(value);
                      setSavedRowsPage(1);
                    }}
                  >
                    <SelectTrigger className="h-8 w-[82px] rounded-lg border-border/50 bg-background/50 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="5" className="text-xs">5</SelectItem>
                      <SelectItem value="10" className="text-xs">10</SelectItem>
                      <SelectItem value="20" className="text-xs">20</SelectItem>
                      <SelectItem value="all" className="text-xs">All</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    Showing {savedRowsStartIndex + 1}-{savedRowsEndIndex} of {savedRows.length}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setSavedRowsPage((page) => Math.max(1, page - 1))}
                      disabled={isShowingAllSavedRows || savedRowsCurrentPage <= 1}
                      className="h-8 w-8 rounded-lg border-border/50"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </Button>
                    <span className="min-w-[54px] text-center text-xs font-medium text-[#0f172a] dark:text-stone-200">
                      {savedRowsCurrentPage} / {savedRowsTotalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={() => setSavedRowsPage((page) => Math.min(savedRowsTotalPages, page + 1))}
                      disabled={isShowingAllSavedRows || savedRowsCurrentPage >= savedRowsTotalPages}
                      className="h-8 w-8 rounded-lg border-border/50"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
