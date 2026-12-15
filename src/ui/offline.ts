export const portable = location.protocol === "file:";
export const iphone =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
type Prompt = Event & { prompt: () => Promise<void> };
let prompt: Prompt | undefined;
export const canInstall = () => !!prompt;
export function install() {
  const event = prompt;
  prompt = undefined;
  void event?.prompt();
}
export function download() {
  const a = document.createElement("a");
  a.href = "./Tokyo-Midnight.html";
  a.download = "Tokyo-Midnight.html";
  a.click();
}
export function setupOffline() {
  if (portable || import.meta.env.DEV) return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt = e as Prompt;
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("./sw.js", { updateViaCache: "none" })
      .then(() => navigator.serviceWorker.ready)
      .then(() => {
        document.body.dataset.offline = "ready";
      })
      .catch(() => {
        document.body.dataset.offline = "error";
      });
  }
}
