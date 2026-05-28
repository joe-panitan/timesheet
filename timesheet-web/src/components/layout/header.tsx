"use client";

import { usePathname } from "next/navigation";

const pageTitles: Record<string, { title: string; subtitle: string }> = {
  "/dashboard": {
    title: "Dashboard",
    subtitle: "Track your project hours instantly.",
  },
  "/timesheets": {
    title: "Timesheets",
    subtitle: "Log and manage your work hours across projects.",
  },
  "/projects": {
    title: "Projects",
    subtitle: "Manage your projects and track progress.",
  },
};

export function Header() {
  const pathname = usePathname();
  const page = pageTitles[pathname] || { title: "Timesheet", subtitle: "" };

  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-xl flex items-center px-5 md:px-6 py-3 sticky top-0 z-30">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
          <h1 className="text-lg font-bold tracking-tight gradient-text leading-tight">
            {page.title}
          </h1>
          {page.subtitle && (
            <>
              <span className="text-xs text-muted-foreground hidden sm:inline">—</span>
              <p className="text-xs text-[#475569] leading-snug">{page.subtitle}</p>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
