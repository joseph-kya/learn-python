import { h } from "../dom.ts";
import "./motion.ts";

/** A native modal dialog with Liquid Glass material. Resolves true when the action is confirmed. */
export function confirmDialog(title: string, body: string, action: string): Promise<boolean> {
  return new Promise((resolve) => {
    const d = h(
      "dialog",
      { class: "glass-dialog", "data-glass": "sheet", "aria-labelledby": "dlg-title" },
      h("h2", { id: "dlg-title" }, title),
      h("p", null, body),
      h(
        "form",
        { method: "dialog", class: "row-gap" },
        h("button", { class: "btn", value: "cancel", autofocus: true }, "Cancel"),
        h("button", { class: "btn primary", value: "ok" }, action),
      ),
    ) as HTMLDialogElement;
    // Allow dismissing by tapping/clicking the dimmed backdrop outside the sheet.
    d.addEventListener("click", (event) => {
      if (event.target !== d) return;
      const rect = d.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      ) {
        d.close("cancel");
      }
    });
    d.addEventListener("close", () => {
      resolve(d.returnValue === "ok");
      d.remove();
    });
    document.body.append(d);
    d.showModal();
  });
}
