export interface PackCopy {
  title: string;
  body: string;
}

export interface Copy {
  skip: string;
  language: { label: string };
  theme: { toLight: string; toDark: string };
  nav: { how: string; features: string; gallery: string; packs: string; mcp: string; why: string; faq: string; menu: string; primary: string };
  notify: { button: string; title: string; body: string; watch: string; close: string };
  hero: {
    kicker: string; title: string; accent: string; sub: string; trailer: string;
    templates: string; domains: string; categories: string; mcp: string;
    ask: string; askPlaceholder: string; chips: string[]; match: string; empty: string; loading: string; error: string;
  };
  whyTemplates: { kicker: string; title: string; intro: string; items: { title: string; body: string }[] };
  provider: { kicker: string; title: string; intro: string; harnessLabel: string; harnesses: string[]; cliLead: string; cli: string; note: string };
  trailer: { title: string; body: string; label: string };
  how: {
    kicker: string; title: string; intro: string;
    steps: { title: string; body: string }[];
    demoLabel: string; demoButton: string; demoNote: string; chip: string; why: string; empty: string; loading: string; error: string;
  };
  features: { kicker: string; title: string; intro: string; items: { title: string; body: string }[] };
  picks: { kicker: string; title: string; body: string; browse: string; latest: string; staff: string };
  packs: { kicker: string; title: string; intro: string; open: string; team: string; back: string; items: Record<string, PackCopy> };
  why: {
    kicker: string; title: string; intro: string; caption: string;
    columns: { topic: string; konni: string; chat: string; diy: string };
    rows: { topic: string; konni: string; chat: string; diy: string }[];
  };
  faq: { kicker: string; title: string; items: { q: string; a: string }[] };
  footer: { credit: string; source: string; templates: string; catalog: string; license: string; pin: string };
  gallery: {
    kicker: string; title: string; intro: string; search: string; searchLabel: string;
    domain: string; category: string; risk: string; allRisks: string; goals: string; goal: string;
    noAccount: string; offline: string; free: string; staff: string; latest: string;
    noSetup: string; mcpServer: string; anyMcp: string; pack: string; anyPack: string;
    reset: string; count: string; empty: string;
    riskLow: string; riskMedium: string; riskHigh: string; filters: string;
  };
  detail: {
    back: string; purpose: string; when: string; examples: string; prompt: string; output: string;
    tools: string; access: string; mcp: string; mcpNote: string; workflow: string; done: string;
    security: string; pitfalls: string; promptTitle: string; quality: string; qualityPass: string;
    qualityPartial: string; failed: string; related: string; source: string; create: string;
    high: string; version: string; packs: string; kindSynthetic: string; kindReal: string;
    runs: string; stepPlan: string; setup: string; setupYes: string; setupNo: string;
    setupYesNote: string; setupNoNote: string; preview: string;
  };
  mcp: {
    kicker: string; title: string; intro: string; search: string; searchLabel: string;
    type: string; allTypes: string; stars: string; auth: string; count: string; empty: string;
    adapters: string; adaptersIntro: string; open: string;
  };
  domainPage: { back: string; templates: string; overview: string };
  notFound: { title: string; body: string; home: string };
}

const packsEn: Record<string, PackCopy> = {
  "developer-code-review": {
    title: "Developer code review",
    body: "Coding, review, testing, refactoring, and technical docs. A small engineering desk.",
  },
  "devops-cloud-operations": {
    title: "DevOps and cloud operations",
    body: "CI pipelines, containers, Kubernetes rollouts, monitoring, and incident response.",
  },
  "research-grounded-knowledge": {
    title: "Research and grounded knowledge",
    body: "Web briefing, academic reading, a Zotero library, citations, and documentation.",
  },
  "security-compliance-baseline": {
    title: "Security and compliance",
    body: "Patch baselines, backups, mail authentication, and privacy reviews.",
  },
  "ai-ops-mcp-builder": {
    title: "AI ops and MCP builder",
    body: "MCP servers, skills, context limits, evals, and model routing.",
  },
  "office-document-automation": {
    title: "Office document automation",
    body: "OCR, Word, Excel, PowerPoint, and turning Markdown into PDF.",
  },
  "content-growth-operations": {
    title: "Content and growth",
    body: "Strategy, copy, SEO, newsletters, and scheduling social posts.",
  },
  "support-crm-operations": {
    title: "Support and CRM",
    body: "Ticket triage, escalation, help-center gaps, satisfaction, and CRM.",
  },
};

const packsDe: Record<string, PackCopy> = {
  "developer-code-review": {
    title: "Code-Review für Entwickler",
    body: "Programmieren, Review, Tests, Refactoring und technische Doku. Ein kleiner Engineering-Tisch.",
  },
  "devops-cloud-operations": {
    title: "DevOps und Cloud",
    body: "CI-Pipelines, Container, Kubernetes-Rollouts, Monitoring und Incident Response.",
  },
  "research-grounded-knowledge": {
    title: "Recherche mit Belegen",
    body: "Web-Briefing, wissenschaftliches Lesen, Zotero, Zitate und Dokumentation.",
  },
  "security-compliance-baseline": {
    title: "Sicherheit und Compliance",
    body: "Patch-Baselines, Backups, Mail-Authentifizierung und Datenschutzprüfungen.",
  },
  "ai-ops-mcp-builder": {
    title: "AI-Ops und MCP",
    body: "MCP-Server, Skills, Kontextgrenzen, Evals und Modell-Routing.",
  },
  "office-document-automation": {
    title: "Office-Dokumente",
    body: "OCR, Word, Excel, PowerPoint und Markdown nach PDF.",
  },
  "content-growth-operations": {
    title: "Content und Wachstum",
    body: "Strategie, Text, SEO, Newsletter und das Planen von Social-Posts.",
  },
  "support-crm-operations": {
    title: "Support und CRM",
    body: "Ticket-Triage, Eskalation, Lücken in der Hilfe, Zufriedenheit und CRM.",
  },
};

