import { useEffect, useMemo, useRef, useState } from "react";
import CodeWorkspace from "./components/CodeWorkspace.jsx";
import PublicSite from "./components/PublicSite.jsx";
import { CHALLENGES, CHALLENGE_TOPICS } from "./data/challenges.js";
import { commitWorkspaceFile, readWorkspaceHistory } from "./lib/gitRepository.js";
import {
  Activity, ArrowLeft, ArrowUpLeft, Bell, BookOpen, Braces, Check,
  CheckCircle2, ChevronDown, ChevronLeft, CircleHelp, Clock3, Code2,
  Copy, ExternalLink, FileCode2, FileJson, Filter, FolderGit2, Github,
  Globe, GraduationCap, Hash, LayoutDashboard, Link2, LoaderCircle,
  LogOut, Lock, Mail, Menu, MessageSquare, Moon, Plus, RefreshCw,
  Search, Send, ShieldCheck, Sparkles, Star, Sun, Terminal, Trophy,
  UserRound, Users, Wrench, X, Zap, Layers3
} from "lucide-react";
import {
  account, ID, TABLES
} from "./lib/appwrite";
import {
  createCommunityPost, createOwnedRow, createPublishedContent, deleteCommunityPost, deleteOwnedRow,
  isOwnedBy, listOwnedRows, loadWorkspace, saveLearningProgress, saveProfile
} from "./lib/cloud";

const PUBLIC_ROUTES = ["home", "explore", "public-tutorials", "about", "login"];

const NAV = [
  { id: "dashboard", label: "نمای کلی", icon: LayoutDashboard, group: "فضای کار" },
  { id: "repositories", label: "مخزن‌ها و پروژه‌ها", icon: FolderGit2, group: "فضای کار" },
  { id: "challenges", label: "تمرین و چالش", icon: Trophy, group: "یادگیری" },
  { id: "learning", label: "مسیرهای یادگیری", icon: GraduationCap, group: "یادگیری" },
  { id: "toolbox", label: "جعبه‌ابزار توسعه", icon: Wrench, group: "ابزارها" },
  { id: "community", label: "جامعه", icon: Users, group: "ارتباط" },
  { id: "profile", label: "پروفایل من", icon: UserRound, group: "حساب کاربری" }
];

// The 200-item exercise bank lives in src/data/challenges.js.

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
  { id: "contrast", label: "بررسی کنتراست رنگ", icon: Filter, hint: "نسبت کنتراست دو رنگ را برای خوانایی بررسی کن." }
];

const EMPTY_WORKSPACE = { profile: null, projects: [], submissions: [], progress: [], posts: [], publishedContent: [] };

function errorMessage(error) {
  const code = error?.code;
  const message = String(error?.message || "");
  if (code === 401 || message.toLowerCase().includes("invalid credentials")) return "ایمیل یا رمز عبور درست نیست.";
  if (code === 409 || message.toLowerCase().includes("already exists")) return "این ایمیل قبلاً ثبت شده است.";
  if (code === 429) return "درخواست‌های زیادی ارسال شده؛ چند لحظه بعد دوباره تلاش کن.";
  if (code === 400 && message.toLowerCase().includes("password")) return "رمز عبور باید حداقل ۸ نویسه داشته باشد.";
  if (code === 503 || code === 500) return "سرویس موقتاً در دسترس نیست. کمی بعد دوباره تلاش کن.";
  return message || "عملیات انجام نشد. اتصال و تنظیمات Appwrite را بررسی کن.";
}

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
  } catch {
    return "زمان نامشخص";
  }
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

function AuthScreen({ onAuthenticated, onAuthStart, connectionDelayed = false }) {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    onAuthStart?.();
    setError("");
    setBusy(true);
    try {
      if (mode === "register") {
        await account.create({
          userId: ID.unique(),
          email: email.trim().toLowerCase(),
          password,
          name: name.trim()
        });
      }
      await account.createEmailPasswordSession({
        email: email.trim().toLowerCase(),
        password
      });
      const user = await account.get();
      onAuthenticated(user);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-backdrop-glow" />
      <div className="auth-card">
        <a className="auth-back" href="#home"><ArrowLeft size={14}/> بازگشت به صفحهٔ عمومی</a>
        <div className="auth-brand"><Brand /></div>
        <span className="eyebrow">فضای یکپارچهٔ توسعه‌دهندگان</span>
        <h1>{mode === "login" ? "خوش برگشتی." : "به ایراکد خوش آمدی."}</h1>
        <p className="auth-intro">
          {mode === "login" ? "برای ادامهٔ کار، وارد حساب ایراکد شو." : "حساب بساز و پروژه‌ها و مسیر یادگیری‌ات را در فضای ابری نگه دار."}
        </p>
        {connectionDelayed && <div className="auth-connection-warning" role="status"><ShieldCheck size={15}/><span>بررسی نشست قبلی زمان‌بر شد؛ می‌توانی ورود را ادامه بدهی. صفحهٔ ورود منتظر آن درخواست نمی‌ماند.</span></div>}
        <form className="auth-form" onSubmit={submit}>
          {mode === "register" && (
            <label>
              نام نمایشی
              <span className="auth-input"><UserRound size={16} /><input autoComplete="name" required maxLength={128} value={name} onChange={(event) => setName(event.target.value)} placeholder="مثلاً هیراد" /></span>
            </label>
          )}
          <label>
            ایمیل
            <span className="auth-input"><Mail size={16} /><input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" dir="ltr" /></span>
          </label>
          <label>
            رمز عبور
            <span className="auth-input"><Lock size={16} /><input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="حداقل ۸ نویسه" dir="ltr" /></span>
          </label>
          {error && <div className="auth-error"><InfoIcon />{error}</div>}
          <button className="button button-primary auth-submit" type="submit" disabled={busy}>
            {busy ? <LoaderCircle className="spin" size={17} /> : mode === "login" ? <ArrowLeft size={17} /> : <Plus size={17} />}
            {busy ? "در حال اتصال…" : mode === "login" ? "ورود به حساب" : "ساخت حساب"}
          </button>
        </form>
        <div className="auth-switch">
          <span>{mode === "login" ? "هنوز حساب نداری؟" : "قبلاً حساب ساخته‌ای؟"}</span>
          <button onClick={() => { setError(""); setMode(mode === "login" ? "register" : "login"); }}>
            {mode === "login" ? "ثبت‌نام" : "ورود"}
          </button>
        </div>
        <div className="auth-security"><ShieldCheck size={15} /><span>ورود و نشست کاربری توسط Appwrite مدیریت می‌شود؛ رمز عبور در IRAKODE ذخیره نمی‌شود.</span></div>
        <a className="auth-github" href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer"><Github size={15} /> کد منبع IRAKODE <ExternalLink size={12} /></a>
      </div>
    </div>
  );
}

