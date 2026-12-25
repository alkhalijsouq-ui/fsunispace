"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Inter, Sora } from "next/font/google";
import { Menu, X, Search, FileText, Folder, Download, MessageCircle, ArrowBigUp } from "lucide-react";

const body = Inter({ subsets: ["latin"] });
const display = Sora({ subsets: ["latin"], variable: "--display" });

/* Check these against your project. Empty strings are hidden. */
const ROUTES = { register: "/auth/register", login: "/auth/login", privacy: "/privacy", terms: "", contact: "/contact" };

const NAV = [["Discover", "discover"], ["Features", "features"], ["Community", "community"], ["About", "about"], ["FAQ", "faq"]];

const H = "font-[family-name:var(--display)] tracking-tight text-balance";
const H2 = `${H} text-3xl font-bold leading-[1.1] sm:text-5xl`;
const WRAP = "mx-auto max-w-6xl px-5 sm:px-8";
const BTN = "inline-flex items-center justify-center rounded-lg px-6 py-3 text-sm font-semibold transition hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007FA4] active:translate-y-0";
const PANEL = "rounded-xl border border-[#E3EAF0] bg-white text-[#10212B] shadow-[0_24px_60px_-32px_rgba(16,33,43,.35)]";
const MUTED = "text-[#647784]";

const logo = (
  <a href="#home" className={`${H} flex items-center`}>
    <img
      src="/logo.png"
      alt="FS Student Space Logo"
      className="h-[160px] w-[160px] rounded-md object-contain shrink-0"
    />
  </a>
);

/* ---------- Product previews (sample content) ---------- */
const posts = [
  ["SMI S3", "Can someone explain AVL rotations before the TD?", "Yasmine", 12],
  ["Clubs", "Looking for two people for a robotics line follower", "Hamza", 8],
  ["SMP S1", "I wrote a summary for Mécanique du point", "Salma", 19],
] as const;

const feed = (
    <div className={`${PANEL} divide-y divide-[#E3EAF0]`}>
      {posts.map(([tag, title, who, n]) => (
        <div key={title} className="flex gap-3 p-4">
          <div className="flex flex-col items-center text-xs font-semibold text-[#007FA4]"><ArrowBigUp size={18} />{n}</div>
          <div>
            <p className="text-sm font-semibold">{title}</p>
            <p className={`${MUTED} mt-1 flex flex-wrap items-center gap-2 text-xs`}>
              <span className="rounded bg-[#007FA4]/10 px-1.5 text-[#007FA4]">{tag}</span>{who}<MessageCircle size={12} />Reply
            </p>
          </div>
        </div>
      ))}
    </div>
);

const library = (
    <div className={`${PANEL} p-4 text-sm`}>
      <div className={`${MUTED} flex items-center gap-2 rounded-lg bg-[#F7FAFC] p-2.5`}><Search size={15} />Search resources</div>
    <p className={`${MUTED} mt-3 text-xs`}>Licence / Génie Informatique / S1 / Mathematics</p>
      <div className="my-3 grid grid-cols-3 gap-2">
        {["Cours", "TD and TP", "Exams"].map((f) => (
          <div key={f} className="rounded-lg border border-[#E3EAF0] p-3"><Folder size={18} className="mb-2 text-[#FDA62B]" />{f}</div>
        ))}
      </div>
      {["Structures de données, chapter 4.pdf", "Analyse 3, TD 2.pdf", "Algorithmique, past exam.pdf"].map((f) => (
        <div key={f} className="flex items-center gap-3 border-t border-[#E3EAF0] py-3">
          <FileText size={16} className="shrink-0 text-[#007FA4]" /><span className="min-w-0 flex-1 truncate">{f}</span><span className={`${MUTED} hidden text-[10px] sm:inline`}>Student upload</span><Download size={15} className={MUTED} />
        </div>
      ))}
    </div>
);

const slots = ["Analyse", "", "Algo TD", "", "Système", "Algèbre", "Anglais", "", "Algo TP", "", "Analyse TD", ""];

