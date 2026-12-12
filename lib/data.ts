export type Chapter = { id: string; num: string; title: string; sub: string };

export const chapters: Chapter[] = [
  {
    id: "man",
    num: "I",
    title: "The Man",
    sub: "Who he is, what he builds, and the rules he works by.",
  },
  {
    id: "job",
    num: "II",
    title: "The Big Job",
    sub: "Neonatal lung ultrasound. The main case, with the numbers on file.",
  },
  {
    id: "operations",
    num: "III",
    title: "The Operations",
    sub: "Five more cases, from Ladakh shelters to dirty money. Every file opens.",
  },
  {
    id: "headlines",
    num: "IV",
    title: "The Headlines",
    sub: "Seven honours across 2025 and 2026. Three of them first place.",
  },
  {
    id: "arsenal",
    num: "V",
    title: "The Arsenal",
    sub: "Languages, models and tooling, sorted by use.",
  },
  {
    id: "fronts",
    num: "VI",
    title: "The Fronts",
    sub: "Smaller builds that run alongside the main work.",
  },
  {
    id: "record",
    num: "VII",
    title: "The Record",
    sub: "Education, leadership and certifications. Newest first.",
  },
  {
    id: "contact",
    num: "VIII",
    title: "The Offer",
    sub: "Open to ML engineering roles. Make him an offer.",
  },
];

export const profile = {
  name: "Abhay Sachan",
  tag: "ERUDITE//3010",
  role: "AI / ML Engineer",
  location: "Dehradun, India",
  email: "abhay32sachan@gmail.com",
  headline:
    "Final-year B.Tech CSE (AI/ML) student building medical computer vision models. My neonatal lung ultrasound classifier reaches 98.46% test accuracy with 100% recall on the critical class.",
  knownFor: "Medical computer vision",
  summary:
    "Final-year B.Tech CSE (AI/ML) student at Swami Rama Himalayan University, specialising in medical computer vision and applied deep learning. I build classification and multimodal models end to end in PyTorch and TensorFlow, from dataset curation and training to deployment behind FastAPI. I add Grad-CAM and SHAP so clinicians can check the model.",
  goal: "Seeking an ML engineering role where model quality carries real consequences.",
  links: [
    {
      label: "GitHub",
      href: "https://github.com/abhaysachan007",
      handle: "abhaysachan007",
    },
    {
      label: "LinkedIn",
      href: "https://linkedin.com/in/abhay-sachan-abhaysachan9001",
      handle: "abhay-sachan",
    },
    {
      label: "Hugging Face",
      href: "https://huggingface.co/Erudite3010",
      handle: "Erudite3010",
    },
    {
      label: "Kaggle",
      href: "https://kaggle.com/abhaysachan007",
      handle: "abhaysachan007",
    },
  ],
};

export const recordStrip = [
  {
    value: 98.46,
    decimals: 2,
    suffix: "%",
    label: "test accuracy, LUS classifier",
  },
  { value: 100, decimals: 0, suffix: "%", label: "recall, critical class" },
  {
    value: 303977,
    decimals: 0,
    suffix: "+",
    label: "frames for SSL pretraining",
  },
  { value: 106, decimals: 0, suffix: "/106", label: "valiron tests passing" },
];

export const figures = [
  { value: "6,910", label: "lung ultrasound frames in the NICU dataset" },
  { value: "303,977+", label: "adult frames for self-supervised pretraining" },
  { value: "106/106", label: "valiron tests passing" },
  { value: "1st", label: "prize at TechForge 3.0" },
  { value: "Top 15", label: "of 150+ teams, Devbhoomi Cyber Hackathon 3.0" },
  { value: "157", label: "of 1,301 nationally, ACM Winter Coding Contest" },
  { value: "Next?", label: "your number goes here" },
];

export const mainArc = {
  stats: [
    { value: 98.46, decimals: 2, suffix: "%", label: "test accuracy" },
    { value: 97.22, decimals: 2, suffix: "%", label: "F1 score" },
    { value: 100, decimals: 0, suffix: "%", label: "recall on LUS_3" },
    {
      value: 47,
      decimals: 0,
      suffix: "%",
      label: "of 894 SNCUs lack a neonatologist",
    },
  ],
};

