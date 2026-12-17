import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Code2, ExternalLink, Github, GraduationCap, Layers3, LockKeyhole, Search, ShieldCheck, Trophy, Users } from "lucide-react";
import { CHALLENGES } from "../data/challenges";
import { listPublicContent } from "../lib/cloud";

const links = [
  ["home", "خانه"],
  ["explore", "تمرین‌ها"],
  ["public-tutorials", "آموزش‌ها"],
  ["about", "دربارهٔ ایراکد"]
];

export default function PublicSite({ view = "home", onNavigate, onLogin, sessionCheckTimedOut = false }) {
  const [published, setPublished] = useState([]);
  const [query, setQuery] = useState("");
  useEffect(() => {
    let active = true;
    listPublicContent(100).then((rows) => { if (active) setPublished(rows); }).catch(() => {});
    return () => { active = false; };
  }, []);
  const tutorials = published.filter((row) => row.contentType === "tutorial");
  const visibleExercises = useMemo(() => CHALLENGES.filter((item) => {
    const term = query.trim().toLocaleLowerCase("fa");
    return !term || (item.title + item.topic + item.description + item.language).toLocaleLowerCase("fa").includes(term);
  }), [query]);

  return (
    <div className="public-site" dir="rtl">
      {sessionCheckTimedOut && <div className="public-connection-warning" role="status"><ShieldCheck size={16}/><span>بررسی نشست حساب پاسخ نداد؛ صفحه‌های عمومی همچنان در دسترس‌اند. برای ورود، اتصال اینترنت و Appwrite را بررسی کن و دوباره تلاش کن.</span></div>}
      <header className="public-nav">
        <a className="public-brand" href="#home"><img src={import.meta.env.BASE_URL + "irakode-mark.svg"} alt="" /><span><b>IRAKODE</b><small>یادگیری، ساخت و همکاری</small></span></a>
        <nav>{links.map(([id,label]) => <button key={id} className={view===id?"active":""} onClick={()=>onNavigate(id)}>{label}</button>)}</nav>
        <button className="button button-primary" onClick={onLogin}>ورود / ثبت‌نام <ArrowLeft size={16}/></button>
      </header>

      {view === "explore" ? (
        <main className="public-main">
          <div className="public-heading"><span className="eyebrow">بانک تمرین</span><h1>۲۰۰ مسئله برای تمرین واقعی</h1><p>از مبانی رشته و آرایه تا ساختمان داده، الگوریتم، ماتریس و شی‌گرایی. تمرین‌ها برای پنج زبان برنامه‌نویسی دسته‌بندی شده‌اند.</p></div>
          <label className="public-search"><Search size={18}/><input value={query} onChange={(event)=>setQuery(event.target.value)} placeholder="جست‌وجو در عنوان، موضوع یا زبان..."/></label>
          <div className="public-exercise-count">{visibleExercises.length.toLocaleString("fa-IR")} تمرین از {CHALLENGES.length.toLocaleString("fa-IR")} تمرین پایه</div>
          <div className="public-exercise-grid">{visibleExercises.map((item)=> <article className="public-exercise-card" key={item.id}><div><span className="public-topic">{item.topic}</span><span className="public-level">{item.level}</span></div><h3>{item.title}</h3><p>{item.description}</p><small>{item.language} · {item.time}</small><button onClick={onLogin}>ورود برای حل تمرین <ArrowLeft size={14}/></button></article>)}</div>
          <section className="public-community-section"><div className="section-title-row"><div><span className="eyebrow">از طرف برنامه‌نویسان</span><h2>تمرین‌های منتشرشده توسط جامعه</h2></div><span className="count-pill">{published.filter((item)=>item.contentType==="challenge").length.toLocaleString("fa-IR")} مورد</span></div>
            {published.filter((item)=>item.contentType==="challenge" && item.visibility==="public").length ? <div className="public-exercise-grid">{published.filter((item)=>item.contentType==="challenge" && item.visibility==="public").map((item)=><article className="public-exercise-card" key={item.$id}><span className="public-topic">{item.language || "چندزبانه"} · {item.difficulty || "مقدماتی"}</span><h3>{item.title}</h3><p>{item.summary}</p><small>نویسنده: {item.authorName}</small><button onClick={onLogin}>ورود برای حل تمرین <ArrowLeft size={14}/></button></article>)}</div> : <div className="public-empty public-empty-inline"><BookOpen size={20}/><span>هنوز تمرین تازه‌ای از جامعه منتشر نشده است.</span></div>}
          </section>
        </main>
      ) : view === "public-tutorials" ? (
        <main className="public-main">
          <div className="public-heading"><span className="eyebrow">دانش جمعی</span><h1>آموزش‌های جامعه</h1><p>محتوای آموزشی منتشرشده توسط کاربران ایراکد. هر کاربر واردشده می‌تواند آموزش خود را منتشر کند.</p></div>
          {tutorials.length ? <div className="public-exercise-grid">{tutorials.map((item)=><article className="public-exercise-card" key={item.$id}><span className="public-topic">{item.language || "آموزش عمومی"}</span><h3>{item.title}</h3><p>{item.summary}</p><small>نویسنده: {item.authorName}</small><details><summary>مطالعهٔ آموزش</summary><div className="public-article-body">{item.body}</div></details></article>)}</div> : <div className="public-empty"><BookOpen size={24}/><h3>هنوز آموزشی منتشر نشده</h3><p>با ساخت حساب می‌توانی اولین آموزش را به جامعه اضافه کنی.</p><button className="button button-primary" onClick={onLogin}>ساخت حساب</button></div>}
        </main>
      ) : view === "about" ? (
        <main className="public-main"><div className="public-heading"><span className="eyebrow">دربارهٔ محصول</span><h1>ایراکد؛ فضای کار توسعه‌دهندگان</h1><p>محیطی برای تمرین برنامه‌نویسی، ساخت پروژه، مدیریت تاریخچهٔ تغییرات، انتشار آموزش و یادگیری از جامعه.</p></div><div className="public-about-grid"><article><Code2/><h3>محیط کدنویسی</h3><p>ویرایشگر چندزبانه با تکمیل قطعه‌کد، بارگذاری و دریافت فایل.</p></article><article><Trophy/><h3>تمرین و سنجش</h3><p>بانک ۲۰۰ مسئله و امکان ذخیرهٔ پاسخ‌ها؛ داوری عددی پس از اتصال سرویس امن فعال می‌شود.</p></article><article><Layers3/><h3>Git محلی</h3><p>ساخت commit و مشاهدهٔ تاریخچه در مرورگر؛ همگام‌سازی remote به اتصال مجاز GitHub نیاز دارد.</p></article><article><Users/><h3>جامعه</h3><p>انتشار عمومی تمرین و آموزش با دسترسی ویرایش محدود به نویسنده.</p></article></div></main>
      ) : (
        <main className="public-hero">
          <div className="public-hero-copy"><span className="public-kicker"><span/> فضای توسعهٔ یکپارچه</span><h1>از یادگیری تا ساختن،<br/><em>همه‌چیز در یک مسیر.</em></h1><p>تمرین کن، در محیط کدنویسی بنویس، پروژه‌هایت را با Git مدیریت کن و دانسته‌هایت را با دیگران به اشتراک بگذار.</p><div className="public-hero-actions"><button className="button button-primary" onClick={onLogin}>شروع رایگان <ArrowLeft size={17}/></button><button className="button button-secondary" onClick={()=>onNavigate("explore")}>مشاهدهٔ ۲۰۰ تمرین</button></div><div className="public-proof"><span><ShieldCheck size={15}/> حساب ابری Appwrite</span><span><Github size={15}/> اتصال به GitHub</span><span><LockKeyhole size={15}/> کنترل دسترسی محتوا</span></div></div>
          <div className="public-hero-visual"><div className="public-terminal"><div className="public-terminal-top"><i/><i/><i/><span>main.py</span></div><pre><b>def</b> solve(numbers):{"\n"}    result = <b>sum</b>(numbers){"\n"}    <b>return</b> result{"\n"}{"\n"}values = [4, 8, 15, 16, 23]{"\n"}<b>print</b>(solve(values))</pre><div className="public-terminal-bottom"><span/> Python · Ready</div></div><div className="public-floating public-float-a"><Trophy size={17}/> ۲۰۰ تمرین برنامه‌نویسی</div><div className="public-floating public-float-b"><GraduationCap size={17}/> آموزش‌های جامعه</div></div>
          <section className="public-feature-row"><article><Code2/><b>IDE چندزبانه</b><span>Python · Java · C · C++ · JS</span></article><article><BookOpen/><b>یادگیری مرحله‌ای</b><span>تمرین و آموزش در یک فضا</span></article><article><Layers3/><b>Git در مرورگر</b><span>Commit و تاریخچهٔ محلی</span></article><article><Users/><b>جامعهٔ آزاد</b><span>انتشار محتوا برای همه</span></article></section>
        </main>
      )}
      <footer className="public-footer"><span>© {new Date().getFullYear()} IRAKODE</span><span>ساخته‌شده برای یادگیری و ساختن.</span><a href="https://github.com/hirad990/irakode" target="_blank" rel="noreferrer">مشاهدهٔ کد منبع <ExternalLink size={13}/></a></footer>
    </div>
  );
}
