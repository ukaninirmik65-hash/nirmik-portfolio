import { profile, skills, projects, experience, services } from "../data/portfolio.js";

export const MAX_COMMAND_LENGTH = 160;
export const MAX_TERMINAL_HISTORY = 40;
export const terminalCommands = Object.freeze([
  "help", "about", "skills", "projects", "experience", "services", "contact",
  "whoami", "theme", "clear", "date", "exit",
]);

export function commandSuggestions(input) {
  if (typeof input !== "string" || input.length > MAX_COMMAND_LENGTH) return [];
  const prefix = input.trimStart().toLowerCase();
  const choices = prefix.startsWith("theme ")
    ? ["theme dark", "theme light", "theme system"]
    : terminalCommands;
  return choices.filter((command) => command.startsWith(prefix) && command !== prefix);
}

export function appendCommandHistory(history, command) {
  const trimmed = typeof command === "string" ? command.trim() : "";
  if (!trimmed || trimmed.length > MAX_COMMAND_LENGTH) return history;
  return [...history.filter((entry, index) => index !== history.length - 1 || entry !== trimmed), trimmed]
    .slice(-MAX_TERMINAL_HISTORY);
}

const result = (lines, link) => ({ lines, ...(link ? { link } : {}) });
const sectionLink = (id, label) => ({ href: `#${id}`, label });

// A local command interpreter. Input is never evaluated, executed, or rendered as HTML.
export function runTerminalCommand(input, now = new Date()) {
  if (typeof input !== "string" || input.length > MAX_COMMAND_LENGTH)
    return result([`Keep commands under ${MAX_COMMAND_LENGTH} characters.`]);
  const normalized = input.trim().toLowerCase();
  if (!normalized) return result([]);
  const [command, ...args] = normalized.split(/\s+/);
  if (!terminalCommands.includes(command)) return result(["Command not found. Type help to see what you can explore."]);
  if (command === "theme") {
    if (args.length !== 1 || !["dark", "light", "system"].includes(args[0]))
      return result(["Usage: theme dark | theme light | theme system"]);
    return { ...result([`Theme set to ${args[0]}.`]), action: "theme", value: args[0] };
  }
  if (args.length) return result([`${command} does not take arguments. Type help for commands.`]);
  switch (command) {
    case "help": return result([
      "Explore: about · skills · projects · experience · services · contact · whoami",
      "Customize: theme dark | theme light | theme system",
      "Terminal: help · clear · date · exit",
      "Use ↑ / ↓ for history. Tab completes a unique match. Links open the relevant section.",
    ]);
    case "about": return result([profile.about, profile.approach], sectionLink("about", "Read about Nirmik"));
    case "whoami": return result([`${profile.name} — ${profile.title}`, profile.location]);
    case "skills": return result(skills.map((skill) => `${skill.name} — ${skill.category === "Beginner" ? "Currently learning (beginner)" : skill.category}`), sectionLink("skills", "Explore the tech stack"));
    case "projects": return result(projects.flatMap((project) => [`${project.name} — ${project.status}`, project.note]), sectionLink("projects", "View projects and live demos"));
    case "experience": return result(experience.map((item) => `${item.role} · ${item.company} · ${item.date}`), sectionLink("experience", "View experience"));
    case "services": return result(services.map((service) => service.name), sectionLink("services", "Explore frontend services"));
    case "contact": return result([profile.email, profile.phone, "Tell me about the frontend you have in mind."], sectionLink("contact", "Start an inquiry"));
    case "date": return result([now.toLocaleString(undefined, { dateStyle: "full", timeStyle: "short" })]);
    case "clear": return { lines: [], action: "clear" };
    case "exit": return { lines: ["Session closed. You can reopen the terminal anytime."], action: "exit" };
    default: return result([]);
  }
}