const timetable = (
    <div className={`${PANEL} p-4`}>
      <p className="mb-3 text-sm font-semibold">Sample schedule, not official</p>
      <div className="grid grid-cols-4 gap-1 text-center text-[11px]">
        {["Mon", "Tue", "Wed", "Thu"].map((d) => <b key={d} className={MUTED}>{d}</b>)}
        {slots.map((s, i) => (
          <span key={i} className={`rounded py-3 ${!s ? "bg-[#F7FAFC]" : i % 3 ? "bg-[#007FA4]/10" : "bg-[#FDA62B]/25"}`}>{s}</span>
        ))}
      </div>
    </div>
);

const clubs = (
    <div className="grid grid-cols-2 gap-3 text-[#10212B]">
      {[["AI", "Technology", "bg-[#007FA4] text-white"], ["Robotics", "Science", "bg-white"], ["Photography", "Creativity", "bg-white"], ["Entrepreneurship", "Projects", "bg-[#FDA62B]"]].map(([name, cat, tone], i) => (
        <div key={name} className={`${tone} min-w-0 rounded-xl border border-[#E3EAF0] p-4 ${i % 2 ? "translate-y-4" : ""}`}>
          <p className={`${H} break-words font-bold`}>{name}</p><p className="text-xs opacity-75">{cat}</p>
          <div className="mt-6 flex -space-x-2">{["Y", "H", "S"].map((m) => <span key={m} className="grid h-7 w-7 place-items-center rounded-full border-2 border-white bg-[#E3EAF0] text-[10px] text-[#10212B]">{m}</span>)}</div>
        </div>
      ))}
    </div>
);

const support = (
    <div className={`${PANEL} p-5 text-sm`}>
      <p className="font-semibold">How can we help?</p>
    <p className="mt-3 rounded-lg bg-[#EAF5F8] p-3">Sample ticket: PDF preview not loading <b className="float-right text-[#007FA4]">In review</b></p>
      {["Request help", "Report a problem", "Suggest an idea", "Contribute voluntarily"].map((s, i) => (
        <p key={s} className={`mt-2 rounded-lg border p-3 ${i === 3 ? "border-[#FDA62B] bg-[#FDA62B]/10" : "border-[#E3EAF0]"}`}>{s}</p>
      ))}
    </div>
);

const FEATURES = [
  { name: "Community", title: "Good questions deserve better conversations.", text: "Ask for help, exchange perspectives and share ideas, from a difficult concept to everyday university life.", can: ["Publish discussions and questions", "Comment and reply", "React to useful posts", "Explore by category", "Share attachments", "Save for later"], visual: <div>{feed}<div className={`${PANEL} ml-6 mt-3 p-4 text-sm`}><b>Reply from Omar</b><p className={MUTED}>Start by finding the first unbalanced node, then compare the heights of its children.</p></div></div> },
  { name: "Academic Library", title: "Stop searching. Start studying.", text: "Courses, TDs, TPs, past exams and summaries in one structured repository. Student uploads are not automatically verified.", can: ["Browse by filière and year", "Navigate semesters and modules", "Filter by category", "Preview and download", "Contribute documents", "Bookmark for later"], visual: library },
  { name: "Timetables", title: "Your schedule, without the guesswork.", text: "Find the latest available PDF or image timetable for your group and check for published updates.", can: ["Filter by filière", "Find your year and group", "Preview schedules", "Download timetables", "See published updates"], visual: timetable },
  { name: "Clubs", title: "Find your people. Follow your interests.", text: "AI, robotics, entrepreneurship, astronomy, photography, sports and more. Clubs shown here are examples.", can: ["Discover clubs", "Join open communities", "Request membership", "Join club discussions", "Find activities and events"], visual: clubs },
  { name: "Support", title: "A better experience starts with being heard.", text: "The platform is free and your support is optional. Essential features never depend on a donation.", can: ["Submit requests", "Report problems", "Suggest improvements", "Follow request status", "Message the support team", "Contribute voluntarily"], visual: support },
];

const FAQ = [
  ["Is FS Student Space free?", "Yes. It is free to access, and essential features do not require payment."],
  ["Who can join?", "It is initially designed for students of the Faculté des Sciences de Meknès. Registration and academic verification are handled through the platform."],
  ["Is this an official university platform?", "No. It is an independent student initiative and does not replace official services or channels."],
  ["What is in the Academic Library?", "Courses, TDs, TPs, past exams, summaries and other materials organized by filière, semester and module."],
  ["Can I contribute documents?", "Yes. Verification status is displayed where applicable."],
  ["Can I join clubs?", "Yes, according to each club’s membership settings."],
  ["Do I have to donate?", "No. Donations are voluntary and unlock nothing."],
  ["How do I report a problem or suggest an improvement?", "Submit a request through the Support section."],
];

