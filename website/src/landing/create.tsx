"use client";
import { Dialog, GroupedForm } from "./form";

/** The Create VM and Create CT dialogs, cut down to their first step. */
export function CreateDialog({
  kind,
  onClose,
  onDone,
}: {
  kind: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const ct = kind === "Create CT";
  return (
    <Dialog
      title={ct ? "Create container" : "Create virtual machine"}
      action="Create"
      onClose={onClose}
      onDone={onDone}
    >
      <GroupedForm
        groups={[
          {
            fields: [
              { label: ct ? "CT ID" : "VM ID", value: ct ? "103" : "201" },
              {
                label: ct ? "Hostname" : "Name",
                placeholder: ct ? "cache" : "runner",
              },
            ],
          },
          ...(ct
            ? [
                {
                  fields: [
                    { label: "Password", type: "password" },
                    { label: "Confirm password", type: "password" },
                  ],
                  heading: "Sign-in",
                },
              ]
            : []),
          {
            fields: [{ label: "Resource pool", placeholder: "prod" }],
            folded: true,
            heading: "Advanced",
          },
        ]}
      />
    </Dialog>
  );
}
