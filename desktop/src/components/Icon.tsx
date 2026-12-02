import type { SVGProps } from "react";

export type IconName =
  | "alert"
  | "check"
  | "chevron"
  | "close"
  | "code"
  | "export"
  | "external"
  | "file"
  | "folder"
  | "info"
  | "more"
  | "moon"
  | "move"
  | "plus"
  | "printer"
  | "rename"
  | "save"
  | "search"
  | "settings"
  | "sidebar"
  | "sun"
  | "trash";

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 16, ...props }: IconProps) {
  const shared = {
    width: size,
    height: size,
    viewBox: "0 0 20 20",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true
  };

  switch (name) {
    case "folder":
      return (
        <svg {...shared} {...props}>
          <path d="M2.5 5.8h5l1.4 1.7h8.6v7.2a1.3 1.3 0 0 1-1.3 1.3H3.8a1.3 1.3 0 0 1-1.3-1.3V5.8Z" />
          <path d="M2.5 7.5h15" />
        </svg>
      );
    case "more":
      return (
        <svg {...shared} {...props}>
          <circle cx="4.5" cy="10" r=".8" fill="currentColor" />
          <circle cx="10" cy="10" r=".8" fill="currentColor" />
          <circle cx="15.5" cy="10" r=".8" fill="currentColor" />
        </svg>
      );
    case "file":
      return (
        <svg {...shared} {...props}>
          <path d="M5 2.8h6l4 4v10.4H5z" />
          <path d="M11 2.8v4h4" />
          <path d="M7.5 11h5M7.5 13.6h4" />
        </svg>
      );
    case "plus":
      return (
        <svg {...shared} {...props}>
          <path d="M10 4v12M4 10h12" />
        </svg>
      );
    case "save":
      return (
        <svg {...shared} {...props}>
          <path d="M3.5 3.5h10.2l2.8 2.8v10.2h-13z" />
          <path d="M6.2 3.5v4h6.4v-4M6.2 16.5v-5h7.6v5" />
        </svg>
      );
    case "search":
      return (
        <svg {...shared} {...props}>
          <circle cx="8.8" cy="8.8" r="4.9" />
          <path d="m12.4 12.4 4 4" />
        </svg>
      );
    case "settings":
      return (
        <svg {...shared} {...props}>
          <circle cx="10" cy="10" r="2.6" />
          <path d="M8.8 2.7h2.4l.4 2a6 6 0 0 1 1.4.8l1.9-.8 1.2 2-1.5 1.4a6 6 0 0 1 0 1.7l1.5 1.4-1.2 2-1.9-.8a6 6 0 0 1-1.4.8l-.4 2H8.8l-.4-2a6 6 0 0 1-1.4-.8l-1.9.8-1.2-2 1.5-1.4a6 6 0 0 1 0-1.7L3.9 6.7l1.2-2 1.9.8a6 6 0 0 1 1.4-.8z" />
        </svg>
      );
    case "sun":
      return (
        <svg {...shared} {...props}>
          <circle cx="10" cy="10" r="3.2" />
          <path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M15.8 4.2l-1.4 1.4M5.6 14.4l-1.4 1.4" />
        </svg>
      );
    case "moon":
      return (
        <svg {...shared} {...props}>
          <path d="M15.8 12.7A6.5 6.5 0 0 1 7.3 4.2 6.5 6.5 0 1 0 15.8 12.7Z" />
        </svg>
      );
    case "sidebar":
      return (
        <svg {...shared} {...props}>
          <rect x="2.5" y="3.5" width="15" height="13" rx="1.8" />
          <path d="M7.4 3.5v13" />
        </svg>
      );
    case "export":
      return (
        <svg {...shared} {...props}>
          <path d="M10 13V3.2M6.5 6.7 10 3.2l3.5 3.5" />
          <path d="M4 11.5v3.8a1.2 1.2 0 0 0 1.2 1.2h9.6a1.2 1.2 0 0 0 1.2-1.2v-3.8" />
        </svg>
      );
    case "external":
      return (
        <svg {...shared} {...props}>
          <path d="M8 4H4.3A1.3 1.3 0 0 0 3 5.3v10.4A1.3 1.3 0 0 0 4.3 17h10.4a1.3 1.3 0 0 0 1.3-1.3V12" />
          <path d="M11 3h6v6M9 11l8-8" />
        </svg>
      );
    case "info":
      return (
        <svg {...shared} {...props}>
          <circle cx="10" cy="10" r="7.2" />
          <path d="M10 8.8v4.5M10 6.2v.1" />
        </svg>
      );
    case "trash":
      return (
        <svg {...shared} {...props}>
          <path d="M4.5 6h11M8 3.5h4M6 6l.7 10.5h6.6L14 6" />
          <path d="M8.4 9v4.5M11.6 9v4.5" />
        </svg>
      );
    case "move":
      return (
        <svg {...shared} {...props}>
          <path d="M2.8 6h5l1.3 1.6h7.8v7.1a1.3 1.3 0 0 1-1.3 1.3H4.1a1.3 1.3 0 0 1-1.3-1.3V6Z" />
          <path d="M8.5 11.5h6M12.5 9.5l2 2-2 2" />
        </svg>
      );
    case "rename":
      return (
        <svg {...shared} {...props}>
          <path d="m12.8 3.8 3.4 3.4M4 16l.8-4.3 8.7-8.7a1.5 1.5 0 0 1 2.1 0l1.4 1.4a1.5 1.5 0 0 1 0 2.1l-8.7 8.7L4 16Z" />
        </svg>
      );
    case "printer":
      return (
        <svg {...shared} {...props}>
          <path d="M5.2 7.2V3.5h9.6v3.7M5 14.8H3.6a1.2 1.2 0 0 1-1.2-1.2v-4.4a1.2 1.2 0 0 1 1.2-1.2h12.8a1.2 1.2 0 0 1 1.2 1.2v4.4a1.2 1.2 0 0 1-1.2 1.2H15" />
          <path d="M5.2 12h9.6v4.5H5.2z" />
        </svg>
      );
    case "code":
      return (
        <svg {...shared} {...props}>
          <path d="m7 6-4 4 4 4M13 6l4 4-4 4M11.2 4.5l-2.4 11" />
        </svg>
      );
    case "close":
      return (
        <svg {...shared} {...props}>
          <path d="m5 5 10 10M15 5 5 15" />
        </svg>
      );
    case "check":
      return (
        <svg {...shared} {...props}>
          <path d="m4.2 10.2 3.6 3.6 8-8" />
        </svg>
      );
    case "alert":
      return (
        <svg {...shared} {...props}>
          <circle cx="10" cy="10" r="7.2" />
          <path d="M10 6.2v4.6M10 13.8v.1" />
        </svg>
      );
    case "chevron":
      return (
        <svg {...shared} {...props}>
          <path d="m7.5 5 5 5-5 5" />
        </svg>
      );
    default:
      return null;
  }
}