export type Project = {
  id: string;
  title: string;
  kicker: string;
  status: string;
  summary: string;
  points: string[];
  role: string;
  problem: string;
  approach: string[];
  result: string[];
  stack: string[];
  link?: { label: string; href: string };
};

export const projects: Project[] = [
  {
    id: "lus",
    title: "Neonatal Lung Ultrasound CNN Classifier",
    kicker: "Research · Prof. Dr. Gaurav Sharma",
    status: "Ongoing",
    summary:
      "Grades lung ultrasound in preterm infants into four surfactant classes (LUS_0–LUS_3) at 98.46% test accuracy.",
    points: [
      "98.46% test accuracy · 97.22% F1",
      "100% recall on the critical minority class (LUS_3)",
    ],
    role: "Research, supervised by Prof. Dr. Gaurav Sharma",
    problem:
      "Predicting surfactant need in preterm infants from lung ultrasound is a 4-class problem (LUS_0–LUS_3). The critical class, LUS_3, is also the minority class.",
    approach: [
      "Ensemble of DenseNet121 and EfficientNet-B3.",
      "6,910 frames from a tertiary NICU, with a video-level train/test split.",
      "Trained with Focal Loss, RandAugment and MixUp / CutMix.",
    ],
    result: [
      "98.46% test accuracy",
      "97.22% F1",
      "100% recall on LUS_3, the critical minority class",
    ],
    stack: ["PyTorch", "Focal Loss", "RandAugment", "MixUp / CutMix"],
  },
  {
    id: "neoscan",
    title: "NeoScan AI — Multimodal LUS Triage",
    kicker: "B.Tech Final Year Project · Prof. Dr. Gaurav Sharma",
    status: "Ongoing",
    summary:
      "Triages neonatal lung ultrasound at the bedside, for newborn care units without a trained neonatologist.",
    points: [
      "Pretrained on 303,977+ adult COVID-19 LUS frames (SimCLR/BYOL)",
      "Image features fused with five clinical variables",
    ],
    role: "B.Tech final year project, supervised by Prof. Dr. Gaurav Sharma",
    problem:
      "47% of India's 894 Special Newborn Care Units have no trained neonatologist. Staff there need a lung ultrasound read they can verify.",
    approach: [
      "Pretrained EfficientNet-B3 on 303,977+ adult COVID-19 LUS frames with SimCLR/BYOL.",
      "Fine-tuned on neonatal video, aggregating 16 frames with VLAD.",
      "Fused image features with five clinical variables.",
      "Grad-CAM and SHAP let SNCU staff verify the output rather than trust it blindly.",
    ],
    result: [
      "Runs offline, in English and Hindi",
      "Grad-CAM and SHAP explanations for SNCU staff",
    ],
    stack: ["SimCLR / BYOL", "EfficientNet-B3", "VLAD", "Grad-CAM", "SHAP"],
  },
  {
    id: "therma",
    title: "THERMA·LADAKH — Thermal Simulation Platform",
    kicker: "Smart India Hackathon 2026 · 1st Prize TechForge 3.0",
    status: "SIH 2026",
    summary:
      "A browser digital twin for thermal modelling of Ladakh shelters, without an 80 GB install or a paid licence.",
    points: [
      "Within ~2°C of ANSYS MAPDL 3D FEA over 24 hours",
      "1st Prize, TechForge 3.0; advancing to SIH 2026",
    ],
    role: "Hackathon build, TechForge 3.0 SIH Internal Hackathon, SRHU",
    problem:
      "Ladakh shelters at −25°C depend on airlifted fuel. ANSYS-grade modelling needs an 80 GB install behind a paid licence.",
    approach: [
      "ISO 13790 FDM solver that returns results in ~1s.",
      "Cross-validated against ANSYS MAPDL 3D FEA.",
      "36-design parametric optimizer and a Three.js thermographic viewer.",
      "Outputs an INR bill of materials and a fuel-savings estimate.",
    ],
    result: [
      "~2°C agreement with ANSYS over 24 hours",
      "1st Prize, TechForge 3.0 SIH Internal Hackathon, SRHU",
      "Advancing to Smart India Hackathon 2026",
    ],
    stack: ["FastAPI", "PyMAPDL", "NumPy", "React 19", "Three.js"],
  },
  {
    id: "crypto",
    title: "CryptoSleuth 2.0 — Blockchain Forensics & AML",
    kicker: "Full-Stack ML · Top 15 of 150+ teams",
    status: "Completed",
    summary:
      "Detects Hawala patterns in blockchain transactions, maps wallet fund flows and generates FIR, STR and ED reports.",
    points: [
      "Top 15 of 150+ teams, Devbhoomi Cyber Hackathon 3.0",
      "Internship offer received",
    ],
    role: "Full-stack ML build, Devbhoomi Cyber Hackathon 3.0",
    problem:
      "Devbhoomi Cyber Hackathon 3.0, run with Uttarakhand Police & STF, asked for blockchain forensics and AML tooling. Findings had to end in reports with PMLA, FEMA and IT Act citations.",
    approach: [
      "XGBoost on the Elliptic dataset, alongside Random Forest.",
      "Isolation Forest for Hawala pattern detection, with a SHAP layer.",
      "Cytoscape.js graph of wallet fund flows.",
      "FIR, STR and ED report generation with PMLA, FEMA and IT Act citations.",
    ],
    result: ["Top 15 of 150+ teams", "Internship offer received"],
    stack: ["React 18", "Spring Boot", "FastAPI", "XGBoost", "Cytoscape.js"],
  },
  {
    id: "valiron",
    title: "Valiron — AI Compliance Validation Library",
    kicker: "Open Source · Live on PyPI",
    status: "Live",
    summary:
      "A Python library that generates regulatory validation evidence for high-stakes AI systems.",
    points: [
      "106/106 tests passing at 94% coverage",
      "Published on PyPI as valiron 0.1.0",
    ],
    role: "Built and published as open source",
    problem:
      "High-stakes AI systems need validation evidence for regulators. Valiron automates it, starting with CDSCO and extending to EU MDR and FDA.",
    approach: [
      "Metrics with bootstrap confidence intervals.",
      "Subgroup disparity analysis and calibration checks.",
      "HTML compliance reports.",
    ],
    result: [
      "106/106 tests passing at 94% coverage, behind a CI gate",
      "Live on PyPI as valiron 0.1.0",
    ],
    stack: ["Python", "pytest", "CI", "PyPI"],
    link: {
      label: "valiron on GitHub",
      href: "https://github.com/abhaysachan007/valiron",
    },
  },
  {
    id: "adaptiq",
    title: "AdaptIQ — Cognitive Accessibility Proxy",
    kicker: "Chrome Extension + Web Platform · Dr. Vibhor Sharma",
    status: "2025 – 2026",
    summary:
      "Rewrites web content in real time for neurodivergent, low-vision and deaf/hard-of-hearing learners.",
    points: [
      "DOM transformations on YouTube in under 50ms",
      "Sub-300ms streaming transcript relevelling",
    ],
    role: "Supervised by Dr. Vibhor Sharma",
    problem:
      "Neurodivergent, low-vision and deaf/hard-of-hearing learners need web content, including YouTube, adapted as they read and watch.",
    approach: [
      "Chrome extension applies DOM transformations to YouTube.",
      "Transcripts relevelled with streaming.",
      "Celery + Redis pre-simplify trending videos before the click.",
      "Supabase with Row Level Security.",
    ],
    result: [
      "DOM transformations in under 50ms",
      "Sub-300ms streaming transcripts",
    ],
    stack: ["React 18", "Next.js 14", "FastAPI", "Celery + Redis", "Supabase"],
  },
  {
    id: "myvrxx",
    title: "Myvrxx — Wearable Pressure-Regulated Breast Pump",
    kicker: "Inventor & Team Lead · Patent filing in progress",
    status: "1st Position",
    summary:
      "A wearable breast pump with electronic pressure regulation and a mechanical safety fail-safe.",
    points: [
      "1st Position, HIMS-SRHU Breastfeeding Innovation Competition",
      "Patent filing in progress",
    ],
    role: "Inventor and team lead",
    problem:
      "Working mothers had to choose between a ₹300–800 bulb pump with no suction limit and a ₹6,000+ electric pump. Neither was both safe and affordable.",
    approach: [
      "Electronic pressure regulation.",
      "Mechanical safety fail-safe.",
      "Wearable form factor.",
    ],
    result: [
      "1st Position, HIMS-SRHU Breastfeeding Innovation Competition, World Breastfeeding Week",
      "Patent filing in progress",
    ],
    stack: ["Medical devices", "Embedded control", "Biomedical engineering"],
  },
];