const featuresEn: Copy["features"]["items"] = [
  {
    title: "Intent-first finder",
    body: "Describe the job in English or German. Ranking runs on the machine, against a catalog already on disk. The wording is not sent away to be ranked.",
  },
  {
    title: "“There’s a template for this”",
    body: "When a chat message looks like a task, KonniBot can offer a template in the thread. You can dismiss it.",
  },
  {
    title: "Recommended setup, then Connect",
    body: "A template lists the tools it expects, what they can access, and whether that connection is already there. You press Connect. Nothing connects on its own.",
  },
  {
    title: "Edit before you create",
    body: "You get a plain-language preview of what the bot will do, an Advanced view of the instructions, and a diff against the original template.",
  },
  {
    title: "My templates",
    body: "Save a template on this device, duplicate it, and export or import it as an openmaus.package file.",
  },
  {
    title: "Examples and Try it",
    body: "Each template includes example prompts. Try it puts an example into the draft so you can read the work before a bot exists.",
  },
  {
    title: "Browse by goal",
    body: "Filter by the kind of help, staff picks, risk, and whether the tools need an account, a network, or a paid service. No sign-in. The gallery reads the local catalog.",
  },
  {
    title: "Starter teams",
    body: "Eight packs group templates that belong together. In the app, a pack can set up that team in one step. Each bot still starts with nothing connected.",
  },
  {
    title: "Updated marks",
    body: "After the library changes, templates that are new or revised since your last visit are marked Updated, with the version and the date.",
  },
  {
    title: "First-run setup",
    body: "The first run asks what you want help with. Pick one to three templates. Each one becomes a bot, in under a minute, and nothing is connected.",
  },
  {
    title: "An animated mascot",
    body: "Konrad’s face sits with the app. He blinks while idle and talks when there is something to say.",
  },
  {
    title: "A desktop app, on your machine",
    body: "KonniBot is a desktop app for macOS and Windows, coming soon. The catalog and the ranking stay on the computer. Built on the open-source OpenMausBot (Apache-2.0), so you can read how it works.",
  },
];

const featuresDe: Copy["features"]["items"] = [
  {
    title: "Suche über die Aufgabe",
    body: "Beschreibe die Aufgabe auf Englisch oder Deutsch. Die Rangfolge entsteht auf dem Rechner, am Katalog auf der Festplatte. Der Wortlaut wird dafür nicht verschickt.",
  },
  {
    title: "„Dafür gibt es eine Vorlage“",
    body: "Sieht eine Chat-Nachricht nach einer Aufgabe aus, kann KonniBot eine Vorlage im Thread anbieten. Du kannst sie weglegen.",
  },
  {
    title: "Empfohlenes Setup, dann Verbinden",
    body: "Eine Vorlage listet die Werkzeuge, worauf sie zugreifen, und ob die Verbindung schon da ist. Du drückst Verbinden. Nichts verbindet sich von allein.",
  },
  {
    title: "Bearbeiten vor dem Anlegen",
    body: "Du siehst eine Vorschau in einfacher Sprache, eine Ansicht für Fortgeschrittene und einen Diff gegen die Originalvorlage.",
  },
  {
    title: "Meine Vorlagen",
    body: "Speichere eine Vorlage auf diesem Gerät, dupliziere sie und exportiere oder importiere sie als openmaus.package-Datei.",
  },
  {
    title: "Beispiele und Ausprobieren",
    body: "Jede Vorlage hat Beispiel-Prompts. Ausprobieren legt ein Beispiel in den Entwurf, bevor ein Bot existiert.",
  },
  {
    title: "Nach Ziel stöbern",
    body: "Filtern nach Art der Hilfe, Empfehlungen, Risiko und danach, ob die Werkzeuge ein Konto, ein Netz oder einen Bezahldienst brauchen. Ohne Anmeldung, vom lokalen Katalog.",
  },
  {
    title: "Starter-Teams",
    body: "Acht Pakete bündeln Vorlagen, die zusammengehören. In der App wird daraus in einem Schritt ein Team. Nichts ist verbunden.",
  },
  {
    title: "Markierung Aktualisiert",
    body: "Nach einer Aktualisierung der Bibliothek sind neue oder geänderte Vorlagen seit deinem letzten Besuch markiert, mit Version und Datum.",
  },
  {
    title: "Erster Start",
    body: "Der erste Start fragt, wobei du Hilfe willst. Wähle ein bis drei Vorlagen. Jede wird ein Bot, in unter einer Minute, und nichts wird verbunden.",
  },
  {
    title: "Ein animiertes Maskottchen",
    body: "Konrads Gesicht sitzt in der App. Es blinzelt im Leerlauf und spricht, wenn es etwas zu sagen gibt.",
  },
  {
    title: "Eine Desktop-App auf deinem Rechner",
    body: "KonniBot ist eine Desktop-App für macOS und Windows, demnächst. Katalog und Rangfolge bleiben auf dem Computer. Gebaut auf dem quelloffenen OpenMausBot (Apache-2.0).",
  },
];

