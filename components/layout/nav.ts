import {
  Users,
  LayoutDashboard,
  BarChart3,
  FileText,
  Table2,
  LayoutGrid,
  Trophy,
  Gauge,
  LineChart,
  ClipboardCheck,
  Settings,
  HelpCircle,
  Info,
  type LucideIcon,
} from "lucide-react";
import { ShieldCheck, School, Megaphone, ScrollText } from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Hidden from teachers — only school administrators see it. */
  adminOnly?: boolean;
}

/** School sidebar order is fixed by Section 6 of the spec. */
export const SCHOOL_NAV: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Students", href: "/students", icon: Users },
  { label: "Analysis", href: "/analysis", icon: BarChart3 },
  { label: "Report Cards", href: "/report-cards", icon: FileText },
  { label: "Results", href: "/results", icon: Table2 },
  { label: "Approvals", href: "/approvals", icon: ClipboardCheck, adminOnly: true },
  { label: "Broadsheet", href: "/broadsheet", icon: LayoutGrid },
  { label: "Rankings", href: "/rankings", icon: Trophy },
  { label: "Performance", href: "/performance", icon: Gauge },
  { label: "Analytics", href: "/analytics", icon: LineChart },
  { label: "Settings", href: "/settings", icon: Settings },
  { label: "Help", href: "/help", icon: HelpCircle },
  { label: "About", href: "/about", icon: Info },
];

export const SUPER_ADMIN_NAV: NavItem[] = [
  { label: "Overview", href: "/super-admin", icon: ShieldCheck },
  { label: "Schools", href: "/super-admin/schools", icon: School },
  { label: "Announcements", href: "/super-admin/announcements", icon: Megaphone },
  { label: "Audit Log", href: "/super-admin/audit-log", icon: ScrollText },
];
