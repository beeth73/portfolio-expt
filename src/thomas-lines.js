// What Thomas says. Every line should tell the visitor something true about Bhushan or the work on the page.
// RULES: [matched against a topic, lines]. Add or edit freely.
const AWS = [
    "Bhushan is an AWS Academy graduate in Cloud Architecting. Credly verifies it!",
    "This badge covers designing systems on AWS. Click it to check it's real.",
    "Cloud Architecting, from AWS Academy. My amigo plans before building."
];
const GCP = [
    "The Google Cloud Engineering Certificate, verified on Credly.",
    "AWS and now Google Cloud: my amigo is at home on more than one cloud.",
    "A newer one! Google Cloud engineering. Click the badge to verify it."
];

const RULES = [
    [/benchmarking resilience/, [
        "Bhushan is first author of this 2026 paper on defending image classifiers.",
        "It introduces the Asymmetric Latent Purifier, which disrupts adversarial noise.",
        "On CIFAR-10 under attack, accuracy recovers from 0% to 32.06%."
    ]],
    [/google scholar/, [
        "Google Scholar lists Bhushan's research.",
        "For the academic side of my amigo, look here."
    ]],
    [/netfortress/, [
        "Bhushan was a Cybersecurity Research Intern at NetFortress in June 2026.",
        "Remote research and product work on cybersecurity and AI infrastructure.",
        "At NetFortress: testing, technical documentation and reports."
    ]],
    [/oil and natural gas|ongc/, [
        "At ONGC, Bhushan built a machine-learning system that spots network intrusions.",
        "ONGC internship: 2M+ network records, RandomForest and XGBoost. Big dog stuff!",
        "This NIDS looks for new and zero-day attacks using machine learning.",
        "Random Forest with SMOTE balanced catching attacks against false alarms.",
        "Built on the UNSW-NB15 dataset. Sniffing out intruders, my kind of work!",
        "Old signature rules miss new attacks. Bhushan's ONGC work went after those."
    ]],
    [/innovation council|iic/, [
        "Bhushan coordinates IPR activities at the college Innovation Council.",
        "Helping fellow students with patents and taking research to market.",
        "Since April 2026, my amigo has helped protect student inventions."
    ]],
    [/niveuler/, [
        "niveuler is Bhushan's open-source Python library where a film is code.",
        "One timeline cut on the beat, one FFmpeg encode, and the originals stay untouched.",
        "Six releases on PyPI and 1,300+ tests. That's a well-trained library!",
        "It made a 30-second Sherlock Holmes film, every picture drawn in Python."
    ]],
    [/tisd/, [
        "TISD-Edu-AI is a tutor for Grades 1 to 10 that runs entirely on a Mac.",
        "It learned from 4,656 pages of NCERT and encyclopedia content. No data leaves!",
        "About 41 tokens a second, all on-device. The code is on GitHub."
    ]],
    [/headless|zero-trust/, [
        "Bhushan runs a headless Kali laptop from a Mac, over an encrypted WireGuard mesh.",
        "No exposed ports, and 9 ms latency when verified. Tidy networking!",
        "It stays awake 24/7 and survives changing networks. The write-up is on GitHub."
    ]],
    [/gemma/, [
        "gemma-m4-agent is Bhushan's local AI agent, running Gemma on an M4 Mac.",
        "Its long-term memory lives on an external drive, so it survives restarts.",
        "Replies stream live, with web search to keep answers grounded."
    ]],
    [/mendikot/, [
        "MendikotZero plays the Indian card game Mendikot, using the AlphaZero method.",
        "Bhushan built it from scratch: tree search guided by a neural network.",
        "It taught itself by self-play, with no human games. Code and paper inside!"
    ]],
    [/anatomy|cve-2025/, [
        "Bhushan's CS50 final project dissects CVE-2025-61882, scored 9.8 out of 10.",
        "It explains a path traversal flaw in Oracle Agile PLM, and how to defend it.",
        "There's a video walkthrough. Hit 'Watch Analysis'!"
    ]],
    [/harvard|cs50/, [
        "Harvard's CS50 Cybersecurity: systems, web security and cryptography.",
        "Bhushan's capstone for this one was a deep dive into a critical CVE."
    ]],
    [/kill chain/, [
        "This one is about spotting and stopping each stage of a cyber attack.",
        "From reconnaissance to data theft, my amigo studies the whole chain."
    ]],
    [/osint/, [
        "OSINT: gathering and analysing information that's already public.",
        "Bhushan trained in open-source intelligence. I only sniff, legally!"
    ]],
    [/offensive/, [
        "Offensive Security Ops: penetration testing and vulnerability assessment.",
        "Ethical hacking is one of Bhushan's main interests."
    ]],
    [/recon/, [
        "Network discovery, port scanning and service enumeration basics.",
        "Know what's on a network before defending it. That's this certificate."
    ]],
    [/aws/, AWS],
    [/google cloud/, GCP],
    [/^> languages/, [
        "Bhushan writes Python, JavaScript, TypeScript, C, C++, Java and SQL.",
        "Python powers most of the AI and security projects here."
    ]],
    [/^> security/, [
        "Kali, Burp Suite, threat modelling, OSINT and CVE analysis: the security kit.",
        "See the CS50 project below for that CVE analysis in action."
    ]],
    [/^> ai/, [
        "PyTorch, MLX, RAG and adversarial ML. TISD and gemma-m4-agent put them to work.",
        "Adversarial ML means studying how models get fooled, and defending them."
    ]],
    [/^> media/, [
        "FFmpeg, Blender and open-source releases. niveuler puts them to work."
    ]],
    [/^> web/, [
        "React, Flask, Node, Docker and live streaming for the web side.",
        "gemma-m4-agent uses React with live token streaming."
    ]],
    [/github/, [
        "Bhushan's code lives on GitHub as beeth73. Go dig!",
        "TISD, gemma-m4-agent, MendikotZero and more are all there."
    ]],
    [/linkedin/, [
        "Connect with my amigo on LinkedIn.",
        "LinkedIn is the place for Bhushan's professional updates."
    ]],
    [/^email/, [
        "Email goes straight to Bhushan. Tell my amigo that Thomas says hi!",
        "Got a question or an idea? Email is a good way to reach Bhushan."
    ]],
    [/latest post/, [
        "The newest piece from Bhushan's blog. Fresh reading!",
        "My amigo's latest writing, straight from the blog."
    ]],
    [/archive/, [
        "Every post in one list: tech deep-dives, culture and history.",
        "The whole back catalogue. So much to sniff through!"
    ]],
    [/home/, [
        "The blog's front door: independent essays by Bhushan.",
        "Bhushan writes about systems, culture and history over there."
    ]],
    [/rss/, [
        "Add the RSS feed to your reader and new posts come to you.",
        "No algorithm needed: subscribe to Bhushan's feed."
    ]]
];

