import { strip } from "../lib/dom.ts";
import { sentence } from "../lib/wording.ts";

interface Question {
  /** Goes on the button. */
  verb?: string;
  title?: string;
  /** What is left to say under the title. */
  rest?: string;
}

const ASKED =
  "Apply|Arm|Delete|Detach|Disable|Disarm|Enable|Reboot|Remove|Reset|Send|Shutdown|Unlock|Wipe";
const GUEST_VERB =
  /^(Destroy|Hibernate|Pause|Reboot|Reset|Restore|Resume|Rollback|Shutdown|Start|Stop|Suspend)$/;

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** "VM 100 (web) - Rollback 'before'?" names the guest first, then a task from Proxmox's own list. */
function aboutGuest(name: string, task: string): Question | null {
  const verb = Object.values<any>(Proxmox.Utils.task_desc_table)
    .map((entry) => Array.isArray(entry) && entry[1])
    .filter((known) => known && task.startsWith(known))
    .sort((a, b) => b.length - a.length)[0];
  if (!verb) {
    return null;
  }
  const [, target, rest] = task
    .slice(verb.length)
    .match(/^(?: ('.+?'|&#39;.+?&#39;))?[.?]?\s*(.*)$/s) as string[];
  const become = verb.match(/^Convert( to .+)$/);
  if (become) {
    return { rest, title: `Convert ${name}${become[1]}?`, verb: "Convert" };
  }
  return {
    rest,
    title: GUEST_VERB.test(verb)
      ? `${sentence(verb)} ${name}${target ? ` to ${target}` : ""}?`
      : `${name} - ${verb}${target ? ` ${target}` : ""}`,
    verb,
  };
}

/** Turns Proxmox's yes or no questions into a title that names the action. */
export function readQuestion(html: string): Question | null {
  const guest = html.match(/^((?:VM|CT) [^<]+?) - (.+)$/s);
  if (guest) {
    return aboutGuest(guest[1], guest[2]);
  }
  const [, asked, warning = ""] = html.match(
    /^(.+?)(?:[.?]?(?:<br>|\s)(This will permanently .+|The saved VM state .+))?$/s
  ) as string[];
  const action = asked.match(
    /^(?:(?:Are you sure you want|Do you want) to )?([^<?]+)\??$/
  )?.[1];
  const line = action && capital(action);
  const verb = line?.match(new RegExp(`^(${ASKED})\\b`))?.[1];
  const short = line && !/\. /.test(line) && strip(line).length <= 110;
  if (short && (verb || asked.endsWith("?"))) {
    return {
      rest: warning,
      title: `${verb ? line.replace(verb, sentence(verb)) : line}?`,
      verb,
    };
  }
  const buried = html.match(new RegExp(`want to (${ASKED})\\b`, "i"))?.[1];
  return buried ? { verb: capital(buried) } : null;
}
