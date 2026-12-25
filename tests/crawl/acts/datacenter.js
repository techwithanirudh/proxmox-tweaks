const ACTS = [
  [
    "user add",
    async (t) => {
      await t.go("root", "users");
      await t.press("Add");
      await t.fill({
        userid: "acttest",
        realm: "pve",
        password: "Secret-12345",
        verifypassword: "Secret-12345",
        email: "a@example.org",
        comment: "made by acts",
      });
      await t.submit();
      t.want(
        (await t.api("/access/users/acttest@pve")).email === "a@example.org",
        "user exists"
      );
      await t.row("acttest");
    },
  ],
  [
    "user edit",
    async (t) => {
      await t.go("root", "users");
      await t.row("acttest");
      await t.press("Edit");
      await t.fill({ firstname: "Act", lastname: "Test" });
      await t.submit();
      t.want(
        (await t.api("/access/users/acttest@pve")).firstname === "Act",
        "first name saved"
      );
    },
  ],
  [
    "token add",
    async (t) => {
      await t.go("root", "apitokens");
      await t.press("Add");
      await t.fill({ userid: "acttest@pve", tokenid: "tok1", comment: "x" });
      await t.submit();
      t.want(/secret/i.test(await t.title()), "secret window");
      await t.shut();
      t.want(
        (await t.api("/access/users/acttest@pve/token/tok1")).comment === "x",
        "token exists"
      );
    },
  ],
  [
    "role add edit remove",
    async (t) => {
      await t.go("root", "roles");
      await t.press("Create");
      await t.fill({ roleid: "ActRole", privs: ["VM.Audit", "VM.Console"] });
      await t.submit();
      await t.row("ActRole");
      await t.press("Edit");
      await t.fill({ privs: ["VM.Audit"] });
      await t.submit();
      t.want(
        Object.keys(await t.api("/access/roles/ActRole")).join() === "VM.Audit",
        "privileges saved"
      );
      await t.row("ActRole");
      await t.press("Remove");
      await t.yes();
    },
  ],
  [
    "realm add remove",
    async (t) => {
      await t.go("root", "domains");
      await t.press("Add");
      await t.item("LDAP server");
      await t.fill({
        realm: "actldap",
        base_dn: "dc=x,dc=org",
        user_attr: "uid",
        server1: "127.0.0.1",
        "check-connection": false,
      });
      await t.submit();
      await t.row("actldap");
      await t.press("Remove");
      await t.yes();
      t.want(
        (await t.api("/access/domains")).every((d) => d.realm !== "actldap"),
        "realm gone"
      );
    },
  ],
  [
    "user remove",
    async (t) => {
      await t.go("root", "users");
      await t.row("acttest");
      await t.press("Remove");
      await t.yes();
      t.want(
        (await t.api("/access/users")).every((u) => u.userid !== "acttest@pve"),
        "user gone"
      );
    },
  ],
  [
    "storage add edit remove",
    async (t) => {
      await t.go("root", "storage");
      await t.press("Add");
      await t.row("Directory");
      await t.press("Next");
      await t.fill({
        storage: "actdir",
        path: "/var/lib/actdir",
        content: ["iso", "backup"],
      });
      await t.press("Next");
      // Proxmox ignores Add for half a second after a step, against double clicks.
      await t.sleep(500);
      await t.submit();
      await t.row("actdir");
      await t.press("Edit");
      await t.fill({ content: ["iso"] });
      await t.submit();
      t.want(
        (await t.api("/storage/actdir")).content === "iso",
        "content saved"
      );
      await t.row("actdir");
      await t.press("Remove");
      await t.yes();
      t.want(
        (await t.api("/storage")).every((s) => s.storage !== "actdir"),
        "storage gone"
      );
    },
  ],
  [
    "backup job add edit remove",
    async (t) => {
      await t.go("root", "backup");
      await t.press("Add");
      await t.fill({
        schedule: "sat 03:00",
        storage: "local",
        comment: "actjob",
      });
      await t.row("made-here");
      await t.submit();
      await t.row("actjob");
      await t.press("Edit");
      await t.fill({ comment: "actjob2" });
      await t.submit();
      await t.row("actjob2");
      await t.press("Remove");
      await t.yes();
      t.want(
        (await t.api("/cluster/backup")).every((j) => j.comment !== "actjob2"),
        "job gone"
      );
    },
  ],
  [
    "firewall rule",
    async (t) => {
      await t.go("root", "firewall");
      await t.press("Add");
      await t.fill({
        action: "ACCEPT",
        macro: "SSH",
        comment: "actrule",
        enable: 1,
      });
      await t.submit();
      await t.row("actrule");
      await t.press("Edit");
      await t.fill({ comment: "actrule2" });
      await t.submit();
      await t.row("actrule2");
      await t.press("Copy");
      await t.fill({ comment: "actrule3" });
      await t.submit();
      // Proxmox doesn't ask before it removes a rule.
      for (const rule of ["actrule2", "actrule3"]) {
        await t.row(rule);
        await t.press("Remove");
        await t.sleep(800);
      }
      const rules = await t.api("/cluster/firewall/rules");
      t.want(
        rules.every((r) => !r.comment?.startsWith("actrule")),
        "rules gone"
      );
    },
  ],
  [
    "notification matcher",
    async (t) => {
      await t.go("root", "notification-targets");
      await t.press("Add", 1);
      await t.fill({ name: "actmatch" });
      await t.tab("Targets to notify");
      await t.row("mail-to-root");
      await t.submit();
      await t.row("actmatch");
      await t.press("Remove", 1);
      await t.yes();
      t.want(
        (await t.api("/cluster/notifications/matchers")).every(
          (a) => a.name !== "actmatch"
        ),
        "matcher gone"
      );
    },
  ],
];
