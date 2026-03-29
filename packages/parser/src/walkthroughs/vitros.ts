import type { Walkthrough } from "../schema.js";

/**
 * Complete VitrOS product demo walkthrough.
 *
 * This is the full click-by-click definition that drives capture,
 * planning, and rendering for a VitrOS demo video.
 */
export const vitrosWalkthrough: Walkthrough = {
  id: "vitros-product-demo",
  name: "VitrOS Product Demo",
  appUrl: process.env.DEMO_APP_URL || "https://app.vitros.io",
  credentials: {
    username: process.env.DEMO_APP_USERNAME || "",
    password: process.env.DEMO_APP_PASSWORD || "",
  },
  brand: {
    preset: "dark",
    accentColor: "#6366f1",
    captionStyle: "bottom_bar",
    spotlightDimOpacity: 0.55,
  },
  voice: {
    provider: "elevenlabs",
    style: "calm_operator",
    speed: 1.0,
  },
  output: {
    formats: [
      { type: "full" },
      {
        type: "short_clip",
        maxDurationSec: 60,
        includeScenes: ["dashboard_overview", "batch_operations"],
      },
    ],
    fps: 30,
    width: 1920,
    height: 1080,
  },

  scenes: [
    // ─── Scene 1: Dashboard Overview ──────────────────────────────
    {
      sceneId: "dashboard_overview",
      intent: "Show the main VitrOS dashboard and key metrics at a glance",
      narration:
        "This is your VitrOS dashboard. Everything you need to manage your cell culture operations is right here — live metrics, active batches, and alerts all in one view.",
      cameraBehavior: "progressive_push_in",
      transition: { type: "fade", durationMs: 600 },
      actions: [
        {
          action: "navigate",
          url: "/dashboard",
          waitForIdle: true,
          description: "Navigate to dashboard",
        },
        {
          action: "wait",
          durationMs: 1500,
          description: "Let dashboard fully render",
        },
        {
          action: "screenshot",
          label: "dashboard_full",
          description: "Capture full dashboard",
        },
        {
          action: "hover",
          target: '[data-testid="metrics-card"], .metrics-overview',
          holdMs: 800,
          description: "Hover over metrics cards",
        },
        {
          action: "screenshot",
          label: "dashboard_metrics_hover",
          description: "Capture metrics hover state",
        },
      ],
      focusTargets: [
        {
          selector: '[data-testid="metrics-card"], .metrics-overview, .kpi-cards',
          description: "Key metrics cards at top of dashboard",
          emphasis: "zoom",
          activateAt: 0.0,
        },
        {
          selector: '[data-testid="active-batches"], .batch-list, .active-runs',
          description: "Active batches panel",
          emphasis: "callout",
          calloutText: "Live batch status",
          activateAt: 0.4,
        },
        {
          selector: '[data-testid="alerts-panel"], .alerts, .notifications',
          description: "Alerts and notifications",
          emphasis: "spotlight",
          activateAt: 0.7,
        },
      ],
    },

    // ─── Scene 2: Navigation + Vessel List ────────────────────────
    {
      sceneId: "vessel_management",
      intent: "Show the vessel management interface with filtering",
      narration:
        "Let's look at vessel management. You can see every vessel in your facility, filter by status, and drill into individual vessel details.",
      cameraBehavior: "pan_across",
      transition: { type: "slide_left", durationMs: 400 },
      actions: [
        {
          action: "click",
          target: 'nav a[href*="vessel"], [data-testid="nav-vessels"], a:has-text("Vessels")',
          description: "Click Vessels in navigation",
          waitAfterMs: 1200,
        },
        {
          action: "screenshot",
          label: "vessel_list",
          description: "Capture vessel list",
        },
        {
          action: "click",
          target: '[data-testid="filter-dropdown"], .filter-trigger, button:has-text("Filter")',
          description: "Open filter dropdown",
          waitAfterMs: 500,
        },
        {
          action: "screenshot",
          label: "vessel_filter_open",
          description: "Capture filter options",
        },
        {
          action: "click",
          target: '[data-testid="filter-active"], label:has-text("Active"), .filter-option:first-child',
          description: "Select Active filter",
          waitAfterMs: 800,
        },
        {
          action: "screenshot",
          label: "vessel_filtered",
          description: "Capture filtered results",
        },
      ],
      focusTargets: [
        {
          selector: "nav, .sidebar, [data-testid='navigation']",
          description: "Navigation sidebar",
          emphasis: "outline",
          activateAt: 0.0,
        },
        {
          selector: "table, .vessel-table, [data-testid='vessel-list']",
          description: "Vessel data table",
          emphasis: "zoom",
          activateAt: 0.3,
        },
        {
          selector: ".filter-dropdown, [data-testid='filter-dropdown']",
          description: "Filter controls",
          emphasis: "spotlight",
          activateAt: 0.6,
        },
      ],
    },

    // ─── Scene 3: Batch Operations ────────────────────────────────
    {
      sceneId: "batch_operations",
      intent: "Demonstrate selecting multiple items and performing batch actions",
      narration:
        "Batch operations save hours of manual work. Select your vessels, choose an action from the dropdown, and apply it to all selected items at once.",
      cameraBehavior: "progressive_push_in",
      transition: { type: "fade", durationMs: 400 },
      actions: [
        {
          action: "click",
          target: 'a[href*="batch"], [data-testid="nav-batch-ops"], a:has-text("Batch")',
          description: "Navigate to batch operations",
          waitAfterMs: 1200,
        },
        {
          action: "screenshot",
          label: "batch_ops_view",
          description: "Capture batch operations page",
        },
        {
          action: "click",
          target: 'thead input[type="checkbox"], [data-testid="select-all"]',
          description: "Select all checkbox (header)",
          waitAfterMs: 400,
        },
        {
          action: "wait",
          durationMs: 300,
          description: "Brief pause to show selection",
        },
        // Deselect all, then pick specific rows
        {
          action: "click",
          target: 'thead input[type="checkbox"], [data-testid="select-all"]',
          description: "Deselect all",
          waitAfterMs: 300,
        },
        {
          action: "click",
          target: 'tbody tr:nth-child(1) input[type="checkbox"], [data-testid="row-checkbox-0"]',
          description: "Select first vessel",
          waitAfterMs: 200,
        },
        {
          action: "click",
          target: 'tbody tr:nth-child(2) input[type="checkbox"], [data-testid="row-checkbox-1"]',
          description: "Select second vessel",
          waitAfterMs: 200,
        },
        {
          action: "click",
          target: 'tbody tr:nth-child(4) input[type="checkbox"], [data-testid="row-checkbox-3"]',
          description: "Select fourth vessel",
          waitAfterMs: 200,
        },
        {
          action: "screenshot",
          label: "batch_selected",
          description: "Capture selected items",
        },
        {
          action: "click",
          target: '[data-testid="action-dropdown"], .bulk-action-trigger, button:has-text("Actions")',
          description: "Open action dropdown",
          waitAfterMs: 600,
        },
        {
          action: "screenshot",
          label: "batch_action_menu",
          description: "Capture action menu open",
        },
        {
          action: "click",
          target: '[data-testid="action-subculture"], .dropdown-item:has-text("Subculture"), [role="menuitem"]:has-text("Subculture")',
          description: "Select Subculture action",
          waitAfterMs: 500,
        },
        {
          action: "screenshot",
          label: "batch_confirm_dialog",
          description: "Capture confirmation dialog",
        },
        {
          action: "click",
          target: '[data-testid="confirm-action"], button:has-text("Confirm"), .dialog-confirm',
          description: "Confirm batch action",
          waitAfterMs: 1000,
        },
        {
          action: "screenshot",
          label: "batch_complete",
          description: "Capture success state",
        },
      ],
      focusTargets: [
        {
          selector: 'input[type="checkbox"]',
          description: "Row checkboxes for multi-select",
          emphasis: "outline",
          activateAt: 0.1,
        },
        {
          selector: '[data-testid="action-dropdown"], .bulk-action-trigger',
          description: "Action dropdown trigger",
          emphasis: "zoom",
          activateAt: 0.5,
        },
        {
          selector: '[data-testid="confirm-action"], .dialog-confirm',
          description: "Confirm button",
          emphasis: "spotlight",
          activateAt: 0.85,
        },
      ],
    },

    // ─── Scene 4: Clone Tracking ──────────────────────────────────
    {
      sceneId: "clone_tracking",
      intent: "Show lineage tracking and clone genealogy visualization",
      narration:
        "Clone tracking gives you full lineage visibility. Every passage, every split, every freeze — all connected in a visual genealogy you can trace from source to current state.",
      cameraBehavior: "pan_across",
      transition: { type: "zoom_in", durationMs: 500 },
      actions: [
        {
          action: "click",
          target: 'a[href*="clone"], [data-testid="nav-clone-tracking"], a:has-text("Clone")',
          description: "Navigate to clone tracking",
          waitAfterMs: 1500,
        },
        {
          action: "screenshot",
          label: "clone_overview",
          description: "Capture clone tracking overview",
        },
        {
          action: "click",
          target: '[data-testid="lineage-node"], .genealogy-node:first-child, .tree-node',
          description: "Click a clone node to expand",
          waitAfterMs: 800,
        },
        {
          action: "screenshot",
          label: "clone_expanded",
          description: "Capture expanded lineage",
        },
        {
          action: "hover",
          target: '[data-testid="passage-edge"], .lineage-edge, .tree-edge',
          holdMs: 1200,
          description: "Hover over a passage connection",
        },
        {
          action: "screenshot",
          label: "clone_passage_detail",
          description: "Capture passage detail tooltip",
        },
        {
          action: "scroll",
          deltaY: 300,
          smooth: true,
          description: "Scroll to see deeper lineage",
        },
        {
          action: "wait",
          durationMs: 800,
          description: "Pause on scrolled view",
        },
        {
          action: "screenshot",
          label: "clone_full_tree",
          description: "Capture full genealogy tree",
        },
      ],
      focusTargets: [
        {
          selector: ".genealogy-tree, [data-testid='lineage-graph'], .tree-container",
          description: "Genealogy tree visualization",
          emphasis: "zoom",
          activateAt: 0.0,
        },
        {
          selector: "[data-testid='lineage-node'], .genealogy-node",
          description: "Individual clone nodes",
          emphasis: "callout",
          calloutText: "Clone passage #4",
          activateAt: 0.35,
        },
        {
          selector: "[data-testid='passage-edge'], .lineage-edge",
          description: "Passage connection lines",
          emphasis: "spotlight",
          activateAt: 0.65,
        },
      ],
    },

    // ─── Scene 5: Reporting / Export ──────────────────────────────
    {
      sceneId: "reporting",
      intent: "Show data export and reporting capabilities",
      narration:
        "When it's time to report, VitrOS has you covered. Generate compliance-ready reports, export data in any format, and share with your team in one click.",
      cameraBehavior: "steady_hold",
      transition: { type: "fade", durationMs: 400 },
      actions: [
        {
          action: "click",
          target: 'a[href*="report"], [data-testid="nav-reports"], a:has-text("Report")',
          description: "Navigate to reports",
          waitAfterMs: 1200,
        },
        {
          action: "screenshot",
          label: "reports_page",
          description: "Capture reports page",
        },
        {
          action: "click",
          target: '[data-testid="generate-report"], button:has-text("Generate"), .report-generate',
          description: "Click generate report",
          waitAfterMs: 800,
        },
        {
          action: "screenshot",
          label: "report_options",
          description: "Capture report generation options",
        },
        {
          action: "click",
          target: '[data-testid="export-csv"], button:has-text("Export"), .export-trigger',
          description: "Click export button",
          waitAfterMs: 600,
        },
        {
          action: "screenshot",
          label: "export_success",
          description: "Capture export confirmation",
        },
      ],
      focusTargets: [
        {
          selector: "[data-testid='report-list'], .reports-table",
          description: "Available reports list",
          emphasis: "zoom",
          activateAt: 0.0,
        },
        {
          selector: "[data-testid='generate-report'], .report-generate",
          description: "Generate report button",
          emphasis: "spotlight",
          activateAt: 0.5,
        },
        {
          selector: "[data-testid='export-csv'], .export-trigger",
          description: "Export button",
          emphasis: "callout",
          calloutText: "One-click export",
          activateAt: 0.8,
        },
      ],
    },

    // ─── Scene 6: Closing / CTA ───────────────────────────────────
    {
      sceneId: "closing",
      intent: "Wrap up with a call-to-action",
      narration:
        "That's VitrOS — streamlined cell culture management from dashboard to report. Start your free trial today.",
      cameraBehavior: "steady_hold",
      transition: { type: "fade", durationMs: 800 },
      durationOverrideSec: 6,
      actions: [
        {
          action: "navigate",
          url: "/dashboard",
          waitForIdle: true,
          description: "Return to dashboard for closing shot",
        },
        {
          action: "wait",
          durationMs: 3000,
          description: "Hold on dashboard for closing",
        },
        {
          action: "screenshot",
          label: "closing_dashboard",
          description: "Final dashboard shot",
        },
      ],
      focusTargets: [],
    },
  ],
};
