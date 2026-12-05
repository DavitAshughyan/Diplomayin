import {
  BookOpen,
  ClipboardCheck,
  FileText,
  Headphones,
  Languages,
  LayoutDashboard,
  Mic,
  Music,
  PenLine,
} from "lucide-react";
import type { SectionIconKey } from "@/lib/sections";

export function SectionIcon({
  icon,
  className = "size-5",
}: {
  icon: SectionIconKey;
  className?: string;
}) {
  switch (icon) {
    case "book-open":
      return <BookOpen className={className} aria-hidden="true" />;
    case "languages":
      return <Languages className={className} aria-hidden="true" />;
    case "headphones":
      return <Headphones className={className} aria-hidden="true" />;
    case "file-text":
      return <FileText className={className} aria-hidden="true" />;
    case "pen-line":
      return <PenLine className={className} aria-hidden="true" />;
    case "mic":
      return <Mic className={className} aria-hidden="true" />;
    case "music":
      return <Music className={className} aria-hidden="true" />;
    case "clipboard-check":
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case "layout-dashboard":
      return <LayoutDashboard className={className} aria-hidden="true" />;
  }
}
