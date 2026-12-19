import { onCreate } from "../../lib/ext.ts";
import { renamed, say } from "../../lib/wording.ts";
import { tableOf } from "../../tables/state.ts";

export function fixBackup() {
  PVE.form.CalendarEvent.prototype.emptyText = say(
    "Pick one or type",
    gettext("Editable")
  );
  onCreate(PVE.window.ScheduleSimulator, {
    after(win) {
      tableOf(win.lookup("grid")).card = [
        "ph:calendar-blank",
        say("No runs to show", gettext("No simulation done")),
        say("Choose a schedule, then Simulate.", ""),
      ];
    },
  });
  onCreate(PVE.dc.BackupEdit, {
    after(win) {
      const guests = win.down("vmselector");
      const mode = win.down("[name=selMode]");
      const pool = win.down("[name=pool]");
      // The table says nothing while every guest is included, or before a pool is chosen.
      const update = () =>
        guests.setHidden(
          mode.getValue() === "all" ||
            (mode.getValue() === "pool" && !pool.getValue())
        );
      mode.on("change", update);
      pool.on("change", update);
      update();
      win.down("[name=node]").setEmptyText(say("All nodes", gettext("All")));
    },
  });
  onCreate(PVE.window.Migrate, {
    after(win) {
      win.lookupReference("migrationMode").renderer = renamed;
    },
  });
  onCreate(Proxmox.panel.WebhookEditPanel, {
    after(panel) {
      const method = panel.down("[name=method]");
      if (method) {
        method.width = 104;
      }
    },
  });
}