// Header links: say what the visitor will find there
const ABOUT = [
    "Bhushan studies Computer Engineering at Fr. Conceição Rodrigues College.",
    "My amigo focuses on offensive security and machine learning.",
    "Bhushan keeps learning on CS50 and pwn.college, outside class too.",
    "The goal: digital experiences that are robust and secure."
];
const WRITING = [
    "The blog has essays, system deep-dives, cultural critiques and history.",
    "Not only code: Bhushan writes too."
];
const HELLO = [
    "Hello! I'm Thomas. I'll tell you about my amigo Bhushan and the work here. Click around!",
    "Woof, welcome! This is Bhushan's portfolio. Click a project or certificate and I'll explain it.",
    "I'm Thomas, your guide! Bhushan works on security and AI. Click anything to hear more."
];
const BACK = ["I'm back! Click any project and I'll explain it.", "Guide husky reporting! Ask me about a certificate by clicking it."];

// Unprompted lines, matched to the section the visitor is reading
const TOUR = {
    about:          ABOUT,
    experience:     ["Click an internship certificate to see it full size.", "These roles span security research, intrusion detection and patents."],
    skills:         ["Click a skill group and I'll tell you where it gets used.", "Security and AI are the two big themes here."],
    projects:       ["Click a project and I'll sum it up for you.", "Several of these run entirely on Apple Silicon.", "Most projects link to code, so you can check the work."],
    publications:   ["Click the paper for a one-line summary, or read it by its DOI."],
    certifications: ["Click a certificate to read what it covered.", "The cloud badges are verified on Credly."],
    blog:           WRITING,
    contact:        ["Like what you saw? Email or LinkedIn will reach Bhushan.", "Thanks for visiting! My amigo would love to hear from you."]
};

export { ABOUT, BACK, HELLO, RULES, TOUR, WRITING };
