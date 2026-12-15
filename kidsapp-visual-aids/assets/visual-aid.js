// Wspólne narzędzia dla ekranów visual aid Zowie.
// Dokumentacja: https://docs.zowie.ai/docs/build-a-custom-visual-aid
(function () {
  var params = new URLSearchParams(window.location.search);
  var inIframe = window.parent !== window;

  function readData() {
    var raw = params.get("data");
    if (!raw) return {};
    try {
      return JSON.parse(raw) || {};
    } catch (e) {
      try {
        return JSON.parse(decodeURIComponent(raw)) || {};
      } catch (e2) {
        return {};
      }
    }
  }

  function post(message) {
    if (inIframe) window.parent.postMessage(message, "*");
    else console.log("[visual aid]", message);
  }

  function reportHeight() {
    post({
      type: "visualAidResize",
      height: Math.ceil(document.documentElement.scrollHeight),
    });
  }

  var surface = params.get("surface") === "hello" ? "hello" : "chat";

  window.VisualAid = {
    data: readData(),
    surface: surface,
    reportHeight: reportHeight,
    // Wysyła tekst jako wiadomość od klienta. Agent czyta ją w procesie.
    sendMessage: function (text) {
      post({ type: "visualAidSendMessage", text: text });
    },
    // Zamyka visual aid (działa tylko w Hello).
    hide: function () {
      post({ type: "visualAidHide" });
    },
    // Blokuje ekran po wysłaniu odpowiedzi, żeby nie wysłać jej dwa razy.
    lock: function (root, note) {
      root.querySelectorAll("button, input").forEach(function (el) {
        el.disabled = true;
      });
      if (note) {
        var p = document.createElement("p");
        p.className = "sent-note";
        p.textContent = note;
        root.appendChild(p);
      }
      reportHeight();
      if (surface === "hello") setTimeout(window.VisualAid.hide, 800);
    },
    el: function (tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text != null) node.textContent = text;
      return node;
    },
  };

  document.documentElement.classList.add("is-" + surface);

  window.addEventListener("load", reportHeight);
  if ("ResizeObserver" in window) {
    new ResizeObserver(reportHeight).observe(document.documentElement);
  }
})();
