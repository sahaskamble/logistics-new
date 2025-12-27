import {
  ArrowDownAz,
  Box,
  Boxes,
  Captions,
  Container,
  FastForward,
  File,
  Files,
  FileText,
  Grid2x2,
  Home,
  LayoutDashboard,
  LifeBuoy,
  MailQuestionMark,
  MapPinned,
  MessageSquare,
  Package,
  ReceiptIndianRupee,
  Scale,
  Scan,
  Ship,
  User
} from "lucide-react";

export const customerNav = [
  {
    title: "Home",
    url: "/home",
    icon: Home,
  },
  {
    title: "Dashboard",
    url: "/customer/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "CFS",
    icon: Ship,
    url: "/customer/cfs/services",
    items: [
      {
        title: "Services",
        url: "/customer/cfs/services",
        icon: Box
      },
      {
        title: "Orders",
        url: "/customer/cfs/orders",
        icon: Package
      },
      {
        title: "Pricing Request",
        url: "/customer/cfs/pricing-request",
        icon: ReceiptIndianRupee
      },
      {
        title: "Service Request",
        url: "/customer/cfs/service-request",
        icon: MailQuestionMark
      },
      {
        title: "Track &amp Trace",
        url: "/customer/cfs/track-trace",
        icon: MapPinned
      },
      {
        title: "EIR Copy",
        url: "/customer/cfs/eir-copy",
        icon: FileText
      },
      {
        title: "Proforma Invoice",
        url: "/customer/cfs/proforma-invoice",
        icon: Files
      },
      {
        title: "Priority Movements",
        url: "/customer/cfs/priority-movements",
        icon: FastForward
      },
      {
        title: "Weighment Slip",
        url: "/customer/cfs/weighment-slip",
        icon: Scale
      },
      {
        title: "Special Equipment",
        url: "/customer/cfs/special-equipment",
        icon: Grid2x2
      },
      {
        title: "Container Grounding",
        url: "/customer/cfs/container-grounding",
        icon: ArrowDownAz
      },
      {
        title: "Container Staging",
        url: "/customer/cfs/container-staging",
        icon: Boxes
      },
      {
        title: "Re-Scanning",
        url: "/customer/cfs/re-scanning",
        icon: Scan
      },
      {
        title: "Tax Invoice",
        url: "/customer/cfs/tax-invoice",
        icon: ReceiptIndianRupee
      },
      {
        title: "Tariff Request",
        url: "/customer/cfs/tariff-request",
        icon: File
      },
      {
        title: "One Time Tariff",
        url: "/customer/cfs/one-time-tariff",
        icon: File
      },
      {
        title: "Cheque Acceptance",
        url: "/customer/cfs/cheque-acceptance",
        icon: Captions
      },
    ]
  },
  {
    title: "Container Management",
    url: "/customer/container-management",
    icon: Container
  },
  {
    title: "Profile",
    url: "/customer/profile",
    icon: User
  },
  {
    title: "Chat",
    url: "/customer/chat",
    icon: MessageSquare
  },
  {
    title: "Help & Support",
    url: "/customer/help-support",
    icon: LifeBuoy
  },
]
