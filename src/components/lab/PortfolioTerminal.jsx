import { useEffect, useRef, useState } from "react";
import { appendCommandHistory, commandSuggestions, MAX_COMMAND_LENGTH, MAX_TERMINAL_HISTORY, runTerminalCommand } from "../../utils/terminal.js";

export default function PortfolioTerminal({ onThemeChange }) {
  const [input, setInput] = useState("");
  const [entries, setEntries] = useState([]);
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [closed, setClosed] = useState(false);
  const [hint, setHint] = useState("");
  const inputRef = useRef(null);
  const logRef = useRef(null);
  const nextId = useRef(0);
  const draft = useRef("");
  const suggestions = input.trim() ? commandSuggestions(input).slice(0, 5) : [];

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [entries]);

  function submit(event) {
    event.preventDefault();
    const command = input.trim();
    if (!command) return;
    const output = runTerminalCommand(command);
    if (output.action === "theme") {
      if (onThemeChange) onThemeChange(output.value);
      else output.lines = ["Theme switching is unavailable in this preview."];
    }
    if (output.action === "clear") {
      setEntries([]);
      setHint("Terminal cleared.");
    } else {
      setEntries((previous) => [...previous, { id: nextId.current++, command, ...output }].slice(-MAX_TERMINAL_HISTORY));
      setHint("");
    }
    if (output.action === "exit") setClosed(true);
    setHistory((previous) => appendCommandHistory(previous, command));
    setHistoryIndex(-1);
    draft.current = "";
    setInput("");
  }

  function handleKey(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "ArrowUp" && history.length) {
      event.preventDefault();
      if (historyIndex === -1) draft.current = input;
      const index = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(index);
      setInput(history[index]);
    } else if (event.key === "ArrowDown" && historyIndex !== -1) {
      event.preventDefault();
      const index = historyIndex + 1;
      setHistoryIndex(index >= history.length ? -1 : index);
      setInput(index >= history.length ? draft.current : history[index]);
    } else if (event.key === "Tab" && !event.shiftKey && suggestions.length === 1) {
      event.preventDefault();
      setInput(suggestions[0]);
      setHint(`Completed: ${suggestions[0]}`);
    }
  }

  function chooseCommand(command) {
    setInput(command);
    setHistoryIndex(-1);
    inputRef.current?.focus();
  }

  return (
    <div className="portfolio-terminal">
      <div className="lab-window-bar">
        <span className="lab-window-dots" aria-hidden="true"><i /><i /><i /></span>
        <span>nirmik@portfolio:~</span>
        <span className="lab-local-badge">LOCAL SESSION</span>
      </div>
      <div ref={logRef} className="terminal-log" role="log" aria-label="Portfolio terminal output" aria-live="polite" aria-relevant="additions" tabIndex={0}>
        <div className="terminal-welcome">
          <p className="terminal-ascii" aria-hidden="true">&lt; NU /&gt;</p>
          <p>Welcome to my corner of the web.</p>
          <p>Type <strong>help</strong> to explore my work, or try a command below.</p>
        </div>
        {entries.map((entry) => <div className="terminal-entry" key={entry.id}>
          <p className="terminal-command"><span aria-hidden="true">❯</span> {entry.command}</p>
          {entry.lines.map((line, index) => <p key={index}>{line}</p>)}
          {entry.link && <a className="terminal-link" href={entry.link.href}>{entry.link.label} <span aria-hidden="true">↗</span></a>}
        </div>)}
      </div>
      {closed ? <div className="terminal-closed">
        <p>Session closed. Thanks for exploring.</p>
        <button type="button" className="lab-button" onClick={() => { setClosed(false); setHint("Terminal reopened."); requestAnimationFrame(() => inputRef.current?.focus()); }}>Reopen terminal</button>
      </div> : <>
        <form className="terminal-prompt" onSubmit={submit}>
          <label htmlFor="portfolio-command"><span aria-hidden="true">❯</span><span className="lab-sr-only">Portfolio command</span></label>
          <input ref={inputRef} id="portfolio-command" value={input} onChange={(event) => { setInput(event.target.value); setHistoryIndex(-1); setHint(""); }} onKeyDown={handleKey} maxLength={MAX_COMMAND_LENGTH} autoComplete="off" autoCapitalize="none" spellCheck={false} placeholder="Type help to get started…" aria-describedby="terminal-keyboard-help" />
          <button type="submit" className="lab-button">Run <span aria-hidden="true">↵</span></button>
        </form>
        <div className="terminal-suggestions" aria-label="Suggested commands">
          {(suggestions.length ? suggestions : ["help", "projects", "skills", "theme light"]).map((command) => <button type="button" key={command} onClick={() => chooseCommand(command)}>{command}</button>)}
        </div>
      </>}
      <div className="terminal-footer"><p id="terminal-keyboard-help">↑ ↓ history · Tab completes a unique match · Enter runs</p><span>Browser only</span></div>
      <p className="lab-sr-only" role="status">{hint}</p>
    </div>
  );
}