function InfoIcon() {
  return <CircleHelp size={15} />;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [sessionCheckTimedOut, setSessionCheckTimedOut] = useState(false);
  const authActionStarted = useRef(false);
  const [syncing, setSyncing] = useState(false);
  const [workspace, setWorkspace] = useState(EMPTY_WORKSPACE);
  const [profileForm, setProfileForm] = useState({ displayName: "", handle: "", bio: "", websiteUrl: "" });
  const [view, setView] = useState(() => {
    const hash = window.location.hash.replace("#", "");
    return NAV.some((item) => item.id === hash) || PUBLIC_ROUTES.includes(hash) ? hash : "home";
  });
  const [theme, setTheme] = useState(() => {
    try { return window.localStorage.getItem("irakode.theme.v2") || "dark"; } catch { return "dark"; }
  });
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [toast, setToast] = useState("");
  const [pageError, setPageError] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [projectDialog, setProjectDialog] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: "", description: "", url: "", language: "" });
  const [repoQuery, setRepoQuery] = useState("react language:typescript");
  const [repoResults, setRepoResults] = useState([]);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState("");
  const [challengeFilter, setChallengeFilter] = useState("همه");
  const [selectedChallenge, setSelectedChallenge] = useState(CHALLENGES[0].id);
  const [challengeCode, setChallengeCode] = useState(CHALLENGES[0].starter);
  const [editorLanguage, setEditorLanguage] = useState(CHALLENGES[0].language);
  const [editorFileName, setEditorFileName] = useState("main.py");
  const [gitMessage, setGitMessage] = useState("Save exercise solution");
  const [gitHistory, setGitHistory] = useState([]);
  const [gitBusy, setGitBusy] = useState(false);
  const [publishDialog, setPublishDialog] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [publishForm, setPublishForm] = useState({ contentType: "challenge", title: "", summary: "", body: "", language: "Python", difficulty: "آسان", starterCode: "" });
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [postText, setPostText] = useState("");
  const [postBusy, setPostBusy] = useState(false);
  const [toolId, setToolId] = useState("json");
  const [toolInput, setToolInput] = useState('{\n  "name": "IRAKODE",\n  "language": "fa"\n}');
  const [toolOutput, setToolOutput] = useState("");
  const [toolError, setToolError] = useState("");
  const [colorA, setColorA] = useState("#7965F1");
  const [colorB, setColorB] = useState("#FFFFFF");
  const [profileBusy, setProfileBusy] = useState(false);

  const activeNav = NAV.find((item) => item.id === view) || NAV[0];
  const publishedChallenges = (workspace.publishedContent || []).filter((item) => item.contentType === "challenge" && item.visibility === "public").map((item) => ({
    id: item.$id, title: item.title, level: item.difficulty || "مقدماتی", time: "منتشرشده توسط کاربر",
    language: item.language || "Python", topic: "منتشرشده", description: item.summary, prompt: item.body,
    example: "تمرین ارسالی توسط جامعهٔ ایراکد", starter: item.starterCode || ""
  }));
  const challengeItems = [...CHALLENGES, ...publishedChallenges];
  const currentChallenge = challengeItems.find((item) => item.id === selectedChallenge) || challengeItems[0] || CHALLENGES[0];
  const projects = workspace.projects || [];
  const submissions = workspace.submissions || [];
  const progress = workspace.progress || [];
  const posts = workspace.posts || [];

  const commandResults = useMemo(() => {
    const query = commandQuery.trim().toLocaleLowerCase("fa");
    return NAV.filter((item) => !query || (item.label + item.group).toLocaleLowerCase("fa").includes(query));
  }, [commandQuery]);

  const filteredChallenges = useMemo(() => {
    return challengeItems.filter((item) => challengeFilter === "همه" || item.topic === challengeFilter);
  }, [challengeFilter, challengeItems]);

  const progressMap = useMemo(() => {
    const map = {};
    progress.forEach((item) => { map[item.trackId + ":" + item.lessonIndex] = item; });
    return map;
  }, [progress]);

  const totalLessons = TRACKS.reduce((sum, track) => sum + track.lessons.length, 0);
  const completedLessons = progress.filter((item) => item.completed).length;
  const completedChallenges = new Set(submissions.map((item) => item.challengeId)).size;

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { window.localStorage.setItem("irakode.theme.v2", theme); } catch {}
  }, [theme]);

  useEffect(() => {
    let active = true;
    // Restore an existing session without blocking public-page rendering.
    const sessionTimeout = window.setTimeout(() => {
      if (active && !authActionStarted.current) setSessionCheckTimedOut(true);
    }, 8000);

    account.get()
      .then((currentUser) => {
        if (!active || authActionStarted.current) return;
        setSessionCheckTimedOut(false);
        setUser(currentUser);
        setView((current) => PUBLIC_ROUTES.includes(current) ? "dashboard" : current);
      })
      .catch(() => {
        if (active && !authActionStarted.current) setUser(null);
      })
      .finally(() => window.clearTimeout(sessionTimeout));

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
    window.addEventListener("keydown", onKeyDown);
    return () => {
      active = false;
      window.clearTimeout(sessionTimeout);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash.replace("#", "");
      if (NAV.some((item) => item.id === hash) || PUBLIC_ROUTES.includes(hash)) setView(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!user) {
      setWorkspace(EMPTY_WORKSPACE);
      setSyncing(false);
      return undefined;
    }
    let active = true;
    setSyncing(true);
    setPageError("");
    loadWorkspace(user)
      .then((data) => {
        if (!active) return;
        setWorkspace(data);
        setProfileForm({
          displayName: data.profile?.displayName || user.name || "",
          handle: data.profile?.handle || "",
          bio: data.profile?.bio || "",
          websiteUrl: data.profile?.websiteUrl || ""
        });
      })
      .catch((error) => { if (active) setPageError(errorMessage(error)); })
      .finally(() => { if (active) setSyncing(false); });
    return () => { active = false; };
  }, [user?.$id]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    readWorkspaceHistory().then((history) => { if (active) setGitHistory(history); }).catch(() => {});
    return () => { active = false; };
  }, [user?.$id]);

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

  const refreshWorkspace = async () => {
    if (!user) return;
    setSyncing(true);
    setPageError("");
    try {
      const data = await loadWorkspace(user);
      setWorkspace(data);
      setToast("اطلاعات از Appwrite به‌روزرسانی شد.");
    } catch (error) {
      setPageError(errorMessage(error));
    } finally {
      setSyncing(false);
    }
  };

  const signOut = async () => {
    try {
      await account.deleteSession({ sessionId: "current" });
      setUser(null);
      setWorkspace(EMPTY_WORKSPACE);
      setToast("با موفقیت خارج شدی.");
    } catch (error) {
      setToast(errorMessage(error));
    }
  };

  const searchGitHub = async (event) => {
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

  const addProject = async (event) => {
    event.preventDefault();
    const name = projectForm.name.trim();
    if (!name) {
      setToast("نام پروژه را وارد کن.");
      return;
    }
    let repositoryUrl = "";
    if (projectForm.url.trim()) {
      try {
        const url = new URL(projectForm.url.trim());
        if (url.hostname.toLowerCase() !== "github.com" || url.pathname.split("/").filter(Boolean).length < 2) throw new Error();
        repositoryUrl = url.origin + url.pathname.replace(/\/+$/, "").replace(/\.git$/i, "");
      } catch {
        setToast("نشانی باید یک مخزن معتبر GitHub باشد.");
        return;
      }
    }
    try {
      const row = await createOwnedRow(TABLES.projects, user.$id, {
        name: name.slice(0, 128),
        description: projectForm.description.trim().slice(0, 16000),
        repositoryUrl,
        language: projectForm.language.trim().slice(0, 64),
        visibility: "private",
        isPinned: false
      });
      setWorkspace((current) => ({ ...current, projects: [row, ...current.projects] }));
      setProjectForm({ name: "", description: "", url: "", language: "" });
      setProjectDialog(false);
      setToast("پروژه در فضای ابری ذخیره شد.");
    } catch (error) {
      setToast(errorMessage(error));
    }
  };

  const saveGitHubProject = async (repo) => {
    if (projects.some((item) => item.repositoryUrl === repo.html_url)) {
      setToast("این مخزن قبلاً به فهرستت اضافه شده است.");
      return;
    }
    try {
      const row = await createOwnedRow(TABLES.projects, user.$id, {
        name: repo.full_name.slice(0, 128),
        description: (repo.description || "بدون توضیح").slice(0, 16000),
        repositoryUrl: repo.html_url,
        language: (repo.language || "").slice(0, 64),
        visibility: "private",
        isPinned: false
      });
      setWorkspace((current) => ({ ...current, projects: [row, ...current.projects] }));
      setToast("مخزن در فهرست ابری پروژه‌ها ذخیره شد.");
    } catch (error) {
      setToast(errorMessage(error));
    }
  };

  const deleteProject = async (rowId) => {
    try {
      await deleteOwnedRow(TABLES.projects, rowId);
      setWorkspace((current) => ({ ...current, projects: current.projects.filter((item) => item.$id !== rowId) }));
      setToast("پروژه از فهرست ابری حذف شد.");
    } catch (error) {
      setToast(errorMessage(error));
    }
  };

  const submitChallenge = async (event) => {
    event.preventDefault();
    if (!challengeCode.trim()) {
      setToast("پاسخ یا کدت را وارد کن.");
      return;
    }
    setChallengeBusy(true);
    try {
      const row = await createOwnedRow(TABLES.submissions, user.$id, {
        challengeId: currentChallenge.id,
        challengeTitle: currentChallenge.title,
        language: editorLanguage,
        code: challengeCode,
        status: "saved",
        notes: ""
      });
      setWorkspace((current) => ({ ...current, submissions: [row, ...current.submissions] }));
      setToast("پاسخ در دیتابیس Appwrite ذخیره شد؛ داوری خودکار هنوز متصل نیست.");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setChallengeBusy(false);
    }
  };

  const toggleLesson = async (track, lessonIndex) => {
    const key = track.id + ":" + lessonIndex;
    const current = progressMap[key];
    const completed = !current?.completed;
    try {
      await saveLearningProgress(user.$id, track, lessonIndex, completed);
      const refreshed = await listOwnedRows(TABLES.learningProgress, user.$id);
      setWorkspace((state) => ({ ...state, progress: refreshed }));
      setToast(completed ? "پیشرفت درس در فضای ابری ذخیره شد." : "وضعیت درس به‌روزرسانی شد.");
    } catch (error) {
      setToast(errorMessage(error));
    }
  };

  const publishPost = async (event) => {
    event.preventDefault();
    if (!postText.trim()) return;
    setPostBusy(true);
    try {
      const row = await createCommunityPost(user, postText.trim());
      setWorkspace((current) => ({ ...current, posts: [row, ...current.posts] }));
      setPostText("");
      setToast("نوشته به‌صورت عمومی در جامعه منتشر شد.");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setPostBusy(false);
    }
  };

  const removePost = async (row) => {
    if (!isOwnedBy(row, user.$id)) return;
    try {
      await deleteCommunityPost(row.$id);
      setWorkspace((current) => ({ ...current, posts: current.posts.filter((item) => item.$id !== row.$id) }));
      setToast("نوشته حذف شد.");
    } catch (error) {
      setToast(errorMessage(error));
    }
  };

  const publishContent = async (event) => {
    event.preventDefault();
    setPublishBusy(true);
    try {
      const row = await createPublishedContent(user, publishForm);
      setWorkspace((current) => ({ ...current, publishedContent: [row, ...(current.publishedContent || [])] }));
      setPublishDialog(false);
      setPublishForm({ contentType: "challenge", title: "", summary: "", body: "", language: "Python", difficulty: "آسان", starterCode: "" });
      setToast("محتوا به‌صورت عمومی منتشر شد.");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setPublishBusy(false);
    }
  };

  const commitToGit = async () => {
    setGitBusy(true);
    try {
      const result = await commitWorkspaceFile(editorFileName, challengeCode, gitMessage, { name: user.name, email: user.email });
      setGitHistory(result.log);
      setToast("Commit محلی ثبت شد: " + result.sha.slice(0, 7));
    } catch (error) {
      setToast("ثبت Commit انجام نشد: " + errorMessage(error));
    } finally {
      setGitBusy(false);
    }
  };

  const updateProfile = async (event) => {
    event.preventDefault();
    setProfileBusy(true);
    try {
      const saved = await saveProfile(user, profileForm, workspace.profile?.$id);
      setWorkspace((current) => ({ ...current, profile: saved }));
      setToast("پروفایل در Appwrite ذخیره شد.");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setProfileBusy(false);
    }
  };

  const runTool = (mode = "encode") => {
    setToolError("");
    setToolOutput("");
    try {
      let result = "";
      if (toolId === "json") {
        result = JSON.stringify(JSON.parse(toolInput), null, 2);
      } else if (toolId === "base64") {
        result = mode === "decode" ? decodeBase64Utf8(toolInput) : encodeBase64Utf8(toolInput);
      } else if (toolId === "url") {
        result = mode === "decode" ? decodeURIComponent(toolInput) : encodeURIComponent(toolInput);
      } else if (toolId === "uuid") {
        result = window.crypto?.randomUUID ? window.crypto.randomUUID() : ID.unique();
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

  const copyOutput = async () => {
    if (!toolOutput) return;
    try {
      await navigator.clipboard.writeText(toolOutput);
      setToast("خروجی کپی شد.");
    } catch {
      setToast("کپی خودکار ممکن نشد؛ خروجی را انتخاب و کپی کن.");
    }
  };

  const renderDashboard = () => (
    <>
      <PageHeader eyebrow="فضای توسعهٔ تو" title={"سلام، " + (workspace.profile?.displayName || user.name || "توسعه‌دهنده")} description="پروژه‌ها، تمرین‌ها و مسیر یادگیری‌ات از حساب ایراکد دریافت می‌شوند و بین دستگاه‌ها همگام می‌مانند." actions={<button className="button button-primary" onClick={() => { setProjectDialog(true); navigate("repositories"); }}><Plus size={16} /> پروژهٔ تازه</button>} />
      <div className="welcome-panel">
        <div className="welcome-content">
          <div className="welcome-label"><span className="status-dot" /> اتصال ابری فعال</div>
          <h2>از یک خط کد،<br /><span>یک مسیر تازه شروع می‌شود.</span></h2>
          <p>مخزن‌ها را مدیریت کن، پاسخ تمرین‌ها را نگه دار و پیشرفتت را از هر دستگاه دنبال کن.</p>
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
        <article className="stat-card"><span className="stat-icon purple"><FolderGit2 size={18} /></span><div><strong>{projects.length.toLocaleString("fa-IR")}</strong><span>پروژهٔ من</span></div><small>ذخیره در ابر</small></article>
        <article className="stat-card"><span className="stat-icon cyan"><FileCode2 size={18} /></span><div><strong>{submissions.length.toLocaleString("fa-IR")}</strong><span>پاسخ ذخیره‌شده</span></div><small>ارسال‌های من</small></article>
        <article className="stat-card"><span className="stat-icon amber"><Trophy size={18} /></span><div><strong>{completedChallenges.toLocaleString("fa-IR")}</strong><span>چالش تمرین‌شده</span></div><small>حداقل یک ارسال</small></article>
        <article className="stat-card"><span className="stat-icon green"><BookOpen size={18} /></span><div><strong>{completedLessons.toLocaleString("fa-IR")} / {totalLessons.toLocaleString("fa-IR")}</strong><span>درس تکمیل‌شده</span></div><small>همگام با ابر</small></article>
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
            {submissions.slice(0, 3).map((item) => <div className="activity-row" key={item.$id}><span className="activity-bullet violet" /><div><strong>ثبت پاسخ: {item.challengeTitle}</strong><small>{formatDate(item.$createdAt)}</small></div></div>)}
            {projects.slice(0, 2).map((item) => <div className="activity-row" key={item.$id}><span className="activity-bullet cyan" /><div><strong>افزودن پروژه: {item.name}</strong><small>{formatDate(item.$createdAt)}</small></div></div>)}
            {!submissions.length && !projects.length && <div className="activity-empty"><Clock3 size={20} /><span>هنوز فعالیتی ثبت نشده است.</span><small>با افزودن اولین پروژه یا ثبت یک پاسخ، این بخش به‌روز می‌شود.</small></div>}
          </div>
        </section>
      </div>
      <div className="local-notice"><ShieldCheck size={16} /><span>اطلاعات حساب و فعالیت‌ها در پایگاه دادهٔ Appwrite ذخیره می‌شوند. نشست کاربری با سرویس احراز هویت Appwrite مدیریت می‌شود.</span></div>
    </>
  );

  const renderRepositories = () => (
    <>
      <PageHeader eyebrow="کد و همکاری" title="مخزن‌ها و پروژه‌ها" description="پروژه‌های شخصی‌ات را در فضای ابری نگه دار و مخزن‌های عمومی GitHub را به‌صورت زنده جست‌وجو کن." actions={<button className="button button-primary" onClick={() => setProjectDialog(true)}><Plus size={16} /> افزودن پروژه</button>} />
      <section className="surface-card repo-search-panel">
        <div className="card-heading"><div><span className="eyebrow">کشف متن‌باز</span><h3>جست‌وجوی مخزن‌های عمومی</h3></div><Github size={21} /></div>
        <form className="search-form" onSubmit={searchGitHub}>
          <label className="field-with-icon"><Search size={17} /><input value={repoQuery} onChange={(event) => setRepoQuery(event.target.value)} placeholder="مثلاً react language:typescript" /></label>
          <button className="button button-primary" type="submit" disabled={repoLoading}>{repoLoading ? <RefreshCw className="spin" size={16} /> : <Search size={16} />} جست‌وجو در GitHub</button>
        </form>
        <div className="search-examples"><span>جست‌وجوهای پیشنهادی:</span><button onClick={() => setRepoQuery("next.js language:typescript")}>Next.js</button><button onClick={() => setRepoQuery("django language:python")}>Django</button><button onClick={() => setRepoQuery("vite stars:>1000")}>Vite محبوب</button></div>
        {repoError && <div className="inline-message"><CircleHelp size={15} />{repoError}</div>}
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
        <div className="section-title-row"><div><span className="eyebrow">پایگاه دادهٔ من</span><h2>پروژه‌های من</h2></div><span className="count-pill">{projects.length.toLocaleString("fa-IR")} مورد</span></div>
        {projects.length ? <div className="project-list">
          {projects.map((item) => <article className="project-card" key={item.$id}>
            <span className="project-icon"><FolderGit2 size={19} /></span>
            <div className="project-info"><strong>{item.name}</strong><p>{item.description || "بدون توضیح"}</p><small>{item.language || "زبان نامشخص"} · {formatDate(item.$createdAt)}</small></div>
            <div className="project-actions">{item.repositoryUrl && <a className="icon-action" href={item.repositoryUrl} target="_blank" rel="noreferrer" aria-label="باز کردن مخزن"><ExternalLink size={16} /></a>}<button className="icon-action danger" onClick={() => deleteProject(item.$id)} aria-label="حذف از فهرست"><X size={16} /></button></div>
          </article>)}
        </div> : <EmptyState icon={FolderGit2} title="فهرست پروژه‌ها خالی است" description="یک پروژه به‌صورت دستی اضافه کن یا از نتایج GitHub آن را ذخیره کن." action={<button className="button button-primary" onClick={() => setProjectDialog(true)}><Plus size={15} /> افزودن اولین پروژه</button>} />}
      </section>
      <div className="local-notice"><ShieldCheck size={16} /><span>فهرست پروژه‌ها در Appwrite ذخیره می‌شود. برای ساخت یا مدیریت خود مخزن، GitHub را باز کن.</span><a href="https://github.com/new" target="_blank" rel="noreferrer">ساخت مخزن در GitHub <ExternalLink size={13} /></a></div>
    </>
  );

  const renderChallenges = () => (
    <>
      <PageHeader eyebrow="تمرین و سنجش مهارت" title="چالش‌های برنامه‌نویسی" description="از میان ۲۰۰ مسئله انتخاب کن، فایل منبع را وارد کن یا در ویرایشگر چندزبانه کدنویسی کن." actions={<button className="button button-primary" onClick={() => setPublishDialog(true)}><Plus size={16}/> انتشار تمرین یا آموزش</button>} />
      <div className="challenge-stats-strip"><span><Trophy size={17}/><b>۲۰۰</b> تمرین آماده</span><span><Code2 size={17}/> پنج زبان برنامه‌نویسی</span><span><Layers3 size={17}/> Git محلی و تاریخچهٔ Commit</span></div>
      <div className="challenge-layout">
        <section className="surface-card challenge-list-card">
          <div className="card-heading"><div><span className="eyebrow">بانک تمرین</span><h3>انتخاب تمرین</h3></div><Trophy size={19}/></div>
          <div className="filter-chips">{Array.from(new Set([...CHALLENGE_TOPICS, "منتشرشده"])).map((item) => <button key={item} className={challengeFilter === item ? "filter-chip active" : "filter-chip"} onClick={() => setChallengeFilter(item)}>{item}</button>)}</div>
          <div className="challenge-list">
            {filteredChallenges.map((item) => <button key={item.id} className={"challenge-list-item" + (selectedChallenge === item.id ? " selected" : "")} onClick={() => {
              setSelectedChallenge(item.id);
              setChallengeCode(item.starter || "");
              setEditorLanguage(item.language || "Python");
              setEditorFileName("main" + ({Python:".py",Java:".java",C:".c","C++":".cpp",JavaScript:".js"}[item.language] || ".txt"));
            }}>
              <span className="challenge-list-icon"><Code2 size={17}/></span><span className="challenge-list-text"><strong>{item.title}</strong><small>{item.language} · {item.time}</small></span><span className={"level-tag level-" + (item.level === "آسان" ? "easy" : item.level === "متوسط" ? "medium" : "hard")}>{item.level}</span>
            </button>)}
          </div>
          <div className="challenge-bank-foot">{challengeItems.length.toLocaleString("fa-IR")} تمرین در دسترس</div>
        </section>
        <section className="surface-card challenge-workspace">
          <div className="challenge-workspace-head"><div><span className="eyebrow">{currentChallenge.language} · {currentChallenge.topic}</span><h2>{currentChallenge.title}</h2></div><span className="level-tag level-medium">{currentChallenge.level}</span></div>
          <p className="challenge-description">{currentChallenge.description}</p>
          <div className="problem-box"><strong>صورت مسئله</strong><p>{currentChallenge.prompt}</p>{currentChallenge.example && <pre>{currentChallenge.example}</pre>}</div>
          <form onSubmit={submitChallenge} className="answer-form">
            <div className="ide-section-title"><div><FileCode2 size={16}/><strong>محیط برنامه‌نویسی</strong></div><span>Monaco Editor</span></div>
            <CodeWorkspace value={challengeCode} onChange={setChallengeCode} language={editorLanguage} onLanguageChange={setEditorLanguage} fileName={editorFileName} onFileNameChange={setEditorFileName} onFileLoaded={(text, name) => { setChallengeCode(text); setEditorFileName(name); }} />
            <div className="answer-actions"><span>کد و فایل منبع در حساب ابری ذخیره می‌شود. اجرای ایزوله و داوری درصدی هنوز به Runner متصل نشده است.</span><button className="button button-primary" type="submit" disabled={challengeBusy}>{challengeBusy ? <LoaderCircle size={15} className="spin"/> : <Check size={15}/>} ذخیرهٔ پاسخ</button></div>
          </form>
          <section className="git-commit-panel">
            <div className="git-panel-heading"><span><GitHub size={16}/><b>Git محلی</b></span><small>Repository روی همین مرورگر</small></div>
            <div className="git-commit-form"><input value={gitMessage} onChange={(event)=>setGitMessage(event.target.value)} placeholder="پیام Commit" maxLength={180}/><button type="button" className="button button-secondary" onClick={commitToGit} disabled={gitBusy || !challengeCode.trim() || !gitMessage.trim()}>{gitBusy ? <LoaderCircle size={15} className="spin"/> : <CheckCircle2 size={15}/>} ثبت Commit</button></div>
            <p className="git-local-note">Commitها در فضای ذخیره‌سازی محلی مرورگر نگه‌داری می‌شوند. Push/Pull با GitHub تا زمان اتصال OAuth و سرویس واسط امن فعال نیست.</p>
            {gitHistory.length > 0 && <div className="git-history-list"><strong>تاریخچهٔ آخرین Commitها</strong>{gitHistory.slice(0,5).map((entry)=><div key={entry.oid}><code>{entry.oid.slice(0,7)}</code><span>{entry.message}</span><time>{formatDate(entry.date)}</time></div>)}</div>}
          </section>
          <div className="judge-status-panel"><ShieldCheck size={17}/><div><b>وضعیت داوری</b><span>برای نمایش درصد واقعی، کد باید در sandbox ایزوله با تست‌های مخفی اجرا شود. این نسخه نتیجهٔ ساختگی تولید نمی‌کند.</span></div><span className="status-unavailable">Runner موردنیاز</span></div>
          <div className="submission-history"><div className="subsection-title"><strong>ارسال‌های قبلی این تمرین</strong><span>{submissions.filter((item) => item.challengeId === currentChallenge.id).length.toLocaleString("fa-IR")} ارسال</span></div>
            {submissions.filter((item) => item.challengeId === currentChallenge.id).slice(0,5).map((item)=><div className="submission-row" key={item.$id}><span><CheckCircle2 size={15}/> ذخیره‌شده</span><small>{formatDate(item.$createdAt)}</small><button className="text-button" onClick={()=>setChallengeCode(item.code)}>بازگردانی کد</button></div>)}
            {!submissions.some((item)=>item.challengeId===currentChallenge.id) && <p className="muted-small">هنوز پاسخی برای این تمرین ثبت نکرده‌ای.</p>}
          </div>
        </section>
      </div>
      <div className="local-notice"><InfoIcon/><span>۲۰۰ تمرین پایه همراه برنامه منتشر شده‌اند؛ محتوای تازهٔ جامعه از Appwrite بارگذاری می‌شود. درصد قبولی تا راه‌اندازی Runner امن نمایش داده نمی‌شود.</span></div>
    </>
  );

  const renderLearning = () => (
    <>
      <PageHeader eyebrow="یادگیری پیوسته" title="مسیرهای یادگیری" description="درس‌ها را به ترتیب پیش ببر؛ وضعیت تکمیل هر درس در فضای ابری حساب تو ذخیره می‌شود." />
      <div className="learning-summary surface-card"><div className="learning-summary-icon"><GraduationCap size={23} /></div><div><strong>{completedLessons.toLocaleString("fa-IR")} از {totalLessons.toLocaleString("fa-IR")} درس تکمیل شده</strong><p>پیشرفت در Appwrite نگه‌داری می‌شود.</p></div><div className="progress-track"><span style={{ width: (totalLessons ? completedLessons / totalLessons * 100 : 0) + "%" }} /></div><b>{Math.round(totalLessons ? completedLessons / totalLessons * 100 : 0).toLocaleString("fa-IR")}%</b></div>
      <div className="track-grid">
        {TRACKS.map((track) => {
          const done = track.lessons.filter((lesson, index) => !!progressMap[track.id + ":" + index]?.completed).length;
          const percent = Math.round(done / track.lessons.length * 100);
          return <article className="track-card surface-card" key={track.id}>
            <div className="track-top"><span className="track-icon"><BookOpen size={20} /></span><span className="count-pill">{track.duration}</span></div>
            <span className="eyebrow">{track.category} · {track.level}</span>
            <h3>{track.title}</h3><p>{track.description}</p>
            <div className="track-progress-label"><span>پیشرفت مسیر</span><strong>{percent.toLocaleString("fa-IR")}%</strong></div>
            <div className="progress-track"><span style={{ width: percent + "%" }} /></div>
            <div className="lesson-list">
              {track.lessons.map((lesson, index) => {
                const doneLesson = !!progressMap[track.id + ":" + index]?.completed;
                return <button className={"lesson-row" + (doneLesson ? " lesson-done" : "")} key={lesson} onClick={() => toggleLesson(track, index)}>
                  <span className="lesson-check">{doneLesson && <Check size={13} />}</span><span>{lesson}</span><small>{doneLesson ? "تکمیل شد" : "علامت‌گذاری"}</small>
                </button>;
              })}
            </div>
          </article>;
        })}
      </div>
      <section className="content-section public-learning-section">
        <div className="section-title-row"><div><span className="eyebrow">انتشار جامعه</span><h2>آموزش‌های منتشرشده</h2></div><button className="button button-secondary button-small" onClick={() => { setPublishForm((current) => ({ ...current, contentType: "tutorial" })); setPublishDialog(true); }}>انتشار آموزش <Plus size={14}/></button></div>
        {(workspace.publishedContent || []).filter((item) => item.contentType === "tutorial" && item.visibility === "public").length ? <div className="published-tutorial-grid">
          {(workspace.publishedContent || []).filter((item) => item.contentType === "tutorial" && item.visibility === "public").map((item) => <article className="surface-card published-tutorial-card" key={item.$id}><span className="eyebrow">{item.language || "آموزش جامعه"}</span><h3>{item.title}</h3><p>{item.summary}</p><details><summary>مطالعهٔ آموزش</summary><div>{item.body}</div></details><small>نویسنده: {item.authorName}</small></article>)}
        </div> : <p className="muted-small">هنوز آموزشی در جامعه منتشر نشده است.</p>}
      </section>
    </>
  );

  const renderToolbox = () => {
    const selectedTool = TOOLS.find((item) => item.id === toolId) || TOOLS[0];
    const ToolIcon = selectedTool.icon;
    return (
      <>
        <PageHeader eyebrow="ابزارهای کوچک، کارهای سریع" title="جعبه‌ابزار توسعه" description="ابزارهای واقعی برای قالب‌بندی داده، تبدیل متن و بررسی رنگ؛ همه در مرورگر و بدون ارسال ورودی به سرور." />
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
              {toolId === "base64" ? <><button className="button button-primary" onClick={() => runTool("encode")}>تبدیل به Base64 <ArrowLeft size={15} /></button><button className="button button-secondary" onClick={() => runTool("decode")}>تبدیل از Base64</button></> :
                toolId === "url" ? <><button className="button button-primary" onClick={() => runTool("encode")}>کدگذاری <ArrowLeft size={15} /></button><button className="button button-secondary" onClick={() => runTool("decode")}>بازگشایی کدگذاری</button></> :
                <button className="button button-primary" onClick={() => runTool()}>{toolId === "uuid" ? "ساخت شناسه" : toolId === "contrast" ? "محاسبهٔ کنتراست" : "قالب‌بندی و بررسی"} <ArrowLeft size={15} /></button>}
              <button className="button button-secondary" onClick={() => { setToolInput(""); setToolOutput(""); setToolError(""); }}>پاک کردن</button>
            </div>
            {toolError && <div className="tool-error"><InfoIcon />{toolError}</div>}
            {toolOutput && <div className="tool-output-wrap"><div className="editor-label"><span><CheckCircle2 size={15} /> خروجی</span><button className="text-button" onClick={copyOutput}><Copy size={14} /> کپی خروجی</button></div><pre className="tool-output" dir={toolId === "contrast" ? "rtl" : "ltr"}>{toolOutput}</pre></div>}
            <div className="tool-privacy"><ShieldCheck size={15} /> پردازش در همین مرورگر انجام می‌شود و ورودی به IRAKODE ارسال نمی‌شود.</div>
          </section>
        </div>
      </>
    );
  };

  const renderCommunity = () => (
    <>
      <PageHeader eyebrow="گفت‌وگو و همراهی" title="جامعهٔ توسعه‌دهندگان" description="یادداشتت را منتشر کن تا کاربران واردشده به ایراکد بتوانند آن را ببینند." />
      <div className="community-layout">
        <section className="surface-card composer-card">
          <div className="card-heading"><div><span className="eyebrow">انتشار عمومی</span><h3>چیزی برای به‌اشتراک‌گذاری داری؟</h3></div><MessageSquare size={19} /></div>
          <form onSubmit={publishPost}>
            <div className="composer-user"><span className="user-avatar">{(workspace.profile?.displayName || user.name || "ت").slice(0, 1)}</span><div><strong>{workspace.profile?.displayName || user.name}</strong><small>انتشار برای همهٔ کاربران ایراکد</small></div></div>
            <textarea value={postText} onChange={(event) => setPostText(event.target.value)} placeholder="یک نکته، ایده یا تجربهٔ برنامه‌نویسی بنویس…" maxLength={1200} />
            <div className="composer-footer"><span>{postText.length.toLocaleString("fa-IR")} / ۱۲۰۰ نویسه</span><button className="button button-primary" type="submit" disabled={!postText.trim() || postBusy}>{postBusy ? <LoaderCircle size={15} className="spin" /> : <Send size={15} />} انتشار نوشته</button></div>
          </form>
        </section>
        <section className="community-feed">
          <div className="section-title-row"><div><span className="eyebrow">فید عمومی</span><h2>نوشته‌های جامعه</h2></div><span className="count-pill">{posts.length.toLocaleString("fa-IR")} نوشته</span></div>
          {posts.length ? posts.map((post) => <article className="surface-card post-card" key={post.$id}><div className="post-head"><span className="user-avatar">{(post.authorName || "ت").slice(0, 1)}</span><div><strong>{post.authorName}</strong><small>{formatDate(post.$createdAt)}</small></div>{isOwnedBy(post, user.$id) && <button className="icon-action danger" onClick={() => removePost(post)} aria-label="حذف نوشته"><X size={15} /></button>}</div><p>{post.content}</p></article>) : <EmptyState icon={MessageSquare} title="هنوز نوشته‌ای منتشر نشده" description="اولین یادداشت را منتشر کن تا فید جامعه شکل بگیرد." />}
        </section>
      </div>
      <div className="local-notice"><ShieldCheck size={16} /><span>نوشته‌های منتشرشده عمومی‌اند و با مجوز خواندن عمومی ذخیره می‌شوند؛ فقط نویسنده می‌تواند نوشتهٔ خودش را ویرایش یا حذف کند.</span></div>
    </>
  );

  const renderProfile = () => (
    <>
      <PageHeader eyebrow="حساب Appwrite" title="پروفایل من" description="اطلاعات نمایشی حساب و تنظیمات ظاهری را مدیریت کن." />
      <div className="profile-layout">
        <section className="surface-card profile-card">
          <div className="profile-cover"><div className="profile-avatar-large">{(workspace.profile?.displayName || user.name || "ت").slice(0, 1)}</div></div>
          <div className="profile-intro"><h2>{workspace.profile?.displayName || user.name}</h2><span>{user.email}</span><p>{workspace.profile?.bio || "هنوز توضیحی ثبت نشده است."}</p></div>
          <div className="profile-stats"><div><strong>{projects.length.toLocaleString("fa-IR")}</strong><span>پروژه</span></div><div><strong>{submissions.length.toLocaleString("fa-IR")}</strong><span>ارسال</span></div><div><strong>{completedLessons.toLocaleString("fa-IR")}</strong><span>درس</span></div></div>
        </section>
        <section className="surface-card profile-form-card">
          <div className="card-heading"><div><span className="eyebrow">اطلاعات حساب</span><h3>ویرایش پروفایل</h3></div><UserRound size={19} /></div>
          <form className="profile-form" onSubmit={updateProfile}>
            <label>نام نمایشی<input value={profileForm.displayName} onChange={(event) => setProfileForm((current) => ({ ...current, displayName: event.target.value }))} maxLength={128} /></label>
            <label>نام کاربری دلخواه<input dir="ltr" value={profileForm.handle} onChange={(event) => setProfileForm((current) => ({ ...current, handle: event.target.value.replace(/[^a-zA-Z0-9_-]/g, "") }))} maxLength={32} placeholder="your-handle" /></label>
            <label>وب‌سایت یا پیوند شخصی<input dir="ltr" value={profileForm.websiteUrl} onChange={(event) => setProfileForm((current) => ({ ...current, websiteUrl: event.target.value }))} maxLength={512} placeholder="https://example.com" /></label>
            <label>دربارهٔ من<textarea value={profileForm.bio} onChange={(event) => setProfileForm((current) => ({ ...current, bio: event.target.value }))} maxLength={1000} /></label>
            <button className="button button-primary" type="submit" disabled={profileBusy}>{profileBusy ? <LoaderCircle size={15} className="spin" /> : <Check size={15} />} ذخیرهٔ تغییرات</button>
          </form>
          <div className="theme-setting"><div><strong>ظاهر برنامه</strong><small>حالت نمایش مورد علاقه‌ات را انتخاب کن.</small></div><div className="theme-switch"><button className={theme === "dark" ? "active" : ""} onClick={() => setTheme("dark")}><Moon size={15} /> تیره</button><button className={theme === "light" ? "active" : ""} onClick={() => setTheme("light")}><Sun size={15} /> روشن</button></div></div>
          <div className="account-summary"><span><Mail size={14} /> {user.email}</span><span><ShieldCheck size={14} /> نشست امن Appwrite</span><button className="button button-secondary" onClick={signOut}><LogOut size={15} /> خروج از حساب</button></div>
        </section>
      </div>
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

  if (!user) {
    if (view === "login") return <AuthScreen
      connectionDelayed={sessionCheckTimedOut}
      onAuthStart={() => { authActionStarted.current = true; setSessionCheckTimedOut(false); }}
      onAuthenticated={(authenticatedUser) => { setUser(authenticatedUser); setView("dashboard"); window.location.hash = "dashboard"; }}
    />;
    return <PublicSite
      view={PUBLIC_ROUTES.includes(view) ? view : "home"}
      sessionCheckTimedOut={sessionCheckTimedOut}
      onNavigate={(route) => { setView(route); window.location.hash = route; window.scrollTo({ top: 0, behavior: "smooth" }); }}
      onLogin={() => { setView("login"); window.location.hash = "login"; }}
    />;
  }

  return (
    <div className="app-frame" data-theme={theme}>
      {mobileSidebar && <button className="sidebar-backdrop" onClick={() => setMobileSidebar(false)} aria-label="بستن فهرست" />}
      <aside className={"sidebar" + (mobileSidebar ? " sidebar-open" : "")}>
        <div className="sidebar-brand"><Brand /></div>
        <div className="workspace-switch"><span className="workspace-avatar">I</span><span><strong>فضای شخصی</strong><small>متصل به Appwrite</small></span><ChevronDown size={15} /></div>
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
          <div className="sidebar-help"><span className="help-icon"><CircleHelp size={17} /></span><div><strong>اتصال ابری فعال است</strong><small>داده‌ها در حساب تو ذخیره می‌شوند</small></div></div>
          <a className="github-link" href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer"><Github size={16} /> مخزن پروژه در GitHub <ExternalLink size={12} /></a>
          <div className="sidebar-footer"><span>IRAKODE</span><span>نسخهٔ ۰٫۳٫۰</span></div>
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
            <button className="top-icon-button" onClick={refreshWorkspace} aria-label="به‌روزرسانی" disabled={syncing}>{syncing ? <LoaderCircle size={17} className="spin" /> : <RefreshCw size={17} />}</button>
            <button className="top-icon-button" onClick={() => setToast("اعلان تازه‌ای وجود ندارد.")} aria-label="اعلان‌ها"><Bell size={17} /></button>
            <button className="top-profile" onClick={() => navigate("profile")}><span className="user-avatar">{(workspace.profile?.displayName || user.name || "ت").slice(0, 1)}</span><span>{workspace.profile?.displayName || user.name}</span><ChevronDown size={14} /></button>
          </div>
        </header>
        <main className="page-content">
          {pageError && <div className="global-error"><InfoIcon />{pageError}<button onClick={refreshWorkspace}>تلاش دوباره</button></div>}
          {renderPage()}
        </main>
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
          <div className="dialog-heading"><div><span className="eyebrow">فضای ابری</span><h2 id="project-dialog-title">افزودن پروژه</h2></div><button className="icon-action" onClick={() => setProjectDialog(false)} aria-label="بستن"><X size={18} /></button></div>
          <form className="dialog-form" onSubmit={addProject}>
            <label>نام پروژه<input required autoFocus value={projectForm.name} onChange={(event) => setProjectForm((current) => ({ ...current, name: event.target.value }))} placeholder="مثلاً ابزار مدیریت کارها" maxLength={128} /></label>
            <label>توضیح کوتاه<input value={projectForm.description} onChange={(event) => setProjectForm((current) => ({ ...current, description: event.target.value }))} placeholder="این پروژه چه کاری انجام می‌دهد؟" maxLength={1000} /></label>
            <label>زبان یا فناوری<input value={projectForm.language} onChange={(event) => setProjectForm((current) => ({ ...current, language: event.target.value }))} placeholder="مثلاً TypeScript" maxLength={64} /></label>
            <label>نشانی مخزن GitHub <span className="optional-label">اختیاری</span><input dir="ltr" value={projectForm.url} onChange={(event) => setProjectForm((current) => ({ ...current, url: event.target.value }))} placeholder="https://github.com/owner/repository" /></label>
            <div className="dialog-note"><ShieldCheck size={15} /> این مورد در پایگاه دادهٔ Appwrite و فقط برای حساب تو ذخیره می‌شود.</div>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setProjectDialog(false)}>انصراف</button><button className="button button-primary" type="submit"><Plus size={15} /> ذخیرهٔ پروژه</button></div>
          </form>
        </div>
      </div>}

      {publishDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPublishDialog(false); }}>
        <div className="form-dialog publish-dialog" role="dialog" aria-modal="true" aria-labelledby="publish-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">انتشار عمومی</span><h2 id="publish-dialog-title">محتوای تازه</h2></div><button className="icon-action" onClick={() => setPublishDialog(false)} aria-label="بستن"><X size={18}/></button></div>
          <form className="dialog-form" onSubmit={publishContent}>
            <label>نوع محتوا<select value={publishForm.contentType} onChange={(event)=>setPublishForm((current)=>({...current,contentType:event.target.value}))}><option value="challenge">تمرین برنامه‌نویسی</option><option value="tutorial">آموزش</option></select></label>
            <label>عنوان<input required value={publishForm.title} onChange={(event)=>setPublishForm((current)=>({...current,title:event.target.value}))} maxLength={160} placeholder="عنوان واضح و کوتاه"/></label>
            <label>خلاصه<input required value={publishForm.summary} onChange={(event)=>setPublishForm((current)=>({...current,summary:event.target.value}))} maxLength={2000} placeholder="این محتوا چه چیزی یاد می‌دهد یا چه مسئله‌ای دارد؟"/></label>
            <label>متن کامل / صورت مسئله<textarea required rows={7} value={publishForm.body} onChange={(event)=>setPublishForm((current)=>({...current,body:event.target.value}))} maxLength={50000} placeholder="متن آموزش یا صورت دقیق تمرین را بنویس…"/></label>
            {publishForm.contentType === "challenge" && <>
              <div className="publish-two-fields"><label>زبان<select value={publishForm.language} onChange={(event)=>setPublishForm((current)=>({...current,language:event.target.value}))}>{["Python","Java","C","C++","JavaScript"].map((item)=><option key={item}>{item}</option>)}</select></label><label>سطح<select value={publishForm.difficulty} onChange={(event)=>setPublishForm((current)=>({...current,difficulty:event.target.value}))}>{["آسان","متوسط","پیشرفته"].map((item)=><option key={item}>{item}</option>)}</select></label></div>
              <label>کد اولیه <span className="optional-label">اختیاری</span><textarea rows={5} dir="ltr" value={publishForm.starterCode} onChange={(event)=>setPublishForm((current)=>({...current,starterCode:event.target.value}))} placeholder="// starter code"/></label>
            </>}
            <div className="dialog-note"><ShieldCheck size={15}/> این محتوا عمومی است و همه می‌توانند آن را بخوانند؛ ویرایش و حذف فقط برای نویسنده مجاز است. از انتشار اطلاعات شخصی یا کلیدهای دسترسی خودداری کن.</div>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={()=>setPublishDialog(false)}>انصراف</button><button className="button button-primary" type="submit" disabled={publishBusy}>{publishBusy?<LoaderCircle size={15} className="spin"/>:<Plus size={15}/>} انتشار عمومی</button></div>
          </form>
        </div>
      </div>}
      {toast && <div className="toast"><CheckCircle2 size={16} />{toast}</div>}
    </div>
  );
}