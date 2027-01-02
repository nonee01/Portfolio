// Everything the page says in English, and the links both languages share.
// The French words are in content.fr.ts. Edit here, not in the components.

export type Lang = "en" | "fr"

export const site = {
  name: "Yassine El Aidous",
  school: "ENSAM Meknès",
  url: "https://yassine-elaidous.vercel.app",
  email: "y.elaidous@edu.umi.ac.ma",
  githubHandle: "nonee01",
  github: "https://github.com/nonee01",
  linkedin: "https://www.linkedin.com/in/yassine-el-aidous/",
  coffee: "https://coff.ee/elaidousyaz",
}

export type Project = {
  id: string
  title: string
  kind: string
  blurb: string
  stack: string[]
  repo?: string
  // Private work has no link. The entry says so instead of pretending.
  status?: "private" | "production"
  // A short muted loop, for the projects where seeing it run says more than
  // the blurb does. Poster is shown instead when the visitor asked for less motion.
  video?: { src: string; poster: string; alt: string }
  image?: { src: string; alt: string }
  // Further pictures, shown under the first one.
  more?: { src: string; alt: string }[]
}

export const projects: Project[] = [
  {
    id: "spotweld-aoi",
    title: "Spot weld AOI",
    kind: "ENSAM · Computer vision",
    blurb:
      "A station photographs each resistance spot weld, finds it, measures it and sorts the specimen into OK or NOK. Every specimen keeps an ID so its tensile test can be checked against the verdict. A CNN ensemble judges, a YOLO model learns from the operator's corrections, and an electro-thermal weld model, cross-checked against Elmer FEM, predicts the nugget each setting should give.",
    stack: ["Python", "PyTorch", "YOLO", "PySide6", "Rust", "Arduino"],
    status: "private",
    video: {
      src: "/spotweld-aoi.mp4",
      poster: "/spotweld-aoi-film.jpg",
      alt: "Thirty seconds from the project film: the station photographs a weld, measures its nugget, judges it NOK and drops the specimen in the red bin.",
    },
  },
  {
    id: "brake-gear-motor",
    title: "Brake gear motor",
    kind: "ENSAM · Mechanical design",
    blurb:
      "A design office project: choose and size the four connections that carry a brake gear motor's two output shafts, then deliver the report, the fits and tolerances, two A3 drawings and a STEP model. The model is scripted in FreeCAD and rendered in Blender, and a script re-checks every number in the report before each build.",
    stack: ["FreeCAD", "Blender", "LaTeX", "Tolerancing"],
    status: "private",
    image: {
      src: "/brake-gear-motor.jpg",
      alt: "Render of the brake gear motor: the electric motor on the left, the gearbox housing and its output shaft on the right.",
    },
  },
  {
    id: "quadrant",
    title: "Quadrant",
    kind: "Personal · Power electronics",
    blurb:
      "The design of a 24 V motor drive that pushes and brakes in both directions, on a bench with a flywheel. Braking sends two thirds of the flywheel's energy back to the DC bus. The motor's low inductance decided the switching pattern: bipolar PWM would ripple by 7.3 A on a 6 A motor, unipolar by 1.8 A. Schematic, four-layer board and CAD are done and checked in simulation. It has not been built yet.",
    stack: ["KiCad", "ngspice", "FreeCAD", "Blender", "Python", "Three.js"],
    status: "private",
    image: {
      src: "/quadrant-bench.jpg",
      alt: "Render of the test bench on a blue ground: the motor, a red coupling and the flywheel between two bearing blocks, with the drive board and its heatsink behind.",
    },
    more: [
      { src: "/quadrant-board.jpg", alt: "Close-up of the drive board: six power devices bolted to the heatsink, two blue capacitors and the motor leads." },
      { src: "/quadrant-flywheel.jpg", alt: "The steel flywheel on its shaft, between the two aluminium bearing blocks." },
    ],
  },
  {
    id: "f1-monza",
    title: "A lap of Monza",
    kind: "ENSAM · Numerical methods",
    blurb:
      "The Ferrari SF-23 and the Red Bull RB19 in qualifying at Monza in 2023, simulated with the methods of the course: direct and iterative linear systems, Newton, and schemes for ODEs and PDEs. The airflow in the film comes from an OpenFOAM simulation.",
    stack: ["Python", "C++", "Rust", "OpenFOAM", "Blender"],
    status: "private",
    video: {
      src: "/f1-monza.mp4",
      poster: "/f1-monza.jpg",
      alt: "One continuous shot around the Ferrari SF-23 in a dark studio, with white streaks showing the airflow around the car.",
    },
  },
  {
    id: "ict-defect-dashboard",
    title: "ict-defect-dashboard",
    kind: "Industrial data",
    blurb:
      "Dashboard for in-circuit-test defects on an SMT line. Per-component failure rate and reliability, an SPC control chart, heatmaps, and a resolution workflow with live updates.",
    stack: ["TypeScript", "Next.js", "SPC", "Charting"],
    repo: "https://github.com/nonee01/ict-defect-dashboard",
    image: {
      src: "/ict-defect-dashboard.jpg",
      alt: "The dashboard's overview page: navigation bar and the headline defect indicators.",
    },
  },
  {
    id: "estate-monitoring",
    title: "Estate monitoring",
    kind: "COD Partner · monitoring",
    blurb:
      "An estate of 300 services throws off roughly 20 events a second. A team reads maybe ten messages a day before it starts ignoring the channel, and squeezing the first number down to the second is the whole job. Ownership resolves from the machine's own Linux groups.",
    stack: ["Java (JDK only)", "systemd", "Prometheus", "Grafana", "Loki", "PostgreSQL wire protocol"],
    status: "private",
    image: {
      src: "/estate-monitoring.jpg",
      alt: "The Grafana view on a fabricated estate: every watched service with its current state.",
    },
  },
  {
    id: "ctf-platform",
    title: "Competition security platform",
    kind: "Security tooling",
    blurb:
      "A capture-the-flag event end to end: scoring, phase control, per-player DNS accounting, an AI-domain firewall, and the ten challenges that run on it.",
    stack: ["Rust", "Ratatui", "HTTP API", "iptables"],
    status: "private",
    image: {
      src: "/ctf-platform.jpg",
      alt: "The admin terminal's monitor view during an event, on fabricated data: the live feed of scoring and phase changes.",
    },
  },
  {
    id: "practice-platforms",
    title: "Auto-graded practice platforms",
    kind: "Teaching tools",
    blurb:
      "Three of them, for Java, Rust and Git. Problem banks, hidden test suites, sandboxed repositories, and progress that survives syncing between two machines.",
    stack: ["Java", "Rust", "Python", "PostgreSQL", "Git plumbing"],
    status: "private",
    image: {
      src: "/practice-platforms.jpg",
      alt: "The topic list of the Java practice platform in the terminal.",
    },
  },
  {
    id: "lifeos",
    title: "A personal operating system",
    kind: "Daily driver",
    blurb:
      "Journal, notes, habit and health tracking, daily reports. State kept as text so two laptops can merge it by union instead of conflicting.",
    stack: ["Python", "Text-as-database", "Syncthing"],
    status: "private",
  },
  {
    id: "calendar-organizer",
    title: "calendar-organizer",
    kind: "Automation",
    blurb:
      "Organises a course calendar into Google Calendar: colour assignment, validation with row numbers, statistics and splitting.",
    stack: ["Python", "Google Calendar API"],
    repo: "https://github.com/nonee01/calendar-organizer",
    image: {
      src: "/calendar-organizer.jpg",
      alt: "A validation run on a course timetable, on fabricated data: each problem reported with its row number.",
    },
  },
  {
    id: "cpp-dungeon",
    title: "cpp-dungeon",
    kind: "Teaching tools",
    blurb: "A terminal game in C++ that teaches eleven language features, one per room, in French.",
    stack: ["C++", "Terminal UI"],
    repo: "https://github.com/nonee01/cpp-dungeon",
    video: {
      src: "/cpp-dungeon-playthrough.mp4",
      poster: "/cpp-dungeon.jpg",
      alt: "Fourteen seconds of play in the terminal, starting in the first room of the dungeon.",
    },
  },
  {
    id: "arthemis",
    title: "arthemis",
    kind: "Simulation",
    blurb:
      "A free-return lunar flyby in two dimensions. The trajectory is the easy half: the interesting stretch is the one where the Moon sits between the spacecraft and the only antenna that can hear it, so occultation is decided by point-to-line geometry rather than by eye. The model is held against real AROW telemetry and JPL Horizons ephemerides.",
    stack: ["Python", "Matplotlib", "JPL Horizons", "Streamlit"],
    repo: "https://github.com/nonee01/arthemis",
    video: {
      src: "/arthemis-flyby.mp4",
      poster: "/arthemis-flyby.jpg",
      alt: "Ten days of the free-return trajectory: out from Earth, around the far side of the Moon, and back, with the link dropping while the Moon is across the sight line.",
    },
  },
  {
    id: "pendule-simple",
    title: "Pendule simple",
    kind: "ENSAM · Numerical methods",
    blurb:
      "The simple pendulum and the stiff Van der Pol oscillator, solved with explicit Euler, RK4, implicit Euler and Störmer-Verlet, then compared on order, energy conservation and cost in evaluations of F. The defence ran on a live application of six boards, from the spherical pendulum in 3D to chaos, all behind one command-line tool.",
    stack: ["Python", "NumPy", "SciPy", "Matplotlib", "PySide6"],
    status: "private",
    video: {
      src: "/pendule-simple-tour.mp4",
      poster: "/pendule-simple.jpg",
      alt: "The start of the live application's tour: the spherical pendulum in 3D tracing its rosette, then the plane pendulum.",
    },
  },
  {
    id: "table-de-mixage",
    title: "Table de mixage",
    kind: "ENSAM · Signal processing",
    blurb:
      "A mixing desk for the signal-processing lab. Five channels, each with the blocks from the course switched on while someone talks: a limiter, a scream cut, spectral-subtraction noise removal and a three-band FIR equaliser. The plot shows the signal before and after, in time or in frequency, and an Android phone can join as a microphone over Wi-Fi. The Windows build runs from a USB stick, with nothing to install.",
    stack: ["Rust", "egui", "cpal", "realfft", "Android NDK"],
    repo: "https://github.com/nonee01/table-de-mixage",
    image: {
      src: "/table-de-mixage.jpg",
      alt: "The mixing desk: five channel strips with their blocks, and the live plot of the chosen channel below.",
    },
  },
]

