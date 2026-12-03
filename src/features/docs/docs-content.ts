import type { DocItem, DocSeed, DocStep } from "./docs-types";

// Default documentation shipped with the code. Inserted into the database by the seeder
// (only when an article with the same slug does not exist yet) and then managed in the CMS.

type Row = [label: string, text: string];
const rows = (list: Row[]): DocItem[] => list.map(([label, text]) => ({ label, text }));
const step = (title: string, image: string, caption: string, list: Row[], intro = ""): DocStep => ({ title, intro, image, caption, items: rows(list) });

const TEMPLATE = "/docs/create-a-phishing-email-template";
const CAMPAIGN = "/docs/create-and-launch-a-campaign";
const TRACKING = "/docs/monitor-tracking-events";
const REPORTS = "/docs/generate-a-campaign-report";

export const DOCS_SEED: DocSeed[] = [
  {
    slug: "create-a-phishing-email-template",
    title: "How to create a custom phishing template",
    category: "Templates",
    summary: "Design realistic, organisation-specific simulation lures tailored to your employees' workflows, then save them to the template library.",
    intro: "Custom phishing templates allow you to design realistic, organisation-specific simulation lures tailored to your employees' workflows. Follow the steps below to create and save a custom template in Phause.",
    steps: [
      step("Navigate to Templates and click Create Template", `${TEMPLATE}/step-1.png`, "Templates dashboard showing the '+ Create Template' button.", [
        ["Open Templates", "Log in to your Phause dashboard and select Templates under the TEMPLATES section in the left-hand sidebar."],
        ["Start template creation", "Click the green + Create Template button located near the top-left of the Templates workspace."],
      ]),
      step("Choose a template creation method", `${TEMPLATE}/step-2.png`, "Template Builder modal displaying 'Create from Scratch' and 'AI-generated template' options.", [
        ["Create from Scratch", "Select this option to build a custom template manually with your own HTML/text content, subject line, and simulation settings."],
        ["AI-generated template (Coming soon)", "Future capability that will generate phishing lures automatically from a prompt. Currently, select Create from Scratch to proceed."],
      ]),
      step("Enter basic message details and HTML body", `${TEMPLATE}/step-3.png`, "Configuring the template Name, Subject, and HTML body.", [
        ["Name", "Enter a clear, descriptive internal name for the template (e.g., Urgent IT Password Reset)."],
        ["Subject", "Enter the email subject line that recipients will see in their inbox (e.g., [ACTION REQUIRED] Your password will expire)."],
        ["HTML body", "Paste or write the formatted HTML code for the phishing email layout, including links and branding."],
      ]),
      step("Review live preview, text body and classification", `${TEMPLATE}/step-4.png`, "Reviewing the Live preview, plain Text body, and simulation metadata dropdowns.", [
        ["Live preview", "Inspect how your HTML email renders visually before saving."],
        ["Text body", "Provide a plain-text fallback version of the email for mail clients that do not render HTML."],
        ["Lure type", "Select the psychological trigger used in the email (e.g., Urgency, Authority, Curiosity, Reward)."],
        ["Category", "Choose the attack objective (e.g., Credential harvest, Malware/Attachment, Link click)."],
        ["Difficulty", "Assign a difficulty rating (Easy, Medium, or Hard) based on how subtle the red flags are."],
      ]),
      step("Configure access settings and save", `${TEMPLATE}/step-5.png`, "Configuring Access settings and clicking 'Create template' to finalize.", [
        ["Premium template", "Toggle on if this template should be marked as part of a premium offering (default is Standard access)."],
        ["Lock template", "Toggle on to prevent team members from selecting this template in campaigns until it is unlocked (default is Available)."],
        ["Include organisation disclaimer", "Check this option if you want an authorised simulation disclaimer appended to the template."],
        ["Save template", "Click the green Create template button at the bottom right to save your template to the library."],
      ]),
    ],
    bestPractices: rows([
      ["Realistic scenarios", "Model templates after everyday internal notifications (such as IT password expirations, HR policy updates, or payroll notices) for meaningful training."],
      ["Include clear red flags", "Match the template's Difficulty level to its subtle cues (e.g., mismatched sender domains, generic greetings, or urgent deadlines) so employees can learn from them."],
      ["Verify rendering", "Always check the Live preview pane to ensure buttons, links, and formatting display cleanly across desktop and mobile email clients."],
    ]),
    tipTitle: "",
    tipText: "",
    readMinutes: 3,
    position: 10,
  },
  {
    slug: "create-and-launch-a-campaign",
    title: "How to create and launch a phishing simulation campaign",
    category: "Campaigns",
    summary: "Create and launch a phishing simulation campaign in Phause using a pre-defined template.",
    intro: "This guide walks through creating and launching a phishing simulation campaign in Phause using a pre-defined template.",
    steps: [
      step("Start a new campaign from the dashboard", `${CAMPAIGN}/step-1.jpg`, "Phause Dashboard showing the '+ New Campaign' button.", [
        ["Open the Phause dashboard", "Log in to view your Security Awareness overview."],
        ["Click + New Campaign", "Click the + New Campaign button in the top-right corner (or select Campaigns from the left sidebar)."],
      ]),
      step("Go to the Templates library", `${CAMPAIGN}/step-2.jpg`, "'Choose a template first' screen redirecting to the Templates library.", [
        ["Choose a template first", "On the Create Campaign page, select an email template before configuring delivery settings."],
        ["Click Go to templates", "Click the green Go to templates button (or click Templates in the left menu)."],
      ]),
      step("Select a pre-defined phishing template", `${CAMPAIGN}/step-3.jpg`, "Phishing templates library with the 'Use in campaign' button.", [
        ["Browse templates", "Review pre-built phishing scenarios (such as Urgent IT Password Reset) along with their difficulty and category tags."],
        ["Preview (optional)", "Click Preview to inspect the email message and simulated link before selecting."],
        ["Click Use in campaign", "Click the green Use in campaign button on your chosen template to load it into campaign setup."],
      ]),
      step("Configure campaign details and schedule", `${CAMPAIGN}/step-4.jpg`, "Configuring campaign name, target segment, stagger window, and schedule.", [
        ["Campaign name", "Enter an internal name for the exercise (e.g., Q3 Password Awareness)."],
        ["Target mode and target segment", "Select your audience scope: All matching employees, a Specific segment (such as Finance or IT), or a Sample percentage."],
        ["Stagger window minutes", "Enter a delivery window in minutes so emails go out gradually rather than all at once."],
        ["Sending schedule", "Select Send immediately to launch now, or Schedule for later to set a future date and time."],
      ]),
      step("Verify target mode and create the campaign", `${CAMPAIGN}/step-5.jpg`, "Selecting Target mode and clicking 'Create campaign' to finalize.", [
        ["Select target mode", "Confirm the desired targeting option from the Target mode dropdown (All matching employees, Specific segment, or Sample percentage)."],
        ["Review and launch", "Click Review campaign to verify all details, then click the green Create campaign button to launch."],
      ]),
    ],
    bestPractices: rows([
      ["Confirm employee consent", "Only employees with Has consent set to True will receive simulated phishing emails."],
      ["Enable staggered sending", "Adding a stagger window (e.g., 30-60 minutes) prevents colleagues from alerting one another simultaneously."],
      ["Track performance", "Monitor opens, clicks, and phishing reports in real time under Campaigns > Tracking Events."],
    ]),
    tipTitle: "",
    tipText: "",
    readMinutes: 3,
    position: 20,
  },
  {
    slug: "monitor-tracking-events",
    title: "How to monitor simulation activity in Tracking Events",
    category: "Tracking and events",
    summary: "Monitor real-time employee interactions with an engagement funnel and a timestamped log of every open, click and landing page visit.",
    intro: "After launching a phishing simulation campaign in Phause, you can monitor real-time employee interactions from the Tracking Events section. This page shows an engagement funnel overview alongside a detailed, timestamped log of every email open, link click, and landing page visit.",
    steps: [
      step("Open Tracking Events and select your campaign", `${TRACKING}/step-1.png`, "", [
        ["Navigate to Tracking Events", "In the left-hand sidebar under CAMPAIGNS, click Tracking Events."],
        ["Select a campaign", "Use the Campaign dropdown menu at the top of the page to choose the simulation campaign you want to inspect (e.g., Reset Password [Urgent])."],
        ["Review campaign status and template", "Next to the dropdown, Phause displays the current campaign status (e.g., Completed) and the phishing template used."],
      ]),
      step("Review the engagement funnel overview", `${TRACKING}/step-2.png`, "", [
        ["Email opened", "Total count of recipients who opened the simulated phishing email."],
        ["Link clicked", "Number and percentage of openers who clicked the phishing link inside the email."],
        ["Landing viewed", "Number and percentage of clickers who loaded the simulated landing/awareness page."],
      ], "Directly below the campaign selector, the Engagement Funnel visualizes drop-off across three key simulation stages:"),
      step("Inspect individual event logs and filter by action", `${TRACKING}/step-3.png`, "", [
        ["Employee", "Identifies the targeted user (blurred in documentation for privacy)."],
        ["Event", "Color-coded status badge showing Opened (green), Clicked (amber), or Landing viewed (red)."],
        ["Tracking token", "Unique identifier linking the interaction back to the specific simulated email."],
        ["Occurred at", "Exact date and timestamp when the action took place."],
        ["IP address and device / browser", "Source IP address, operating system, and browser details recorded during the event."],
      ], "Scroll down to the Events table to view granular interaction logs. Use the filter pills in the top-right corner of the table (All, Opened, Clicked, Landing viewed) to isolate specific actions."),
    ],
    bestPractices: [],
    tipTitle: "Use event statuses to target follow-up training",
    tipText: "Filter by 'Clicked' or 'Landing viewed' to quickly identify employees who interacted with the lure and assign targeted security awareness micro-learning.",
    readMinutes: 2,
    position: 30,
  },
  {
    slug: "generate-a-campaign-report",
    title: "How to use Reports and Risk Scores",
    category: "Reports and risk insights",
    summary: "Generate downloadable AI campaign reports and analyse risk trends, department heatmaps and individual employee risk scores.",
    intro: "The Reports & Risk Scores module in Phause provides AI-generated campaign summaries, organization-wide risk trends, department vulnerability heatmaps, and individual employee risk scores. Use this guide to generate downloadable campaign reports and analyze simulation performance.",
    steps: [
      step("Open Reports and Risk Scores", `${REPORTS}/step-1.png`, "Navigating to Reports & Risk Scores and viewing the Campaign Reports dashboard.", [
        ["Navigate to Reports", "Log in to your Phause dashboard and select Reports & Risk Scores under the REPORTS section in the left navigation sidebar."],
        ["View the Campaign Reports table", "The top table displays all generated reports along with Report ID, Campaign name, Generation date, Status, Targeted count, Open %, Click %, Landing %, and Action buttons to view details or export."],
      ]),
      step("Generate and download an AI campaign report", `${REPORTS}/step-2.png`, "Selecting a campaign and generating an AI-powered simulation report.", [
        ["Click + Generate Report", "Click the green + Generate Report button in the top-right corner of the page."],
        ["Select campaign", "In the Generate AI report pop-up window, open the Campaign dropdown and choose a running or completed campaign."],
        ["Click Generate report", "Click the green Generate report button. Once generated, the report will appear in the Campaign Reports list where you can open or export it."],
      ]),
      step("Review risk score trends and organisation overview", `${REPORTS}/step-3.png`, "Monitoring the 6-month Risk Score Trend and At-a-Glance Risk Overview.", [
        ["Risk score trend", "Scroll down to view the 6-month historical trend line showing average employee risk score changes over time."],
        ["Risk overview (at a glance)", "Check key summary KPIs on the right panel, including Average Risk Score, Critical Employees count, High Risk count, and total Reports Ready."],
      ]),
      step("Analyse department heatmaps and employee risk scores", `${REPORTS}/step-4.png`, "Reviewing Department Vulnerability Heatmap and individual Employee Risk Scores.", [
        ["Department vulnerability heatmap", "Compare risk levels, average scores, open rates, click rates, and landing page submission rates across different departments."],
        ["Employee risk scores", "Inspect individual employee vulnerability rankings sorted from highest to lowest risk score, along with campaign participation counts and last recorded event timestamps."],
      ]),
      step("Evaluate template effectiveness and training correlation", `${REPORTS}/step-5.png`, "Tracking Template Effectiveness and Before-vs-After Training Correlation.", [
        ["Template effectiveness", "Identify which phishing lure types and categories generate the highest open, click, and landing page rates."],
        ["Training correlation", "Measure security awareness improvement by comparing department click rates before training versus after training."],
      ]),
    ],
    bestPractices: rows([
      ["Campaign eligibility", "AI reports can only be generated for campaigns that are currently Running or Completed."],
      ["Targeted follow-up training", "Use the Employee Risk Scores and Department Vulnerability Heatmap to prioritize micro-learning sessions for high-risk teams."],
      ["Audit and leadership sharing", "Export completed Campaign Reports directly from the Action column to share compliance metrics with management."],
    ]),
    tipTitle: "",
    tipText: "",
    readMinutes: 3,
    position: 40,
  },
];
