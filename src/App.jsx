import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUpLeft, Bell,
  BookOpen, Braces, Check, CheckCircle2, ChevronDown, ChevronLeft,
  CircleHelp, Clock3, Code2, Copy, ExternalLink, FileCode2, FileJson,
  Filter, FolderGit2, Github, GraduationCap, Hash, House, Info,
  LayoutDashboard, Lightbulb, Link2, Menu, MessageSquare, Moon, Plus,
  RefreshCw, Search, Send, Settings2, ShieldCheck, Sparkles, Star,
  Sun, Terminal, Trash2, Trophy, Users, Wrench, X, Zap
} from "lucide-react";

const NAV = [
  { id: "dashboard", label: "نمای کلی", icon: LayoutDashboard, group: "فضای کار" },
  { id: "repositories", label: "مخزن‌ها و پروژه‌ها", icon: FolderGit2, group: "فضای کار" },
  { id: "challenges", label: "تمرین و چالش", icon: Trophy, group: "یادگیری" },
  { id: "learning", label: "مسیرهای یادگیری", icon: GraduationCap, group: "یادگیری" },
  { id: "toolbox", label: "جعبه‌ابزار توسعه", icon: Wrench, group: "ابزارها" },
  { id: "community", label: "جامعه", icon: Users, group: "ارتباط" },
  { id: "profile", label: "پروفایل من", icon: Settings2, group: "حساب کاربری" }
];

const CHALLENGES = [
  { id: "string-count", title: "شمارش واژه‌ها", level: "آسان", time: "۱۵ دقیقه", language: "Python", topic: "رشته‌ها", description: "تابعی بنویس که یک متن دریافت کند و تعداد تکرار هر واژه را برگرداند.", prompt: "تابع word_count(text) را پیاده‌سازی کن. خروجی باید یک دیکشنری باشد که کلیدهای آن واژه‌ها و مقدارها تعداد تکرار هر واژه است. تفاوت حروف بزرگ و کوچک را نادیده بگیر.", example: "ورودی: \"Code code is fun\"\nخروجی: {\"code\": 2, \"is\": 1, \"fun\": 1}", starter: "def word_count(text):\n    # کد خودت را اینجا بنویس\n    pass" },
  { id: "array-rotate", title: "چرخش آرایه", level: "متوسط", time: "۲۵ دقیقه", language: "JavaScript", topic: "آرایه‌ها", description: "عناصر یک آرایه را به اندازهٔ مشخص به سمت راست بچرخان.", prompt: "تابع rotateRight(items, steps) را بنویس. آرایه باید steps خانه به سمت راست بچرخد. ورودی خالی باید بدون خطا مدیریت شود.", example: "ورودی: [1, 2, 3, 4, 5] و steps=2\nخروجی: [4, 5, 1, 2, 3]", starter: "function rotateRight(items, steps) {\n  // کد خودت را اینجا بنویس\n}" },
  { id: "palindrome", title: "تشخیص متن وارونه‌خوان", level: "آسان", time: "۱۰ دقیقه", language: "Python", topic: "رشته‌ها", description: "بررسی کن آیا یک عبارت از دو سمت یکسان خوانده می‌شود یا نه.", prompt: "تابع is_palindrome(value) را بنویس. فاصله‌ها و بزرگی یا کوچکی حروف نباید در نتیجه اثر بگذارند.", example: "ورودی: \"Never odd or even\"\nخروجی: True", starter: "def is_palindrome(value):\n    # کد خودت را اینجا بنویس\n    pass" },
  { id: "unique-values", title: "حذف تکراری‌ها", level: "متوسط", time: "۲۰ دقیقه", language: "JavaScript", topic: "آرایه‌ها", description: "یک آرایه بساز که ترتیب اولین حضور عناصر را حفظ کند.", prompt: "تابع unique(items) را پیاده‌سازی کن. از حذف تکراری‌ها مطمئن شو و ترتیب اولین حضور هر عنصر را نگه دار.", example: "ورودی: [3, 1, 3, 2, 1]\nخروجی: [3, 1, 2]", starter: "function unique(items) {\n  // کد خودت را اینجا بنویس\n}" },
  { id: "binary-search", title: "جست‌وجوی دودویی", level: "پیشرفته", time: "۳۵ دقیقه", language: "Python", topic: "الگوریتم", description: "موقعیت یک مقدار را در آرایهٔ مرتب با جست‌وجوی دودویی پیدا کن.", prompt: "تابع binary_search(values, target) را بنویس. اگر مقدار پیدا نشد، عدد 1- را برگردان. پیچیدگی زمانی باید O(log n) باشد.", example: "ورودی: [1, 4, 7, 9, 12] و target=9\nخروجی: 3", starter: "def binary_search(values, target):\n    # کد خودت را اینجا بنویس\n    pass" }
];

const TRACKS = [
  { id: "web-foundation", title: "مبانی توسعهٔ وب", category: "توسعهٔ وب", level: "مقدماتی", duration: "۶ درس", description: "از ساختار صفحه تا استایل‌دهی و تعامل با جاوااسکریپت.", lessons: ["آشنایی با HTML و ساختار سند", "معناشناسی و دسترس‌پذیری", "مبانی CSS و چیدمان", "واکنش‌گرایی و طراحی موبایل", "مبانی JavaScript در مرورگر", "ساخت یک صفحهٔ تعاملی"] },
  { id: "python-path", title: "مسیر برنامه‌نویسی پایتون", category: "پایتون", level: "مقدماتی تا متوسط", duration: "۶ درس", description: "مفاهیم اصلی پایتون را با تمرین و پروژه یاد بگیر.", lessons: ["نصب و اجرای پایتون", "متغیرها و انواع داده", "شرط و حلقه", "تابع و محدودهٔ متغیرها", "ساختارهای داده", "کار با فایل و مدیریت خطا"] },
  { id: "git-team", title: "گیت و همکاری تیمی", category: "ابزار توسعه", level: "متوسط", duration: "۵ درس", description: "تاریخچهٔ تغییرات، شاخه‌ها و جریان همکاری را یاد بگیر.", lessons: ["Git چیست و چرا استفاده می‌شود؟", "ثبت تغییرات و تاریخچه", "شاخه و ادغام", "حل تعارض‌ها", "Pull Request و بازبینی کد"] }
];