export const sideQuests: { title: string; kicker: string; text: string }[] = [
  {
    title: "NEXUS",
    kicker: "Design Thinking · Winner (solo)",
    text: "A rule-based contextual messaging concept, with no AI. Presented as an 11-slide interactive HTML/CSS/JS deck in which every slide is a live demo.",
  },
  {
    title: "Postoperative Delirium Prediction",
    kicker: "Clinical ML · Ongoing",
    text: "Stratifies surgical delirium risk with an ensemble of Keras MLP, XGBoost, LightGBM and Random Forest. Served through a Gradio interface.",
  },
  {
    title: "Valiron Platform",
    kicker: "SaaS · FastAPI + Next.js",
    text: "The web layer for valiron. Upload a model, select a regulation, receive a PDF audit package.",
  },
  {
    title: "AgentGuard",
    kicker: "Python SDK",
    text: "Idempotency for AI agents. Fingerprints intent rather than JSON bytes, so retries and handoffs never run a real-world action twice.",
  },
  {
    title: "DharaSetu",
    kicker: "Legal-tech SaaS",
    text: "Generates statutory legal notices under 9 Indian laws in under 2 seconds. Deterministic template fill, zero LLM calls.",
  },
  {
    title: "MediNavigate 3D",
    kicker: "Three.js wayfinding",
    text: "A first-person Three.js walk through five floors modelled on Himalayan Hospital, Dehradun, with routes to 74 destinations.",
  },
  {
    title: "RS Super Mart",
    kicker: "React Three Fiber + FastAPI",
    text: "A 3D price and stock checker for a local supermarket. No cart, just answers.",
  },
];

