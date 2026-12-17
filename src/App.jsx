import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, ArrowUpLeft, Bell, BookOpen, Boxes, Braces, Check,
  ChevronDown, CirclePlay, Code2, Command, Copy, ExternalLink,
  FileCode2, GitBranch, GitFork, GraduationCap, Layers, Menu,
  MessageCircle, Play, Search, Sparkles, Terminal, Trophy, Users, X,
  Zap
} from "lucide-react";

const navItems = [
  { label: "کشف پروژه‌ها", href: "#projects" },
  { label: "چالش‌ها", href: "#challenges" },
  { label: "ابزارهای توسعه", href: "#tools" },
  { label: "جامعه", href: "#community" }
];

const projects = [
  { name: "نورا", description: "یک رابط ساده برای مدیریت یادداشت‌های روزانه", language: "TypeScript", color: "blue", stars: "نمونه پروژه", tag: "رابط کاربری" },
  { name: "پارس‌دیتا", description: "ابزار کوچک پاک‌سازی و بررسی داده‌ها", language: "Python", color: "yellow", stars: "نمونه پروژه", tag: "داده" },
  { name: "رنگین", description: "ساخت و نگه‌داری پالت‌های رنگی برای طراحان", language: "JavaScript", color: "green", stars: "نمونه پروژه", tag: "ابزار" }
];

const challenges = [
  { title: "شمارش واژه‌ها", level: "آسان", time: "۱۵ دقیقه", language: "Python", category: "پایتون", description: "تابعی بنویس که تعداد تکرار هر واژه را در یک متن محاسبه کند." },
  { title: "آرایهٔ چرخشی", level: "متوسط", time: "۲۵ دقیقه", language: "JavaScript", category: "جاوااسکریپت", description: "عناصر یک آرایه را به اندازهٔ مشخص، بدون از دست دادن ترتیب، جابه‌جا کن." },
  { title: "کوتاه‌ترین مسیر", level: "پیشرفته", time: "۴۰ دقیقه", language: "Algorithm", category: "الگوریتم", description: "برای یک گراف وزن‌دار، کوتاه‌ترین مسیر میان دو رأس را پیدا کن." }
];

const features = [
  { icon: GitBranch, number: "۰۱", title: "مخزن و همکاری", description: "کدهایت را مرتب نگه دار، تغییرات را دنبال کن و کنار دیگران پروژه بساز.", color: "violet", link: "مشاهدهٔ مخزن‌ها" },
  { icon: Trophy, number: "۰۲", title: "یادگیری با چالش", description: "با تمرین‌های مرحله‌ای، مهارت حل مسئله و الگوریتمت را تقویت کن.", color: "amber", link: "رفتن به چالش‌ها" },
  { icon: Terminal, number: "۰۳", title: "جعبه‌ابزار توسعه", description: "ابزارهای کاربردی برنامه‌نویسی را در یک فضای منظم و همیشه در دسترس پیدا کن.", color: "cyan", link: "دیدن ابزارها" }
];

function Brand({ compact = false }) {
  return (
    <a className={"brand" + (compact ? " brand-compact" : "")} href="#top" aria-label="ایراکد، صفحهٔ اصلی">
      <span className="brand-mark"><Braces size={22} strokeWidth={2.4} /></span>
      <span className="brand-word">IRAKODE<span className="brand-dot">.</span></span>
    </a>
  );
}