const TOOLS = [
  { id: "json", label: "قالب‌بندی JSON", icon: FileJson, hint: "متن JSON را وارد کن تا مرتب و بررسی شود." },
  { id: "base64", label: "رمزگذاری Base64", icon: Braces, hint: "متن فارسی و انگلیسی را به Base64 تبدیل کن یا برعکس." },
  { id: "url", label: "کدگذاری نشانی", icon: Link2, hint: "متن یا نشانی را Encode یا Decode کن." },
  { id: "uuid", label: "ساخت شناسهٔ یکتا", icon: Hash, hint: "یک شناسهٔ تصادفی استاندارد بساز." },
  { id: "contrast", label: "بررسی کنتراست رنگ", icon: Activity, hint: "نسبت کنتراست دو رنگ را برای خوانایی بررسی کن." }
];

const STORAGE = {
  profile: "irakode.profile.v2",
  projects: "irakode.projects.v2",
  submissions: "irakode.submissions.v2",
  progress: "irakode.progress.v2",
  posts: "irakode.posts.v2",
  theme: "irakode.theme.v2"
};

function readStored(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function useStoredState(key, fallback) {
  const [value, setValue] = useState(() => readStored(key, fallback));
  useEffect(() => {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }, [key, value]);
  return [value, setValue];
}

function makeId() {
  return window.crypto && window.crypto.randomUUID
    ? window.crypto.randomUUID()
    : "local-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
}

function safeRepoFromUrl(value) {
  try {
    const url = new URL(value.trim());
    if (url.hostname.toLowerCase() !== "github.com") return null;
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length < 2) return null;
    return {
      owner: parts[0],
      name: parts[1].replace(/\.git$/i, ""),
      url: "https://github.com/" + parts[0] + "/" + parts[1].replace(/\.git$/i, "")
    };
  } catch {
    return null;
  }
}

async function copyText(value) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(value);
    return true;
  }
  const input = document.createElement("textarea");
  input.value = value;
  input.style.position = "fixed";
  input.style.opacity = "0";
  document.body.appendChild(input);
  input.select();
  const ok = document.execCommand("copy");
  input.remove();
  return ok;
}

function encodeBase64Utf8(value) {
  const bytes = new TextEncoder().encode(value);
  let binary = "";
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return btoa(binary);
}

