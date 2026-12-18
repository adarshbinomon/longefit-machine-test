"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
  CalendarDays,
  CalendarClock,
  CircleCheck,
  RefreshCw,
  Plus,
  Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { SessionList } from "@/components/sessions/session-list";
import { PersonDialog } from "@/components/sessions/person-dialog";
import { toast } from "sonner";
import { SessionDialog } from "@/components/sessions/session-dialog";
import { apiUrl } from "@/services/api";
import { sessionStatuses, type Session } from "@/types/session";

type SessionPage = {
  sessions: Session[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
  summary: { total: number; upcoming: number; completed: number };
};
export default function Home() {
  const [result, setResult] = useState<SessionPage | null>(null);
  const [page, setPage] = useState(1);
  const pagination = result?.pagination;
  const visible = result?.sessions;
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState<Session | "new" | null>(null);
  const [adding, setAdding] = useState<"client" | "trainer" | null>(null);
  function refresh() {
    setLoading(true);
    setError(false);
    setRevision((r) => r + 1);
  }
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    let active = true;
    async function load() {
      try {
        const params = new URLSearchParams({ page: String(page), limit: "10" });
        if (search.trim()) params.set("search", search.trim());
        if (status) params.set("status", status);
        const response = await fetch(apiUrl + "/sessions?" + params, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!response.ok) throw new Error();
        const data: SessionPage = await response.json();
        if (!Array.isArray(data.sessions) || !data.pagination || !data.summary)
          throw new Error();
        if (active) {
          const last = Math.max(1, data.pagination.totalPages);
          if (page > last) {
            setPage(last);
            return;
          }
          setResult(data);
          setError(false);
        }
      } catch {
        if (active) setError(true);
      } finally {
        clearTimeout(timer);
        if (active) setLoading(false);
      }
    }
    const start = setTimeout(load, search ? 200 : 0);
    return () => {
      clearTimeout(start);
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [revision, page, search, status]);

  useEffect(() => {
    const timer = setInterval(() => setRevision((r) => r + 1), 30000);
    return () => clearInterval(timer);
  }, []);

  const metrics = [
    {
      label: "Total sessions",
      count: result?.summary.total,
      icon: CalendarDays,
      tint: "bg-lime-200 text-emerald-950",
    },
    {
      label: "Upcoming",
      count: result?.summary.upcoming,
      icon: CalendarClock,
      tint: "bg-blue-50 text-blue-700",
    },
    {
      label: "Completed",
      count: result?.summary.completed,
      icon: CircleCheck,
      tint: "bg-emerald-50 text-emerald-700",
    },
  ];
  return (
    <div className="min-h-screen bg-[#f4f6f4] text-[#162e29]">
      <header className="bg-[#103b33] text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <Image
            src="/longefit.png"
            alt="Longefit"
            width={300}
            height={100}
            unoptimized
            className="h-auto w-36 shrink-0 sm:w-48"
          />
          <span className="text-right text-sm text-emerald-50">
            Session management
          </span>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-8 sm:py-10">
        <div className="mb-6 grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap">
          <h1 className="col-span-2 mr-auto w-full text-2xl font-semibold tracking-tight sm:text-4xl lg:w-auto">
            Training sessions
          </h1>
          <Button
            variant="outline"
            aria-label="Refresh sessions"
            disabled={loading}
            onClick={refresh}
          >
            <RefreshCw className={loading ? "motion-safe:animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
          {(["client", "trainer"] as const).map((role) => (
            <Button
              key={role}
              variant="outline"
              className="row-start-2"
              onClick={() => setAdding(role)}
            >
              <Plus className="hidden sm:block" /> Create {role}
            </Button>
          ))}
          <Button
            className="bg-[#103b33] text-white hover:bg-emerald-900"
            onClick={() => setEditor("new")}
          >
            <Plus className="hidden sm:block" /> Create session
          </Button>
        </div>
        {adding && (
          <PersonDialog
            role={adding}
            onClose={() => setAdding(null)}
            onCreated={({ name }) => {
              toast.success(`${name} created as a ${adding}.`);
              setAdding(null);
            }}
          />
        )}
        {editor && (
          <SessionDialog
            session={editor === "new" ? undefined : editor}
            onClose={() => setEditor(null)}
            onSaved={refresh}
          />
        )}
        <section
          aria-label="Session overview"
          className="grid grid-cols-3 gap-2 sm:gap-5"
        >
          {metrics.map(({ label, count, icon: Icon, tint }) => (
            <Card key={label} className="relative gap-2 p-3 sm:p-6">
              <Icon
                aria-hidden
                className={
                  "size-8 rounded-lg p-1.5 sm:absolute sm:top-6 sm:right-6 sm:size-11 sm:p-2.5 " +
                  tint
                }
              />
              <h2 className="text-xs font-medium text-slate-600 sm:text-base">
                {label}
              </h2>
              <p className="mt-auto text-3xl font-semibold tabular-nums sm:text-4xl">
                {count ?? "—"}
              </p>
            </Card>
          ))}
        </section>
        {error && (
          <p role="alert" className="mt-6 text-red-800">
            {result
              ? "Refresh failed. Showing the last available sessions."
              : "Could not load sessions."}{" "}
            Use Refresh to try again.
          </p>
        )}
        <Card className="mt-7 gap-0 py-0">
          <div className="flex flex-wrap items-center gap-3 p-4 sm:p-6">
            <h2 className="mr-auto w-full text-lg font-semibold sm:w-auto">
              Session list
            </h2>
            <div className="relative min-w-0 flex-1 sm:max-w-72">
              <Search
                aria-hidden
                className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500"
              />
              <Input
                type="search"
                className="h-10 pl-9"
                aria-label="Search sessions, clients or trainers"
                placeholder="Search sessions"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                  setLoading(true);
                }}
              />
            </div>
            <select
              aria-label="Filter by status"
              className="h-10 rounded-lg border bg-white px-2 text-sm"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
                setLoading(true);
              }}
            >
              <option value="">All statuses</option>
              {sessionStatuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </div>
          {loading && (
            <p role="status" className="px-6 py-4">
              Loading sessions…
            </p>
          )}
          {visible &&
            (visible.length ? (
              <SessionList
                sessions={visible}
                onEdit={setEditor}
                onChanged={refresh}
              />
            ) : (
              <p role="status" className="p-8 text-center">
                {result?.summary.total
                  ? "No sessions match your filters."
                  : "No sessions yet."}
              </p>
            ))}
          {pagination && pagination.total > 0 && (
            <nav
              aria-label="Session pages"
              className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-4 sm:px-6"
            >
              <span aria-live="polite">
                {(pagination.page - 1) * pagination.limit + 1}&ndash;
                {Math.min(pagination.page * pagination.limit, pagination.total)}{" "}
                of {pagination.total}{" "}
                {pagination.total === 1 ? "session" : "sessions"}
              </span>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading || pagination.page <= 1}
                  onClick={() => {
                    setLoading(true);
                    setPage(pagination.page - 1);
                  }}
                >
                  Previous
                </Button>
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={loading || pagination.page >= pagination.totalPages}
                  onClick={() => {
                    setLoading(true);
                    setPage(pagination.page + 1);
                  }}
                >
                  Next
                </Button>
              </div>
            </nav>
          )}
        </Card>
      </main>
    </div>
  );
}