function SectionHeading({ eyebrow, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

function App() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("همه");
  const [toast, setToast] = useState("");

  const visibleChallenges = useMemo(() => {
    return challenges.filter((item) => {
      const matchFilter = activeFilter === "همه" || item.category === activeFilter;
      const matchSearch = (item.title + item.description + item.language).toLowerCase().includes(search.toLowerCase());
      return matchFilter && matchSearch;
    });
  }, [activeFilter, search]);

  const paletteItems = useMemo(() => {
    const all = [
      { label: "صفحهٔ اصلی", href: "#top", keywords: "خانه اصلی" },
      { label: "کشف پروژه‌ها", href: "#projects", keywords: "مخزن پروژه کد" },
      { label: "چالش‌های برنامه‌نویسی", href: "#challenges", keywords: "تمرین مسابقه الگوریتم" },
      { label: "ابزارهای توسعه", href: "#tools", keywords: "ابزار توسعه دهنده" },
      { label: "جامعهٔ برنامه‌نویسان", href: "#community", keywords: "انجمن گفتگو" }
    ];
    return all.filter((item) => (item.label + item.keywords).toLowerCase().includes(search.toLowerCase()));
  }, [search]);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setPaletteOpen(true);
      }
      if (event.key === "Escape") {
        setPaletteOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!toast) return undefined;
    const timeout = window.setTimeout(() => setToast(""), 2600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const copyCloneCommand = async () => {
    const command = "git clone https://github.com/hirad990/irakode.git";
    try {
      await navigator.clipboard.writeText(command);
      setToast("دستور دریافت مخزن کپی شد.");
    } catch {
      setToast(command);
    }
  };

  const goTo = (href) => {
    setPaletteOpen(false);
    setMobileMenuOpen(false);
    document.querySelector(href)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="app-shell" id="top">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="site-header">
        <div className="header-inner">
          <Brand />
          <nav className={"main-nav" + (mobileMenuOpen ? " nav-open" : "")} aria-label="ناوبری اصلی">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setMobileMenuOpen(false)}>{item.label}</a>
            ))}
          </nav>
          <div className="header-actions">
            <button className="icon-button search-trigger" onClick={() => { setSearch(""); setPaletteOpen(true); }} aria-label="جست‌وجو">
              <Search size={17} />
              <span>جست‌وجو</span>
              <kbd>⌘ K</kbd>
            </button>
            <a className="button button-quiet header-login" href="#community">ورود</a>
            <a className="button button-primary header-join" href="#start">شروع کنید <ArrowLeft size={16} /></a>
          </div>
          <button className="mobile-menu-button" onClick={() => setMobileMenuOpen((value) => !value)} aria-label="باز کردن فهرست">
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <main>
        <section className="hero section-wrap">
          <div className="hero-copy">
            <div className="hero-pill"><span className="live-dot" /> فضای تازه برای سازندگان دنیای دیجیتال</div>
            <h1>ایده‌هایت را<br /><span>به چیزی واقعی</span> تبدیل کن.</h1>
            <p className="hero-description">
              ایراکد جایی است برای ساختن، یادگرفتن و همکاری؛ از اولین خط کد تا انتشار یک پروژهٔ واقعی، همه‌چیز در یک مسیر منسجم.
            </p>
            <div className="hero-actions">
              <a className="button button-primary button-large" href="#start">ورود به دنیای ایراکد <ArrowLeft size={18} /></a>
              <a className="button button-outline button-large" href="#overview"><CirclePlay size={18} /> آشنایی با فضا</a>
            </div>
            <div className="hero-trust">
              <div className="avatar-stack" aria-hidden="true">
                <span>ک</span><span>م</span><span>آ</span><span>+</span>
              </div>
              <div><strong>برای ذهن‌های کنجکاو</strong><small>از تازه‌کار تا توسعه‌دهندهٔ حرفه‌ای</small></div>
            </div>
          </div>

          <div className="hero-visual" aria-label="پیش‌نمایش محیط توسعهٔ ایراکد">
            <div className="visual-glow" />
            <div className="editor-window">
              <div className="editor-topbar">
                <div className="window-dots"><i /><i /><i /></div>
                <div className="editor-tabs"><span className="editor-tab active"><FileCode2 size={13} /> main.py</span><span className="editor-tab">README.md</span></div>
                <span className="editor-state"><span /> ذخیره شد</span>
              </div>
              <div className="editor-body">
                <div className="editor-gutter">01<br />02<br />03<br />04<br />05<br />06<br />07<br />08</div>
                <pre className="code-sample"><span className="code-comment"># اولین قدم، با یک ایده شروع می‌شود</span>{"\n"}<span className="code-purple">class</span> <span className="code-blue">YourNextProject</span>:{"\n"}{"  "}<span className="code-purple">def</span> <span className="code-yellow">build</span>(self):{"\n"}{"    "}idea = <span className="code-green">"یک ایدهٔ تازه"</span>{"\n"}{"    "}community = <span className="code-green">"باهم ساختن"</span>{"\n"}{"    "}<span className="code-purple">return</span> idea + community{"\n\n"}<span className="code-comment"># حالا نوبت توست ✦</span></pre>
                <div className="editor-cursor" />
              </div>
              <div className="editor-footer"><span><GitBranch size={13} /> main</span><span><Check size={13} /> بدون خطا</span><span>UTF-8</span><span>Python</span></div>
            </div>
            <div className="floating-card floating-card-top"><span className="float-icon float-violet"><GitFork size={16} /></span><span><strong>همکاری ساده‌تر</strong><small>پروژه‌ها را باهم بسازید</small></span><ArrowUpLeft size={16} /></div>
            <div className="floating-card floating-card-bottom"><span className="float-icon float-cyan"><Zap size={16} /></span><span><strong>یادگیری پیوسته</strong><small>هر روز یک قدم جلوتر</small></span><Sparkles size={16} /></div>
          </div>
        </section>

        <section className="value-strip section-wrap" id="overview">
          <div className="value-item"><span className="value-icon"><GitBranch size={18} /></span><div><strong>ساخت و همکاری</strong><small>مخزن‌های پروژه و جریان کار تیمی</small></div></div>
          <div className="value-divider" />
          <div className="value-item"><span className="value-icon"><GraduationCap size={19} /></span><div><strong>یادگیری هدفمند</strong><small>تمرین، چالش و مسیر رشد</small></div></div>
          <div className="value-divider" />
          <div className="value-item"><span className="value-icon"><Terminal size={18} /></span><div><strong>ابزارهای کاربردی</strong><small>چیزهایی که هر روز لازم داری</small></div></div>
        </section>

        <section className="features-section section-wrap" id="tools">
          <SectionHeading
            eyebrow="یک خانه، چندین امکان"
            title="جعبه‌ابزار کامل تو برای توسعه"
            description="به‌جای جابه‌جایی میان ده‌ها سرویس، مسیر کارت را در یک فضای هماهنگ پیش ببر."
            action={<a className="text-link" href="#start">نگاه به نقشهٔ راه <ArrowLeft size={15} /></a>}
          />
          <div className="feature-grid">
            {features.map((feature) => {
              const Icon = feature.icon;
              return (
                <article className={"feature-card feature-" + feature.color} key={feature.number}>
                  <div className="feature-card-top"><span className="feature-icon"><Icon size={21} /></span><span className="feature-number">{feature.number}</span></div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                  <a href="#start" className="feature-link">{feature.link} <ArrowLeft size={15} /></a>
                </article>
              );
            })}
          </div>
        </section>

        <section className="showcase-section section-wrap" id="projects">
          <div className="showcase-panel">
            <div className="showcase-copy">
              <span className="eyebrow">از ایده تا مخزن</span>
              <h2>پروژه‌هایت را<br /><span>در مرکز توجه</span> قرار بده.</h2>
              <p>برای هر پروژه یک خانه بساز؛ توضیحات، فایل‌ها و مسیر توسعه را مرتب نگه دار و برای همکاری آماده باش.</p>
              <a className="button button-primary" href="#start">آشنایی با مخزن‌ها <ArrowLeft size={16} /></a>
              <div className="showcase-checks"><span><Check size={14} /> ساختار مرتب پروژه</span><span><Check size={14} /> آماده برای همکاری تیمی</span></div>
            </div>
            <div className="repo-preview">
              <div className="repo-head"><div className="repo-avatar"><Code2 size={20} /></div><div><strong>نمونه‌پروژه / web-starter</strong><small>یک قالب شروع برای پروژه‌های وب</small></div><span className="repo-visibility">عمومی</span></div>
              <div className="repo-branch"><GitBranch size={14} /> شاخهٔ اصلی <span>آخرین تغییر: نمونه</span></div>
              <div className="repo-file"><span className="file-type file-react">JS</span><span>src</span><span>پوشهٔ اصلی برنامه</span><ChevronDown size={14} /></div>
              <div className="repo-file"><span className="file-type file-json">{"{}"}</span><span>package.json</span><span>وابستگی‌ها و فرمان‌ها</span><ChevronDown size={14} /></div>
              <div className="repo-file"><span className="file-type file-md">M</span><span>README.md</span><span>راهنمای پروژه</span><ChevronDown size={14} /></div>
              <div className="repo-readme"><span className="readme-label">پیش‌نمایش راهنما</span><div className="readme-title"><span /> web-starter</div><div className="readme-lines"><i /><i /><i /></div></div>
            </div>
          </div>
        </section>

        <section className="challenge-section section-wrap" id="challenges">
          <SectionHeading
            eyebrow="تمرین کن، پیشرفت کن"
            title="چالش بعدی تو اینجاست"
            description="تمرین‌های کوتاه و مرحله‌ای برای تقویت مهارت حل مسئله؛ از قدم اول تا مسئله‌های جدی‌تر."
            action={<span className="section-note"><Trophy size={15} /> نمونهٔ نمایشی</span>}
          />
          <div className="challenge-toolbar">
            <div className="filter-tabs" role="tablist" aria-label="دسته‌بندی چالش‌ها">
              {["همه", "پایتون", "جاوااسکریپت", "الگوریتم"].map((item) => (
                <button key={item} className={activeFilter === item ? "filter-tab active" : "filter-tab"} onClick={() => setActiveFilter(item)} role="tab" aria-selected={activeFilter === item}>{item}</button>
              ))}
            </div>
            <label className="challenge-search"><Search size={15} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجو در چالش‌ها" /></label>
          </div>
          <div className="challenge-grid">
            {visibleChallenges.length ? visibleChallenges.map((item, index) => (
              <article className="challenge-card" key={item.title}>
                <div className="challenge-card-top"><span className={"challenge-symbol symbol-" + index}><Code2 size={19} /></span><span className="challenge-level">{item.level}</span></div>
                <span className="challenge-language">{item.language}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <div className="challenge-meta"><span><Terminal size={14} /> {item.time}</span><span>تمرین نمونه</span></div>
                <button className="challenge-open" onClick={() => setToast("این تمرین در نسخهٔ نمایشی است؛ بخش اجرای پاسخ در نقشهٔ راه قرار دارد.")}>مشاهدهٔ تمرین <ArrowLeft size={15} /></button>
              </article>
            )) : <div className="empty-state">چالشی با این عبارت پیدا نشد. عبارت دیگری را امتحان کن.</div>}
          </div>
        </section>

        <section className="community-section section-wrap" id="community">
          <div className="community-card">
            <div className="community-art" aria-hidden="true">
              <div className="orbit orbit-one" /><div className="orbit orbit-two" />
              <div className="community-core"><Users size={34} /></div>
              <span className="orbit-node node-one"><Code2 size={17} /></span>
              <span className="orbit-node node-two"><MessageCircle size={17} /></span>
              <span className="orbit-node node-three"><LightbulbIcon /></span>
            </div>
            <div className="community-copy">
              <span className="eyebrow">جامعه‌ای برای ساختن</span>
              <h2>قرار نیست همه‌چیز را<br />تنهایی بسازی.</h2>
              <p>ایراکد برای ارتباط میان آدم‌هایی ساخته می‌شود که از یادگرفتن، پرسیدن و ساختن کنار هم لذت می‌برند.</p>
              <a href="#start" className="button button-light">آشنایی با جامعه <ArrowLeft size={16} /></a>
            </div>
          </div>
        </section>

        <section className="start-section section-wrap" id="start">
          <div className="start-card">
            <div className="start-orb" />
            <span className="eyebrow">قدم اول را بردار</span>
            <h2>چیز بعدی را <span>باهم می‌سازیم.</span></h2>
            <p>ایراکد تازه شروع شده است. مسیر ساخت این اکوسیستم را دنبال کن و در شکل‌دادن به آن سهم داشته باش.</p>
            <div className="start-actions">
              <button className="button button-primary button-large" onClick={copyCloneCommand}><Copy size={16} /> دریافت سورس پروژه</button>
              <a className="button button-outline button-large" href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer">مشاهده در گیت‌هاب <ExternalLink size={15} /></a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer section-wrap">
        <div className="footer-main"><Brand compact /><p>فضایی برای ساختن، یادگرفتن و پیش‌رفتن؛ کنار هم.</p></div>
        <div className="footer-links"><a href="#projects">پروژه‌ها</a><a href="#challenges">چالش‌ها</a><a href="#tools">ابزارها</a><a href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer">مخزن گیت‌هاب <ExternalLink size={13} /></a></div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} ایراکد</span><span>ساخته‌شده برای ذهن‌های کنجکاو <Sparkles size={13} /></span></div>
      </footer>

      {paletteOpen && (
        <div className="palette-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPaletteOpen(false); }}>
          <div className="command-palette" role="dialog" aria-modal="true" aria-label="جست‌وجو و رفتن به بخش‌ها">
            <div className="palette-input-wrap"><Search size={19} /><input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="دنبال چه چیزی می‌گردی؟" /><kbd>ESC</kbd><button onClick={() => setPaletteOpen(false)} aria-label="بستن"><X size={17} /></button></div>
            <div className="palette-caption">رفتن به بخش</div>
            {paletteItems.length ? paletteItems.map((item) => <button className="palette-result" key={item.href} onClick={() => goTo(item.href)}><span><Command size={16} />{item.label}</span><ArrowUpLeft size={15} /></button>) : <div className="palette-empty">موردی پیدا نشد.</div>}
            <div className="palette-footer"><span><kbd>↑</kbd><kbd>↓</kbd> انتخاب</span><span><kbd>Enter</kbd> رفتن به بخش</span></div>
          </div>
        </div>
      )}
      {toast && <div className="toast-message"><Check size={16} /> {toast}</div>}
    </div>
  );
}

function LightbulbIcon() {
  return <Sparkles size={17} />;
}

export default App;