function decodeBase64Utf8(value) {
  const binary = atob(value.trim());
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function colorLuminance(hex) {
  const value = hex.replace("#", "");
  if (!/^[0-9a-fA-F]{6}$/.test(value)) throw new Error("رنگ باید با قالب #RRGGBB وارد شود.");
  const channels = [0, 2, 4].map((index) => parseInt(value.slice(index, index + 2), 16) / 255);
  const linear = channels.map((channel) => channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function Brand({ small = false }) {
  return (
    <a className={"brand" + (small ? " brand-small" : "")} href="#dashboard" aria-label="ایراکد">
      <img src={import.meta.env.BASE_URL + "irakode-mark.svg"} alt="" />
      <span><strong>IRAKODE</strong><small>فضای کار توسعه‌دهندگان</small></span>
    </a>
  );
}

function PageHeader({ eyebrow, title, description, actions }) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-heading-actions">{actions}</div>}
    </div>
  );
}

function EmptyState({ icon: Icon = FolderGit2, title, description, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon"><Icon size={22} /></span>
      <strong>{title}</strong>
      <p>{description}</p>
      {action}
    </div>
  );
}

function App() {
  const [profile, setProfile] = useStoredState(STORAGE.profile, { name: "توسعه‌دهنده", handle: "", bio: "در حال ساختن چیزهای تازه." });
  const [projects, setProjects] = useStoredState(STORAGE.projects, []);
  const [submissions, setSubmissions] = useStoredState(STORAGE.submissions, []);
  const [progress, setProgress] = useStoredState(STORAGE.progress, {});
  const [posts, setPosts] = useStoredState(STORAGE.posts, []);
  const [theme, setTheme] = useStoredState(STORAGE.theme, "dark");
  const [view, setView] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return NAV.some((item) => item.id === hash) ? hash : "dashboard";
  });
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [toast, setToast] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [projectDialog, setProjectDialog] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: "", description: "", url: "" });
  const [repoQuery, setRepoQuery] = useState("react language:typescript");
  const [repoResults, setRepoResults] = useState([]);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState("");
  const [challengeFilter, setChallengeFilter] = useState("همه");
  const [selectedChallenge, setSelectedChallenge] = useState(CHALLENGES[0].id);
  const [challengeCode, setChallengeCode] = useState(CHALLENGES[0].starter);
  const [postText, setPostText] = useState("");
  const [profileForm, setProfileForm] = useState(profile);
  const [toolId, setToolId] = useState("json");
  const [toolInput, setToolInput] = useState('{\n  "name": "IRAKODE",\n  "language": "fa"\n}');
  const [toolOutput, setToolOutput] = useState("");
  const [toolError, setToolError] = useState("");
  const [colorA, setColorA] = useState("#7965F1");
  const [colorB, setColorB] = useState("#FFFFFF");

  const activeNav = NAV.find((item) => item.id === view) || NAV[0];
  const currentChallenge = CHALLENGES.find((item) => item.id === selectedChallenge) || CHALLENGES[0];
  const commandResults = useMemo(() => {
    const q = commandQuery.trim().toLocaleLowerCase("fa");
    return NAV.filter((item) => !q || (item.label + item.group).toLocaleLowerCase("fa").includes(q));
  }, [commandQuery]);
  const filteredChallenges = useMemo(() => {
    return CHALLENGES.filter((item) => challengeFilter === "همه" || item.topic === challengeFilter);
  }, [challengeFilter]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (NAV.some((item) => item.id === hash)) setView(hash);
    };
    const onKeyDown = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen(true);
      }
      if (event.key === "Escape") {
        setCommandOpen(false);
        setProjectDialog(false);
        setMobileSidebar(false);
      }
    };
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    document.title = activeNav.label + " | ایراکد";
  }, [activeNav.label]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = (id) => {
    setView(id);
    setMobileSidebar(false);
    setCommandOpen(false);
    window.location.hash = id;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const runGitHubSearch = async (event) => {
    event.preventDefault();
    const query = repoQuery.trim();
    if (!query) {
      setRepoError("عبارت جست‌وجو را وارد کن.");
      return;
    }
    setRepoLoading(true);
    setRepoError("");
    setRepoResults([]);
    try {
      const response = await fetch("https://api.github.com/search/repositories?q=" + encodeURIComponent(query) + "&sort=stars&order=desc&per_page=12", {
        headers: { Accept: "application/vnd.github+json" }
      });
      if (!response.ok) {
        if (response.status === 403 || response.status === 429) throw new Error("محدودیت موقت درخواست GitHub رخ داده است. کمی بعد دوباره امتحان کن.");
        throw new Error("جست‌وجوی GitHub با خطا روبه‌رو شد. وضعیت اتصال را بررسی کن.");
      }
      const data = await response.json();
      setRepoResults(Array.isArray(data.items) ? data.items : []);
      if (!data.items?.length) setRepoError("مخزنی با این عبارت پیدا نشد.");
    } catch (error) {
      setRepoError(error.message || "دریافت اطلاعات ممکن نشد.");
    } finally {
      setRepoLoading(false);
    }
  };

  const addProject = (event) => {
    event.preventDefault();
    const name = projectForm.name.trim();
    if (!name) {
      setToast("نام پروژه را وارد کن.");
      return;
    }
    const parsed = projectForm.url.trim() ? safeRepoFromUrl(projectForm.url) : null;
    if (projectForm.url.trim() && !parsed) {
      setToast("نشانی باید یک مخزن معتبر GitHub باشد.");
      return;
    }
    const item = {
      id: makeId(),
      name,
      description: projectForm.description.trim() || "بدون توضیح",
      url: parsed?.url || "",
      owner: parsed?.owner || "",
      createdAt: new Date().toISOString()
    };
    setProjects((current) => [item, ...current]);
    setProjectForm({ name: "", description: "", url: "" });
    setProjectDialog(false);
    setToast("پروژه به فهرست شخصی این مرورگر اضافه شد.");
  };

  const saveGitHubProject = (repo) => {
    if (projects.some((item) => item.url === repo.html_url)) {
      setToast("این مخزن قبلاً به فهرستت اضافه شده است.");
      return;
    }
    setProjects((current) => [{
      id: makeId(),
      name: repo.full_name,
      description: repo.description || "بدون توضیح",
      url: repo.html_url,
      owner: repo.owner?.login || "",
      createdAt: new Date().toISOString()
    }, ...current]);
    setToast("مخزن عمومی به فهرست شخصی اضافه شد.");
  };

  const deleteProject = (id) => {
    setProjects((current) => current.filter((item) => item.id !== id));
    setToast("مورد از فهرست شخصی حذف شد.");
  };

  const submitChallenge = (event) => {
    event.preventDefault();
    if (!challengeCode.trim()) {
      setToast("پاسخ یا کدت را وارد کن.");
      return;
    }
    setSubmissions((current) => [{
      id: makeId(),
      challengeId: currentChallenge.id,
      challengeTitle: currentChallenge.title,
      code: challengeCode,
      createdAt: new Date().toISOString()
    }, ...current]);
    setToast("پاسخ روی همین دستگاه ذخیره شد؛ هنوز داوری خودکار فعال نیست.");
  };

  const toggleLesson = (trackId, lessonIndex) => {
    const key = trackId + ":" + lessonIndex;
    setProgress((current) => ({ ...current, [key]: !current[key] }));
  };

  const publishPost = (event) => {
    event.preventDefault();
    if (!postText.trim()) return;
    setPosts((current) => [{
      id: makeId(),
      text: postText.trim(),
      author: profile.name || "توسعه‌دهنده",
      createdAt: new Date().toISOString()
    }, ...current]);
    setPostText("");
    setToast("یادداشت در برد محلی این مرورگر ثبت شد.");
  };

  const saveProfile = (event) => {
    event.preventDefault();
    setProfile(profileForm);
    setToast("پروفایل این مرورگر به‌روزرسانی شد.");
  };

  const runTool = () => {
    setToolError("");
    setToolOutput("");
    try {
      let result = "";
      if (toolId === "json") {
        result = JSON.stringify(JSON.parse(toolInput), null, 2);
      } else if (toolId === "base64") {
        result = encodeBase64Utf8(toolInput);
      } else if (toolId === "url") {
        result = encodeURIComponent(toolInput);
      } else if (toolId === "uuid") {
        result = window.crypto?.randomUUID ? window.crypto.randomUUID() : makeId();
      } else if (toolId === "contrast") {
        const first = colorLuminance(colorA);
        const second = colorLuminance(colorB);
        const ratio = (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
        result = "نسبت کنتراست: " + ratio.toFixed(2) + ":1\n";
        result += ratio >= 7 ? "نتیجه: مناسب سطح AAA برای متن معمولی" : ratio >= 4.5 ? "نتیجه: مناسب سطح AA برای متن معمولی" : ratio >= 3 ? "نتیجه: مناسب متن بزرگ در سطح AA" : "نتیجه: کنتراست کافی نیست";
      }
      setToolOutput(result);
    } catch (error) {
      setToolError(toolId === "json" ? "JSON معتبر نیست: " + error.message : "ورودی قابل پردازش نیست: " + error.message);
    }
  };

  const decodeBase64 = () => {
    setToolError("");
    try { setToolOutput(decodeBase64Utf8(toolInput)); }
    catch (error) { setToolOutput(""); setToolError("رشتهٔ Base64 معتبر یا UTF-8 نیست."); }
  };

  const decodeUrl = () => {
    setToolError("");
    try { setToolOutput(decodeURIComponent(toolInput)); }
    catch { setToolOutput(""); setToolError("کدگذاری نشانی معتبر نیست."); }
  };

  const copyOutput = async () => {
    if (!toolOutput) return;
    try {
      await copyText(toolOutput);
      setToast("خروجی کپی شد.");
    } catch {
      setToast("کپی خودکار ممکن نشد؛ خروجی را انتخاب و کپی کن.");
    }
  };

  const formatDate = (value) => {
    try {
      return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
    } catch {
      return "زمان نامشخص";
    }
  };

  const totalLessons = TRACKS.reduce((sum, track) => sum + track.lessons.length, 0);
  const completedLessons = Object.values(progress).filter(Boolean).length;
  const completedChallenges = new Set(submissions.map((item) => item.challengeId)).size;

  const renderDashboard = () => (
    <>
      <PageHeader eyebrow="فضای توسعهٔ تو" title={"سلام، " + (profile.name || "توسعه‌دهنده")} description="اینجا می‌توانی پروژه‌ها، تمرین‌ها و مسیر یادگیری‌ات را از یک نقطه دنبال کنی." actions={<button className="button button-primary" onClick={() => setProjectDialog(true)}><Plus size={16} /> پروژهٔ تازه</button>} />
      <div className="welcome-panel">
        <div className="welcome-content">
          <div className="welcome-label"><span className="status-dot" /> فضای شخصی فعال</div>
          <h2>از یک خط کد،<br /><span>یک مسیر تازه شروع می‌شود.</span></h2>
          <p>مخزن‌ها را جمع‌آوری کن، تمرین‌ها را تحویل بده و آموخته‌هایت را مرحله‌به‌مرحله ثبت کن.</p>
          <div className="welcome-actions">
            <button className="button button-on-dark" onClick={() => navigate("repositories")}>رفتن به پروژه‌ها <ArrowLeft size={15} /></button>
            <button className="button button-ghost-light" onClick={() => navigate("challenges")}>شروع تمرین <ArrowLeft size={15} /></button>
          </div>
        </div>
        <div className="welcome-art" aria-hidden="true">
          <div className="welcome-orbit orbit-a" /><div className="welcome-orbit orbit-b" />
          <div className="welcome-symbol"><img src={import.meta.env.BASE_URL + "irakode-mark.svg"} alt="" /></div>
          <span className="welcome-chip chip-a"><Code2 size={16} /> ساخت</span>
          <span className="welcome-chip chip-b"><GraduationCap size={16} /> یادگیری</span>
          <span className="welcome-chip chip-c"><Users size={16} /> همکاری</span>
        </div>
      </div>

      <div className="stats-grid">
        <article className="stat-card"><span className="stat-icon purple"><FolderGit2 size={18} /></span><div><strong>{projects.length.toLocaleString("fa-IR")}</strong><span>پروژهٔ شخصی</span></div><small>در این مرورگر</small></article>
        <article className="stat-card"><span className="stat-icon cyan"><FileCode2 size={18} /></span><div><strong>{submissions.length.toLocaleString("fa-IR")}</strong><span>پاسخ ذخیره‌شده</span></div><small>ثبت‌شده تا امروز</small></article>
        <article className="stat-card"><span className="stat-icon amber"><Trophy size={18} /></span><div><strong>{completedChallenges.toLocaleString("fa-IR")}</strong><span>چالش تمرین‌شده</span></div><small>حداقل یک ارسال</small></article>
        <article className="stat-card"><span className="stat-icon green"><BookOpen size={18} /></span><div><strong>{completedLessons.toLocaleString("fa-IR")} / {totalLessons.toLocaleString("fa-IR")}</strong><span>درس تکمیل‌شده</span></div><small>مسیرهای یادگیری</small></article>
      </div>

      <div className="dashboard-grid">
        <section className="surface-card dashboard-main-card">
          <div className="card-heading"><div><span className="eyebrow">شروع سریع</span><h3>امروز روی چه چیزی کار کنیم؟</h3></div><Sparkles size={18} /></div>
          <div className="quick-grid">
            <button className="quick-action" onClick={() => navigate("repositories")}><span className="quick-icon violet"><Github size={19} /></span><strong>جست‌وجوی مخزن</strong><small>پروژه‌های عمومی GitHub</small><ArrowLeft size={15} /></button>
            <button className="quick-action" onClick={() => navigate("challenges")}><span className="quick-icon amber"><Trophy size={19} /></span><strong>حل یک تمرین</strong><small>تمرین‌های برنامه‌نویسی</small><ArrowLeft size={15} /></button>
            <button className="quick-action" onClick={() => navigate("toolbox")}><span className="quick-icon cyan"><Wrench size={19} /></span><strong>استفاده از ابزارها</strong><small>JSON، Base64 و بیشتر</small><ArrowLeft size={15} /></button>
            <button className="quick-action" onClick={() => navigate("learning")}><span className="quick-icon green"><GraduationCap size={19} /></span><strong>ادامهٔ یادگیری</strong><small>مسیرهای آموزشی</small><ArrowLeft size={15} /></button>
          </div>
        </section>

        <section className="surface-card activity-card">
          <div className="card-heading"><div><span className="eyebrow">آخرین فعالیت</span><h3>رد پای کارها</h3></div><Activity size={18} /></div>
          <div className="activity-list">
            {submissions.slice(0, 3).map((item) => <div className="activity-row" key={item.id}><span className="activity-bullet violet" /><div><strong>ثبت پاسخ: {item.challengeTitle}</strong><small>{formatDate(item.createdAt)}</small></div></div>)}
            {projects.slice(0, 2).map((item) => <div className="activity-row" key={item.id}><span className="activity-bullet cyan" /><div><strong>افزودن پروژه: {item.name}</strong><small>{formatDate(item.createdAt)}</small></div></div>)}
            {!submissions.length && !projects.length && <div className="activity-empty"><Clock3 size={20} /><span>هنوز فعالیتی ثبت نشده است.</span><small>با افزودن اولین پروژه یا ثبت یک پاسخ، این بخش به‌روز می‌شود.</small></div>}
          </div>
        </section>
      </div>
      <div className="local-notice"><Info size={16} /><span>اطلاعات فضای شخصی فعلاً در حافظهٔ همین مرورگر ذخیره می‌شود و بین دستگاه‌ها همگام نیست.</span></div>
    </>
  );

  const renderRepositories = () => (
    <>
      <PageHeader eyebrow="کد و همکاری" title="مخزن‌ها و پروژه‌ها" description="پروژه‌های شخصی‌ات را فهرست کن و مخزن‌های عمومی GitHub را به‌صورت زنده جست‌وجو کن." actions={<button className="button button-primary" onClick={() => setProjectDialog(true)}><Plus size={16} /> افزودن پروژه</button>} />
      <section className="surface-card repo-search-panel">
        <div className="card-heading"><div><span className="eyebrow">کشف متن‌باز</span><h3>جست‌وجوی مخزن‌های عمومی</h3></div><Github size={21} /></div>
        <form className="search-form" onSubmit={runGitHubSearch}>
          <label className="field-with-icon"><Search size={17} /><input value={repoQuery} onChange={(event) => setRepoQuery(event.target.value)} placeholder="مثلاً react language:typescript" /></label>
          <button className="button button-primary" type="submit" disabled={repoLoading}>{repoLoading ? <RefreshCw className="spin" size={16} /> : <Search size={16} />} جست‌وجو در GitHub</button>
        </form>
        <div className="search-examples"><span>جست‌وجوهای پیشنهادی:</span><button onClick={() => setRepoQuery("next.js language:typescript")}>Next.js</button><button onClick={() => setRepoQuery("django language:python")}>Django</button><button onClick={() => setRepoQuery("vite stars:>1000")}>Vite محبوب</button></div>
        {repoError && <div className="inline-message"><Info size={15} />{repoError}</div>}
        {repoLoading && <div className="loading-line"><span /> در حال دریافت نتایج از GitHub…</div>}
        {repoResults.length > 0 && <div className="github-results">
          <div className="subsection-title"><strong>نتایج جست‌وجو</strong><span>{repoResults.length.toLocaleString("fa-IR")} مخزن</span></div>
          {repoResults.map((repo) => <article className="github-result" key={repo.id}>
            <div className="repo-result-icon"><Github size={18} /></div>
            <div className="repo-result-info"><a href={repo.html_url} target="_blank" rel="noreferrer">{repo.full_name} <ExternalLink size={12} /></a><p>{repo.description || "این مخزن توضیحی ثبت نکرده است."}</p><div className="repo-result-meta"><span><Star size={13} /> {Number(repo.stargazers_count || 0).toLocaleString("en-US")}</span><span>{repo.language || "زبان نامشخص"}</span><span>{repo.license?.spdx_id || "مجوز ثبت‌نشده"}</span></div></div>
            <button className="button button-secondary button-small" onClick={() => saveGitHubProject(repo)}><Plus size={14} /> ذخیره در فهرست</button>
          </article>)}
        </div>}
      </section>
      <section className="content-section">
        <div className="section-title-row"><div><span className="eyebrow">فهرست محلی</span><h2>پروژه‌های من</h2></div><span className="count-pill">{projects.length.toLocaleString("fa-IR")} مورد</span></div>
        {projects.length ? <div className="project-list">
          {projects.map((item) => <article className="project-card" key={item.id}>
            <span className="project-icon"><FolderGit2 size={19} /></span>
            <div className="project-info"><strong>{item.name}</strong><p>{item.description}</p><small>{item.owner ? "GitHub / " + item.owner : "پروژهٔ شخصی"} · {formatDate(item.createdAt)}</small></div>
            <div className="project-actions">{item.url && <a className="icon-action" href={item.url} target="_blank" rel="noreferrer" aria-label="باز کردن مخزن"><ExternalLink size={16} /></a>}<button className="icon-action danger" onClick={() => deleteProject(item.id)} aria-label="حذف از فهرست"><Trash2 size={16} /></button></div>
          </article>)}
        </div> : <EmptyState icon={FolderGit2} title="فهرست پروژه‌ها خالی است" description="یک پروژه به‌صورت دستی اضافه کن یا از نتایج GitHub آن را ذخیره کن." action={<button className="button button-primary" onClick={() => setProjectDialog(true)}><Plus size={15} /> افزودن اولین پروژه</button>} />}
      </section>
      <div className="local-notice"><ShieldCheck size={16} /><span>جست‌وجو از API عمومی GitHub انجام می‌شود. افزودن پروژه فقط فهرست شخصی این مرورگر را تغییر می‌دهد؛ ساخت مخزن جدید باید در حساب GitHub انجام شود.</span><a href="https://github.com/new" target="_blank" rel="noreferrer">ساخت مخزن در GitHub <ExternalLink size={13} /></a></div>
    </>
  );

  const renderChallenges = () => (
    <>
      <PageHeader eyebrow="تمرین و سنجش مهارت" title="چالش‌های برنامه‌نویسی" description="مسئله را بخوان، راه‌حل خودت را بنویس و نسخه‌های ارسالی را در فضای شخصی نگه دار." />
      <div className="challenge-layout">
        <section className="surface-card challenge-list-card">
          <div className="card-heading"><div><span className="eyebrow">بانک تمرین</span><h3>انتخاب تمرین</h3></div><Trophy size={19} /></div>
          <div className="filter-chips">{["همه", "رشته‌ها", "آرایه‌ها", "الگوریتم"].map((item) => <button key={item} className={challengeFilter === item ? "filter-chip active" : "filter-chip"} onClick={() => setChallengeFilter(item)}>{item}</button>)}</div>
          <div className="challenge-list">
            {filteredChallenges.map((item) => <button key={item.id} className={"challenge-list-item" + (selectedChallenge === item.id ? " selected" : "")} onClick={() => { setSelectedChallenge(item.id); setChallengeCode(item.starter); }}>
              <span className="challenge-list-icon"><Code2 size={17} /></span><span className="challenge-list-text"><strong>{item.title}</strong><small>{item.language} · {item.time}</small></span><span className={"level-tag level-" + (item.level === "آسان" ? "easy" : item.level === "متوسط" ? "medium" : "hard")}>{item.level}</span>
            </button>)}
          </div>
        </section>
        <section className="surface-card challenge-workspace">
          <div className="challenge-workspace-head"><div><span className="eyebrow">{currentChallenge.language} · {currentChallenge.topic}</span><h2>{currentChallenge.title}</h2></div><span className="level-tag level-medium">{currentChallenge.level}</span></div>
          <p className="challenge-description">{currentChallenge.description}</p>
          <div className="problem-box"><strong>صورت مسئله</strong><p>{currentChallenge.prompt}</p><pre>{currentChallenge.example}</pre></div>
          <form onSubmit={submitChallenge} className="answer-form">
            <div className="editor-label"><span><FileCode2 size={15} /> محیط نوشتن پاسخ</span><span>{currentChallenge.language}</span></div>
            <textarea className="code-editor" dir="ltr" spellCheck="false" value={challengeCode} onChange={(event) => setChallengeCode(event.target.value)} aria-label="کد پاسخ تمرین" />
            <div className="answer-actions"><span>پاسخ در مرورگر ذخیره می‌شود؛ اجرای امن و داوری خودکار هنوز متصل نیست.</span><button className="button button-primary" type="submit"><Check size={15} /> ثبت پاسخ</button></div>
          </form>
          <div className="submission-history"><div className="subsection-title"><strong>ارسال‌های قبلی این تمرین</strong><span>{submissions.filter((item) => item.challengeId === currentChallenge.id).length.toLocaleString("fa-IR")} ارسال</span></div>
            {submissions.filter((item) => item.challengeId === currentChallenge.id).slice(0, 4).map((item) => <div className="submission-row" key={item.id}><span><CheckCircle2 size={15} /> ذخیره‌شده</span><small>{formatDate(item.createdAt)}</small><button className="text-button" onClick={() => setChallengeCode(item.code)}>بازگردانی کد</button></div>)}
            {!submissions.some((item) => item.challengeId === currentChallenge.id) && <p className="muted-small">هنوز پاسخی برای این تمرین ثبت نکرده‌ای.</p>}
          </div>
        </section>
      </div>
    </>
  );

  const renderLearning = () => (
    <>
      <PageHeader eyebrow="یادگیری پیوسته" title="مسیرهای یادگیری" description="درس‌ها را به ترتیب پیش ببر و پیشرفت هر مسیر را برای خودت ثبت کن." />
      <div className="learning-summary surface-card"><div className="learning-summary-icon"><GraduationCap size={23} /></div><div><strong>{completedLessons.toLocaleString("fa-IR")} از {totalLessons.toLocaleString("fa-IR")} درس تکمیل شده</strong><p>پیشرفت در این مرورگر نگه‌داری می‌شود.</p></div><div className="progress-track"><span style={{ width: (totalLessons ? completedLessons / totalLessons * 100 : 0) + "%" }} /></div><b>{Math.round(totalLessons ? completedLessons / totalLessons * 100 : 0).toLocaleString("fa-IR")}%</b></div>
      <div className="track-grid">
        {TRACKS.map((track) => {
          const done = track.lessons.filter((lesson, index) => progress[track.id + ":" + index]).length;
          const percent = Math.round(done / track.lessons.length * 100);
          return <article className="track-card surface-card" key={track.id}>
            <div className="track-top"><span className="track-icon"><BookOpen size={20} /></span><span className="count-pill">{track.duration}</span></div>
            <span className="eyebrow">{track.category} · {track.level}</span>
            <h3>{track.title}</h3><p>{track.description}</p>
            <div className="track-progress-label"><span>پیشرفت مسیر</span><strong>{percent.toLocaleString("fa-IR")}%</strong></div>
            <div className="progress-track"><span style={{ width: percent + "%" }} /></div>
            <div className="lesson-list">
              {track.lessons.map((lesson, index) => {
                const doneLesson = !!progress[track.id + ":" + index];
                return <button className={"lesson-row" + (doneLesson ? " lesson-done" : "")} key={lesson} onClick={() => toggleLesson(track.id, index)}>
                  <span className="lesson-check">{doneLesson && <Check size={13} />}</span><span>{lesson}</span><small>{doneLesson ? "تکمیل شد" : "علامت‌گذاری"}</small>
                </button>;
              })}
            </div>
          </article>;
        })}
      </div>
    </>
  );

  const renderToolbox = () => {
    const selectedTool = TOOLS.find((item) => item.id === toolId) || TOOLS[0];
    const ToolIcon = selectedTool.icon;
    return (
      <>
        <PageHeader eyebrow="ابزارهای کوچک، کارهای سریع" title="جعبه‌ابزار توسعه" description="چند ابزار کاربردی برای قالب‌بندی داده، تبدیل متن و بررسی رنگ؛ همه در مرورگر و بدون ارسال ورودی به سرور." />
        <div className="toolbox-layout">
          <aside className="surface-card tool-menu"><div className="card-heading"><div><span className="eyebrow">ابزارها</span><h3>انتخاب ابزار</h3></div><Wrench size={18} /></div>
            {TOOLS.map((tool) => { const Icon = tool.icon; return <button key={tool.id} className={"tool-menu-item" + (toolId === tool.id ? " active" : "")} onClick={() => { setToolId(tool.id); setToolOutput(""); setToolError(""); }}><Icon size={17} /><span>{tool.label}</span><ChevronLeft size={15} /></button>; })}
          </aside>
          <section className="surface-card tool-workspace">
            <div className="tool-workspace-title"><span className="tool-large-icon"><ToolIcon size={21} /></span><div><h2>{selectedTool.label}</h2><p>{selectedTool.hint}</p></div></div>
            {toolId === "contrast" ? <div className="color-inputs">
              <label>رنگ اول <span><input type="color" value={colorA} onChange={(event) => setColorA(event.target.value)} /><input value={colorA} onChange={(event) => setColorA(event.target.value)} /></span></label>
              <label>رنگ دوم <span><input type="color" value={colorB} onChange={(event) => setColorB(event.target.value)} /><input value={colorB} onChange={(event) => setColorB(event.target.value)} /></span></label>
              <div className="contrast-preview" style={{ background: colorB, color: colorA }}><strong>نمونهٔ متن</strong><span>خوانایی ترکیب رنگ انتخابی</span></div>
            </div> : <textarea className="tool-input" dir={toolId === "json" ? "ltr" : "auto"} spellCheck="false" value={toolInput} onChange={(event) => { setToolInput(event.target.value); setToolError(""); }} placeholder="ورودی را اینجا بنویس…" />}
            <div className="tool-actions">
              {toolId === "base64" ? <><button className="button button-primary" onClick={runTool}>تبدیل به Base64 <ArrowLeft size={15} /></button><button className="button button-secondary" onClick={decodeBase64}>تبدیل از Base64</button></> :
                toolId === "url" ? <><button className="button button-primary" onClick={runTool}>کدگذاری <ArrowLeft size={15} /></button><button className="button button-secondary" onClick={decodeUrl}>بازگشایی کدگذاری</button></> :
                <button className="button button-primary" onClick={runTool}>{toolId === "uuid" ? "ساخت شناسه" : toolId === "contrast" ? "محاسبهٔ کنتراست" : "قالب‌بندی و بررسی"} <ArrowLeft size={15} /></button>}
              <button className="button button-secondary" onClick={() => { setToolInput(""); setToolOutput(""); setToolError(""); }}>پاک کردن</button>
            </div>
            {toolError && <div className="tool-error"><Info size={15} />{toolError}</div>}
            {toolOutput && <div className="tool-output-wrap"><div className="editor-label"><span><CheckCircle2 size={15} /> خروجی</span><button className="text-button" onClick={copyOutput}><Copy size={14} /> کپی خروجی</button></div><pre className="tool-output" dir={toolId === "contrast" ? "rtl" : "ltr"}>{toolOutput}</pre></div>}
            <div className="tool-privacy"><ShieldCheck size={15} /> پردازش در همین مرورگر انجام می‌شود و ورودی به IRAKODE ارسال نمی‌شود.</div>
          </section>
        </div>
      </>
    );
  };

  const renderCommunity = () => (
    <>
      <PageHeader eyebrow="گفت‌وگو و همراهی" title="جامعهٔ توسعه‌دهندگان" description="یادداشت‌ها و ایده‌هایت را در برد شخصی نگه دار. انتشار عمومی و گفت‌وگوی بین کاربران در مرحلهٔ اتصال سرویس قرار دارد." />
      <div className="community-layout">
        <section className="surface-card composer-card">
          <div className="card-heading"><div><span className="eyebrow">برد یادداشت شخصی</span><h3>چیزی برای ثبت داری؟</h3></div><MessageSquare size={19} /></div>
          <form onSubmit={publishPost}>
            <div className="composer-user"><span className="user-avatar">{(profile.name || "ت").slice(0, 1)}</span><div><strong>{profile.name || "توسعه‌دهنده"}</strong><small>یادداشت محلی</small></div></div>
            <textarea value={postText} onChange={(event) => setPostText(event.target.value)} placeholder="یک نکته، ایده یا تجربهٔ برنامه‌نویسی بنویس…" maxLength={1200} />
            <div className="composer-footer"><span>{postText.length.toLocaleString("fa-IR")} / ۱۲۰۰ نویسه</span><button className="button button-primary" type="submit" disabled={!postText.trim()}><Send size={15} /> ثبت یادداشت</button></div>
          </form>
        </section>
        <section className="community-feed">
          <div className="section-title-row"><div><span className="eyebrow">یادداشت‌های تو</span><h2>برد شخصی</h2></div><span className="count-pill">{posts.length.toLocaleString("fa-IR")} یادداشت</span></div>
          {posts.length ? posts.map((post) => <article className="surface-card post-card" key={post.id}><div className="post-head"><span className="user-avatar">{(post.author || "ت").slice(0, 1)}</span><div><strong>{post.author}</strong><small>{formatDate(post.createdAt)}</small></div><button className="icon-action danger" onClick={() => setPosts((current) => current.filter((item) => item.id !== post.id))} aria-label="حذف یادداشت"><Trash2 size={15} /></button></div><p>{post.text}</p></article>) : <EmptyState icon={MessageSquare} title="هنوز یادداشتی نداری" description="اولین ایده یا تجربه‌ات را در فرم بالا بنویس." />}
        </section>
      </div>
      <div className="local-notice"><Info size={16} /><span>این برد یک فضای یادداشت محلی است، نه شبکهٔ اجتماعی عمومی. برای انتشار عمومی، حساب کاربری و Backend مشترک باید راه‌اندازی شود.</span></div>
    </>
  );

  const renderProfile = () => (
    <>
      <PageHeader eyebrow="حساب کاربری محلی" title="پروفایل من" description="اطلاعات نمایشی و تنظیمات این مرورگر را مدیریت کن. این بخش هنوز حساب احراز هویت‌شده نیست." />
      <div className="profile-layout">
        <section className="surface-card profile-card">
          <div className="profile-cover"><div className="profile-avatar-large">{(profile.name || "ت").slice(0, 1)}</div></div>
          <div className="profile-intro"><h2>{profile.name || "توسعه‌دهنده"}</h2><span>@{profile.handle || "نام‌کاربری-ثبت‌نشده"}</span><p>{profile.bio || "هنوز توضیحی ثبت نشده است."}</p></div>
          <div className="profile-stats"><div><strong>{projects.length.toLocaleString("fa-IR")}</strong><span>پروژه</span></div><div><strong>{submissions.length.toLocaleString("fa-IR")}</strong><span>ارسال</span></div><div><strong>{completedLessons.toLocaleString("fa-IR")}</strong><span>درس</span></div></div>
        </section>
        <section className="surface-card profile-form-card">
          <div className="card-heading"><div><span className="eyebrow">اطلاعات نمایشی</span><h3>ویرایش پروفایل</h3></div><Settings2 size={19} /></div>
          <form className="profile-form" onSubmit={saveProfile}>
            <label>نام نمایشی<input value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} maxLength={50} /></label>
            <label>نام کاربری دلخواه<input dir="ltr" value={profileForm.handle} onChange={(event) => setProfileForm((current) => ({ ...current, handle: event.target.value.replace(/[^a-zA-Z0-9_-]/g, "") }))} maxLength={30} placeholder="your-handle" /></label>
            <label>دربارهٔ من<textarea value={profileForm.bio} onChange={(event) => setProfileForm((current) => ({ ...current, bio: event.target.value }))} maxLength={180} /></label>
            <button className="button button-primary" type="submit"><Check size={15} /> ذخیرهٔ تغییرات</button>
          </form>
          <div className="theme-setting"><div><strong>ظاهر برنامه</strong><small>حالت نمایش مورد علاقه‌ات را انتخاب کن.</small></div><div className="theme-switch"><button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}><Moon size={15} /> تیره</button><button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}><Sun size={15} /> روشن</button></div></div>
        </section>
      </div>
      <div className="local-notice"><ShieldCheck size={16} /><span>نام، توضیحات، پروژه‌ها و پیشرفت‌ها در حافظهٔ مرورگر ذخیره می‌شوند. رمز عبور یا اطلاعات حساس را در این نسخه وارد نکن.</span></div>
    </>
  );

  const renderPage = () => {
    switch (view) {
      case "repositories": return renderRepositories();
      case "challenges": return renderChallenges();
      case "learning": return renderLearning();
      case "toolbox": return renderToolbox();
      case "community": return renderCommunity();
      case "profile": return renderProfile();
      default: return renderDashboard();
    }
  };

  return (
    <div className="app-frame" data-theme={theme}>
      {mobileSidebar && <button className="sidebar-backdrop" onClick={() => setMobileSidebar(false)} aria-label="بستن فهرست" />}
      <aside className={"sidebar" + (mobileSidebar ? " sidebar-open" : "")}>
        <div className="sidebar-brand"><Brand /></div>
        <div className="workspace-switch"><span className="workspace-avatar">I</span><span><strong>فضای شخصی</strong><small>حساب محلی این دستگاه</small></span><ChevronDown size={15} /></div>
        <nav className="side-nav" aria-label="فهرست اصلی">
          {["فضای کار", "یادگیری", "ابزارها", "ارتباط", "حساب کاربری"].map((group) => <div className="nav-group" key={group}>
            <span className="nav-group-title">{group}</span>
            {NAV.filter((item) => item.group === group).map((item) => {
              const Icon = item.icon;
              return <button key={item.id} className={"nav-item" + (view === item.id ? " active" : "")} onClick={() => navigate(item.id)}><Icon size={17} /><span>{item.label}</span>{view === item.id && <span className="nav-active-mark" />}</button>;
            })}
          </div>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span className="help-icon"><CircleHelp size={17} /></span><div><strong>ایراکد در حال ساخت است</strong><small>نسخهٔ اولیهٔ قابل استفاده</small></div></div>
          <a className="github-link" href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer"><Github size={16} /> مخزن پروژه در GitHub <ExternalLink size={12} /></a>
          <div className="sidebar-footer"><span>IRAKODE</span><span>نسخهٔ ۰٫۲٫۰</span></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-start">
            <button className="mobile-nav-trigger" onClick={() => setMobileSidebar(true)} aria-label="باز کردن فهرست"><Menu size={19} /></button>
            <div className="breadcrumb"><span>ایراکد</span><ChevronLeft size={14} /><strong>{activeNav.label}</strong></div>
          </div>
          <div className="topbar-actions">
            <button className="top-search" onClick={() => { setCommandQuery(""); setCommandOpen(true); }}><Search size={16} /><span>جست‌وجوی سریع</span><kbd>Ctrl K</kbd></button>
            <button className="top-icon-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label="تغییر پوسته">{theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}</button>
            <button className="top-icon-button" onClick={() => setToast("اعلان تازه‌ای وجود ندارد.")} aria-label="اعلان‌ها"><Bell size={17} /></button>
            <button className="top-profile" onClick={() => navigate("profile")}><span className="user-avatar">{(profile.name || "ت").slice(0, 1)}</span><span>{profile.name || "توسعه‌دهنده"}</span><ChevronDown size={14} /></button>
          </div>
        </header>
        <main className="page-content">{renderPage()}</main>
        <footer className="app-footer"><Brand small /><span>ساخته‌شده برای ساختن، یادگرفتن و همکاری.</span><a href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer">کد منبع <ExternalLink size={12} /></a></footer>
      </div>

      {commandOpen && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setCommandOpen(false); }}>
        <div className="command-dialog" role="dialog" aria-modal="true" aria-label="جست‌وجوی سریع">
          <div className="command-search"><Search size={18} /><input autoFocus value={commandQuery} onChange={(event) => setCommandQuery(event.target.value)} placeholder="به کدام بخش می‌خواهی بروی؟" /><kbd>ESC</kbd><button className="icon-action" onClick={() => setCommandOpen(false)} aria-label="بستن"><X size={17} /></button></div>
          <div className="command-caption">رفتن به بخش</div>
          {commandResults.map((item) => { const Icon = item.icon; return <button className="command-result" key={item.id} onClick={() => navigate(item.id)}><span><Icon size={17} />{item.label}</span><ArrowUpLeft size={15} /></button>; })}
          {!commandResults.length && <div className="command-empty">بخشی پیدا نشد.</div>}
          <div className="command-hint"><span>برای باز کردن: Ctrl + K</span><span>برای بستن: Esc</span></div>
        </div>
      </div>}

      {projectDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setProjectDialog(false); }}>
        <div className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="project-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">فهرست شخصی</span><h2 id="project-dialog-title">افزودن پروژه</h2></div><button className="icon-action" onClick={() => setProjectDialog(false)} aria-label="بستن"><X size={18} /></button></div>
          <form className="dialog-form" onSubmit={addProject}>
            <label>نام پروژه<input required autoFocus value={projectForm.name} onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))} placeholder="مثلاً ابزار مدیریت کارها" maxLength={70} /></label>
            <label>توضیح کوتاه<input value={projectForm.description} onChange={(event) => setProjectForm((current) => ({ ...current, description: event.target.value }))} placeholder="این پروژه چه کاری انجام می‌دهد؟" maxLength={160} /></label>
            <label>نشانی مخزن GitHub <span className="optional-label">اختیاری</span><input dir="ltr" value={projectForm.url} onChange={(event) => setProjectForm((current) => ({ ...current, url: event.target.value }))} placeholder="https://github.com/owner/repository" /></label>
            <div className="dialog-note"><Info size={15} /> این فرم یک کارت پروژه در مرورگر ایجاد می‌کند؛ برای ساخت مخزن واقعی از GitHub استفاده کن.</div>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setProjectDialog(false)}>انصراف</button><button className="button button-primary" type="submit"><Plus size={15} /> ذخیرهٔ پروژه</button></div>
          </form>
        </div>
      </div>}

      {toast && <div className="toast"><CheckCircle2 size={16} />{toast}</div>}
    </div>
  );
}

export default App;