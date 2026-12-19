import { esc, q, strip } from "../lib/dom.ts";
import { sentence } from "../lib/wording.ts";

interface Words {
  title: string | ((win: any) => string);
  note?: (win: any) => string;
  /** What each step of a wizard is for. */
  steps?: string[];
  submit?: string;
  width?: number;
  /** A dialog that only shows something, so no button is the main one. */
  readOnly?: boolean;
  fields?: Record<string, Record<string, unknown>>;
  order?: string[];
}

const selectedName = () => {
  const selected =
    Ext.getCmp("content")?.items.getAt(0)?.pveSelNode?.data ??
    q("pveResourceTree")[0]?.getSelection()[0]?.data ??
    {};
  return selected.name || selected.storage || selected.node || "";
};

const WORDS: Record<string, Words> = {
  "PVE.lxc.CreateWizard": {
    fields: { pool: { emptyText: "None" } },
    steps: [
      "Name it and choose where it runs.",
      "Choose the system image.",
      "Set the size and where it is stored.",
      "Choose how much processor it gets.",
      "Choose how much memory it gets.",
      "Connect it to a bridge.",
      "Set how it finds names.",
      "Check the details, then create it.",
    ],
    title: "Create container",
  },
  "PVE.qemu.CreateWizard": {
    fields: { name: { emptyText: "web-01" }, pool: { emptyText: "None" } },
    steps: [
      "Name it and choose where it runs.",
      "Choose what to install.",
      "Pick the machine type and firmware.",
      "Set the size and where it is stored.",
      "Choose how much processor it gets.",
      "Choose how much memory it gets.",
      "Connect it to a bridge.",
      "Check the details, then create it.",
    ],
    title: "Create virtual machine",
  },
  "PVE.qemu.HDEdit": {
    note: (win) =>
      win.confid
        ? `${win.confid} on ${selectedName()}. Some changes apply after the next restart.`
        : "",
    title: (win) =>
      win.confid && !/^unused/.test(win.confid)
        ? "Edit hard disk"
        : "Add hard disk",
  },
  "PVE.window.Backup": {
    fields: {
      "notes-template": { height: 87 },
      protected: { boxLabel: "Protect from automatic removal" },
    },
    note: () => "Runs once, right away. Scheduled jobs are under Datacenter.",
    submit: "Back up",
    title: () => `Back up ${selectedName()}`,
    width: 576,
  },
  "PVE.window.Snapshot": {
    fields: {
      description: {
        emptyText: "What is about to change?",
        grow: false,
        height: 108,
      },
      vmstate: { boxLabel: "Include memory", cls: "pt-as-switch" },
    },
    note: () =>
      `Saves the state of ${selectedName()} so you can roll back to it.`,
    order: ["snapname", "description", "vmstate"],
    submit: "Take snapshot",
    title: "Take snapshot",
  },
  "Proxmox.window.TaskProgress": {
    readOnly: true,
    title: (win) =>
      sentence(
        strip(win.title)
          .replace(/^[^:]+: /, "")
          .replace(/ - (\w)/, (_, letter) => ` ${letter.toLowerCase()}`)
      ),
    width: 400,
  },
};

export const wordsFor = (win: any): Words | undefined => WORDS[win.$className];

/** Names that keep their capital in the middle of a title. */
const PROPER = /^(Active|Linux|Ceph|Let|Debian|Proxmox|Intel)/;

/** "Edit: Network Device" becomes "Edit network device". */
export const readableTitle = (stock: string) => {
  const text = strip(stock);
  const [, verb, subject] =
    text.match(/^(Create|Add|Edit|Remove): (.+)$/) ?? [];
  if (!subject) {
    return sentence(text);
  }
  const rest = sentence(subject);
  const ordinary =
    /^[A-Z][a-z]+$/.test(rest.split(" ")[0]) && !PROPER.test(rest);
  return `${verb} ${ordinary ? rest[0].toLowerCase() + rest.slice(1) : rest}`;
};

export const titleHtml = (title: string, note?: string) =>
  `<span class="pt-dlg-title">${esc(title)}</span>${note ? `<span class="pt-dlg-note">${esc(note)}</span>` : ""}`;

export const stepNote = (words: Words | undefined, at: number, of: number) =>
  `Step ${at + 1} of ${of}. ${words?.steps?.[at] ?? ""}`;
