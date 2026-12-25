// Runs in Aside after tests/browser/session.js: boots Proxmox with VARIANT and screenshots SHOTS.
const forget = () =>
  run(() => {
    document.cookie = "PVEAuthCookie=; path=/; max-age=0";
  });
const theme = (name) =>
  run((value) => {
    document.cookie = `PVEThemeCookie=${value}; path=/; secure; samesite=lax`;
  }, name);

const scripts = async () => {
  if (VARIANT === "stock") return [];
  const code = await read("build");
  if (VARIANT === "script") return [code];
  // Stylus reads the @-moz-document section itself and injects only what is inside it.
  const css = code
    .replace(/^[\s\S]*?@-moz-document[^{]*\{/, "")
    .replace(/\}\s*$/, "");
  return [
    `(() => { const s = document.createElement("style"); s.id = "pt-lite"; s.textContent = ${JSON.stringify(css)}; document.documentElement.append(s); })()`,
  ];
};

const TABS = { lxc: 8, network: 6, node: 3, qemu: 7, root: 9, storage: 4 };
const hashOf = (rid, tab) => {
  const parts = [
    "v1",
    "0",
    `=${encodeURIComponent(rid)}`,
    "4",
    "",
    "",
    "",
    "",
    "",
    "",
    "",
  ];
  parts[TABS[rid.split("/")[0]] + 1] = `=${tab}`;
  return `#${parts.join(":")}`;
};

const boot = async (signedIn, hash) => {
  await run(
    ([code, args]) => (0, eval)(code)(args),
    [await read("boot"), [hash, MODE, ...(await scripts())]]
  );
  for (let i = 0; i < 60; i++) {
    await sleep(250);
    const ready = await run(
      (want) =>
        want
          ? !!window.Ext?.ComponentQuery?.query("pveResourceTree")[0]
              ?.getStore()
              .getRoot().childNodes.length
          : !!document.querySelector(".x-window input[name=password]"),
      signedIn
    ).catch(() => false);
    if (ready) break;
  }
  await run(
    ([helpers, given]) => (0, eval)(helpers)(given),
    [await read("page"), { free: false }]
  );
  await sleep(VARIANT === "script" ? 3500 : 1500);
};

const settle = () => run(() => CR.settle(3000));
const empty = () =>
  run(
    () =>
      !Proxmox.UserName ||
      !(document.querySelector("#content")?.innerText.trim().length > 20)
  ).catch(() => true);
const go = async (rid, tab) => {
  await run(() => CR.shut());
  const hash = hashOf(rid, tab);
  if ((await run(() => location.hash)) !== hash) {
    await run((h) => {
      location.hash = h;
    }, hash);
    await sleep(900);
  }
  await m.mouse.move(2, 2);
  await settle();
  // The test server sometimes leaves the page blank after a hash change: start over there.
  if (await empty()) {
    await boot(true, hash);
    await settle();
  }
};
// A zone's page opens on the tab it last had, whatever the address says.
// The second of the package manager's runs, on one of its tabs.
const aptTab = async (tab) => {
  await go("node/pt-test", "apthistory");
  await run((n) => {
    const page = Ext.ComponentQuery.query("proxmoxNodeAPTHistory")[0];
    page.down("grid").getSelectionModel().select(1);
    page.down("tabpanel").setActiveTab(n);
  }, tab);
  await sleep(1500);
};
const zone = async (tab) => {
  await go("network/pt-test/zone/lab", tab);
  await run((id) => {
    const list = Ext.ComponentQuery.query("treelist").find((t) =>
      t.getStore().getNodeById(id)
    );
    list.setSelection(list.getStore().getNodeById(id));
  }, tab);
  await sleep(1200);
};
const button = (text, scope = "#content") =>
  run(
    ([t, s]) => {
      const root = document.querySelector(s) ?? document.body;
      const found = [...root.querySelectorAll("a.x-btn, .x-btn, button")]
        .filter(CR.shown)
        .find((e) => e.innerText.trim() === t);
      return found ? found.getBoundingClientRect().toJSON() : null;
    },
    [text, scope]
  );
const treeNode = (rid) =>
  run((id) => {
    const tree = CR.q("pveResourceTree")[0];
    let found;
    tree
      .getStore()
      .getRoot()
      .cascade((r) => {
        if (r.data.id === id) found = r;
      });
    found.parentNode?.bubble((x) => x.expand());
    return tree.getView().getNode(found)?.getBoundingClientRect().toJSON();
  }, rid);

// Clicks a visible button, then a menu item, by their text: the userscript rewords some in
// sentence case, so the match ignores case.
const spotOf = (selector, text, scope) =>
  run(
    ([sel, t, sc]) => {
      const root = document.querySelector(sc) ?? document.body;
      const found = [...root.querySelectorAll(sel)]
        .filter(CR.shown)
        .find((e) => e.innerText.trim().toLowerCase() === t.toLowerCase());
      return found ? found.getBoundingClientRect().toJSON() : null;
    },
    [selector, text, scope]
  );
const click = async (
  text,
  scope = "#content",
  selector = "a.x-btn, .x-btn"
) => {
  const spot = await spotOf(selector, text, scope);
  if (!spot) throw new Error(`nothing reads "${text}"`);
  await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
  await sleep(700);
};
// Clicks into a dialog's field by its name, which opens a list's picker.
const clickField = async (name) => {
  const spot = await run(
    (n) =>
      [...document.querySelectorAll(`.x-window input[name="${n}"]`)]
        .find(CR.shown)
        ?.getBoundingClientRect()
        .toJSON(),
    name
  );
  if (!spot) throw new Error(`no field ${name}`);
  await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
  await sleep(700);
};
const pick = async (button, item, scope = "#content") => {
  await click(button, scope);
  await click(item, "body", ".x-menu-item");
  await sleep(500);
};

const tabMenu = async (id, tab) => {
  await go(id, "summary");
  const spot = await run(
    (name) =>
      [...document.querySelectorAll(".x-treelist-item-text, .pt-tab")]
        .find((e) => e.textContent.trim() === name)
        ?.getBoundingClientRect()
        .toJSON(),
    tab
  );
  if (!spot) throw new Error(`no ${tab} tab`);
  await m.mouse.move(spot.left + 10, spot.top + spot.height / 2);
  if (VARIANT === "script")
    await m.mouse.click(spot.left + 10, spot.top + spot.height / 2);
  await sleep(700);
};

const more = async (click, path = "node/pt-test", tab = "summary") => {
  await go(path, tab);
  const spot = await run(() =>
    [...document.querySelectorAll("#content .x-treelist-toolstrip, .pt-tab")]
      .find(
        (e) =>
          e.matches(".x-treelist-toolstrip") || e.textContent.trim() === "More"
      )
      ?.getBoundingClientRect()
      .toJSON()
  );
  if (!spot) throw new Error("no More tab");
  await m.mouse.move(spot.left + 20, spot.top + spot.height / 2);
  await sleep(400);
  if (click) await m.mouse.click(spot.left + 20, spot.top + spot.height / 2);
  await sleep(700);
};

const SHOTS_BY_NAME = {
  login: async () => {},
  "dc-notes": () => go("root", "notes"),
  "dc-replication": () => go("root", "replication"),
  "dc-tokens": () => go("root", "apitokens"),
  "ct-net-edit": async () => {
    await go("lxc/102", "network");
    await run(() => {
      const grid = CR.grids()[0];
      grid.getSelectionModel().select(0);
    });
    await click("Edit");
    await sleep(900);
  },
  "notes-edit": async () => {
    await go("root", "notes");
    await click("Edit");
    await sleep(700);
  },
  "pool-create": async () => {
    await go("root", "pools");
    await click("Create");
    await sleep(700);
  },
  "storage-edit": async () => {
    await go("root", "storage");
    await run(() => CR.grids()[0].getSelectionModel().select(0));
    await click("Edit");
    await sleep(900);
  },
  "realm-ldap": async () => {
    await go("root", "domains");
    await click("Add");
    await click("LDAP Server", "body", ".x-menu-item");
    await sleep(900);
  },
  "realm-openid": async () => {
    await go("root", "domains");
    await click("Add");
    await click("OpenID Connect Server", "body", ".x-menu-item");
    await sleep(900);
  },
  "san-iscsi": async () => {
    await go("root", "san");
    await click("Add shared LVM");
    await click("iSCSI", "body", ".x-menu-item");
    await sleep(1200);
  },
  "san-fc": async () => {
    await go("root", "san");
    await click("Add shared LVM");
    await click("Fibre Channel", "body", ".x-menu-item");
    await sleep(1500);
  },
  "ha-add": async () => {
    await go("root", "ha");
    const spot = await run(() =>
      [...document.querySelectorAll("#content .x-btn")]
        .filter(CR.shown)
        .filter((b) => b.innerText.trim() === "Add")
        .at(-1)
        ?.getBoundingClientRect()
        .toJSON()
    );
    await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
    await sleep(1000);
  },
  "dc-nextid": async () => {
    await go("root", "options");
    await run(() => {
      const grid = CR.grids()[0];
      grid
        .getSelectionModel()
        .select(grid.getStore().findExact("key", "next-id"));
      grid.run_editor?.();
    });
    await sleep(900);
  },
  "user-edit": async () => {
    await go("root", "users");
    await run(() => CR.grids()[0].getSelectionModel().select(0));
    await click("Edit");
    await sleep(900);
    // Away from the group field, so its list closes and its triggers show at rest.
    await run(() => {
      for (const p of Ext.ComponentQuery.query("pveGroupSelector"))
        p.collapse();
      document.activeElement?.blur();
    });
    await sleep(300);
  },
  "bulk-start": async () => {
    await go("root", "summary");
    await run(() => {
      const menu = Ext.create("PVE.dc.CmdMenu");
      menu.down("#bulkstart").handler.call(menu.down("#bulkstart"));
    });
    await sleep(1500);
  },
  // The datacenter's "…" menu of bulk actions, by the tabs.
  "dots-dc": async () => {
    await go("root", "summary");
    const spot = await run(() =>
      [...document.querySelectorAll(".x-btn")]
        .filter(CR.shown)
        .map((b) => [b, b.getBoundingClientRect()])
        .filter(
          ([b, r]) =>
            r.top > 40 &&
            r.top < 130 &&
            r.width < 60 &&
            !b.innerText.trim() &&
            !b.querySelector(".fa-question-circle")
        )
        .sort((a, b) => b[1].left - a[1].left)[0]?.[1]
        .toJSON()
    );
    await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
    await sleep(700);
  },
  "dots-ct": async () => {
    await go("lxc/102", "summary");
    await sleep(800);
    const spot = await run(() =>
      [...document.querySelectorAll(".x-btn")]
        .filter(CR.shown)
        .find((b) => b.nextElementSibling?.querySelector(".fa-question-circle"))
        ?.getBoundingClientRect()
        .toJSON()
    );
    await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
    await sleep(700);
  },
  "sdn-vxlan": async () => {
    await go("root", "sdnzone");
    await click("Add");
    await click("VXLAN", "body", ".x-menu-item");
    await sleep(900);
  },
  "ct-clone": async () => {
    await go("lxc/102", "summary");
    await run(() =>
      PVE.window.Clone.wrap("pt-test", 102, "made-here", false, "lxc")
    );
    await sleep(1200);
  },
  // A row's Remove asks first; nothing is removed, the shot ends with the question open.
  "pool-remove": async () => {
    await go("root", "pools");
    await run(() => {
      const grid = Ext.ComponentQuery.query("pvePoolView")[0];
      grid.getSelectionModel().select(0);
    });
    await click("Remove");
    await sleep(700);
  },
  "ct-destroy": async () => {
    await go("lxc/103", "summary");
    await run(() => {
      Ext.create("PVE.window.SafeDestroyGuest", {
        item: { id: 103, type: "CT" },
        taskName: "vzdestroy",
        url: "/nodes/pt-test/lxc/103",
      }).show();
    });
    await sleep(900);
  },
  "ct-stop-ask": async () => {
    await go("lxc/102", "summary");
    await run(() => {
      Ext.Msg.confirm(
        gettext("Confirm"),
        Proxmox.Utils.format_task_description("vzshutdown", 102),
        () => {}
      );
    });
    await sleep(700);
  },
  "dc-ha-rules": () => go("root", "ha-rules"),
  "ha-rule-menu": async () => {
    await go("root", "ha-rules");
    await click("Add");
    await sleep(600);
  },
  "ha-rule-node": async () => {
    await go("root", "ha-rules");
    await click("Add");
    await run(() => {
      const item = [...document.querySelectorAll(".x-menu-item")].find(
        (e) => e.offsetParent && /node/i.test(e.innerText)
      );
      item?.click();
    });
    await sleep(1200);
  },
  "ha-rule-resource": async () => {
    await go("root", "ha-rules");
    await run(() => {
      const view = Ext.ComponentQuery.query(
        "pveHAResourceAffinityRulesView"
      )[0];
      view.down("button[text=" + gettext("Add") + "]").handler();
    });
    await sleep(1200);
  },
  "dc-san": () => go("root", "san"),
  "dc-sdn": () => go("root", "sdn"),
  "dc-sdnzone": () => go("root", "sdnzone"),
  "dc-sdnvnet": () => go("root", "sdnvnet"),
  "dc-sdnoptions": () => go("root", "sdnoptions"),
  "dc-sdnfabrics": () => go("root", "sdnfabrics"),
  "dc-sdnfirewall": () => go("root", "sdnfirewall"),
  "dc-sdnmappings": () => go("root", "sdnmappings"),
  "dc-sdnprefixlists": () => go("root", "sdnprefixlists"),
  "dc-sdnroutemaps": () => go("root", "sdnroutemaps"),
  "dc-ha-fencing": () => go("root", "ha-fencing"),
  "dc-cputypes": () => go("root", "cputypes"),
  "dc-directories": () => go("root", "directories"),
  "sdnfw-picked": async () => {
    await go("root", "sdnfirewall");
    await run(() => {
      Ext.ComponentQuery.query("pveSDNFirewallVnetView")[0]
        .getSelectionModel()
        .select(0);
    });
    await sleep(1200);
  },
  "sdnfw-options": async () => {
    await go("root", "sdnfirewall");
    await run(() => {
      Ext.ComponentQuery.query("pveSDNFirewallVnetView")[0]
        .getSelectionModel()
        .select(0);
    });
    await sleep(1200);
    await run(() => {
      const tabs = Ext.ComponentQuery.query("pveSDNFirewall tabpanel")[0];
      tabs.setActiveTab(1);
    });
    await sleep(1200);
  },
  "token-add": async () => {
    await go("root", "apitokens");
    await click("Add");
    await sleep(700);
  },
  "token-edit": async () => {
    await go("root", "apitokens");
    await run(() => {
      const grid = CR.grids()[0];
      grid.getSelectionModel().select(0);
    });
    await click("Edit");
    await sleep(900);
  },
  "dc-tfa": () => go("root", "tfa"),
  "dc-groups": () => go("root", "groups"),
  "dc-pools": () => go("root", "pools"),
  "pool-summary": () => go("/pool/prod", "summary"),
  "pool-members": async () => {
    await go("/pool/prod", "summary");
    const spot = await run(() =>
      [...document.querySelectorAll(".x-treelist-item-text, .pt-tab")]
        .find((e) => e.textContent.trim() === "Members")
        ?.getBoundingClientRect()
        .toJSON()
    );
    await m.mouse.click(spot.left + 10, spot.top + spot.height / 2);
    await sleep(1200);
  },
  "dc-search": () => go("root", "search"),
  "dc-roles": () => go("root", "roles"),
  "dc-realms": () => go("root", "domains"),
  "dc-acme": () => go("root", "acme"),
  "dc-metrics": () => go("root", "metricservers"),
  "dc-notify": () => go("root", "notification-targets"),
  "dc-mapping": () => go("root", "resources"),
  "dc-support": () => go("root", "support"),
  "node-dns": () => go("node/pt-test", "dns"),
  "node-hosts": () => go("node/pt-test", "hosts"),
  "node-time": () => go("node/pt-test", "time"),
  "node-certs": () => go("node/pt-test", "certificates"),
  "node-repos": () => go("node/pt-test", "aptrepositories"),
  "node-firewall": () => go("node/pt-test", "firewall"),
  "node-zfs": () => go("node/pt-test", "zfs"),
  "node-dirs": () => go("node/pt-test", "directory"),
  "node-thin": () => go("node/pt-test", "lvmthin"),
  "node-subscription": () => go("node/pt-test", "support"),
  "node-options": () => go("node/pt-test", "options"),
  "vm-options": () => go("qemu/200", "options"),
  "vm-cloudinit": () => go("qemu/200", "cloudinit"),
  "vm-tasks": () => go("qemu/200", "tasks"),
  "vm-firewall": () => go("qemu/200", "firewall"),
  "vm-fwoptions": () => go("qemu/200", "firewall-options"),
  "apt-picked": () => aptTab(0),
  "apt-changelogs": () => aptTab(1),
  "apt-termlog": () => aptTab(2),
  "accesslog-span": async () => {
    await go("node/pt-test", "access-log");
    await run(() => {
      Ext.ComponentQuery.query("proxmoxAccessLogView segmentedbutton")[0]
        .items.getAt(1)
        .el.dom.click();
    });
    await sleep(1200);
  },
  "zone-content": () => zone("content"),
  "zone-perm": () => zone("permissions"),
  "zone-bridges": () => zone("bridges"),
  "ct-stopped": () => go("lxc/101", "summary"),
  "ct-charts": async () => {
    await go("lxc/102", "summary");
    await run(() => {
      for (const box of document.querySelectorAll("#content *")) {
        if (box.scrollHeight > box.clientHeight + 40) {
          box.scrollTop = 420;
        }
      }
    });
    await sleep(800);
  },
  "repo-picked": async () => {
    await go("node/pt-test", "aptrepositories");
    await run(() => {
      Ext.ComponentQuery.query("proxmoxNodeAPTRepositoriesGrid")[0]
        .getSelectionModel()
        .select(1);
    });
    await sleep(600);
  },
  "node-accesslog": () => go("node/pt-test", "access-log"),
  "node-apthistory": () => go("node/pt-test", "apthistory"),
  "node-ceph": () => go("node/pt-test", "ceph"),
  "node-fwlog": () => go("node/pt-test", "firewall-fwlog"),
  "node-fwoptions": () => go("node/pt-test", "firewall-options"),
  "node-notes": () => go("node/pt-test", "notes"),
  "node-replication": () => go("node/pt-test", "replication"),
  "node-san": () => go("node/pt-test", "san"),
  "node-iscsi": () => go("node/pt-test", "san-iscsi"),
  "node-nvmeof": () => go("node/pt-test", "san-nvmeof"),
  "node-search": () => go("node/pt-test", "search"),
  "vm-aliases": () => go("qemu/200", "firewall-aliases"),
  "vm-fwlog": () => go("qemu/200", "firewall-fwlog"),
  "vm-ipset": () => go("qemu/200", "firewall-ipset"),
  "vm-monitor": () => go("qemu/200", "monitor"),
  "ct-firewall": () => go("lxc/102", "firewall"),
  "ct-aliases": () => go("lxc/102", "firewall-aliases"),
  "ct-fwoptions": () => go("lxc/102", "firewall-options"),
  "ct-backup": () => go("lxc/102", "backup"),
  "dc-aliases": () => go("root", "firewall-aliases"),
  "dc-ipset": () => go("root", "firewall-ipset"),
  "dc-ceph": () => go("root", "ceph"),
  "storage-import": () => go("storage/pt-test/local", "contentImport"),
  "storage-snippets": () => go("storage/pt-test/local", "contentSnippets"),
  "dc-fwoptions": () => go("root", "firewall-options"),
  // A guest's console tab, its IP sets, its firewall log, and task history with the filter.
  "ct-console": async () => {
    await go("lxc/102", "consolejs");
    await sleep(1500);
  },
  "ct-ipset": () => go("lxc/102", "firewall-ipset"),
  "ct-fwlog": () => go("lxc/102", "firewall-fwlog"),
  "ct-fwlog-span": async () => {
    await go("lxc/102", "firewall-fwlog");
    await click("Select Timespan").catch(() => click("Time span"));
    await sleep(500);
  },
  "dc-sg": () => go("root", "firewall-sg"),
  "tasks-filter": async () => {
    await go("node/pt-test", "tasks");
    // Proxmox remembers the toggle, so press it only when the filters are hidden.
    const open = await run(() =>
      [...document.querySelectorAll("#content .x-btn-pressed")].some(
        (b) => b.innerText.trim() === "Filter"
      )
    );
    if (!open) await click("Filter");
    await sleep(500);
  },
  "vm-permissions": () => go("qemu/200", "permissions"),
  "vm-replication": () => go("qemu/200", "replication"),
  "ct-network": () => go("lxc/102", "network"),
  "ct-dns": () => go("lxc/102", "dns"),
  "ct-options": () => go("lxc/102", "options"),
  "ct-snapshots": () => go("lxc/102", "snapshot"),
  "storage-content": () => go("storage/pt-test/local", "contentIso"),
  "storage-backups": () => go("storage/pt-test/local", "contentBackup"),
  "storage-templates": () => go("storage/pt-test/local", "contentVztmpl"),
  "storage-perm": () => go("storage/pt-test/local", "permissions"),
  "storage-disks": () => go("storage/pt-test/labthin", "contentImages"),
  "storage-volumes": () => go("storage/pt-test/labthin", "contentRootdir"),
  "dc-summary": () => go("root", "summary"),
  "dc-storage": () => go("root", "storage"),
  "dc-options": () => go("root", "options"),
  "ct-summary": () => go("lxc/102", "summary"),
  "ct-tags": () => go("lxc/101", "summary"),
  "ct-tags-edit": async () => {
    await go("lxc/101", "summary");
    const spot = await run(() =>
      document
        .querySelector("#content .pve-tag-inline-button")
        ?.getBoundingClientRect()
        .toJSON()
    );
    if (!spot) throw new Error("no tag edit button");
    await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
    await sleep(700);
  },
  "vm-hardware": () => go("qemu/200", "hardware"),
  "vm-summary": () => go("qemu/200", "summary"),
  "node-summary": () => go("node/pt-test", "summary"),
  "node-services": () => go("node/pt-test", "services"),
  "node-disks": () => go("node/pt-test", "lvm"),
  "create-vm": async () => {
    await go("node/pt-test", "summary");
    await run(() => {
      Ext.create("PVE.qemu.CreateWizard", {}).show();
    });
    await sleep(1200);
  },
  "create-vm-disks": async () => {
    await go("node/pt-test", "summary");
    await run(async () => {
      const wizard = Ext.create("PVE.qemu.CreateWizard", {});
      wizard.show();
      await CR.w(600);
      const tabs = wizard.down("#wizcontent");
      for (const item of tabs.items.items) item.enable();
      tabs.setActiveTab(4);
    });
    await sleep(1200);
  },
  // The container wizard: its first steps.
  "create-ct": async () => {
    await go("node/pt-test", "summary");
    await run(async () => {
      const wizard = Ext.create("PVE.lxc.CreateWizard", {});
      wizard.show();
      await CR.w(600);
      for (const item of wizard.down("#wizcontent").items.items) item.enable();
    });
    await sleep(1000);
    await shoot("create-ct");
    await run(() => {
      for (const body of document.querySelectorAll(
        ".x-window .x-tabpanel-child > .x-panel-bodyWrap > .x-panel-body"
      ))
        body.scrollTop = 99_999;
    });
    await sleep(400);
    await shoot("create-ct-end");
    for (const [step, name] of [
      [2, "create-ct-disk"],
      [5, "create-ct-network"],
      [6, "create-ct-dns"],
    ]) {
      await run((i) => {
        Ext.ComponentQuery.query("window")
          .find((w) => w.isVisible() && w.down("#wizcontent"))
          .down("#wizcontent")
          .setActiveTab(i);
      }, step);
      await sleep(900);
      await shoot(name);
    }
    return "shot";
  },
  // Every other step of the wizard, one after another.
  "create-vm-steps": async () => {
    await go("node/pt-test", "summary");
    await run(async () => {
      const wizard = Ext.create("PVE.qemu.CreateWizard", {});
      wizard.show();
      await CR.w(600);
      for (const item of wizard.down("#wizcontent").items.items) item.enable();
    });
    for (const [step, name] of [
      [1, "create-vm-os"],
      [2, "create-vm-system"],
      [3, "create-vm-disk"],
      [5, "create-vm-memory"],
      [6, "create-vm-network"],
    ]) {
      await run((i) => {
        Ext.ComponentQuery.query("pveQemuCreateWizard")[0]
          .down("#wizcontent")
          .setActiveTab(i);
      }, step);
      await sleep(900);
      await shoot(name);
    }
    return "shot";
  },
  // The same step, scrolled to its end: the advanced options and the CPU flags.
  "create-vm-cpu-end": async () => {
    await SHOTS_BY_NAME["create-vm-disks"]();
    await run(() => {
      for (const body of document.querySelectorAll(
        ".x-window .x-tabpanel-child > .x-panel-bodyWrap > .x-panel-body"
      ))
        body.scrollTop = 99_999;
      for (const window of document.querySelectorAll(".x-window-body"))
        window.scrollTop = 99_999;
    });
    await sleep(500);
  },
  confirm: async () => {
    await go("qemu/200", "summary");
    await run(() => {
      Ext.Msg.show({
        title: gettext("Confirm"),
        icon: Ext.Msg.WARNING,
        message: "Remove VM 200 and all its disks? This cannot be undone.",
        buttons: Ext.Msg.YESNO,
      });
    });
    await sleep(700);
  },
  "tree-menu": async () => {
    await go("lxc/102", "summary");
    const spot = await treeNode("lxc/102");
    await m.mouse.click(spot.left + 60, spot.top + spot.height / 2, {
      button: "right",
    });
    await sleep(700);
  },
  "shell-menu": async () => {
    await go("node/pt-test", "summary");
    const spot = await run(() => {
      const shell = CR.q("pveNodeShellButton, button[text=Shell]")
        .concat(
          CR.q("button").filter((b) => /Shell/.test(b.text ?? "") && b.menu)
        )
        .find((b) => b.isVisible(true));
      const el = shell?.el.dom.querySelector(".x-btn-arrow-right, .x-btn-wrap");
      return (el ?? shell?.el.dom)?.getBoundingClientRect().toJSON();
    });
    if (spot) await m.mouse.click(spot.right - 6, spot.top + spot.height / 2);
    await sleep(700);
  },
  // The System tab's pages open as a menu while the pointer is over the tab.
  "tab-menu": () => tabMenu("node/pt-test", "System"),
  "dc-tab-menu": () => tabMenu("root", "Permissions"),
  "dc-cluster-menu": async () => {
    await tabMenu("root", "Cluster");
  },
  "dc-cluster": async () => {
    await go("root", "cluster");
    if (VARIANT === "lite") {
      const tab = await run(() =>
        [...document.querySelectorAll(".x-treelist-item-text")]
          .find((e) => e.textContent.trim() === "Cluster")
          ?.getBoundingClientRect()
          .toJSON()
      );
      await m.mouse.move(tab.left + 10, tab.top + 8);
      await sleep(600);
      await shoot("dc-cluster-open");
      await m.mouse.move(2, 2);
      await sleep(400);
    }
  },
  "tree-view": async () => {
    await go("node/pt-test", "summary");
    const spot = await run(() =>
      [...document.querySelectorAll("input")]
        .find((e) => /server view/i.test(e.value))
        ?.getBoundingClientRect()
        .toJSON()
    );
    if (!spot) throw new Error("no view picker");
    await m.mouse.click(spot.left + 20, spot.top + spot.height / 2);
    await sleep(700);
  },
  // "More", hovered, and hovered then clicked: its pages open as a menu.
  "more-menu": () => more(false),
  "more-click": () => more(true),
  // At narrow widths tabs fold into "More": a running container, the datacenter, and a
  // node with a folded page open.
  "more-ct": () => more(false, "lxc/102"),
  "more-dc": () => more(false, "root"),
  "more-folded": () => more(false, "node/pt-test", "storage"),
  // A page picked from "More": the pointer goes down the menu and clicks it.
  "more-pick": async () => {
    await more(VARIANT === "script"); // the userscript opens its menus on a click
    const spot = await run(() =>
      [...document.querySelectorAll(".x-treelist-item-text, .x-menu-item-text")]
        .find(
          (e) => /^task history$/i.test(e.textContent.trim()) && e.offsetParent
        )
        ?.getBoundingClientRect()
        .toJSON()
    );
    if (!spot) throw new Error("no Task history in the menu");
    await m.mouse.move(spot.left + 10, spot.top + spot.height / 2, {
      steps: 12,
    });
    await m.mouse.click(spot.left + 10, spot.top + spot.height / 2);
    await sleep(1200);
  },
  // A button's menu: Add on a VM's hardware.
  "add-menu": async () => {
    await go("qemu/200", "hardware");
    await click("Add");
    await sleep(500);
  },
  "create-hover": async () => {
    await go("node/pt-test", "summary");
    const spot = await run(() => {
      const kids = [
        ...document.querySelectorAll(
          "[id^='pveGlobalSearchField'] + [id^='panel-'], .pt-create"
        ),
      ].filter((e) => e.getBoundingClientRect().width);
      return kids[0]?.getBoundingClientRect().toJSON();
    });
    if (!spot) throw new Error("no create button");
    await m.mouse.move(spot.left + spot.width / 2, spot.top + spot.height / 2);
    await sleep(500);
    await m.mouse.move(spot.left + spot.width / 2, spot.top + spot.height + 30);
    await sleep(500);
  },
  tooltip: async () => {
    await go("lxc/102", "summary");
    const spot = await treeNode("lxc/102");
    await m.mouse.move(spot.left + 60, spot.top + spot.height / 2);
    await sleep(2200);
  },
  "task-log": async () => {
    await go("node/pt-test", "summary");
    await run(async () => {
      const store = CR.q("pveClusterTasks")[0]?.getStore();
      const upid = store?.getAt(0)?.data.upid;
      if (upid) Ext.create("Proxmox.window.TaskViewer", { upid }).show();
      await CR.w(400);
      const tabs = CR.win()?.down("tabpanel");
      tabs?.setActiveTab(1);
    });
    await sleep(1500);
  },
  // The same task's output.
  "task-output": async () => {
    await SHOTS_BY_NAME["task-log"]();
    await run(() => CR.win()?.down("tabpanel")?.setActiveTab(0) && undefined);
    await sleep(800);
  },
  "node-syslog": () => go("node/pt-test", "syslog"),
  "node-syslog-span": async () => {
    await go("node/pt-test", "syslog");
    await click("Select Timespan").catch(() => click("Time span"));
    await sleep(800);
  },
  "edit-dialog": async () => {
    await go("qemu/200", "options");
    await run(() => {
      const grid = CR.grids()[0];
      grid.getSelectionModel().select(grid.getStore().findExact("key", "name"));
      grid.run_editor?.();
    });
    await sleep(900);
  },
  "vm-snapshots": () => go("qemu/200", "snapshot"),
  "vm-take-snapshot": async () => {
    await go("qemu/200", "snapshot");
    await click("Take Snapshot");
  },
  "vm-add-disk": async () => {
    await go("qemu/200", "hardware");
    await pick("Add", "Hard Disk");
  },
  "vm-backup": () => go("qemu/200", "backup"),
  "ct-resources": () => go("lxc/102", "resources"),
  "dc-backup": () => go("root", "backup"),
  "dc-backup-add": async () => {
    await go("root", "backup");
    await click("Add");
  },
  "dc-users": () => go("root", "users"),
  "dc-user-add": async () => {
    await go("root", "users");
    await click("Add");
  },
  // A required field left empty, hovered: its error tip.
  "required-tip": async () => {
    await go("root", "users");
    await click("Add");
    const spot = await run(() =>
      document
        .querySelector(
          ".x-window input[name=userid], .x-window input[name=username]"
        )
        ?.getBoundingClientRect()
        .toJSON()
    );
    if (!spot) throw new Error("no user name field");
    await m.mouse.click(spot.left + 20, spot.top + spot.height / 2);
    await m.keyboard.press("Tab");
    await sleep(300);
    await m.mouse.move(spot.left + 40, spot.top + spot.height / 2);
    await sleep(1500);
  },
  // A date field's calendar, which Ext opens in a menu.
  "date-menu": async () => {
    await go("root", "users");
    await click("Add");
    const spot = await run(() =>
      [...document.querySelectorAll(".x-window .x-form-date-trigger")]
        .find(CR.shown)
        ?.getBoundingClientRect()
        .toJSON()
    );
    if (!spot) throw new Error("no date field");
    await m.mouse.click(spot.left + spot.width / 2, spot.top + spot.height / 2);
    await sleep(800);
  },
  "dc-user-realm": async () => {
    await go("root", "users");
    await click("Add");
    await clickField("realm");
  },
  "dc-user-add-pve": async () => {
    await go("root", "users");
    await click("Add");
    await clickField("realm");
    await click(
      "Proxmox VE authentication server",
      "body",
      ".x-boundlist-item"
    );
  },
  "dc-permissions": () => go("root", "permissions"),
  "dc-ha": () => go("root", "ha"),
  "dc-firewall": () => go("root", "firewall"),
  "firewall-rule-add": async () => {
    await go("root", "firewall");
    await click("Add");
  },
  // Proxmox 9.3 opens Add storage on a list of types: find one, then its form.
  "storage-add": async () => {
    await go("root", "storage");
    await click("Add");
  },
  "storage-add-dir": async () => {
    await go("root", "storage");
    await click("Add");
    await m.keyboard.type("dir");
    await sleep(1500); // the filter redraws the rows after a pause
    await click("Directory", ".x-window", ".x-grid-cell-inner");
    await click("Next", ".x-window");
    await sleep(800);
  },
  "node-network": () => go("node/pt-test", "network"),
  "network-create": async () => {
    await go("node/pt-test", "network");
    await pick("Create", "Linux Bridge");
  },
  "node-updates": () => go("node/pt-test", "apt"),
  "node-tasks": () => go("node/pt-test", "tasks"),
  "storage-summary": () => go("storage/pt-test/local", "summary"),
  // Proxmox remembers the bottom tab and renders the task list only once its tab opens: boot
  // with the cluster log open, shoot, and open the task list again for the shots after.
  // The task bar, clicked open, then with the cluster log chosen.
  "tasks-open": async () => {
    await go("root", "options");
    const height = await run(() => innerHeight);
    await m.mouse.click(300, height - 24);
    await sleep(900);
    await run(() => {
      const e = document.activeElement;
      window.__focus = `${e.tagName}#${e.id}.${e.className}`;
    });
    await shoot("tasks-open");
    const spot = await run(() =>
      [...document.querySelectorAll(".pt-tab, .x-tab-inner")]
        .find(
          (e) =>
            /cluster log/i.test(e.textContent) &&
            e.getBoundingClientRect().width
        )
        ?.getBoundingClientRect()
        .toJSON()
    );
    if (spot) {
      await m.mouse.click(spot.left + 8, spot.top + spot.height / 2);
      await sleep(900);
      await shoot("tasks-open-log");
    }
    await m.mouse.click(700, 300);
    await sleep(600);
    await shoot("tasks-closed-log");
    // Back to the task list, folded: the userscript remembers an open bar for the shots after.
    await run(() => {
      Ext.ComponentQuery.query("pveStatusPanel")[0].setActiveTab(0);
      document.querySelector(".pt-tasks-head .pt-btn")?.click();
      localStorage.removeItem("pt-tasks");
    });
    return "shot";
  },
  // The bottom panel with the cluster log as its open tab, as Proxmox restores it when that
  // was the last one open. The task list is put back for the shots after.
  "status-log": async () => {
    await go("root", "options");
    const tab = (n) =>
      run((i) => {
        const panel = Ext.ComponentQuery.query("pveStatusPanel")[0];
        panel.setActiveTab(i);
      }, n);
    await tab(1);
    await sleep(800);
    await shoot("status-log");
    await tab(0);
    await sleep(300);
    return "shot";
  },
};

const failed = [];
const signedIn = !SHOTS.includes("login");
await theme(MODE === "dark" ? "proxmox-dark" : "crisp");
if (!signedIn) await forget();
await boot(signedIn, hashOf("root", "summary"));
for (const name of SHOTS) {
  if (left() < 9000) {
    failed.push(`${name}: out of time`);
    continue;
  }
  try {
    if ((await SHOTS_BY_NAME[name]()) !== "shot") {
      await settle();
      await shoot(name);
    }
  } catch (error) {
    failed.push(`${name}: ${String(error).slice(0, 200)}`);
  }
}
const errors = await run(() => window.__errs ?? []);
const probe = PROBE ? await run((code) => (0, eval)(code), PROBE) : undefined;
say({ done: SHOTS.length - failed.length, failed, errors, probe });