export const copy = {
  en: {
    skip: "Skip to content",
    language: { label: "Language" },
    theme: { toLight: "Switch to light colors", toDark: "Switch to dark colors" },
    nav: {
      how: "How it works", features: "Features", gallery: "Gallery", packs: "Packs", mcp: "MCP", why: "Why KonniBot", faq: "FAQ",
      menu: "Menu", primary: "Primary",
    },
    notify: {
      button: "Get notified",
      title: "Get notified",
      body: "KonniBot is not released yet. There is no installer for macOS or Windows, and this site will not pretend there is one.",
      watch: "Watch the GitHub repository",
      close: "Close",
    },
    hero: {
      kicker: "Coming soon for macOS and Windows",
      title: "Tell it what you want done.",
      accent: "It builds the right agent.",
      sub: "KonniBot is its own desktop AI agent for macOS and Windows. It does not depend on Grok Bot or any other bot service. Templates are the feature: describe a job, and it ranks the right ones on your machine, then lets you review the tools and the prompt before a bot exists.",
      trailer: "Watch the trailer",
      templates: "templates",
      domains: "domains",
      categories: "categories",
      mcp: "MCP servers",
      ask: "What do you want done?",
      askPlaceholder: "Review a pull request, draft a newsletter…",
      chips: ["Review this pull request", "Draft a newsletter", "Explain a slow SQL query", "Triage a support ticket"],
      match: "Matching templates",
      empty: "Nothing in the library scored above the baseline for that wording.",
      loading: "Ranking templates…",
      error: "The catalog could not be loaded in the browser.",
    },
    whyTemplates: {
      kicker: "Templates",
      title: "A template beats a blank chat box.",
      intro: "A blank prompt asks you to invent the agent. A template already has the job, the tools, and the edges written down.",
      items: [
        { title: "Task-first", body: "You describe the job. The library answers with a template and a reason, instead of an empty box." },
        { title: "Transparent tools", body: "The tools and MCP servers are listed, with what they can access, before a bot exists." },
        { title: "Editable", body: "You read a plain-language preview, open Advanced, and see the diff against the original." },
        { title: "Shareable", body: "Export an openmaus.package and import it on another machine. Saved templates stay on the device." },
      ],
    },
    provider: {
      kicker: "Template provider",
      title: "Use KonniBot as a template provider",
      intro: "A second way to use the app is being built. You stay in the template gallery and export or install templates and packs into another harness. You do not have to run the agent inside KonniBot.",
      harnessLabel: "Harnesses",
      harnesses: ["Claude Code", "OpenAI Codex CLI", "Cursor", "OpenCode", "Hermes Agent", "Generic Markdown", "Generic JSON"],
      cliLead: "Export from the command line:",
      cli: "konnibot templates export --target ...",
      note: "This mode is being built. The line above is the command. This site does not say a release includes it yet.",
    },
    trailer: {
      title: "Watch the trailer",
      body: "A short look at KonniBot. The desktop apps are not available for download yet.",
      label: "KonniBot trailer",
    },
    how: {
      kicker: "How it works",
      title: "From a sentence to a bot, with the tools in the open.",
      intro: "The same path every time: a task, three templates with reasons, a look at permissions, a chance to edit, then Try it, create, or a team.",
      steps: [
        { title: "Describe a task", body: "Say what you want done, in English or German. A greeting is not a task. A job is." },
        { title: "Three templates, with reasons", body: "The finder returns the top matches and a short reason taken from the template itself." },
        { title: "Review tools and permissions", body: "See what each tool can access and whether it is already connected. Nothing connects until you press Connect." },
        { title: "Customize", body: "Read the plain-language preview, open Advanced, and check the diff against the original template." },
        { title: "Try it, create, or start a team", body: "Try it drops an example into the draft. Create makes the bot. A pack starts the team. Still with nothing connected." },
      ],
      demoLabel: "Describe a task",
      demoButton: "Show the top 3",
      demoNote: "This preview uses the same ranking rules as the desktop app. It runs in your browser on the published catalog. Editing the sample loads that catalog once. The task is not sent to a server to be ranked.",
      chip: "There’s a template for this",
      why: "Why this fits",
      empty: "Nothing scored above the baseline for that wording. Try a more specific job, or browse the gallery.",
      loading: "Loading the catalog…",
      error: "The catalog could not be loaded. The sample matches above are still from the build.",
    },
    features: {
      kicker: "Features",
      title: "A desktop app that starts from the job, not a blank prompt.",
      intro: "Everything below is in the app. This website is the public catalog and the explanation. It does not create bots.",
      items: featuresEn,
    },
    picks: {
      kicker: "Staff picks",
      title: "Strong starting points",
      body: "Staff picks are the highest-scoring templates in the pinned library. The latest content drop is marked when it is a distinct set, not the whole catalog.",
      browse: "Browse all templates",
      latest: "Latest update",
      staff: "Staff pick",
    },
    packs: {
      kicker: "Packs",
      title: "Starter teams",
      intro: "Eight packs from the pinned library. In the desktop app, a pack can become a team of bots in one step. Nothing is connected until you ask.",
      open: "Open pack",
      team: "Templates in this pack",
      back: "All packs",
      items: packsEn,
    },
    why: {
      kicker: "Why KonniBot",
      title: "What is different, without invented scores.",
      intro: "A qualitative look at generic chat assistants, including custom GPTs, and at building agents yourself with a framework such as LangChain or CrewAI. No competitor statistics.",
      caption: "Comparison of starting points. Cells describe each kind of product. They are not benchmarks.",
      columns: { topic: "Question", konni: "KonniBot", chat: "Generic chat assistants", diy: "DIY agent frameworks" },
      rows: [
        {
          topic: "Where you start",
          konni: "You describe a task. The app returns ranked templates, each with a reason.",
          chat: "You start from a blank prompt, or from a custom GPT or assistant you write yourself.",
          diy: "You start from a framework and assemble the agent in code.",
        },
        {
          topic: "Curated templates",
          konni: "A pinned library of expert templates across 27 domains and 199 categories, the same checkout the app ships.",
          chat: "Assistants are whatever their authors published. The product does not ship this reviewed library.",
          diy: "You bring the prompts, the tools, and the structure.",
        },
        {
          topic: "Tools and permissions",
          konni: "Every template lists its tools, what they can access, and a Connect action you choose.",
          chat: "Tool use depends on the product, and is often decided inside the assistant.",
          diy: "You wire each tool. Permission prompts exist when you build them.",
        },
        {
          topic: "Edit before create",
          konni: "A plain-language preview, an Advanced view, and a diff against the original, before the bot exists.",
          chat: "You usually edit the assistant after it has been created.",
          diy: "The source files are the definition. There is no template diff.",
        },
        {
          topic: "Where ranking runs",
          konni: "Ranking runs locally in the desktop app, on the catalog stored on the machine.",
          chat: "The prompt is handled by that product’s service.",
          diy: "Privacy follows the host and the model you deploy.",
        },
        {
          topic: "Teams of agents",
          konni: "Starter packs turn a small set of templates into a team in one step.",
          chat: "The usual model is one assistant at a time.",
          diy: "Multi-agent setups are possible, and they are yours to design.",
        },
        {
          topic: "Desktop",
          konni: "A desktop app for macOS and Windows, local-first, with the library on disk. Not released yet.",
          chat: "Typically a website or the vendor’s own app.",
          diy: "A library or a service you host.",
        },
        {
          topic: "Only the template library",
          konni: "A mode being built keeps you in the gallery and exports templates and packs into Claude Code, OpenAI Codex CLI, Cursor, OpenCode, Hermes Agent, or generic Markdown and JSON: konnibot templates export --target ...",
          chat: "A custom assistant stays inside that chat product.",
          diy: "You copy the prompt into the framework yourself.",
        },
      ],
    },
    faq: {
      kicker: "FAQ",
      title: "Questions worth answering plainly",
      items: [
        {
          q: "Is this a template app for Grok Bot?",
          a: "No. KonniBot is its own desktop AI agent app for macOS and Windows. It does not depend on Grok Bot or any other bot service. The template library is KonniBot’s main feature, not an add-on for someone else’s bot.",
        },
        {
          q: "Can I use only the templates in another app?",
          a: "A mode for that is being built. It uses the gallery and exports or installs templates and packs into Claude Code, OpenAI Codex CLI, Cursor, OpenCode, Hermes Agent, or generic Markdown and JSON. The command is konnibot templates export --target ...",
        },
        {
          q: "Can I download KonniBot?",
          a: "Not yet. Builds for macOS and Windows are coming. This site has no installer.",
        },
        {
          q: "Does the sample task on this page leave my browser?",
          a: "No. The sample ranks in your browser from the static catalog. The desktop app ranks on the machine. A conversation with a model still uses the AI you connect.",
        },
        {
          q: "What is a template?",
          a: "A reviewed starting point: purpose, when to use it, tools, a workflow, a system prompt, and examples. The pinned library has 366 templates, 27 domains, and 199 categories.",
        },
        {
          q: "Will it connect my accounts for me?",
          a: "No. Recommended tools show what they can access and whether a connection already exists. You press Connect. Nothing connects on its own.",
        },
        {
          q: "Can I change a template before creating a bot?",
          a: "Yes. The app shows a plain-language preview, an Advanced view, and a diff against the original. You can keep a copy in My templates and export an openmaus.package file.",
        },
        {
          q: "Where does the library come from?",
          a: "The public template library in buberlo/agent-templates, pinned to the same commit KonniBot ships. This site checks those counts at build time and does not call GitHub when you browse.",
        },
        {
          q: "What is the app built on?",
          a: "KonniBot is the product. The desktop app is built on the open-source OpenMausBot (Apache-2.0). The template library is public too.",
        },
        {
          q: "Which languages does the finder understand?",
          a: "English and German. A bot’s language can follow the person, or stay in English or German. This page has the same two languages for the chrome.",
        },
      ],
    },
    footer: {
      credit: "Based on the open-source OpenMausBot (Apache-2.0).",
      source: "KonniBot source",
      templates: "Template library",
      catalog: "Catalog website this adapts",
      license: "Apache-2.0 license",
      pin: "Catalog pin",
    },
    gallery: {
      kicker: "Gallery",
      title: "All 366 templates",
      intro: "{templates} templates across {domains} domains and {categories} categories. Search and filters run in your browser.",
      search: "Search titles, tags, tools, and descriptions",
      searchLabel: "Search templates",
      domain: "All domains",
      category: "All categories",
      risk: "Risk",
      allRisks: "Any risk",
      goals: "Kind of help",
      goal: "Any kind of help",
      noAccount: "Needs no account",
      offline: "Works offline",
      free: "Free tools only",
      staff: "Staff picks",
      latest: "Latest update",
      noSetup: "No setup needed",
      mcpServer: "MCP server",
      anyMcp: "Any MCP server",
      pack: "Pack",
      anyPack: "Any pack",
      reset: "Clear filters",
      count: "{count} templates",
      empty: "Nothing in the library matches those filters.",
      riskLow: "Low risk",
      riskMedium: "Medium risk",
      riskHigh: "High risk",
      filters: "Filters",
    },
    detail: {
      back: "All templates",
      purpose: "What it is for",
      when: "When to use it",
      examples: "Example prompts",
      prompt: "You could ask",
      output: "Example answer",
      tools: "Tools",
      access: "What it can access",
      mcp: "MCP servers named for this category",
      mcpNote: "KonniBot lists these. It does not connect them for you.",
      workflow: "Workflow",
      done: "Definition of done",
      security: "Security",
      pitfalls: "Pitfalls",
      promptTitle: "System prompt",
      quality: "Library quality checks",
      qualityPass: "Passes the library quality checks ({passed}/{total}).",
      qualityPartial: "Passes {passed} of {total} library quality checks.",
      failed: "Not passing",
      related: "More in this category",
      source: "Template source",
      create: "Create this bot in the KonniBot desktop app. The app is not released yet.",
      high: "This template is marked high risk. The app keeps a person in the loop for the security steps.",
      version: "Version {version}, updated {date}",
      packs: "In these packs",
      kindSynthetic: "Example data",
      kindReal: "Real-world example",
      runs: "How it runs",
      stepPlan: "Step plan",
      setup: "Setup needed",
      setupYes: "Yes",
      setupNo: "No",
      setupYesNote: "A tool here needs an account. You press Connect. Nothing connects on its own.",
      setupNoNote: "None of the required tools ask for an account.",
      preview: "Preview",
    },
    mcp: {
      kicker: "MCP",
      title: "MCP server directory",
      intro: "The {count} servers in the pinned catalog. Each card says what it is for. KonniBot does not connect it for you.",
      search: "Search servers",
      searchLabel: "Search MCP servers",
      type: "Type",
      allTypes: "All types",
      stars: "Stars recorded in the catalog",
      auth: "Auth",
      count: "{count} servers",
      empty: "No server matches.",
      adapters: "How a template maps onto an agent app",
      adaptersIntro: "Seven adapter notes from the pinned library. A guide is included only when you ask for it on a template.",
      open: "Open",
    },
    domainPage: { back: "All domains", templates: "{count} templates", overview: "Overview" },
    notFound: {
      title: "That page is not in the catalog.",
      body: "The template, pack, or domain may have a different name in this pin.",
      home: "Back to KonniBot",
    },
  },
  de: {
    skip: "Zum Inhalt",
    language: { label: "Sprache" },
    theme: { toLight: "Helle Farben", toDark: "Dunkle Farben" },
    nav: {
      how: "So funktioniert’s", features: "Funktionen", gallery: "Galerie", packs: "Pakete", mcp: "MCP", why: "Warum KonniBot", faq: "FAQ",
      menu: "Menü", primary: "Hauptnavigation",
    },
    notify: {
      button: "Benachrichtigen",
      title: "Benachrichtigung",
      body: "KonniBot ist noch nicht veröffentlicht. Es gibt keinen Installer für macOS oder Windows, und diese Seite tut nicht so, als gäbe es einen.",
      watch: "GitHub-Repository beobachten",
      close: "Schließen",
    },
    hero: {
      kicker: "Demnächst für macOS und Windows",
      title: "Sag, was erledigt werden soll.",
      accent: "Es baut den passenden Agenten.",
      sub: "KonniBot ist eine eigene Desktop-App für KI-Agenten, für macOS und Windows. Sie hängt nicht an Grok Bot oder einem anderen Bot-Dienst. Vorlagen sind die Funktion: Beschreibe eine Aufgabe, und sie reiht die passenden auf deinem Rechner und lässt dich Werkzeuge und Prompt prüfen, bevor ein Bot existiert.",
      trailer: "Trailer ansehen",
      templates: "Vorlagen",
      domains: "Domänen",
      categories: "Kategorien",
      mcp: "MCP-Server",
      ask: "Was soll erledigt werden?",
      askPlaceholder: "Pull Request prüfen, Newsletter entwerfen…",
      chips: ["Prüfe diesen Pull Request", "Schreib einen Newsletter", "Erkläre eine langsame SQL-Abfrage", "Sortiere ein Support-Ticket"],
      match: "Passende Vorlagen",
      empty: "Nichts in der Bibliothek lag für diese Formulierung über der Basis.",
      loading: "Vorlagen werden gereiht…",
      error: "Der Katalog konnte im Browser nicht geladen werden.",
    },
    whyTemplates: {
      kicker: "Vorlagen",
      title: "Eine Vorlage schlägt ein leeres Chatfenster.",
      intro: "Ein leerer Prompt verlangt, dass du den Agenten erfindest. Eine Vorlage hat die Aufgabe, die Werkzeuge und die Grenzen schon aufgeschrieben.",
      items: [
        { title: "Zuerst die Aufgabe", body: "Du beschreibst die Arbeit. Die Bibliothek antwortet mit einer Vorlage und einer Begründung, nicht mit einem leeren Feld." },
        { title: "Offene Werkzeuge", body: "Werkzeuge und MCP-Server stehen da, inklusive Zugriff, bevor ein Bot existiert." },
        { title: "Bearbeitbar", body: "Du liest eine Vorschau in einfacher Sprache, öffnest die erweiterte Ansicht und siehst den Diff gegen das Original." },
        { title: "Teilbar", body: "Exportiere ein openmaus.package und importiere es auf einem anderen Rechner. Gespeicherte Vorlagen bleiben auf dem Gerät." },
      ],
    },
    provider: {
      kicker: "Vorlagenanbieter",
      title: "KonniBot als Vorlagenanbieter nutzen",
      intro: "Eine zweite Art, die App zu nutzen, ist im Bau. Du bleibst in der Vorlagengalerie und exportierst oder installierst Vorlagen und Pakete in ein anderes System. Den Agenten musst du dafür nicht in KonniBot laufen lassen.",
      harnessLabel: "Systeme",
      harnesses: ["Claude Code", "OpenAI Codex CLI", "Cursor", "OpenCode", "Hermes Agent", "Allgemeines Markdown", "Allgemeines JSON"],
      cliLead: "Export auf der Kommandozeile:",
      cli: "konnibot templates export --target ...",
      note: "Dieser Modus ist im Bau. Die Zeile oben ist der Befehl. Diese Seite sagt nicht, dass ein Release ihn schon enthält.",
    },
    trailer: {
      title: "Trailer",
      body: "Ein kurzer Blick auf KonniBot. Die Desktop-Apps kann man noch nicht herunterladen.",
      label: "KonniBot-Trailer",
    },
    how: {
      kicker: "So funktioniert’s",
      title: "Vom Satz zum Bot, mit offenen Werkzeugen.",
      intro: "Immer derselbe Weg: eine Aufgabe, drei Vorlagen mit Begründung, ein Blick auf die Rechte, die Chance zum Ändern, dann Ausprobieren, Anlegen oder ein Team.",
      steps: [
        { title: "Aufgabe beschreiben", body: "Sag, was erledigt werden soll, auf Englisch oder Deutsch. Eine Begrüßung ist keine Aufgabe." },
        { title: "Drei Vorlagen, mit Begründung", body: "Die Suche liefert die besten Treffer und eine kurze Begründung aus der Vorlage selbst." },
        { title: "Werkzeuge und Rechte prüfen", body: "Sieh, worauf jedes Werkzeug zugreifen kann und ob es schon verbunden ist. Nichts verbindet sich, bis du Verbinden drückst." },
        { title: "Anpassen", body: "Lies die Vorschau in einfacher Sprache, öffne die erweiterte Ansicht und prüfe den Diff gegen das Original." },
        { title: "Ausprobieren, anlegen oder ein Team starten", body: "Ausprobieren legt ein Beispiel in den Entwurf. Anlegen erzeugt den Bot. Ein Paket startet das Team. Weiterhin ohne Verbindung." },
      ],
      demoLabel: "Aufgabe beschreiben",
      demoButton: "Top 3 zeigen",
      demoNote: "Diese Vorschau nutzt dieselben Rangregeln wie die Desktop-App. Sie läuft im Browser auf dem veröffentlichten Katalog. Eine Änderung lädt den Katalog einmal. Die Aufgabe wird zum Ranken nicht an einen Server geschickt.",
      chip: "Dafür gibt es eine Vorlage",
      why: "Warum das passt",
      empty: "Nichts lag für diese Formulierung über der Basis. Formuliere die Aufgabe genauer oder stöbere in der Galerie.",
      loading: "Katalog wird geladen…",
      error: "Der Katalog konnte nicht geladen werden. Die Beispiele oben stammen weiter aus dem Build.",
    },
    features: {
      kicker: "Funktionen",
      title: "Eine Desktop-App, die bei der Aufgabe anfängt, nicht bei einem leeren Prompt.",
      intro: "Alles hierunter ist in der App. Diese Website ist der öffentliche Katalog und die Erklärung. Sie legt keine Bots an.",
      items: featuresDe,
    },
    picks: {
      kicker: "Empfehlungen",
      title: "Gute Startpunkte",
      body: "Empfehlungen sind die höchstbewerteten Vorlagen der gepinnten Bibliothek. Der letzte Inhaltsschub ist markiert, wenn er eine eigene Menge ist und nicht der ganze Katalog.",
      browse: "Alle Vorlagen",
      latest: "Letztes Update",
      staff: "Empfehlung",
    },
    packs: {
      kicker: "Pakete",
      title: "Starter-Teams",
      intro: "Acht Pakete aus der gepinnten Bibliothek. In der Desktop-App kann ein Paket in einem Schritt ein Team werden. Nichts ist verbunden, bis du es verlangst.",
      open: "Paket öffnen",
      team: "Vorlagen in diesem Paket",
      back: "Alle Pakete",
      items: packsDe,
    },
    why: {
      kicker: "Warum KonniBot",
      title: "Was anders ist, ohne erfundene Zahlen.",
      intro: "Ein qualitativer Blick auf allgemeine Chat-Assistenten, einschließlich Custom GPTs, und auf das eigene Bauen mit einem Framework wie LangChain oder CrewAI. Keine Wettbewerbsstatistiken.",
      caption: "Vergleich der Startpunkte. Die Zellen beschreiben jede Art von Produkt. Es sind keine Benchmarks.",
      columns: { topic: "Frage", konni: "KonniBot", chat: "Allgemeine Chat-Assistenten", diy: "DIY-Agenten-Frameworks" },
      rows: [
        {
          topic: "Wo du anfängst",
          konni: "Du beschreibst eine Aufgabe. Die App liefert gereihte Vorlagen, jede mit einer Begründung.",
          chat: "Du startest bei einem leeren Prompt oder bei einem Custom GPT, den du selbst schreibst.",
          diy: "Du startest bei einem Framework und baust den Agenten im Code.",
        },
        {
          topic: "Kuratierte Vorlagen",
          konni: "Eine gepinnte Bibliothek von Expertenvorlagen über 27 Domänen und 199 Kategorien, derselbe Stand wie in der App.",
          chat: "Assistenten sind das, was ihre Autorinnen veröffentlicht haben. Dieses geprüfte Set liefert das Produkt nicht mit.",
          diy: "Prompts, Werkzeuge und Struktur bringst du mit.",
        },
        {
          topic: "Werkzeuge und Rechte",
          konni: "Jede Vorlage listet ihre Werkzeuge, den Zugriff und eine Verbinden-Aktion, die du wählst.",
          chat: "Werkzeugnutzung hängt vom Produkt ab und wird oft im Assistenten entschieden.",
          diy: "Du verdrahtest jedes Werkzeug. Nachfragen gibt es, wenn du sie baust.",
        },
        {
          topic: "Bearbeiten vor dem Anlegen",
          konni: "Eine Vorschau in einfacher Sprache, eine erweiterte Ansicht und ein Diff gegen das Original, bevor der Bot existiert.",
          chat: "Den Assistenten bearbeitest du meist, nachdem er angelegt wurde.",
          diy: "Die Quelldateien sind die Definition. Einen Vorlagen-Diff gibt es nicht.",
        },
        {
          topic: "Wo die Rangfolge entsteht",
          konni: "Die Rangfolge entsteht lokal in der Desktop-App, am Katalog auf dem Rechner.",
          chat: "Der Prompt läuft über den Dienst dieses Produkts.",
          diy: "Der Datenschutz folgt dem Host und dem Modell, das du betreibst.",
        },
        {
          topic: "Teams von Agenten",
          konni: "Starter-Pakete machen aus einem kleinen Vorlagensatz in einem Schritt ein Team.",
          chat: "Üblich ist ein Assistent zur Zeit.",
          diy: "Mehrere Agenten sind möglich, und du entwirfst sie.",
        },
        {
          topic: "Desktop",
          konni: "Eine Desktop-App für macOS und Windows, lokal zuerst, mit der Bibliothek auf der Festplatte. Noch nicht veröffentlicht.",
          chat: "Meist eine Website oder die App des Anbieters.",
          diy: "Eine Bibliothek oder ein Dienst, den du hostest.",
        },
        {
          topic: "Nur die Vorlagenbibliothek",
          konni: "Ein Modus im Bau lässt dich in der Galerie und exportiert Vorlagen und Pakete nach Claude Code, OpenAI Codex CLI, Cursor, OpenCode, Hermes Agent oder allgemeines Markdown und JSON: konnibot templates export --target ...",
          chat: "Ein eigener Assistent bleibt in diesem Chat-Produkt.",
          diy: "Den Prompt kopierst du selbst ins Framework.",
        },
      ],
    },
    faq: {
      kicker: "FAQ",
      title: "Fragen, klar beantwortet",
      items: [
        { q: "Ist das eine Vorlagen-App für Grok Bot?", a: "Nein. KonniBot ist eine eigene Desktop-App für KI-Agenten, für macOS und Windows. Sie hängt nicht an Grok Bot oder einem anderen Bot-Dienst. Die Vorlagenbibliothek ist KonniBots Hauptfunktion, kein Zusatz für den Bot von jemand anderem." },
        { q: "Kann ich nur die Vorlagen in einer anderen App nutzen?", a: "Ein Modus dafür ist im Bau. Er nutzt die Galerie und exportiert oder installiert Vorlagen und Pakete nach Claude Code, OpenAI Codex CLI, Cursor, OpenCode, Hermes Agent oder allgemeines Markdown und JSON. Der Befehl ist konnibot templates export --target ..." },
        { q: "Kann ich KonniBot herunterladen?", a: "Noch nicht. Builds für macOS und Windows kommen. Diese Seite hat keinen Installer." },
        { q: "Verlässt die Beispielaufgabe auf dieser Seite den Browser?", a: "Nein. Das Beispiel reiht im Browser am statischen Katalog. Die Desktop-App reiht auf dem Rechner. Ein Gespräch mit einem Modell nutzt weiter die KI, die du verbindest." },
        { q: "Was ist eine Vorlage?", a: "Ein geprüfter Startpunkt: Zweck, wann sie passt, Werkzeuge, Ablauf, System-Prompt und Beispiele. Die gepinnte Bibliothek hat 366 Vorlagen, 27 Domänen und 199 Kategorien." },
        { q: "Verbindet es meine Konten von selbst?", a: "Nein. Empfohlene Werkzeuge zeigen den Zugriff und ob eine Verbindung schon da ist. Du drückst Verbinden. Nichts verbindet sich von allein." },
        { q: "Kann ich eine Vorlage ändern, bevor ein Bot entsteht?", a: "Ja. Die App zeigt eine Vorschau in einfacher Sprache, eine erweiterte Ansicht und einen Diff gegen das Original. Eine Kopie liegt unter Meine Vorlagen und lässt sich als openmaus.package exportieren." },
        { q: "Woher kommt die Bibliothek?", a: "Aus der öffentlichen Vorlagenbibliothek buberlo/agent-templates, gepinnt auf denselben Commit, den KonniBot ausliefert. Diese Seite prüft die Zahlen beim Build und ruft GitHub beim Stöbern nicht auf." },
        { q: "Worauf baut die App?", a: "KonniBot ist das Produkt. Die Desktop-App baut auf dem quelloffenen OpenMausBot (Apache-2.0). Die Vorlagenbibliothek ist ebenfalls öffentlich." },
        { q: "Welche Sprachen versteht die Suche?", a: "Englisch und Deutsch. Die Sprache eines Bots kann der Person folgen oder bei Englisch oder Deutsch bleiben. Diese Seite hat dieselben zwei Sprachen für die Oberfläche." },
      ],
    },
    footer: {
      credit: "Basiert auf dem quelloffenen OpenMausBot (Apache-2.0).",
      source: "KonniBot-Quelltext",
      templates: "Vorlagenbibliothek",
      catalog: "Katalog-Website, die hier angepasst wurde",
      license: "Lizenz Apache-2.0",
      pin: "Katalog-Pin",
    },
    gallery: {
      kicker: "Galerie",
      title: "Alle 366 Vorlagen",
      intro: "{templates} Vorlagen in {domains} Domänen und {categories} Kategorien. Suche und Filter laufen im Browser.",
      search: "Titel, Tags, Werkzeuge und Beschreibungen",
      searchLabel: "Vorlagen suchen",
      domain: "Alle Domänen",
      category: "Alle Kategorien",
      risk: "Risiko",
      allRisks: "Jedes Risiko",
      goals: "Art der Hilfe",
      goal: "Jede Art von Hilfe",
      noAccount: "Ohne Konto",
      offline: "Offline",
      free: "Nur kostenlose Werkzeuge",
      staff: "Empfehlungen",
      latest: "Letztes Update",
      noSetup: "Kein Setup nötig",
      mcpServer: "MCP-Server",
      anyMcp: "Jeder MCP-Server",
      pack: "Paket",
      anyPack: "Jedes Paket",
      reset: "Filter löschen",
      count: "{count} Vorlagen",
      empty: "Nichts in der Bibliothek passt zu diesen Filtern.",
      riskLow: "Geringes Risiko",
      riskMedium: "Mittleres Risiko",
      riskHigh: "Hohes Risiko",
      filters: "Filter",
    },
    detail: {
      back: "Alle Vorlagen",
      purpose: "Wofür sie da ist",
      when: "Wann sie passt",
      examples: "Beispiel-Prompts",
      prompt: "Das könntest du fragen",
      output: "Beispielantwort",
      tools: "Werkzeuge",
      access: "Worauf es zugreifen kann",
      mcp: "MCP-Server für diese Kategorie",
      mcpNote: "KonniBot listet sie. Es verbindet sie nicht für dich.",
      workflow: "Ablauf",
      done: "Fertig, wenn",
      security: "Sicherheit",
      pitfalls: "Stolpersteine",
      promptTitle: "System-Prompt",
      quality: "Qualitätsprüfungen der Bibliothek",
      qualityPass: "Besteht die Qualitätsprüfungen der Bibliothek ({passed}/{total}).",
      qualityPartial: "Besteht {passed} von {total} Qualitätsprüfungen der Bibliothek.",
      failed: "Nicht bestanden",
      related: "Mehr in dieser Kategorie",
      source: "Quelltext der Vorlage",
      create: "Diesen Bot legst du in der KonniBot-Desktop-App an. Die App ist noch nicht veröffentlicht.",
      high: "Diese Vorlage ist als hohes Risiko markiert. Die App lässt einen Menschen bei den Sicherheitsschritten im Ablauf.",
      version: "Version {version}, aktualisiert {date}",
      packs: "In diesen Paketen",
      kindSynthetic: "Beispieldaten",
      kindReal: "Beispiel aus der Praxis",
      runs: "So läuft es",
      stepPlan: "Schritte",
      setup: "Setup nötig",
      setupYes: "Ja",
      setupNo: "Nein",
      setupYesNote: "Ein Werkzeug braucht ein Konto. Du drückst Verbinden. Nichts verbindet sich von allein.",
      setupNoNote: "Keines der nötigen Werkzeuge verlangt ein Konto.",
      preview: "Vorschau",
    },
    mcp: {
      kicker: "MCP",
      title: "MCP-Serververzeichnis",
      intro: "Die {count} Server im gepinnten Katalog. Jede Karte sagt, wofür der Server da ist. KonniBot verbindet ihn nicht für dich.",
      search: "Server suchen",
      searchLabel: "MCP-Server suchen",
      type: "Typ",
      allTypes: "Alle Typen",
      stars: "Sterne, wie im Katalog vermerkt",
      auth: "Anmeldung",
      count: "{count} Server",
      empty: "Kein Server passt.",
      adapters: "Wie eine Vorlage auf eine Agenten-App abgebildet wird",
      adaptersIntro: "Sieben Adapter-Notizen aus der gepinnten Bibliothek. Ein Leitfaden kommt nur dazu, wenn du ihn an einer Vorlage einschließt.",
      open: "Öffnen",
    },
    domainPage: { back: "Alle Domänen", templates: "{count} Vorlagen", overview: "Überblick" },
    notFound: {
      title: "Diese Seite ist nicht im Katalog.",
      body: "Vorlage, Paket oder Domäne kann in diesem Pin anders heißen.",
      home: "Zurück zu KonniBot",
    },
  },
} as const satisfies Record<"en" | "de", Copy>;

export type Locale = keyof typeof copy;

export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ""));
}
