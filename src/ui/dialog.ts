import { h } from "../dom.ts";

/** A native modal dialog. Resolves true when the action is confirmed. */
export function confirmDialog(title: string, body: string, action: string): Promise<boolean> {
  return new Promise((resolve) => {
    const d = h(
      "dialog",
      { "aria-labelledby": "dlg-title" },
      h("h2", { id: "dlg-title" }, title),
      h("p", null, body),
      h(
        "form",
        { method: "dialog", class: "row-gap" },
        h("button", { class: "btn", value: "cancel", autofocus: true }, "Cancel"),
        h("button", { class: "btn primary", value: "ok" }, action),
      ),
    ) as HTMLDialogElement;
    d.addEventListener("close", () => {
      resolve(d.returnValue === "ok");
      d.remove();
    });
    document.body.append(d);
    d.showModal();
  });
}
