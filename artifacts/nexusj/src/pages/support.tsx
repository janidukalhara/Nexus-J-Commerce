import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/auth-context";
import { apiRequest } from "@/lib/api";
import { Layout } from "@/components/layout/layout";
import { useSession } from "@/hooks/use-session";
import { Ticket, CheckCircle, Clock, AlertCircle, HelpCircle, MessageSquare, Package, Star } from "lucide-react";

type TicketCategory = "inquiry" | "complaint" | "feedback" | "return" | "other";
type TicketPriority = "low" | "medium" | "high" | "urgent";

const CATEGORIES: { value: TicketCategory; label: string; icon: any; desc: string }[] = [
  { value: "inquiry", label: "Inquiry", icon: HelpCircle, desc: "General questions about products or services" },
  { value: "complaint", label: "Complaint", icon: AlertCircle, desc: "Report an issue or problem" },
  { value: "return", label: "Return / Refund", icon: Package, desc: "Request a return or refund" },
  { value: "feedback", label: "Feedback", icon: Star, desc: "Share your experience with us" },
  { value: "other", label: "Other", icon: MessageSquare, desc: "Anything else we can help with" },
];

const STATUS_STYLES: Record<string, { className: string; icon: any }> = {
  open: { className: "bg-red-100 text-red-700", icon: AlertCircle },
  in_progress: { className: "bg-yellow-100 text-yellow-700", icon: Clock },
  resolved: { className: "bg-green-100 text-green-700", icon: CheckCircle },
  closed: { className: "bg-muted text-muted-foreground", icon: CheckCircle },
};

const PRIORITY_STYLES: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

type View = "home" | "new" | "list" | "category";