export const skills: { key: string; items: string[] }[] = [
  {
    key: "Languages",
    items: [
      "Python (primary)",
      "JavaScript",
      "SQL",
      "Java (working knowledge)",
    ],
  },
  {
    key: "ML / DL",
    items: [
      "PyTorch",
      "TensorFlow",
      "Keras",
      "scikit-learn",
      "XGBoost",
      "LightGBM",
      "SHAP",
      "Grad-CAM",
      "SimCLR / BYOL",
      "Focal Loss",
      "RandAugment",
      "MixUp / CutMix",
    ],
  },
  {
    key: "Architectures",
    items: [
      "CNNs (EfficientNet-B3, DenseNet121)",
      "Ensemble Models",
      "VLAD Aggregation",
      "Multimodal Fusion",
      "Isolation Forest",
      "Self-Supervised Pretraining",
    ],
  },
  {
    key: "Deployment",
    items: [
      "Hugging Face Hub",
      "Gradio",
      "FastAPI model serving",
      "PyPI packaging",
    ],
  },
  {
    key: "Backend",
    items: [
      "FastAPI",
      "Pydantic",
      "Celery + Redis",
      "REST",
      "Supabase / PostgreSQL",
    ],
  },
  {
    key: "Frontend",
    items: [
      "React 18 / 19",
      "Next.js 14",
      "Vite",
      "Three.js",
      "Tailwind",
      "Cytoscape.js",
      "Recharts",
      "Chrome Extension APIs",
    ],
  },
  {
    key: "Tooling",
    items: [
      "Git / GitHub",
      "CI pipelines",
      "pytest",
      "Kaggle",
      "Google Colab",
      "Hugging Face",
    ],
  },
  {
    key: "In training",
    items: [
      "Data Structures & Algorithms",
      "System Design",
      "Transformer architectures",
      "MLOps tooling",
    ],
  },
];

export const honors: { when: string; title: string; note: string }[] = [
  {
    when: "2026",
    title: "THERMA·LADAKH takes 1st Prize at TechForge 3.0",
    note: "SIH Internal Hackathon, SRHU. Advancing to Smart India Hackathon 2026.",
  },
  {
    when: "Aug 2026",
    title: "Myvrxx wins 1st Position at HIMS-SRHU innovation contest",
    note: "Breastfeeding Innovation Competition, World Breastfeeding Week.",
  },
  {
    when: "2026",
    title: "Solo entry wins SRHU Design Thinking Competition",
    note: "NEXUS, a rule-based contextual messaging concept.",
  },
  {
    when: "Feb 2026",
    title: "Qualifies for Round 4/5 at Makeathon 8",
    note: "Thapar Institute × Microsoft Learn Student Chapter. 1,159+ registrations.",
  },
  {
    when: "Nov 2025",
    title: "Top 15 of 150+ teams at Devbhoomi Cyber Hackathon 3.0",
    note: "Uttarakhand Police & STF. Internship offer received.",
  },
  {
    when: "Nov 2025",
    title: "2nd Position at SRHU Internal Hackathon",
    note: "Represented SRHU at Uttarakhand AI Mission 'Udbhav 25', Raj Bhavan.",
  },
  {
    when: "Oct–Nov 2025",
    title: "Ranks 157 of 1,301 nationally",
    note: "ACM VNRVJIET Winter Coding Contest 5.0.",
  },
];

