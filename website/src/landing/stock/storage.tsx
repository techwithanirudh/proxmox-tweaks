"use client";
import { BoxPanel, Charted, Info } from "./box";
import { storageCharts } from "./plots";

const STORAGE_FACTS: Record<
  string,
  {
    active: string;
    content: string;
    type: string;
    total: number;
    used: number;
    text: string;
  }
> = {
  labthin: {
    active: "No",
    content: "Disk image, Container",
    text: "N/A",
    total: 0,
    type: "LVM-Thin",
    used: 0,
  },
  local: {
    active: "Yes",
    content:
      "Backup, Disk image, Import, ISO image, Container, Snippets, Container template",
    text: "49.03% (5.08 GB of 10.36 GB)",
    total: 10.36e9,
    type: "Directory",
    used: 5.08e9,
  },
  tank: {
    active: "Yes",
    content: "Disk image, Container",
    text: "0.03% (145.92 KB of 469.76 MB)",
    total: 469.76e6,
    type: "ZFS",
    used: 145.92e3,
  },
};

/** A storage's Summary page. */
export function StorageSummary({ id }: { id: string }) {
  const facts = STORAGE_FACTS[id];
  if (!facts) {
    return null;
  }
  const { active, content, type, total, used, text } = facts;
  return (
    <Charted charts={() => storageCharts(total, used)}>
      <BoxPanel title="Status" height={184}>
        <div className="st-storage">
          <Info label="Enabled">Yes</Info>
          <Info label="Active">{active}</Info>
          <Info label="Content">{content}</Info>
          <Info label="Type">{type}</Info>
          <div className="gap" />
          <Info label="Usage" part={total ? (used / total) * 100 : 0}>
            {text}
          </Info>
        </div>
      </BoxPanel>
    </Charted>
  );
}