export const en = {
  lang: "en" as Lang,
  path: "/",
  cv: "/cv-en.pdf",
  other: { path: "/fr", lang: "fr" as Lang, name: "Français" },
  role: "Electromechanical engineering student",
  // The ENSAM "option" inside the filière, the half the software work comes from.
  track: "Industrial Digitalization",
  description:
    "Electromechanical engineering student at ENSAM Meknès. I design machines and write the software that runs them. Looking for an observation internship in July 2027.",
  degree: { category: "Engineering degree (in progress)", level: "3rd year", name: "Electromechanical Engineering, Industrial Digitalization option" },

  nav: { work: "Machines", projects: "Parts list", about: "About", skills: "Stack", contact: "Contact" },
  ui: {
    openMenu: "Open menu",
    closeMenu: "Close menu",
    source: "Source",
    of: "of",
    path: "Path so far, and what comes next",
    downloadCv: "Download my CV",
    write: "Write to me",
    invite: "Happy to talk about monitoring, systems work, or anything above. Mail is the fastest way to reach me.",
    email: "Email",
    copyLabel: "Copy email address",
    copy: "Copy",
    copied: "Copied",
    sendMail: "Send a mail",
    carBy: "Car model by",
    simplified: "simplified",
    coffee: "Buy me a coffee",
    mute: "Mute",
    playSound: "Sound",
  },

  stage: {
    label: "Five machines in 3D",
    intro: "Electromechanical engineering student, industrial digitalization option. Scroll to walk around five of my projects.",
    titles: { car: "A lap of Monza", station: "Weld inspection station", gear: "Brake gear motor", quadrant: "Quadrant", pendulum: "Pendule simple" },
    // One per shot, after the name plate.
    lines: [
      "Ferrari SF-23, with the airflow of an OpenFOAM simulation.",
      "It photographs a spot weld, measures it and sorts the specimen.",
      "Every part of the machine, pulled out of its place.",
      "The cradle tips and the specimen leaves for its bin.",
      "Two output shafts and their connections, designed by a team of two.",
      "Cut along the plane of the shafts. The parts we added are in red.",
      "Each shaft with its bearings, keys and spacers, in assembly order.",
      "A 24 V drive that pushes and brakes a flywheel. Designed and simulated, not built yet.",
      "24 V comes in through a fuse and a diode. Two capacitors keep the voltage steady.",
      "Q1 connects the motor to 24 V and lets go, 20,000 times a second. U1 drives its gate.",
      "The current crosses the motor and turns the flywheel.",
      "Back on the board, the shunt measures the current. Q4 sends it to ground.",
      "Braking sends the energy back. Above 30.4 V, Q5 burns the excess in a resistor.",
      "The whole loop at half output. The colours are the average voltage.",
      "A mass on a ball joint, solved live. Grab it and throw it.",
      "From above, the orbit turns slowly on itself and draws a rosette.",
    ],
    // Named after the drawings in public/plate.
    formulas: {
      cp: { alt: "C p equals p minus p infinity, over one half rho U squared", note: "Pressure on the skin, red where the air stops and blue where it pulls." },
      nugget: { alt: "d greater than or equal to 4 times the square root of t", note: "The smallest nugget the station accepts for a sheet of thickness t, in millimetres." },
      key: { alt: "L greater than F over h times p adm", note: "Key length, set by the pressure the hub can take." },
      ripple: { alt: "Delta I equals V over 8 L f", note: "The largest current ripple with unipolar PWM, 1.8 A on this motor." },
      pendulum: { alt: "r double dot equals g minus, r dot squared plus r dot g, over L squared, times r", note: "The tension keeps the mass on a sphere." },
    },
    // Named after the parts in the models.
    parts: {
      microscope: "Camera",
      couronne_led: "Light ring",
      plateau_berceau_g: "Cradle",
      boitier_arduino: "Arduino",
      bac_nok_d: "Reject bin",
      arbre_7: "Pinion shaft",
      arbre_12: "Output shaft",
      roue_10: "Gear",
      roue_4: "Chain wheel",
      boitier_arbre_7: "Bearing housing",
      motor_re_40: "Motor",
      flywheel: "Flywheel",
      fuse: "Fuse",
      diode: "Diode",
      capacitors: "Capacitors",
      q1: "Q1",
      u1: "U1 gate driver",
      shunt: "Shunt",
      q4: "Q4",
      q5: "Q5",
      resistor: "To the brake resistor",
      u4: "Comparator",
      mass: "Grab and throw",
    },
    film: "Watch the film",
    fallback: "Render of the brake gear motor",
    flag: "Flag of Morocco",
    machines: "Machines",
    view: "view",
    start: "Start",
    loading: "Loading the drawing",
  },

  about: {
    lead: "I design machines and write the software that runs them.",
    paragraphs: [
      "I study electromechanical engineering at ENSAM Meknès, with the industrial digitalization option. In autumn 2026 I sized the shafts and connections of a brake gear motor with a teammate, and I was in charge of the software for a station that inspects spot welds.",
      "I have seen both sides in companies too. At Lear I followed an electronics assembly line and built a dashboard of its test defects with a colleague. At COD Partner I wrote the tool that watches about 300 services on a Linux estate.",
      "At school I lead the cybersecurity section of Gadz'IT, and I handle contacts and sponsoring for the Space Club. I speak English, French, Amazigh and Arabic, and I aspire to learn Mandarin Chinese.",
    ],
    // Explains why so few projects link to their code.
    quiet: "Much of my code is private, because it was written for a company or holds my own data. The parts list says what each project does.",
    // The one marked `next` is drawn in red.
    path: [
      { when: "2024", what: "ENSAM Meknès", detail: "Start of the engineering degree" },
      { when: "Summer 2025", what: "Lear, Salé", detail: "Internship on an electronics assembly line" },
      { when: "Aug to Sept 2026", what: "COD Partner", detail: "Internship in service monitoring" },
      { when: "July 2027", what: "Your company", detail: "Observation internship in aerospace, automotive electronics or semiconductors", next: true },
      { when: "2029", what: "Engineer", detail: "Diplôme d'ingénieur d'État" },
    ],
  },

  projects,

  skills: [
    {
      title: "Systems and languages",
      items: ["Java", "Rust", "Python", "C", "C++", "TypeScript"],
    },
    {
      title: "Runtime and infrastructure",
      items: ["Linux", "systemd", "Docker", "Prometheus", "Grafana", "Loki"],
    },
    {
      title: "Data",
      items: ["PostgreSQL", "SQLite", "Wire protocols", "Text-as-database"],
    },
    {
      title: "Web",
      items: ["Next.js", "React", "Tailwind", "Node"],
    },
    {
      title: "Industrial and ML",
      items: ["AOI systems", "Computer vision", "SPC", "Defect classification"],
    },
    {
      title: "Tooling",
      items: ["Git", "Bash", "Neovim", "LaTeX", "Obsidian"],
    },
  ],
}

export type Content = typeof en

// Long for a search result, which cuts around 60 characters, but the tab,
// the share card and the bookmark all show the whole programme.
export const titleOf = ({ role, track }: Content) => `${site.name} · ${role} · ${track}`
