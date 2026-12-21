import { addClass, onCreate } from "../lib/ext.ts";
import { say } from "../lib/wording.ts";

const toolbar = () => [
  {
    cls: "pt-label",
    html: say("Color overrides", gettext("Color Overrides")),
    xtype: "component",
  },
  { xtype: "tbfill" },
  {
    handler: "addLine",
    listeners: {
      boxready: (button: Ext.button.Button) =>
        requestAnimationFrame(() => !button.destroyed && button.updateLayout()),
    },
    text: gettext("Add"),
  },
];

const removeColumn = (grid: PVE.form.TagColorGrid) => ({
  items: [
    {
      handler: (
        _view: Ext.view.Table,
        _row: number,
        _column: number,
        _item: unknown,
        _event: Ext.event.Event,
        record: Ext.data.Model
      ) => {
        grid.getStore().remove(record);
        grid.checkChange();
      },
      iconCls: "fa fa-trash-o",
      tooltip: gettext("Remove"),
    },
  ],
  width: 56,
  xtype: "actioncolumn",
});

export function installTagColors() {
  const { ColorPicker, TagColorGrid } = PVE.form;
  if (!ColorPicker || !TagColorGrid) {
    return;
  }
  ColorPicker.prototype.height = 36;
  onCreate(ColorPicker, { before: (picker) => addClass(picker, "pt-color") });
  onCreate(TagColorGrid, {
    after(grid) {
      grid.on(
        "beforerender",
        () => grid.previousSibling("displayfield")?.hide(),
        null,
        { single: true }
      );
    },
    before(grid) {
      addClass(grid, "pt-tag-colors");
      grid.selModel = { type: "rowmodel" };
      grid.disableSelection = true;
      grid.height = undefined;
      grid.maxHeight = 340;
      grid.emptyText = say("No color overrides", grid.emptyText);
      grid.tbar = toolbar();
      grid.columns = [...grid.columns, removeColumn(grid)];
    },
  });
}
