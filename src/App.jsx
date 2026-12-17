import { useEffect, useMemo, useRef, useState } from "react";
import CodeWorkspace from "./components/CodeWorkspace.jsx";
import PublicSite from "./components/PublicSite.jsx";
import { CHALLENGES, CHALLENGE_TOPICS } from "./data/challenges.js";
import {
  Activity, ArrowLeft, ArrowUpLeft, Bell, BookOpen, Braces, Check,
  CheckCircle2, ChevronDown, ChevronLeft, CircleDot, CircleHelp, Clock3,
  Code2, Copy, ExternalLink, Eye, FileCode2, FileJson, Filter, Folder,
  FolderGit2, GitBranch, GitCommitHorizontal, GitFork, GitPullRequest,
  Globe, GraduationCap, Hash, LayoutDashboard, Link2, LoaderCircle,
  Lock, LogOut, Mail, Menu, MessageSquare, Moon, Plus, RefreshCw,
  Search, Send, ShieldCheck, Sparkles, Star, Sun, Tag, Terminal, Trophy,
  UserRound, Users, Wrench, X, Zap, Layers3
} from "lucide-react";
import {
  account, ID, TABLES
} from "./lib/appwrite";
import {
  createCommunityPost, createOwnedRow, createPublishedContent, deleteCommunityPost, deleteOwnedRow,
  isOwnedBy, listOwnedRows, loadWorkspace, saveLearningProgress, saveProfile
} from "./lib/cloud";
import { platformApi } from "./lib/platformApi";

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
    return hash.startsWith("repo/") ? "repository-detail" : NAV.some((item) => item.id === hash) || PUBLIC_ROUTES.includes(hash) ? hash : "home";
  });
  const [theme, setTheme] = useState(() => {
    try { return window.localStorage.getItem("irakode.theme.v2") || "dark"; } catch { return "dark"; }
  });
  const [mobileSidebar, setMobileSidebar] = useState(false);
  const [toast, setToast] = useState("");
  const [pageError, setPageError] = useState("");
  const [commandOpen, setCommandOpen] = useState(false);
  const [commandQuery, setCommandQuery] = useState("");
  const [repoDialog, setRepoDialog] = useState(false);
  const [repoForm, setRepoForm] = useState({
    name: "", description: "", visibility: "private", defaultBranch: "main",
    initializeReadme: true, gitignore: "", license: ""
  });
  const [repositories, setRepositories] = useState([]);
  const [exploreResults, setExploreResults] = useState([]);
  const [repoMode, setRepoMode] = useState("mine");
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState("");
  const [repoSearch, setRepoSearch] = useState("");
  const [starredRepos, setStarredRepos] = useState([]);
  const [selectedRepository, setSelectedRepository] = useState(() => {
    const hash = window.location.hash.replace(/^#/, "");
    if (!hash.startsWith("repo/")) return null;
    const parts = hash.slice(5).split("/");
    return parts.length === 2 ? { owner: decodeURIComponent(parts[0]), name: decodeURIComponent(parts[1]) } : null;
  });
  const initialRepositoryLoaded = useRef("");
  const [repositoryDetail, setRepositoryDetail] = useState(null);
  const [repositoryBranches, setRepositoryBranches] = useState([]);
  const [repositoryFiles, setRepositoryFiles] = useState([]);
  const [repositoryFile, setRepositoryFile] = useState(null);
  const [repositoryPath, setRepositoryPath] = useState("");
  const [repositoryCommits, setRepositoryCommits] = useState([]);
  const [repositoryIssues, setRepositoryIssues] = useState([]);
  const [repositoryPulls, setRepositoryPulls] = useState([]);
  const [repositoryReleases, setRepositoryReleases] = useState([]);
  const [repositoryTab, setRepositoryTab] = useState("code");
  const [repositoryBranch, setRepositoryBranch] = useState("main");
  const [repositoryBusy, setRepositoryBusy] = useState(false);
  const [gitCredentials, setGitCredentials] = useState(null);
  const [gitCredentialsBusy, setGitCredentialsBusy] = useState(false);
  const [issueDialog, setIssueDialog] = useState(false);
  const [issueForm, setIssueForm] = useState({ title: "", body: "" });
  const [issueBusy, setIssueBusy] = useState(false);
  const [fileDialog, setFileDialog] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileForm, setFileForm] = useState({ path: "", content: "", message: "Update file", sha: "" });
  const [fileEditorName, setFileEditorName] = useState("main.py");
  const [fileEditorLanguage, setFileEditorLanguage] = useState("Python");
  const [branchDialog, setBranchDialog] = useState(false);
  const [branchBusy, setBranchBusy] = useState(false);
  const [branchForm, setBranchForm] = useState({ branchName: "", oldBranchName: "main" });
  const [pullDialog, setPullDialog] = useState(false);
  const [pullBusy, setPullBusy] = useState(false);
  const [pullForm, setPullForm] = useState({ title: "", head: "", base: "main", body: "" });
  const [challengeFilter, setChallengeFilter] = useState("همه");
  const [selectedChallenge, setSelectedChallenge] = useState(CHALLENGES[0].id);
  const [challengeCode, setChallengeCode] = useState(CHALLENGES[0].starter);
  const [editorLanguage, setEditorLanguage] = useState(CHALLENGES[0].language);
  const [editorFileName, setEditorFileName] = useState("main.py");
  const [publishDialog, setPublishDialog] = useState(false);
  const [publishBusy, setPublishBusy] = useState(false);
  const [publishForm, setPublishForm] = useState({ contentType: "challenge", title: "", summary: "", body: "", language: "Python", difficulty: "آسان", starterCode: "", testCases: "[]" });
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [judgeBusy, setJudgeBusy] = useState(false);
  const [judgeResult, setJudgeResult] = useState(null);
  const [judgeError, setJudgeError] = useState("");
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
  const projects = repositories;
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
        setRepoDialog(false);
        setIssueDialog(false);
        setFileDialog(false);
        setBranchDialog(false);
        setPullDialog(false);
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
      if (hash.startsWith("repo/")) {
        const parts = hash.slice(5).split("/");
        if (parts.length === 2) {
          setSelectedRepository({ owner: decodeURIComponent(parts[0]), name: decodeURIComponent(parts[1]) });
          setView("repository-detail");
        }
      } else if (NAV.some((item) => item.id === hash) || PUBLIC_ROUTES.includes(hash)) setView(hash);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (!user) {
      setWorkspace(EMPTY_WORKSPACE);
      setRepositories([]);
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
    loadRepositories();
    return () => { active = false; };
  }, [user?.$id]);

  useEffect(() => {
    document.title = (view === "repository-detail" && selectedRepository
      ? selectedRepository.owner + "/" + selectedRepository.name
      : activeNav.label) + " | IRAKODE";
  }, [activeNav.label, view, selectedRepository?.owner, selectedRepository?.name]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navigate = (id) => {
    setView(id);
    setMobileSidebar(false);
    setCommandOpen(false);
    setSelectedRepository(null);
    setRepositoryDetail(null);
    initialRepositoryLoaded.current = "";
    window.location.hash = id;
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const loadRepositories = async () => {
    setRepoLoading(true);
    setRepoError("");
    try {
      const data = await platformApi.listRepositories();
      setRepositories(data.repositories || []);
    } catch (error) {
      setRepoError(error.message);
      setRepositories([]);
    } finally {
      setRepoLoading(false);
    }
  };

  const openRepository = async (repo) => {
    const owner = typeof repo.owner === "string" ? repo.owner : repo.owner?.login || repo.owner?.username;
    const name = repo.name;
    if (!owner || !name) return;
    setSelectedRepository({ owner, name });
    setRepositoryTab("code");
    setRepositoryPath("");
    setRepositoryFile(null);
    setRepositoryBusy(true);
    setRepoError("");
    setView("repository-detail");
    window.location.hash = "repo/" + encodeURIComponent(owner) + "/" + encodeURIComponent(name);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const [detail, branchResult, contents, commits] = await Promise.all([
        platformApi.getRepository(owner, name),
        platformApi.getBranches(owner, name),
        platformApi.getContents(owner, name, "", repo.default_branch || repo.defaultBranch || "main"),
        platformApi.getCommits(owner, name, repo.default_branch || repo.defaultBranch || "main")
      ]);
      setRepositoryDetail(detail.repository || detail);
      setRepositoryBranches(branchResult.branches || []);
      setRepositoryFiles(Array.isArray(contents.contents) ? contents.contents : contents.contents ? [contents.contents] : []);
      setRepositoryCommits(commits.commits || []);
      setRepositoryBranch(repo.default_branch || repo.defaultBranch || detail.default_branch || "main");
    } catch (error) {
      setRepoError(error.message);
      setRepositoryDetail(null);
    } finally {
      setRepositoryBusy(false);
    }
  };

  const exploreRepositories = async (event) => {
    event?.preventDefault?.();
    setRepoLoading(true);
    setRepoError("");
    try {
      const result = await platformApi.exploreRepositories(repoSearch.trim());
      setExploreResults(result.repositories || []);
    } catch (error) {
      setRepoError(error.message);
      setExploreResults([]);
    } finally {
      setRepoLoading(false);
    }
  };

  const toggleRepositoryStar = async (repo, starred) => {
    try {
      if (starred) await platformApi.unstarRepository(repo.owner, repo.name);
      else await platformApi.starRepository(repo.owner, repo.name);
      setStarredRepos((items) => starred
        ? items.filter((id) => id !== repo.id)
        : [...items, repo.id]);
      setToast(starred ? "ستاره برداشته شد." : "مخزن به علاقه‌مندی‌ها اضافه شد.");
    } catch (error) {
      setRepoError(error.message);
    }
  };

  useEffect(() => {
    const owner = selectedRepository?.owner;
    const name = selectedRepository?.name;
    const key = owner && name ? owner + "/" + name : "";
    if (!user || view !== "repository-detail" || !key || repositoryBusy || repositoryDetail || initialRepositoryLoaded.current === key) return;
    initialRepositoryLoaded.current = key;
    openRepository(selectedRepository);
  }, [user?.$id, view, selectedRepository?.owner, selectedRepository?.name]);

  const createRepository = async (event) => {
    event.preventDefault();
    setRepoError("");
    setRepoLoading(true);
    try {
      const result = await platformApi.createRepository(repoForm);
      setRepoDialog(false);
      setRepoForm({ name: "", description: "", visibility: "private", defaultBranch: "main", initializeReadme: true, gitignore: "", license: "" });
      await loadRepositories();
      if (result.repository) await openRepository(result.repository);
      setToast("مخزن مستقل IRAKODE ساخته شد.");
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setRepoLoading(false);
    }
  };

  const changeRepositoryTab = async (tab) => {
    if (!selectedRepository) return;
    setRepositoryTab(tab);
    setRepositoryFile(null);
    setRepositoryBusy(true);
    setRepoError("");
    const { owner, name } = selectedRepository;
    try {
      if (tab === "code") {
        const contents = await platformApi.getContents(owner, name, repositoryPath, repositoryBranch);
        setRepositoryFiles(Array.isArray(contents.contents) ? contents.contents : contents.contents ? [contents.contents] : []);
      } else if (tab === "commits") {
        const commits = await platformApi.getCommits(owner, name, repositoryBranch);
        setRepositoryCommits(commits.commits || []);
      } else if (tab === "issues") {
        const issues = await platformApi.getIssues(owner, name, "all");
        setRepositoryIssues(issues.issues || []);
      } else if (tab === "pulls") {
        const pulls = await platformApi.getPulls(owner, name);
        setRepositoryPulls(pulls.pulls || []);
      } else if (tab === "releases") {
        const releases = await platformApi.getReleases(owner, name);
        setRepositoryReleases(releases.releases || []);
      }
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setRepositoryBusy(false);
    }
  };

  const changeRepositoryBranch = async (branch) => {
    if (!selectedRepository) return;
    setRepositoryBranch(branch);
    setRepositoryPath("");
    setRepositoryFile(null);
    setRepositoryBusy(true);
    try {
      const [contents, commits] = await Promise.all([
        platformApi.getContents(selectedRepository.owner, selectedRepository.name, "", branch),
        platformApi.getCommits(selectedRepository.owner, selectedRepository.name, branch)
      ]);
      setRepositoryFiles(Array.isArray(contents.contents) ? contents.contents : contents.contents ? [contents.contents] : []);
      setRepositoryCommits(commits.commits || []);
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setRepositoryBusy(false);
    }
  };

  const openRepositoryFile = async (item) => {
    if (!selectedRepository) return;
    if (item.type === "dir") {
      const nextPath = [repositoryPath, item.name].filter(Boolean).join("/");
      setRepositoryPath(nextPath);
      setRepositoryBusy(true);
      try {
        const result = await platformApi.getContents(selectedRepository.owner, selectedRepository.name, nextPath, repositoryBranch);
        setRepositoryFiles(Array.isArray(result.contents) ? result.contents : result.contents ? [result.contents] : []);
      } catch (error) {
        setRepoError(error.message);
      } finally {
        setRepositoryBusy(false);
      }
      return;
    }
    try {
      const result = await platformApi.getContents(selectedRepository.owner, selectedRepository.name, item.path, repositoryBranch);
      const file = result.contents || result;
      let text = "";
      try {
        const binary = atob(String(file.content || "").replace(/\\s/g, ""));
        const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
        text = new TextDecoder("utf-8").decode(bytes);
      } catch {
        text = "نمایش این فایل متنی ممکن نیست.";
      }
      setRepositoryFile({ ...file, text });
    } catch (error) {
      setRepoError(error.message);
    }
  };

  const createRepositoryIssue = async (event) => {
    event.preventDefault();
    if (!selectedRepository) return;
    setIssueBusy(true);
    try {
      await platformApi.createIssue(selectedRepository.owner, selectedRepository.name, issueForm);
      setIssueForm({ title: "", body: "" });
      setIssueDialog(false);
      await changeRepositoryTab("issues");
      setToast("Issue ثبت شد.");
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setIssueBusy(false);
    }
  };

  const beginCreateRepositoryFile = () => {
    setFileForm({ path: "", content: "", message: "Add new file", sha: "" });
    setFileEditorName("main.py");
    setFileEditorLanguage("Python");
    setFileDialog(true);
  };

  const beginEditRepositoryFile = (file) => {
    const path = file.path || file.name || "main.txt";
    const extension = path.split(".").pop().toLowerCase();
    const languages = { py: "Python", java: "Java", c: "C", h: "C", cc: "C++", cpp: "C++", hpp: "C++", js: "JavaScript", mjs: "JavaScript" };
    setFileForm({ path, content: file.text || "", message: "Update " + path, sha: file.sha || "" });
    setFileEditorName(path.split("/").pop());
    setFileEditorLanguage(languages[extension] || "Python");
    setFileDialog(true);
  };

  const saveRepositoryFile = async (event) => {
    event.preventDefault();
    if (!selectedRepository) return;
    setFileBusy(true);
    setRepoError("");
    try {
      await platformApi.saveRepositoryFile(selectedRepository.owner, selectedRepository.name, {
        ...fileForm,
        branch: repositoryBranch,
        sha: fileForm.sha || undefined
      });
      setFileDialog(false);
      await changeRepositoryTab("code");
      const history = await platformApi.getCommits(selectedRepository.owner, selectedRepository.name, repositoryBranch);
      setRepositoryCommits(history.commits || []);
      setToast("تغییر فایل با Commit جدید ذخیره شد.");
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setFileBusy(false);
    }
  };

  const createRepositoryBranch = async (event) => {
    event.preventDefault();
    if (!selectedRepository) return;
    setBranchBusy(true);
    try {
      await platformApi.createBranch(selectedRepository.owner, selectedRepository.name, branchForm);
      setBranchDialog(false);
      setBranchForm({ branchName: "", oldBranchName: repositoryBranch });
      const result = await platformApi.getBranches(selectedRepository.owner, selectedRepository.name);
      setRepositoryBranches(result.branches || []);
      setToast("شاخهٔ جدید ساخته شد.");
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setBranchBusy(false);
    }
  };

  const createRepositoryPullRequest = async (event) => {
    event.preventDefault();
    if (!selectedRepository) return;
    setPullBusy(true);
    try {
      await platformApi.createPullRequest(selectedRepository.owner, selectedRepository.name, pullForm);
      setPullDialog(false);
      setPullForm({ title: "", head: "", base: repositoryBranch, body: "" });
      await changeRepositoryTab("pulls");
      setToast("Pull Request ثبت شد.");
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setPullBusy(false);
    }
  };

  const showGitCredentials = async () => {
    setGitCredentialsBusy(true);
    try {
      const data = await platformApi.getGitCredentials();
      setGitCredentials(data);
    } catch (error) {
      setRepoError(error.message);
    } finally {
      setGitCredentialsBusy(false);
    }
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
      setToast("پیش‌نویس پاسخ در حساب IRAKODE ذخیره شد. برای داوری، اجرای داوری را بزن.");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setChallengeBusy(false);
    }
  };

  const judgeCurrentChallenge = async () => {
    if (!challengeCode.trim()) {
      setJudgeError("ابتدا کدت را وارد کن.");
      return;
    }
    setJudgeBusy(true);
    setJudgeError("");
    setJudgeResult(null);
    try {
      const response = await platformApi.submitForJudging(currentChallenge.id, editorLanguage, challengeCode);
      setJudgeResult(response.result);
      const refreshed = await listOwnedRows(TABLES.submissions, user.$id);
      setWorkspace((state) => ({ ...state, submissions: refreshed }));
      setToast("داوری تمام شد؛ نتیجه از تست‌های واقعی محاسبه شد.");
    } catch (error) {
      setJudgeError(error.message);
    } finally {
      setJudgeBusy(false);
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
      let hiddenTests = [];
      if (publishForm.contentType === "challenge") {
        try {
          hiddenTests = JSON.parse(publishForm.testCases);
        } catch {
          throw new Error("فرمت آزمون‌ها JSON معتبر نیست.");
        }
        if (!Array.isArray(hiddenTests) || hiddenTests.length < 1 || hiddenTests.length > 25) {
          throw new Error("برای انتشار تمرین، بین ۱ تا ۲۵ آزمون مخفی وارد کن.");
        }
        if (hiddenTests.some((item) => typeof item.stdin !== "string" || typeof item.expectedOutput !== "string")) {
          throw new Error('هر آزمون باید دو فیلد متنی "stdin" و "expectedOutput" داشته باشد.');
        }
      }

      const row = await createPublishedContent(user, publishForm);
      try {
        if (publishForm.contentType === "challenge") {
          await platformApi.savePrivateTestCases(row.$id, hiddenTests);
        }
      } catch (saveError) {
        await deleteOwnedRow(TABLES.publishedContent, row.$id).catch(() => {});
        throw new Error("تمرین منتشر نشد؛ ذخیرهٔ آزمون‌های مخفی روی سرور ممکن نشد. " + saveError.message);
      }

      setWorkspace((current) => ({ ...current, publishedContent: [row, ...(current.publishedContent || [])] }));
      setPublishDialog(false);
      setPublishForm({ contentType: "challenge", title: "", summary: "", body: "", language: "Python", difficulty: "آسان", starterCode: "", testCases: "[]" });
      setToast(publishForm.contentType === "challenge"
        ? "تمرین و آزمون‌های مخفی آن منتشر شدند."
        : "آموزش به‌صورت عمومی منتشر شد.");
    } catch (error) {
      setToast(errorMessage(error));
    } finally {
      setPublishBusy(false);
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
      <PageHeader eyebrow="فضای توسعهٔ تو" title={"سلام، " + (workspace.profile?.displayName || user.name || "توسعه‌دهنده")} description="پروژه‌ها، تمرین‌ها و مسیر یادگیری‌ات از حساب ایراکد دریافت می‌شوند و بین دستگاه‌ها همگام می‌مانند." actions={<button className="button button-primary" onClick={() => { setRepoDialog(true); navigate("repositories"); }}><Plus size={16} /> مخزن تازه</button>} />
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
            <button className="quick-action" onClick={() => navigate("repositories")}><span className="quick-icon violet"><FolderGit2 size={19} /></span><strong>پروژه‌ها و مخزن‌ها</strong><small>فضای مستقل IRAKODE</small><ArrowLeft size={15} /></button>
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

  const copyText = async (value, label = "متن") => {
    try {
      await navigator.clipboard.writeText(String(value || ""));
      setToast(label + " کپی شد.");
    } catch {
      setToast("کپی خودکار ممکن نشد؛ متن را انتخاب و کپی کن.");
    }
  };

  const filteredRepositories = (repoMode === "mine" ? repositories : exploreResults).filter((repo) => {
    const term = repoSearch.trim().toLocaleLowerCase("fa");
    return !term || [repo.name, repo.fullName, repo.description, repo.owner, repo.language].filter(Boolean).join(" ").toLocaleLowerCase("fa").includes(term);
  });

  const renderRepositories = () => (
    <>
      <PageHeader
        eyebrow="فضای کد IRAKODE"
        title="مخزن‌های کد"
        description="پروژه‌های خودت را بساز، کدها را نسخه‌بندی کن و با شاخه‌ها، Commitها و Issueها مدیریتشان کن."
        actions={<button className="button button-primary" onClick={() => setRepoDialog(true)}><Plus size={16}/> مخزن جدید</button>}
      />
      <div className="repo-toolbar surface-card">
        <div className="repo-mode-tabs">
          <button className={repoMode === "mine" ? "active" : ""} onClick={() => { setRepoMode("mine"); setRepoError(""); }}>مخزن‌های من <b>{repositories.length.toLocaleString("fa-IR")}</b></button>
          <button className={repoMode === "explore" ? "active" : ""} onClick={() => { setRepoMode("explore"); setRepoError(""); }}>کشف پروژه‌ها</button>
        </div>
        <div className="repo-toolbar-actions">
          <label className="repo-search-field"><Search size={16}/><input value={repoSearch} onChange={(event) => setRepoSearch(event.target.value)} placeholder="جست‌وجو در مخزن‌ها…"/></label>
          {repoMode === "explore" && <button className="button button-secondary" onClick={exploreRepositories} disabled={repoLoading}>{repoLoading ? <LoaderCircle size={15} className="spin"/> : <Search size={15}/>} جست‌وجوی عمومی</button>}
          {repoMode === "mine" && <button className="button button-secondary" onClick={loadRepositories} disabled={repoLoading}>{repoLoading ? <LoaderCircle size={15} className="spin"/> : <RefreshCw size={15}/>} تازه‌سازی</button>}
        </div>
      </div>
      {repoError && <div className="global-error"><InfoIcon/>{repoError}<button onClick={() => setRepoError("")}>بستن</button></div>}
      <div className="repo-list-heading">
        <div><span className="eyebrow">{repoMode === "mine" ? "YOUR WORKSPACE" : "COMMUNITY"}</span><h2>{repoMode === "mine" ? "پروژه‌های تو" : "مخزن‌های عمومی"}</h2></div>
        <span className="count-pill">{filteredRepositories.length.toLocaleString("fa-IR")} مخزن</span>
      </div>
      {repoLoading && <div className="loading-line"><span/> در حال دریافت مخزن‌ها…</div>}
      {!repoLoading && filteredRepositories.length > 0 && (
        <div className="repo-grid">
          {filteredRepositories.map((repo) => (
            <article className="repo-card surface-card" key={repo.id || repo.fullName}>
              <div className="repo-card-head">
                <span className="repo-card-icon"><FolderGit2 size={19}/></span>
                <div className="repo-card-title">
                  <button onClick={() => openRepository(repo)}>{repo.name}</button>
                  <small>{repo.owner || "IRAKODE"} / {repo.name}</small>
                </div>
                <span className={"repo-visibility " + (repo.private ? "private" : "public")}>{repo.private ? <><Lock size={12}/> خصوصی</> : <><Eye size={12}/> عمومی</>}</span>
              </div>
              <p>{repo.description || "این مخزن هنوز توضیحی ندارد."}</p>
              <div className="repo-card-meta">
                <span><GitBranch size={13}/> {repo.defaultBranch || "main"}</span>
                {repo.language && <span><Code2 size={13}/> {repo.language}</span>}
                <span><Star size={13}/> {Number(repo.stars || 0).toLocaleString("fa-IR")}</span>
                <span><GitFork size={13}/> {Number(repo.forks || 0).toLocaleString("fa-IR")}</span>
              </div>
              <div className="repo-card-actions">
                <button className="button button-secondary button-small" onClick={() => openRepository(repo)}><Folder size={14}/> مشاهدهٔ پروژه</button>
                <button className="icon-action" onClick={() => copyText(repo.cloneUrl, "نشانی Clone")} aria-label="کپی نشانی Clone"><Copy size={15}/></button>
                {repoMode === "explore" && <button className="icon-action" onClick={() => toggleRepositoryStar(repo, starredRepos.includes(repo.id))} aria-label="ستاره‌دادن"><Star size={15} fill={starredRepos.includes(repo.id) ? "currentColor" : "none"}/></button>}
              </div>
            </article>
          ))}
        </div>
      )}
      {!repoLoading && filteredRepositories.length === 0 && (
        <EmptyState
          icon={FolderGit2}
          title={repoMode === "mine" ? "هنوز مخزنی نساخته‌ای" : "مخزنی پیدا نشد"}
          description={repoMode === "mine" ? "اولین مخزن خودت را بساز؛ فایل‌ها و تاریخچهٔ Git روی سرور IRAKODE نگه‌داری می‌شوند." : "عبارت جست‌وجو را عوض کن یا بعداً دوباره بررسی کن."}
          action={repoMode === "mine" ? <button className="button button-primary" onClick={() => setRepoDialog(true)}><Plus size={15}/> ساخت اولین مخزن</button> : <button className="button button-secondary" onClick={exploreRepositories}><RefreshCw size={15}/> تلاش دوباره</button>}
        />
      )}
    </>
  );

  const renderRepositoryDetail = () => (
    <>
      <div className="repo-detail-top">
        <div>
          <button className="text-button repo-back" onClick={() => navigate("repositories")}><ArrowLeft size={14}/> بازگشت به مخزن‌ها</button>
          <div className="repo-detail-title">
            <FolderGit2 size={22}/>
            <span><small>{selectedRepository?.owner || ""}</small><h1>{selectedRepository?.name || "مخزن"}</h1></span>
            {repositoryDetail && <span className={"repo-visibility " + (repositoryDetail.private ? "private" : "public")}>{repositoryDetail.private ? <><Lock size={12}/> خصوصی</> : <><Eye size={12}/> عمومی</>}</span>}
          </div>
          <p>{repositoryDetail?.description || "مخزن کد در فضای مستقل IRAKODE."}</p>
        </div>
        <div className="repo-detail-actions">
          <button className="button button-secondary" onClick={showGitCredentials} disabled={gitCredentialsBusy}>{gitCredentialsBusy ? <LoaderCircle size={15} className="spin"/> : <Copy size={15}/>} دسترسی Git</button>
        </div>
      </div>
      {repoError && <div className="global-error"><InfoIcon/>{repoError}<button onClick={() => setRepoError("")}>بستن</button></div>}
      {gitCredentials && (
        <section className="surface-card git-credentials-panel">
          <div><strong>اتصال از ترمینال</strong><small>از این اطلاعات برای Clone و Push با HTTPS استفاده کن. رمز عبور را با کسی به اشتراک نگذار.</small></div>
          <label>نشانی Clone<input readOnly dir="ltr" value={repositoryDetail?.clone_url || repositoryDetail?.cloneUrl || ("https://" + gitCredentials.host + "/" + selectedRepository?.owner + "/" + selectedRepository?.name + ".git")}/></label>
          <label>نام کاربری<input readOnly dir="ltr" value={gitCredentials.username}/></label>
          <label>رمز اتصال<input readOnly dir="ltr" type="password" value={gitCredentials.password}/></label>
          <div className="repo-inline-actions"><button className="button button-secondary button-small" onClick={() => copyText(gitCredentials.password, "رمز اتصال")}>کپی رمز</button><button className="text-button" onClick={() => setGitCredentials(null)}>پنهان‌کردن</button></div>
          <p>در ترمینال اجرا کن: <code dir="ltr">git clone https://{gitCredentials.host}/{selectedRepository?.owner}/{selectedRepository?.name}.git</code></p>
        </section>
      )}
      {repositoryDetail && <div className="repo-stats-row">
        <span><Star size={15}/> {Number(repositoryDetail.stars_count || repositoryDetail.stars || 0).toLocaleString("fa-IR")} ستاره</span>
        <span><GitFork size={15}/> {Number(repositoryDetail.forks_count || repositoryDetail.forks || 0).toLocaleString("fa-IR")} انشعاب</span>
        <span><CircleDot size={15}/> {Number(repositoryDetail.open_issues_count || 0).toLocaleString("fa-IR")} Issue باز</span>
        <span><GitBranch size={15}/> {repositoryBranches.length.toLocaleString("fa-IR")} شاخه</span>
      </div>}
      <nav className="repo-detail-tabs">
        {[["code","کد",Code2],["commits","Commitها",GitCommitHorizontal],["issues","Issues",CircleDot],["pulls","Pull Requests",GitPullRequest],["releases","انتشارها",Tag]].map(([id,label,Icon]) => (
          <button key={id} className={repositoryTab === id ? "active" : ""} onClick={() => changeRepositoryTab(id)}><Icon size={15}/>{label}</button>
        ))}
      </nav>
      <section className="surface-card repo-detail-content">
        {repositoryBusy && <div className="loading-line"><span/> در حال دریافت اطلاعات مخزن…</div>}
        {!repositoryBusy && repositoryTab === "code" && (
          <>
            <div className="repo-file-toolbar">
              <div className="repo-branch-select"><GitBranch size={15}/><select value={repositoryBranch} onChange={(event) => changeRepositoryBranch(event.target.value)}>{repositoryBranches.map((branch) => <option key={branch.name} value={branch.name}>{branch.name}</option>)}</select></div>
              <button className="button button-secondary button-small" onClick={() => {setBranchForm({branchName:"",oldBranchName:repositoryBranch});setBranchDialog(true);}}><GitBranch size={14}/> شاخهٔ تازه</button>
              <button className="button button-primary button-small" onClick={beginCreateRepositoryFile}><Plus size={14}/> فایل جدید</button>
              <span dir="ltr">{repositoryPath || "/"}</span>
              {repositoryPath && <button className="text-button" onClick={async () => {
                const parent = repositoryPath.split("/").slice(0,-1).join("/");
                setRepositoryPath(parent);
                setRepositoryBusy(true);
                try {
                  const result = await platformApi.getContents(selectedRepository.owner, selectedRepository.name, parent, repositoryBranch);
                  setRepositoryFiles(Array.isArray(result.contents) ? result.contents : result.contents ? [result.contents] : []);
                } catch (error) { setRepoError(error.message); }
                finally { setRepositoryBusy(false); }
              }}><ArrowLeft size={13}/> پوشهٔ بالاتر</button>}
            </div>
            {repositoryFile ? (
              <div className="repo-file-viewer">
                <div><span><FileCode2 size={15}/>{repositoryFile.path || repositoryFile.name}</span><div className="repo-inline-actions"><button className="button button-secondary button-small" onClick={() => beginEditRepositoryFile(repositoryFile)}><Code2 size={13}/> ویرایش</button><button className="button button-secondary button-small" onClick={() => setRepositoryFile(null)}>بازگشت</button></div></div>
                <pre dir="ltr">{repositoryFile.text}</pre>
              </div>
            ) : repositoryFiles.length ? (
              <div className="repo-file-list">
                {repositoryFiles.map((item) => <button key={item.path || item.name} onClick={() => openRepositoryFile(item)}>
                  <span>{item.type === "dir" ? <Folder size={17}/> : <FileCode2 size={17}/>}<b dir="ltr">{item.name}</b></span>
                  <small>{item.type === "dir" ? "پوشه" : item.size ? (item.size / 1024).toFixed(1) + " KB" : "فایل"}</small>
                  <ChevronLeft size={14}/>
                </button>)}
              </div>
            ) : <EmptyState icon={Folder} title="این شاخه فایل ندارد" description="برای شروع، یک README بساز یا از Git Push استفاده کن."/>}
          </>
        )}
        {!repositoryBusy && repositoryTab === "commits" && (
          <div className="repo-event-list">{repositoryCommits.length ? repositoryCommits.map((commit) => <article key={commit.sha}>
            <span className="repo-event-icon"><GitCommitHorizontal size={17}/></span><div><strong>{commit.commit?.message?.split("\n")[0] || "Commit"}</strong><small>{commit.commit?.author?.name || "Developer"} · {formatDate(commit.commit?.author?.date)}</small></div><code dir="ltr">{String(commit.sha || "").slice(0,7)}</code>
          </article>) : <EmptyState icon={GitCommitHorizontal} title="Commitی ثبت نشده" description="با Push نخستین تغییرات، تاریخچهٔ پروژه اینجا نمایش داده می‌شود."/>}</div>
        )}
        {!repositoryBusy && repositoryTab === "issues" && (
          <div className="repo-events">
            <div className="repo-events-heading"><strong>پیگیری کارها و باگ‌ها</strong><button className="button button-primary button-small" onClick={() => setIssueDialog(true)}><Plus size={14}/> Issue جدید</button></div>
            <div className="repo-event-list">{repositoryIssues.length ? repositoryIssues.map((issue) => <article key={issue.id}><span className="repo-event-icon"><CircleDot size={17}/></span><div><strong>#{issue.number} {issue.title}</strong><small>{issue.state} · {issue.user?.login || "Developer"}</small></div></article>) : <EmptyState icon={CircleDot} title="Issueی وجود ندارد" description="برای ثبت وظیفه یا گزارش باگ، یک Issue بساز."/>}</div>
          </div>
        )}
        {!repositoryBusy && repositoryTab === "pulls" && (
          <div className="repo-events">
            <div className="repo-events-heading"><strong>درخواست‌های ادغام</strong><button className="button button-primary button-small" onClick={() => {setPullForm({title:"",head:"",base:repositoryBranch,body:""});setPullDialog(true);}}><GitPullRequest size={14}/> درخواست تازه</button></div>
            <div className="repo-event-list">{repositoryPulls.length ? repositoryPulls.map((pull) => <article key={pull.id}><span className="repo-event-icon"><GitPullRequest size={17}/></span><div><strong>#{pull.number} {pull.title}</strong><small>{pull.state} · {pull.user?.login || "Developer"}</small></div></article>) : <EmptyState icon={GitPullRequest} title="Pull Requestی وجود ندارد" description="شاخهٔ کاری بساز و پس از Push تغییرات، درخواست ادغام ایجاد کن."/>}</div>
          </div>
        )}
        {!repositoryBusy && repositoryTab === "releases" && (
          <div className="repo-event-list">{repositoryReleases.length ? repositoryReleases.map((release) => <article key={release.id}><span className="repo-event-icon"><Tag size={17}/></span><div><strong>{release.name || release.tag_name}</strong><small>{release.tag_name} · {formatDate(release.published_at || release.created_at)}</small></div></article>) : <EmptyState icon={Tag} title="انتشاری منتشر نشده" description="نسخه‌های پایدار پروژه پس از ایجاد Release در اینجا دیده می‌شوند."/>}</div>
        )}
      </section>
    </>
  );

  const renderChallenges = () => (
    <>
      <PageHeader eyebrow="تمرین و سنجش مهارت" title="چالش‌های برنامه‌نویسی" description="از میان ۲۰۰ مسئله انتخاب کن، فایل منبع را وارد کن یا در ویرایشگر چندزبانه کدنویسی کن." actions={<button className="button button-primary" onClick={() => setPublishDialog(true)}><Plus size={16}/> انتشار تمرین یا آموزش</button>} />
      <div className="challenge-stats-strip"><span><Trophy size={17}/><b>۲۰۰</b> تمرین آماده</span><span><Code2 size={17}/> پنج زبان برنامه‌نویسی</span><span><Layers3 size={17}/> مخزن Git مستقل در حال راه‌اندازی</span></div>
      <div className="challenge-layout">
        <section className="surface-card challenge-list-card">
          <div className="card-heading"><div><span className="eyebrow">بانک تمرین</span><h3>انتخاب تمرین</h3></div><Trophy size={19}/></div>
          <div className="filter-chips">{Array.from(new Set([...CHALLENGE_TOPICS, "منتشرشده"])).map((item) => <button key={item} className={challengeFilter === item ? "filter-chip active" : "filter-chip"} onClick={() => setChallengeFilter(item)}>{item}</button>)}</div>
          <div className="challenge-list">
            {filteredChallenges.map((item) => <button key={item.id} className={"challenge-list-item" + (selectedChallenge === item.id ? " selected" : "")} onClick={() => {
              setSelectedChallenge(item.id);
              setChallengeCode(item.starter || "");
              setJudgeResult(null);
              setJudgeError("");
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
            <div className="answer-actions">
              <span>کد را ذخیره کن یا برای اجرای تست‌های مخفی بفرست.</span>
              <button className="button button-secondary" type="submit" disabled={challengeBusy}>{challengeBusy ? <LoaderCircle size={15} className="spin"/> : <Check size={15}/>} ذخیرهٔ پیش‌نویس</button>
              <button type="button" className="button button-primary" onClick={judgeCurrentChallenge} disabled={judgeBusy || !challengeCode.trim()}>{judgeBusy ? <LoaderCircle size={15} className="spin"/> : <Terminal size={15}/>} اجرای داوری</button>
            </div>
          </form>
          {judgeError && <div className="inline-message"><CircleHelp size={15}/>{judgeError}</div>}
          {judgeResult && <section className="judge-result-card surface-card">
            <div className="judge-result-head">
              <div><span className="eyebrow">JUDGE RESULT</span><h3>{judgeResult.verdict === "Accepted" ? "پاسخ پذیرفته شد" : judgeResult.verdict === "Partial" ? "پاسخ بخشی از آزمون‌ها را گذراند" : judgeResult.verdict}</h3></div>
              <strong className="judge-score">{Number(judgeResult.score || 0).toLocaleString("fa-IR")}%</strong>
            </div>
            <div className="judge-score-track"><span style={{width: Number(judgeResult.score || 0) + "%"}}/></div>
            <div className="judge-result-stats">
              <span><CheckCircle2 size={14}/> {Number(judgeResult.passed || 0).toLocaleString("fa-IR")} از {Number(judgeResult.total || 0).toLocaleString("fa-IR")} آزمون</span>
              {judgeResult.executionTime != null && <span><Clock3 size={14}/> {judgeResult.executionTime} s</span>}
              {judgeResult.memoryKb != null && <span><Layers3 size={14}/> {Number(judgeResult.memoryKb).toLocaleString("fa-IR")} KB</span>}
            </div>
            <div className="judge-case-list">{(judgeResult.cases || []).map((item) => <div key={item.index} className={item.accepted ? "judge-case accepted" : "judge-case rejected"}><span>{item.accepted ? <CheckCircle2 size={14}/> : <X size={14}/>} آزمون {Number(item.index).toLocaleString("fa-IR")}</span><b>{item.status}</b>{item.diagnostic && <small>{item.diagnostic}</small>}</div>)}</div>
          </section>}
          <div className="judge-status-panel"><ShieldCheck size={17}/><div><b>داوری امن</b><span>کد در Runner مستقل با محدودیت CPU، حافظه و زمان اجرا می‌شود. ورودی‌ها و خروجی‌های مورد انتظار مخفی می‌مانند.</span></div><span className="status-unavailable">Judge0</span></div>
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
      case "repository-detail": return renderRepositoryDetail();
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
          <div className="repo-server-note"><FolderGit2 size={16} /> سرور مخزن مستقل IRAKODE</div>
          <div className="sidebar-footer"><span>IRAKODE</span><span>نسخهٔ ۰٫۳٫۰</span></div>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <div className="topbar-start">
            <button className="mobile-nav-trigger" onClick={() => setMobileSidebar(true)} aria-label="باز کردن فهرست"><Menu size={19} /></button>
            <div className="breadcrumb"><span>ایراکد</span><ChevronLeft size={14} /><strong>{view === "repository-detail" && selectedRepository ? selectedRepository.owner + "/" + selectedRepository.name : activeNav.label}</strong></div>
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
        <footer className="app-footer"><Brand small /><span>ساخته‌شده برای ساختن، یادگرفتن و همکاری.</span></footer>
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

      {repoDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setRepoDialog(false); }}>
        <div className="form-dialog publish-dialog" role="dialog" aria-modal="true" aria-labelledby="repo-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">مخزن جدید</span><h2 id="repo-dialog-title">ساخت مخزن</h2></div><button className="icon-action" onClick={() => setRepoDialog(false)} aria-label="بستن"><X size={18}/></button></div>
          <form className="dialog-form" onSubmit={createRepository}>
            <label>نام مخزن<input autoFocus required value={repoForm.name} onChange={(event) => setRepoForm((current) => ({...current,name:event.target.value.replace(/[^A-Za-z0-9_.-]/g,"")}))} maxLength={100} placeholder="my-project" dir="ltr"/></label>
            <label>توضیح<input value={repoForm.description} onChange={(event) => setRepoForm((current) => ({...current,description:event.target.value}))} maxLength={350} placeholder="توضیح کوتاه دربارهٔ پروژه"/></label>
            <div className="publish-two-fields">
              <label>دسترسی<select value={repoForm.visibility} onChange={(event) => setRepoForm((current) => ({...current,visibility:event.target.value}))}><option value="private">خصوصی</option><option value="public">عمومی</option></select></label>
              <label>شاخهٔ اصلی<input dir="ltr" value={repoForm.defaultBranch} onChange={(event) => setRepoForm((current) => ({...current,defaultBranch:event.target.value}))} maxLength={100}/></label>
            </div>
            <label>قالب Gitignore <input value={repoForm.gitignore} onChange={(event) => setRepoForm((current) => ({...current,gitignore:event.target.value}))} placeholder="مثلاً Python" maxLength={80}/></label>
            <label>مجوز <input value={repoForm.license} onChange={(event) => setRepoForm((current) => ({...current,license:event.target.value}))} placeholder="مثلاً MIT" maxLength={80}/></label>
            <label className="repo-check"><input type="checkbox" checked={repoForm.initializeReadme} onChange={(event) => setRepoForm((current) => ({...current,initializeReadme:event.target.checked}))}/> ساخت README اولیه</label>
            {repoError && <div className="inline-message"><CircleHelp size={15}/>{repoError}</div>}
            <div className="dialog-note"><ShieldCheck size={15}/> مخزن روی زیرساخت Git اختصاصی IRAKODE ساخته می‌شود؛ دسترسی خصوصی به‌صورت پیش‌فرض فعال است.</div>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setRepoDialog(false)}>انصراف</button><button className="button button-primary" type="submit" disabled={repoLoading}>{repoLoading ? <LoaderCircle size={15} className="spin"/> : <Plus size={15}/>} ساخت مخزن</button></div>
          </form>
        </div>
      </div>}

      {issueDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIssueDialog(false); }}>
        <div className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="issue-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">پیگیری پروژه</span><h2 id="issue-dialog-title">Issue جدید</h2></div><button className="icon-action" onClick={() => setIssueDialog(false)} aria-label="بستن"><X size={18}/></button></div>
          <form className="dialog-form" onSubmit={createRepositoryIssue}>
            <label>عنوان<input required autoFocus value={issueForm.title} onChange={(event) => setIssueForm((current) => ({...current,title:event.target.value}))} maxLength={255}/></label>
            <label>توضیحات<textarea rows={6} value={issueForm.body} onChange={(event) => setIssueForm((current) => ({...current,body:event.target.value}))} maxLength={20000}/></label>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setIssueDialog(false)}>انصراف</button><button className="button button-primary" type="submit" disabled={issueBusy}>{issueBusy ? <LoaderCircle size={15} className="spin"/> : <Plus size={15}/>} ثبت Issue</button></div>
          </form>
        </div>
      </div>}

      {fileDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFileDialog(false); }}>
        <div className="form-dialog repo-file-dialog" role="dialog" aria-modal="true" aria-labelledby="repo-file-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">{fileForm.sha ? "ثبت تغییر" : "فایل تازه"}</span><h2 id="repo-file-dialog-title">{fileForm.sha ? "ویرایش فایل و Commit" : "ایجاد فایل و Commit"}</h2></div><button className="icon-action" onClick={() => setFileDialog(false)} aria-label="بستن"><X size={18}/></button></div>
          <form className="dialog-form" onSubmit={saveRepositoryFile}>
            <label>مسیر فایل<input dir="ltr" required value={fileForm.path} onChange={(event) => {setFileForm((current) => ({...current,path:event.target.value}));setFileEditorName(event.target.value.split("/").pop() || "main.py");}} placeholder="src/main.py"/></label>
            <label>پیام Commit<input required value={fileForm.message} onChange={(event) => setFileForm((current) => ({...current,message:event.target.value}))} maxLength={180}/></label>
            <CodeWorkspace value={fileForm.content} onChange={(content) => setFileForm((current) => ({...current,content}))} language={fileEditorLanguage} onLanguageChange={setFileEditorLanguage} fileName={fileEditorName} onFileNameChange={(name) => {setFileEditorName(name);setFileForm((current) => ({...current,path:current.path.includes("/") ? current.path.split("/").slice(0,-1).concat(name).join("/") : name}));}} />
            <div className="dialog-note"><GitCommitHorizontal size={15}/> با ذخیره، یک Commit واقعی روی شاخهٔ {repositoryBranch} ثبت می‌شود.</div>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setFileDialog(false)}>انصراف</button><button className="button button-primary" type="submit" disabled={fileBusy || !fileForm.path.trim()}>{fileBusy ? <LoaderCircle size={15} className="spin"/> : <GitCommitHorizontal size={15}/>} ثبت Commit</button></div>
          </form>
        </div>
      </div>}

      {branchDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setBranchDialog(false); }}>
        <div className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="branch-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">شاخهٔ Git</span><h2 id="branch-dialog-title">ساخت شاخه</h2></div><button className="icon-action" onClick={() => setBranchDialog(false)} aria-label="بستن"><X size={18}/></button></div>
          <form className="dialog-form" onSubmit={createRepositoryBranch}>
            <label>نام شاخهٔ جدید<input required dir="ltr" value={branchForm.branchName} onChange={(event) => setBranchForm((current) => ({...current,branchName:event.target.value}))} placeholder="feature/new-page"/></label>
            <label>ساخت از شاخه<select dir="ltr" value={branchForm.oldBranchName} onChange={(event) => setBranchForm((current) => ({...current,oldBranchName:event.target.value}))}>{repositoryBranches.map((branch) => <option key={branch.name} value={branch.name}>{branch.name}</option>)}</select></label>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setBranchDialog(false)}>انصراف</button><button className="button button-primary" type="submit" disabled={branchBusy}>{branchBusy ? <LoaderCircle size={15} className="spin"/> : <GitBranch size={15}/>} ساخت شاخه</button></div>
          </form>
        </div>
      </div>}

      {pullDialog && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setPullDialog(false); }}>
        <div className="form-dialog" role="dialog" aria-modal="true" aria-labelledby="pull-dialog-title">
          <div className="dialog-heading"><div><span className="eyebrow">همکاری روی کد</span><h2 id="pull-dialog-title">درخواست ادغام</h2></div><button className="icon-action" onClick={() => setPullDialog(false)} aria-label="بستن"><X size={18}/></button></div>
          <form className="dialog-form" onSubmit={createRepositoryPullRequest}>
            <label>عنوان<input required value={pullForm.title} onChange={(event) => setPullForm((current) => ({...current,title:event.target.value}))} maxLength={255}/></label>
            <div className="publish-two-fields">
              <label>شاخهٔ مبدأ<select dir="ltr" value={pullForm.head} onChange={(event) => setPullForm((current) => ({...current,head:event.target.value}))}><option value="">انتخاب شاخه</option>{repositoryBranches.map((branch) => <option key={branch.name} value={branch.name}>{branch.name}</option>)}</select></label>
              <label>شاخهٔ مقصد<select dir="ltr" value={pullForm.base} onChange={(event) => setPullForm((current) => ({...current,base:event.target.value}))}>{repositoryBranches.map((branch) => <option key={branch.name} value={branch.name}>{branch.name}</option>)}</select></label>
            </div>
            <label>توضیحات<textarea rows={5} value={pullForm.body} onChange={(event) => setPullForm((current) => ({...current,body:event.target.value}))} maxLength={20000}/></label>
            <div className="dialog-actions"><button type="button" className="button button-secondary" onClick={() => setPullDialog(false)}>انصراف</button><button className="button button-primary" type="submit" disabled={pullBusy || !pullForm.head || pullForm.head === pullForm.base}>{pullBusy ? <LoaderCircle size={15} className="spin"/> : <GitPullRequest size={15}/>} ایجاد درخواست</button></div>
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
              <label>آزمون‌های مخفی داوری <textarea rows={8} dir="ltr" spellCheck={false} value={publishForm.testCases} onChange={(event)=>setPublishForm((current)=>({...current,testCases:event.target.value}))} placeholder={'[\n  {"stdin":"3\\n1 2 3\\n","expectedOutput":"6\\n"},\n  {"stdin":"0\\n","expectedOutput":"0\\n"}\n]'}/></label>
              <p className="muted-small">هر آزمون یک ورودی استاندارد و خروجی مورد انتظار دارد. این موارد فقط برای داور نگه‌داری می‌شوند و در صفحهٔ عمومی نمایش داده نمی‌شوند. حد مجاز: ۲۵ آزمون.</p>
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