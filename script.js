(() => {
  const form = document.getElementById("whitelistForm");
  if (!form) return;

  const panels = [...document.querySelectorAll(".chapter-panel")];
  const navButtons = [...document.querySelectorAll(".chapter-link")];
  const backBtn = document.getElementById("backBtn");
  const nextBtn = document.getElementById("nextBtn");
  const submitBtn = document.getElementById("submitBtn");
  const progressBar = document.getElementById("progressBar");
  const counter = document.getElementById("stepCounter");
  const kicker = document.getElementById("chapterKicker");
  const message = document.getElementById("formMessage");

  const chapterNames = [
    "CAPÍTULO I · IDENTIFICAÇÃO",
    "CAPÍTULO II · CONHECIMENTO",
    "CAPÍTULO III · JULGAMENTO",
    "CAPÍTULO IV · PERSONAGEM",
    "CAPÍTULO V · JURAMENTO"
  ];

  let current = 0;
  let sending = false;

  function showMessage(text, type = "") {
    message.textContent = text;
    message.className = `form-message show ${type}`;
  }

  function clearMessage() {
    message.textContent = "";
    message.className = "form-message";
  }

  function updateView() {
    panels.forEach((panel, i) => panel.classList.toggle("active", i === current));
    navButtons.forEach((button, i) => {
      button.classList.toggle("active", i === current);
      button.setAttribute("aria-current", i === current ? "step" : "false");
    });
    counter.textContent = `${String(current + 1).padStart(2, "0")} / 05`;
    kicker.textContent = chapterNames[current];
    progressBar.style.width = `${((current + 1) / panels.length) * 100}%`;
    backBtn.disabled = current === 0;
    nextBtn.hidden = current === panels.length - 1;
    submitBtn.hidden = current !== panels.length - 1;
    clearMessage();
  }

  function validatePanel(index) {
    const fields = [...panels[index].querySelectorAll("input, select, textarea")];
    let firstInvalid = null;

    // Cada item do juramento é obrigatório; checkValidity em cada checkbox
    // garante que todos os cinco compromissos sejam marcados.
    fields.forEach(field => {
      const wrapper = field.closest(".field");
      if (wrapper) wrapper.classList.remove("invalid");
      if (!field.checkValidity()) {
        if (wrapper) wrapper.classList.add("invalid");
        if (!firstInvalid) firstInvalid = field;
      }
    });

    if (firstInvalid) {
      firstInvalid.reportValidity();
      firstInvalid.focus({ preventScroll: true });
      firstInvalid.scrollIntoView({ behavior: "smooth", block: "center" });
      showMessage("Revise os campos obrigatórios deste capítulo antes de continuar.", "error");
      return false;
    }
    return true;
  }

  function validateAllPanels() {
    for (let i = 0; i < panels.length; i++) {
      if (!validatePanel(i)) {
        current = i;
        updateView();
        // updateView limpa a mensagem; reapresenta a orientação após navegar.
        showMessage("Revise os campos obrigatórios deste capítulo antes de enviar.", "error");
        document.querySelector(".form-card").scrollIntoView({ behavior: "smooth", block: "start" });
        return false;
      }
    }
    return true;
  }

  nextBtn.addEventListener("click", () => {
    if (!validatePanel(current)) return;
    current = Math.min(current + 1, panels.length - 1);
    updateView();
    document.querySelector(".form-card").scrollIntoView({ behavior: "smooth", block: "start" });
  });

  backBtn.addEventListener("click", () => {
    current = Math.max(current - 1, 0);
    updateView();
  });

  navButtons.forEach(button => {
    button.addEventListener("click", () => {
      const target = Number(button.dataset.go);
      if (target <= current) {
        current = target;
        updateView();
        return;
      }
      for (let i = current; i < target; i++) {
        if (!validatePanel(i)) return;
      }
      current = target;
      updateView();
    });
  });

  function integrationReady() {
    const cfg = window.AETHERFALL_CONFIG || {};
    const missing = [];
    if (!cfg.FORM_ACTION || !cfg.FORM_ACTION.includes("/formResponse")) {
      missing.push("endereço de envio do Google Forms");
    }

    const ids = cfg.ENTRY_IDS || {};
    const names = [...new Set([...form.querySelectorAll("[name]")].map(el => el.name))];
    names.forEach(name => {
      if (!ids[name]) missing.push(`ID da pergunta "${name}"`);
    });
    return { ready: missing.length === 0, missing };
  }

  function submitToGoogleForms() {
    const cfg = window.AETHERFALL_CONFIG;
    const targetForm = document.createElement("form");
    targetForm.method = "POST";
    targetForm.action = cfg.FORM_ACTION;
    targetForm.target = "googleFormTarget";
    targetForm.acceptCharset = "UTF-8";
    targetForm.style.display = "none";

    const data = new FormData(form);
    for (const [name, value] of data.entries()) {
      const entryId = cfg.ENTRY_IDS[name];
      if (!entryId) continue;

      const hidden = document.createElement("input");
      hidden.type = "hidden";
      hidden.name = `entry.${entryId}`;
      hidden.value = String(value);
      targetForm.appendChild(hidden);
    }

    document.body.appendChild(targetForm);
    targetForm.submit();
    targetForm.remove();
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    if (sending) return;
    if (!validateAllPanels()) return;

    const readiness = integrationReady();
    if (!readiness.ready) {
      showMessage(`A integração ainda não está completa: ${readiness.missing.join(", ")}.`, "error");
      return;
    }

    sending = true;
    submitBtn.disabled = true;
    submitBtn.textContent = "ENCAMINHANDO REGISTRO...";
    showMessage("Sua inscrição está sendo encaminhada ao Google Forms. O navegador não permite que este site confirme a gravação da resposta.", "");

    try {
      submitToGoogleForms();
      window.setTimeout(() => {
        showMessage("Envio encaminhado ao Google Forms. Para confirmar o recebimento, verifique a aba “Respostas” do formulário antes de considerar a inscrição concluída.", "success");
        submitBtn.disabled = false;
        submitBtn.innerHTML = 'ENVIAR INSCRIÇÃO <span>✧</span>';
        sending = false;
      }, 1800);
    } catch (error) {
      console.error("Falha ao encaminhar inscrição:", error);
      showMessage("Não foi possível encaminhar sua inscrição. Tente novamente ou use o formulário oficial do Google.", "error");
      submitBtn.disabled = false;
      submitBtn.innerHTML = 'ENVIAR INSCRIÇÃO <span>✧</span>';
      sending = false;
    }
  });

  updateView();
})();