export default function Support() {
  const { user, token } = useAuth();
  const sessionId = useSession();
  const [view, setView] = useState<View>("home");
  const [selectedCategory, setSelectedCategory] = useState<TicketCategory | null>(null);
  const [tickets, setTickets] = useState<any[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);
  const [submitted, setSubmitted] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    subject: "", description: "", priority: "medium" as TicketPriority,
    customerName: user?.firstName ? `${user.firstName} ${user.lastName}` : "",
    customerEmail: user?.email ?? "",
    orderId: "",
  });

  useEffect(() => {
    if (user) {
      setForm(f => ({
        ...f,
        customerName: `${user.firstName} ${user.lastName}`,
        customerEmail: user.email,
      }));
    }
  }, [user]);

  const loadTickets = async () => {
    setLoadingTickets(true);
    try {
      const data = await apiRequest<any[]>(`/support/tickets?sessionId=${sessionId}`);
      setTickets(Array.isArray(data) ? data : []);
    } catch {
      setTickets([]);
    } finally {
      setLoadingTickets(false);
    }
  };

  const handleViewList = () => {
    setView("list");
    loadTickets();
  };

  const handleCategorySelect = (cat: TicketCategory) => {
    setSelectedCategory(cat);
    setView("new");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCategory) return;
    setSubmitting(true);
    setError("");
    try {
      const ticket = await apiRequest<any>("/support/tickets", {
        method: "POST",
        body: JSON.stringify({
          sessionId,
          userId: user?.id ?? null,
          category: selectedCategory,
          subject: form.subject,
          description: form.description,
          priority: form.priority,
          orderId: form.orderId ? parseInt(form.orderId) : null,
          customerName: form.customerName,
          customerEmail: form.customerEmail,
        }),
      });
      setSubmitted(ticket);
    } catch (err: any) {
      setError(err.message || "Failed to submit ticket");
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass = "w-full border-b border-border bg-transparent py-3 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-muted-foreground";
  const inputBlockClass = "w-full border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-muted-foreground";

  return (
    <Layout>
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">

        {/* Header */}
        <div className="text-center mb-16">
          <h1 className="font-display text-4xl mb-4">HELP DESK</h1>
          <p className="text-muted-foreground max-w-md mx-auto">
            We're here to help. Choose a category below or view your existing tickets.
          </p>
        </div>

        {/* Submission Confirmation */}
        {submitted && (
          <div className="border border-green-200 bg-green-50 p-8 text-center mb-8">
            <CheckCircle className="w-12 h-12 text-green-600 mx-auto mb-4" />
            <h3 className="font-display text-2xl mb-2">Ticket Submitted</h3>
            <p className="text-muted-foreground mb-4">Your ticket number is:</p>
            <p className="font-mono text-2xl text-accent font-bold">{submitted.ticketNumber}</p>
            <p className="text-sm text-muted-foreground mt-4">We'll respond to {submitted.customerEmail} as soon as possible.</p>
            <div className="flex justify-center gap-4 mt-6">
              <button onClick={() => { setSubmitted(null); setView("home"); setSelectedCategory(null); setForm({ ...form, subject: "", description: "" }); }}
                className="text-sm uppercase tracking-widest border border-border px-6 py-2 hover:bg-muted">
                New Ticket
              </button>
              <button onClick={handleViewList} className="text-sm uppercase tracking-widest bg-primary text-primary-foreground px-6 py-2 hover:bg-primary/90">
                My Tickets
              </button>
            </div>
          </div>
        )}

        {/* Home: Category Selector */}
        {!submitted && view === "home" && (
          <div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
              {CATEGORIES.map(({ value, label, icon: Icon, desc }) => (
                <button
                  key={value}
                  onClick={() => handleCategorySelect(value)}
                  className="text-left border border-border p-6 hover:border-primary hover:bg-muted/30 transition-all group"
                >
                  <Icon className="w-8 h-8 mb-4 text-muted-foreground group-hover:text-primary transition-colors" />
                  <p className="font-sans font-semibold text-sm uppercase tracking-widest mb-2">{label}</p>
                  <p className="text-xs text-muted-foreground">{desc}</p>
                </button>
              ))}
            </div>
            <div className="text-center">
              <button
                onClick={handleViewList}
                className="text-sm uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors underline underline-offset-4"
              >
                View My Existing Tickets
              </button>
            </div>
          </div>
        )}

        {/* New Ticket Form */}
        {!submitted && view === "new" && selectedCategory && (
          <div>
            <button onClick={() => setView("home")} className="text-sm text-muted-foreground hover:text-foreground mb-8 flex items-center gap-2">
              ← Back
            </button>
            <div className="mb-8">
              {(() => {
                const cat = CATEGORIES.find(c => c.value === selectedCategory);
                const Icon = cat?.icon ?? Ticket;
                return (
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-muted"><Icon className="w-6 h-6" /></div>
                    <div>
                      <h2 className="font-display text-2xl">{cat?.label}</h2>
                      <p className="text-sm text-muted-foreground">{cat?.desc}</p>
                    </div>
                  </div>
                );
              })()}
            </div>

            {error && <div className="bg-destructive/10 text-destructive text-sm px-4 py-3 mb-6">{error}</div>}

            <form onSubmit={handleSubmit} className="space-y-6 max-w-lg">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Your Name</label>
                  <input required value={form.customerName} onChange={e => setForm(f => ({ ...f, customerName: e.target.value }))} className={inputClass} placeholder="Full name" />
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Email</label>
                  <input required type="email" value={form.customerEmail} onChange={e => setForm(f => ({ ...f, customerEmail: e.target.value }))} className={inputClass} placeholder="your@email.com" />
                </div>
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Subject</label>
                <input required value={form.subject} onChange={e => setForm(f => ({ ...f, subject: e.target.value }))} className={inputClass} placeholder="Brief description of your issue" />
              </div>
              <div>
                <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Description</label>
                <textarea
                  required
                  value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  rows={5}
                  placeholder="Please provide as much detail as possible..."
                  className="w-full border-b border-border bg-transparent py-3 text-sm focus:outline-none focus:border-primary transition-colors placeholder:text-muted-foreground resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Priority</label>
                  <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value as TicketPriority }))} className={inputBlockClass}>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-widest text-muted-foreground block mb-1">Order # (if applicable)</label>
                  <input value={form.orderId} onChange={e => setForm(f => ({ ...f, orderId: e.target.value }))} className={inputClass} placeholder="e.g. 123" type="number" />
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-primary text-primary-foreground py-4 text-xs uppercase tracking-widest font-semibold hover:bg-primary/90 transition-colors disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Submit Ticket"}
              </button>
            </form>
          </div>
        )}

        {/* Ticket List */}
        {!submitted && view === "list" && (
          <div>
            <div className="flex items-center justify-between mb-8">
              <h2 className="font-display text-2xl">MY TICKETS</h2>
              <button onClick={() => setView("home")} className="text-sm uppercase tracking-widest border border-border px-4 py-2 hover:bg-muted">
                New Ticket
              </button>
            </div>
            {loadingTickets ? (
              <div className="space-y-3">{[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-muted animate-pulse" />)}</div>
            ) : tickets.length === 0 ? (
              <div className="text-center py-16 border border-border">
                <Ticket className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-4">No tickets yet</p>
                <button onClick={() => setView("home")} className="text-sm uppercase tracking-widest underline">Create your first ticket</button>
              </div>
            ) : (
              <div className="space-y-4">
                {tickets.map(t => {
                  const statusStyle = STATUS_STYLES[t.status] ?? STATUS_STYLES.open;
                  const StatusIcon = statusStyle.icon;
                  return (
                    <div key={t.id} className="border border-border p-6">
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-mono text-xs text-muted-foreground">{t.ticketNumber}</span>
                            <span className={`text-xs px-2 py-0.5 flex items-center gap-1 ${statusStyle.className}`}>
                              <StatusIcon className="w-3 h-3" />
                              {t.status.replace("_", " ")}
                            </span>
                            <span className={`text-xs px-2 py-0.5 ${PRIORITY_STYLES[t.priority]}`}>{t.priority}</span>
                          </div>
                          <p className="font-semibold">{t.subject}</p>
                          <p className="text-xs text-muted-foreground mt-0.5 capitalize">{t.category}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleDateString()}</p>
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2">{t.description}</p>
                      {t.resolution && (
                        <div className="mt-3 p-3 bg-green-50 border border-green-200">
                          <p className="text-xs font-semibold uppercase tracking-widest text-green-700 mb-1">Resolution</p>
                          <p className="text-sm text-green-800">{t.resolution}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