export default function Page() {
  const root = useRef<HTMLDivElement>(null);
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const io = new IntersectionObserver((entries) =>
      entries.forEach((e) => {
        if (e.isIntersecting) { (e.target as HTMLElement).dataset.in = ""; io.unobserve(e.target); }
      }), { threshold: 0.12 });
    if (root.current) root.current.dataset.js = "";
    root.current?.querySelectorAll("[data-r]").forEach((el) => io.observe(el));
    return () => { window.removeEventListener("scroll", onScroll); io.disconnect(); };
  }, []);

  const join = <Link href={ROUTES.register} className={`${BTN} bg-[#FDA62B] text-[#10212B]`}>Join the Community</Link>;

  return (
    <div ref={root} className={`${body.className} ${display.variable} overflow-x-clip bg-[#F7FAFC] text-[#10212B]`}>
      <title>FS Student Space | One campus. One community.</title>
      <meta name="description" content="A free student community for the Faculté des Sciences de Meknès: resources, timetables, discussions and clubs." />
      <meta property="og:title" content="FS Student Space | One campus. One community." />
      <meta property="og:description" content="A free student community for the Faculté des Sciences de Meknès: resources, timetables, discussions and clubs." />
      <meta property="og:type" content="website" />
      <style>{`
        html{scroll-behavior:smooth} section{scroll-margin-top:4rem}
        [data-js] [data-r]{opacity:0;transform:translateY(16px);transition:opacity .5s,transform .5s}
        [data-js] [data-r][data-in]{opacity:1;transform:none}
        @keyframes rise{from{opacity:0;transform:translateY(24px)}}
        .rise{animation:rise .7s ease-out both}
        @media (prefers-reduced-motion:reduce){html{scroll-behavior:auto} .rise{animation:none} [data-js] [data-r]{opacity:1;transform:none;transition:none}}
      `}</style>

      <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors ${solid || open ? "border-[#E3EAF0] bg-white" : "border-transparent"}`}>
        <nav className={`${WRAP} flex h-16 items-center justify-between`} aria-label="Main">
          {logo}
          <div className="hidden gap-8 text-sm md:flex">{NAV.map(([l, id]) => <a key={id} href={`#${id}`} className="hover:text-[#007FA4]">{l}</a>)}<Link href={ROUTES.contact} className="hover:text-[#007FA4]">Contact</Link></div>
          <div className="hidden items-center gap-4 text-sm md:flex"><Link href={ROUTES.login}>Log in</Link>{join}</div>
          <button className="p-2 md:hidden" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Toggle menu">{open ? <X /> : <Menu />}</button>
        </nav>
        {open && (
          <div className="rise flex flex-col gap-4 border-t border-[#E3EAF0] bg-white p-5 md:hidden" onClick={() => setOpen(false)}>
            {NAV.map(([l, id]) => <a key={id} href={`#${id}`}>{l}</a>)}
            <Link href={ROUTES.contact} className="hover:text-[#007FA4]">Contact</Link>
            <Link href={ROUTES.login}>Log in</Link>{join}
          </div>
        )}
      </header>

      <main>
        <section id="home" className="relative bg-[radial-gradient(#cfe3ea_1px,transparent_1px)] [background-size:22px_22px]">
          <div className={`${WRAP} pb-20 pt-28 lg:pt-36`}>
            <p className="text-sm font-semibold text-[#007FA4]">Faculté des Sciences de Meknès</p>
            <div className="mt-4 grid items-end gap-8 lg:grid-cols-[1.4fr_1fr]">
              <h1 className={`${H} text-[2.5rem] font-extrabold leading-[1.04] sm:text-6xl`}>Your University Life. Finally, <span className="bg-[linear-gradient(transparent_68%,#FDA62B_68%,#FDA62B_92%,transparent_92%)]">All in One Place.</span></h1>
              <div>
                <p className={MUTED}>Course materials, fellow students, clubs and timetables, brought together in one shared digital space.</p>
                <div className="mt-6 flex flex-col gap-3 sm:flex-row">{join}<a href="#discover" className={`${BTN} border border-[#E4EBEF] bg-white`}>Discover What You Can Do</a></div>
                <p className={`${MUTED} mt-3 text-xs`}>Free to join. Built around students. Open to everyone at FSM.</p>
              </div>
            </div>
            <div className="rise mt-14 rounded-2xl bg-[#102B38] p-2 shadow-[0_50px_90px_-40px_rgba(16,43,56,.7)] sm:p-3" aria-label="Illustrative app preview">
              <div className="grid overflow-hidden rounded-xl bg-[#F7FAFC] md:grid-cols-[11rem_1fr] lg:grid-cols-[11rem_1fr_19rem]">
                <aside className="hidden border-r border-[#E4EBEF] bg-white p-4 text-sm md:block">
                  {["Community", "Library", "Timetables", "Clubs", "Support"].map((x, i) => <p key={x} className={`mb-1 rounded-lg px-3 py-2 ${i ? "" : "bg-[#EAF5F8] font-semibold text-[#007FA4]"}`}>{x}</p>)}
                  <p className="mt-16 flex items-center gap-2 text-xs"><span className="h-8 w-8 rounded-full bg-[#FDA62B]" />Yasmine, SMI</p>
                </aside>
                <div className="p-3 sm:p-5">
                  <p className="mb-3 flex justify-between text-sm font-semibold">Community feed<span className="rounded-full bg-[#FFF4E4] px-3 text-xs">2 notifications</span></p>
                  {feed}
                </div>
                <div className="space-y-3 p-3 md:col-span-2 lg:col-span-1">{timetable}<div className={`${PANEL} flex items-center gap-3 p-4 text-sm`}><FileText className="text-[#007FA4]" /><span>Analyse 3, TD 2.pdf</span></div><div className="rounded-xl bg-[#007FA4] p-4 text-sm text-white">AI &amp; Machine Learning club</div></div>
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white py-24">
          <div className={WRAP}>
            <h2 data-r className={`${H2} max-w-3xl`}>Your Academic Life Is Scattered Across Too Many Places.</h2>
            <p data-r className={`${MUTED} mt-5 max-w-2xl`}>A course lands in one WhatsApp group, an announcement somewhere else, and a useful explanation disappears in an endless conversation.</p>
            <div className="mt-12 grid gap-4 sm:grid-cols-6">
              {[["Group chat", "Does anyone have chapter 4? Scroll up, I think.", "sm:col-span-3 sm:-rotate-2"], ["Analyse_final(2).pdf", "Sent 340 messages ago", "sm:col-span-2 sm:mt-10 sm:rotate-2"], ["IMG_2041.jpg", "Is this the new timetable?", "sm:col-span-3 sm:col-start-2 sm:rotate-1"], ["Asked again", "Which room is the TD in?", "sm:col-span-2 sm:-rotate-3"], ["Shared link", "This link has expired", "sm:col-span-3 sm:col-start-3"]].map(([t, d, c]) => <div data-r key={t} className={c}><div className={`${PANEL} p-5`}><b className="text-sm">{t}</b><p className={`${MUTED} text-sm`}>{d}</p></div></div>)}
            </div>
            <div data-r className="mt-20 border-t-2 border-[#FDA62B] pt-8"><h3 className={`${H} text-3xl font-bold sm:text-4xl`}>What if everything had one place?</h3><p className={`${MUTED} mt-3`}>One organized space where information is easier to find and students are easier to connect.</p></div>
          </div>
        </section>

        <section id="discover" className={`${WRAP} py-24 text-center`}>
          <h2 data-r className={H2}>Meet Your New Digital Student Space.</h2>
          <p data-r className={`${MUTED} mx-auto mt-5 max-w-2xl`}>Study for an exam, find a document, ask a question or meet students who share your interests. Start here.</p>
          <div data-r className="relative mx-auto mt-12 flex max-w-2xl flex-col items-center gap-3 sm:block sm:h-[26rem]">
            <svg className="absolute inset-0 hidden h-full w-full sm:block" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M50 50L50 8M50 50L10 36M50 50L90 36M50 50L24 90M50 50L76 90" stroke="#007FA4" strokeWidth=".3" strokeDasharray="1.5" fill="none" /></svg>
            <span className={`${H} rounded-2xl bg-[#007FA4] px-7 py-5 font-bold text-white sm:absolute sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2`}>FS Student Space</span>
            {["sm:left-1/2 sm:top-[8%]", "sm:left-[10%] sm:top-[36%]", "sm:left-[90%] sm:top-[36%]", "sm:left-[24%] sm:top-[90%]", "sm:left-[76%] sm:top-[90%]"].map((p, i) => <a key={p} href={`#f${i}`} className={`${PANEL} ${p} whitespace-nowrap px-4 py-3 text-sm font-semibold hover:border-[#FDA62B] sm:absolute sm:-translate-x-1/2 sm:-translate-y-1/2`}>{FEATURES[i].name}</a>)}
          </div>
        </section>

        <section id="features" className="bg-white py-24">
          <div className={WRAP}>
            <h2 data-r className={H2}>Everything You Need. One Student Space.</h2>
            {FEATURES.map((f, i) => (
              <article id={`f${i}`} data-r key={f.name} className={`mt-24 grid scroll-mt-20 items-center gap-8 ${i % 2 ? "" : "lg:grid-cols-[2fr_3fr]"}`}>
                <div className={i % 2 ? "grid gap-6 md:grid-cols-2" : ""}>
                  <div><p className="font-semibold text-[#007FA4]">{f.name}</p><h3 className={`${H} mt-2 text-3xl font-bold`}>{f.title}</h3><p className={`${MUTED} mt-4`}>{f.text}</p></div>
                  <ul className="mt-6 grid gap-x-4 text-sm sm:grid-cols-2">{f.can.map((c) => <li key={c} className="border-t border-[#E4EBEF] py-2">{c}</li>)}</ul>
                </div>
                <div className={`rounded-2xl p-4 sm:p-8 ${["bg-[#EAF5F8]", "bg-[#007FA4]", "bg-[#FFF4E4]", "bg-[#F7FAFC] pb-10", "bg-[#102B38]"][i]}`}>{f.visual}</div>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-[#EAF5F8] py-24">
          <div className={WRAP}>
            <h2 data-r className={H2}>Organized Around the Way You Study.</h2>
            <p data-r className={`${MUTED} mt-5 max-w-xl`}>Your filière, year, semester, modules and group decide what matters to you. The programme below is an illustration.</p>
            <ol className="mt-10">
              {["Faculty of Sciences of Meknès", "Degree: Licence", "Filière: Génie Informatique", "Academic year: first year", "Semester 1", "Module: Mathematics", "Resources: Cours, TD, Exams"].map((x, i) => <li data-r key={x} style={{ marginLeft: `${i * 5}%` }} className="mb-2 rounded-lg border-l-4 border-[#007FA4] bg-white px-4 py-3 text-sm font-semibold">{x}</li>)}
            </ol>
          </div>
        </section>

        <section className={`${WRAP} py-24`}>
          <h2 data-r className={H2}>From Student to Community Member in Three Steps.</h2>
          <ol className="mt-12 grid gap-8 md:grid-cols-3">
            {[["Create your account", "Register and set up your student profile."], ["Find your space", "Explore resources, community, timetables and clubs."], ["Connect and contribute", "Share useful resources, help others and join in."]].map(([t, d], i) => (
              <li data-r key={t} style={{ transitionDelay: `${i * 100}ms` }} className="border-l-2 border-[#007FA4] pl-5 md:border-l-0 md:border-t-2 md:pl-0 md:pt-5">
                <span className={`${H} text-4xl font-extrabold text-[#FDA62B]`}>0{i + 1}</span>
                <h3 className={`${H} mt-3 text-lg font-bold`}>{t}</h3><p className={`${MUTED} mt-1 text-sm`}>{d}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="community" className="bg-[#10212B] py-24 text-white">
          <div className={`${WRAP} grid gap-12 lg:grid-cols-2`}>
            <div data-r>
              <h2 className={H2}>University Is Better When We Build It Together.</h2>
              <p className="mt-6 max-w-md text-white/70">A shared document can help someone prepare for an exam. A good explanation can make a hard concept click. A shared interest can become a collaboration.</p>
            </div>
            <div data-r className="flex flex-wrap content-center gap-3">
              {["Who wants to revise Analyse together?", "Robotics", "My notes for TP 3", "Football this Saturday?", "Building a student app", "Photography walk", "Advice for first-years"].map((t, i) => (
                <span key={t} className={`rounded-2xl px-5 py-3 ${["bg-[#007FA4] rounded-bl-none", "bg-[#FDA62B] text-[#10212B]", "bg-white text-[#10212B] rounded-br-none"][i % 3]} ${i % 2 ? "text-sm" : "text-lg font-semibold"}`}>{t}</span>
              ))}
            </div>
          </div>
        </section>

        <section id="about" className={`${WRAP} py-24`}>
          <h2 data-r className={H2}>A Little More Organized. A Lot More Connected.</h2>
          <dl className="mt-12 border-t border-[#E3EAF0]">
            {[["Spend less time looking", "Find documents in an organized library."], ["Stay connected", "Ask questions, share knowledge and join discussions."], ["Keep information accessible", "Find the timetable and resources for your programme."], ["Discover more than modules", "Find communities built around your ambitions."], ["Contribute to something bigger", "Improve a space that benefits fellow students."]].map(([t, d]) => (
              <div data-r key={t} className="grid gap-2 border-b border-[#E3EAF0] py-7 md:grid-cols-2">
                <dt className={`${H} text-2xl font-bold`}>{t}</dt><dd className={MUTED}>{d}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section id="faq" className={`${WRAP} grid gap-10 pb-24 lg:grid-cols-[1fr_2fr]`}>
          <h2 data-r className={H2}>Questions, answered.</h2>
          <div>{FAQ.map(([q, a]) => <details key={q} className="group border-b border-[#E4EBEF] py-5"><summary className="flex cursor-pointer list-none justify-between gap-4 font-semibold">{q}<span className="text-[#007FA4] transition group-open:rotate-45">+</span></summary><p className={`${MUTED} rise mt-3`}>{a}</p></details>)}</div>
        </section>

        <section className={`${WRAP} pb-24`}>
          <div data-r className="rounded-3xl rounded-bl-none bg-[#007FA4] px-6 py-20 text-center text-white">
            <h2 className={H2}>Make More of Your University Experience.</h2>
            <p className="mx-auto mb-8 mt-5 max-w-lg text-white/85">Your resources, conversations and communities, together in one place.</p>
            {join}
            <p className="mt-6 text-sm text-white/80">Free to join. Open to students. Built together.</p>
          </div>
        </section>
      </main>

      <footer className="bg-[#102B38] text-white">
        <div className={`${WRAP} py-14`}>
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            {/* Brand Column */}
            <div className="md:col-span-5 space-y-4">
              <a href="#home" className="inline-flex items-center">
                <img
                  src="/logowhite.png"
                  alt="FS Student Space Logo"
                  className="h-[160px] w-[160px] object-contain shrink-0"
                />
              </a>
              <p className="max-w-sm text-sm leading-relaxed text-white/75">
                A centralized, free digital campus connecting students, organizing
                academic resources, and simplifying university life at Faculté des
                Sciences de Meknès.
              </p>
              <span className="inline-flex items-center rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#FDA62B]">
                100% Free • FS Meknès
              </span>
            </div>

            {/* Platform Links */}
            <div className="md:col-span-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
                Platform
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li><Link href="#f0" className="hover:text-white transition-colors">Community</Link></li>
                <li><Link href="#f1" className="hover:text-white transition-colors">Academic Library</Link></li>
                <li><Link href="#f2" className="hover:text-white transition-colors">Timetables</Link></li>
                <li><Link href="#f3" className="hover:text-white transition-colors">Clubs</Link></li>
                <li><Link href="#f4" className="hover:text-white transition-colors">Support</Link></li>
              </ul>
            </div>

            {/* Account & Legal Links */}
            <div className="md:col-span-3 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
                Account &amp; Legal
              </p>
              <ul className="space-y-2.5 text-sm text-white/80">
                <li><Link href={ROUTES.login} className="hover:text-white transition-colors">Log in</Link></li>
                <li><Link href={ROUTES.register} className="hover:text-white transition-colors">Join the Community</Link></li>
                <li><Link href={ROUTES.privacy} className="hover:text-white transition-colors">Privacy Policy</Link></li>
                <li><Link href="#faq" className="hover:text-white transition-colors">FAQ</Link></li>
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} FS Student Space — Independent student
              initiative (FSM).
            </p>
            <p className="font-medium text-white/80">
              Made by EL YOUSSFI AYOUB
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}