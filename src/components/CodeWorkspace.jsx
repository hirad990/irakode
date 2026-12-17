import { useMemo, useRef } from "react";
import Editor, { loader } from "@monaco-editor/react";
import * as monaco from "monaco-editor";
import EditorWorker from "monaco-editor/esm/vs/editor/editor.worker?worker";
import JsonWorker from "monaco-editor/esm/vs/language/json/json.worker?worker";
import CssWorker from "monaco-editor/esm/vs/language/css/css.worker?worker";
import HtmlWorker from "monaco-editor/esm/vs/language/html/html.worker?worker";
import TsWorker from "monaco-editor/esm/vs/language/typescript/ts.worker?worker";
import { Code2, Download, FileCode2, Upload } from "lucide-react";

// Monaco's language services need real Vite worker bundles. Without this map,
// Monaco tries to resolve worker URLs from an undefined base URL on static hosts.
globalThis.MonacoEnvironment = {
  getWorker(_moduleId, label) {
    switch (label) {
      case "json":
        return new JsonWorker();
      case "css":
      case "scss":
      case "less":
        return new CssWorker();
      case "html":
      case "handlebars":
      case "razor":
        return new HtmlWorker();
      case "typescript":
      case "javascript":
        return new TsWorker();
      default:
        return new EditorWorker();
    }
  }
};

loader.config({ monaco });

const LANGUAGES = [
  { id: "Python", monaco: "python", ext: ".py" },
  { id: "Java", monaco: "java", ext: ".java" },
  { id: "C", monaco: "c", ext: ".c" },
  { id: "C++", monaco: "cpp", ext: ".cpp" },
  { id: "JavaScript", monaco: "javascript", ext: ".js" }
];

const snippets = {
  python: [
    { label: "def", insertText: "def \${1:function_name}(\${2:args}):\n    \${3:pass}" },
    { label: "for", insertText: "for \${1:item} in \${2:items}:\n    \${3:pass}" },
    { label: "if main", insertText: "if __name__ == \"__main__\":\n    main()" },
    { label: "class", insertText: "class \${1:ClassName}:\n    def __init__(self, \${2:args}):\n        \${3:pass}" }
  ],
  java: [
    { label: "main", insertText: "public static void main(String[] args) {\n    \${1:// code}\n}" },
    { label: "class", insertText: "public class \${1:Main} {\n    \${2}\n}" },
    { label: "for", insertText: "for (int \${1:i} = 0; \${1:i} < \${2:n}; \${1:i}++) {\n    \${3}\n}" }
  ],
  c: [
    { label: "main", insertText: "int main(void) {\n    \${1}\n    return 0;\n}" },
    { label: "for", insertText: "for (int \${1:i} = 0; \${1:i} < \${2:n}; \${1:i}++) {\n    \${3}\n}" }
  ],
  cpp: [
    { label: "main", insertText: "int main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    \${1}\n    return 0;\n}" },
    { label: "vector", insertText: "vector<\${1:int}> \${2:values};" },
    { label: "for", insertText: "for (int \${1:i} = 0; \${1:i} < \${2:n}; ++\${1:i}) {\n    \${3}\n}" }
  ],
  javascript: [
    { label: "function", insertText: "function \${1:name}(\${2:args}) {\n  \${3}\n}" },
    { label: "arrow", insertText: "const \${1:name} = (\${2:args}) => {\n  \${3}\n};" },
    { label: "for of", insertText: "for (const \${1:item} of \${2:items}) {\n  \${3}\n}" },
    { label: "try catch", insertText: "try {\n  \${1}\n} catch (error) {\n  console.error(error);\n}" }
  ]
};

function configureCompletions(monacoInstance) {
  try { monacoInstance.languages.register({ id: "c" }); } catch {}
  Object.entries(snippets).forEach(([language, items]) => {
    monacoInstance.languages.registerCompletionItemProvider(language, {
      provideCompletionItems: () => ({
        suggestions: items.map((item, index) => ({
          label: item.label,
          kind: monacoInstance.languages.CompletionItemKind.Snippet,
          insertText: item.insertText,
          insertTextRules: monacoInstance.languages.CompletionItemInsertTextRule.InsertAsSnippet,
          documentation: "قطعه‌کد آمادهٔ IRAKODE",
          sortText: String(index).padStart(2, "0")
        }))
      })
    });
  });
}

export default function CodeWorkspace({ value, onChange, language, onLanguageChange, fileName, onFileNameChange, onFileLoaded, readOnly = false }) {
  const uploadRef = useRef(null);
  const selected = useMemo(() => LANGUAGES.find((item) => item.id === language) || LANGUAGES[0], [language]);

  const uploadFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 512 * 1024) {
      window.alert("حجم فایل باید کمتر از ۵۱۲ کیلوبایت باشد.");
      event.target.value = "";
      return;
    }
    const allowed = /\.(py|java|c|h|cc|cpp|hpp|js|mjs|txt)$/i;
    if (!allowed.test(file.name)) {
      window.alert("فقط فایل‌های منبع Python، Java، C، C++ و JavaScript پذیرفته می‌شوند.");
      event.target.value = "";
      return;
    }
    const text = await file.text();
    onFileLoaded?.(text, file.name);
    const ext = file.name.split(".").pop().toLowerCase();
    const matching = LANGUAGES.find((item) => item.ext.slice(1) === ext || (ext === "cc" && item.id === "C++") || (ext === "hpp" && item.id === "C++"));
    if (matching) onLanguageChange(matching.id);
    event.target.value = "";
  };

  const downloadFile = () => {
    const blob = new Blob([value || ""], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName || "main" + selected.ext;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="ide-shell" dir="ltr">
      <div className="ide-toolbar">
        <div className="ide-file"><FileCode2 size={15} /><input value={fileName} onChange={(event) => onFileNameChange(event.target.value)} aria-label="نام فایل" /></div>
        <div className="ide-tools">
          <select value={language} onChange={(event) => onLanguageChange(event.target.value)} aria-label="زبان برنامه‌نویسی">
            {LANGUAGES.map((item) => <option key={item.id} value={item.id}>{item.id}</option>)}
          </select>
          <button type="button" onClick={() => uploadRef.current?.click()} title="بارگذاری فایل"><Upload size={15} /><span>Upload</span></button>
          <button type="button" onClick={downloadFile} title="دریافت فایل"><Download size={15} /><span>Download</span></button>
          <input ref={uploadRef} hidden type="file" accept=".py,.java,.c,.h,.cc,.cpp,.hpp,.js,.mjs,.txt" onChange={uploadFile} />
        </div>
      </div>
      <Editor
        height="440px"
        language={selected.monaco}
        value={value}
        onChange={(next) => onChange(next || "")}
        beforeMount={configureCompletions}
        theme="vs-dark"
        options={{
          automaticLayout: true,
          fontSize: 14,
          fontFamily: "'Cascadia Code', 'Consolas', monospace",
          fontLigatures: true,
          lineNumbers: "on",
          minimap: { enabled: true },
          scrollBeyondLastLine: false,
          tabSize: language === "Python" ? 4 : 2,
          insertSpaces: true,
          wordWrap: "on",
          bracketPairColorization: { enabled: true },
          guides: { indentation: true, bracketPairs: true },
          quickSuggestions: true,
          suggestOnTriggerCharacters: true,
          snippetSuggestions: "top",
          formatOnPaste: true,
          formatOnType: true,
          readOnly
        }}
      />
      <div className="ide-status"><span><Code2 size={13} /> {language} · Monaco Editor</span><span>Indent {language === "Python" ? 4 : 2} · UTF-8</span></div>
    </section>
  );
}