export const timeline: {
  when: string;
  title: string;
  place: string;
  note: string;
  kind: "school" | "lead" | "cert";
}[] = [
  {
    when: "In progress",
    title: "Deep Learning Specialization",
    place: "Stanford / DeepLearning.AI",
    note: "Certification under way.",
    kind: "cert",
  },
  {
    when: "Completed",
    title: "Machine Learning Specialization",
    place: "Stanford / DeepLearning.AI",
    note: "Certification completed.",
    kind: "cert",
  },
  {
    when: "2024 – Present",
    title: "Chairperson, ACM Student Chapter",
    place: "School of Science & Technology, SRHU",
    note: "Organised and led 7+ technical events, including Algorithm Arena, Tech Quest, Industry Insight Challenge, Technova 2025, Styles Wars and Placement Odyssey. Built and managed the chapter's student technical community: speakers, logistics, execution.",
    kind: "lead",
  },
  {
    when: "Aug 2023 – May 2027",
    title: "B.Tech, Computer Science & Engineering (AI/ML)",
    place: "Swami Rama Himalayan University, Dehradun",
    note: "CGPA 7.2 / 10",
    kind: "school",
  },
  {
    when: "May 2023",
    title: "Intermediate, ISC Board",
    place: "New Delhi",
    note: "71.2%",
    kind: "school",
  },
  {
    when: "May 2021",
    title: "High School, ICSE Board",
    place: "New Delhi",
    note: "82%",
    kind: "school",
  },
];

export const manifesto = "I build models where being wrong has consequences.";

export const pillars: { title: string; text: string }[] = [
  {
    title: "Medical computer vision",
    text: "Neonatal lung ultrasound graded LUS_0–LUS_3 at 98.46% test accuracy, with 100% recall on the critical class.",
  },
  {
    title: "Self-supervised + multimodal",
    text: "SimCLR/BYOL pretraining on 303,977+ frames, then image features fused with five clinical variables.",
  },
  {
    title: "Shipped and explained",
    text: "FastAPI serving, a PyPI library at 106/106 tests, and Grad-CAM + SHAP so clinicians can check the model.",
  },
];

export const marquee: string[] = [
  "PyTorch",
  "Medical AI",
  "TensorFlow",
  "Grad-CAM",
  "FastAPI",
  "Self-supervised",
  "SHAP",
  "XGBoost",
  "Three.js",
  "EfficientNet",
  "Next.js",
  "SimCLR",
];

export const credits: [string, string][] = [
  ["Written, trained and deployed by", "Abhay Sachan"],
  ["Models", "PyTorch · TensorFlow · XGBoost"],
  ["Serving", "FastAPI · Hugging Face · PyPI"],
  ["Filmed on location in", "Dehradun, India"],
];

export const pipeline: {
  step: string;
  title: string;
  detail: string;
  split?: string[];
}[] = [
  {
    step: "01",
    title: "6,910 frames",
    detail: "Neonatal lung ultrasound from a tertiary NICU.",
  },
  {
    step: "02",
    title: "Video-level split",
    detail: "Frames from one video never sit in both train and test.",
  },
  {
    step: "03",
    title: "Augmentation",
    detail: "RandAugment, MixUp and CutMix.",
  },
  {
    step: "04",
    title: "Two backbones",
    detail: "Ensembled for the final call.",
    split: ["DenseNet121", "EfficientNet-B3"],
  },
  {
    step: "05",
    title: "Focal Loss",
    detail: "Keeps the rare critical class in focus.",
  },
];

export const lusClasses = ["LUS_0", "LUS_1", "LUS_2", "LUS_3"];
