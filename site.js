"use strict";

const byId = id => document.getElementById(id);
const header = byId("site-header");
const toggle = byId("menu-toggle");
const menu = byId("mobile-nav");
const call = header.querySelector(".header-call");
const compact = window.matchMedia("(max-width: 65em)");
const sections = Array.from(document.querySelectorAll("main > section"));
const links = Array.from(menu.querySelectorAll("a"));

byId("current-year").textContent = new Date().getFullYear();

function setMenu(open) {
  toggle.setAttribute("aria-expanded", String(open));
  toggle.querySelector("span").textContent = open ? "Fechar" : "Menu";
}

function adaptMenu() {
  setMenu(false);
  // A ordem de tabulação acompanha a posição do telefone.
  if (compact.matches) toggle.before(call);
  else menu.after(call);
}

toggle.hidden = false;
adaptMenu();
compact.addEventListener("change", adaptMenu);
toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener("focusin", event => {
  if (!header.contains(event.target)) setMenu(false);
  // Num ecrã baixo, o navegador pode mostrar apenas a primeira linha do campo.
  const field = event.target;
  if (!field.matches("input, textarea, select")) return;
  requestAnimationFrame(() => {
    if (document.activeElement !== field) return;
    const rect = field.getBoundingClientRect();
    const top = Math.max(0, header.getBoundingClientRect().bottom);
    if (rect.height < innerHeight - top && (rect.top < top || rect.bottom > innerHeight)) {
      field.scrollIntoView({ block: "center" });
    }
  });
});
document.addEventListener("click", event => {
  if (!toggle.contains(event.target)) setMenu(false);
  const anchor = event.target.closest('a[href^="#"]');
  if (anchor) byId(anchor.hash.slice(1))?.focus({ preventScroll: true });
});

// Conservar o acesso a ligações antigas para painéis individuais.
function revealTarget() {
  const panel = byId(location.hash.slice(1))?.closest("details");
  if (panel && !panel.open) {
    panel.open = true;
    panel.scrollIntoView();
  }
}
window.addEventListener("hashchange", revealTarget);
revealTarget();

let activeId;
function markSection() {
  const offset = Math.max(0, header.getBoundingClientRect().bottom) + 32;
  const current = sections.filter(section => section.getBoundingClientRect().top <= offset).pop();
  const id = (current || sections[0]).id;
  if (id === activeId) return;
  activeId = id;
  for (const link of links) {
    if (link.hash === "#" + id) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}
window.addEventListener("scroll", markSection, { passive: true });
window.addEventListener("resize", markSection);
markSection();

// O formulário nunca faz POST. O visitante decide se abre o cliente de email.
const form = byId("contact-form");
const nameInput = byId("nome");
const contact = byId("contacto-direto");
const area = byId("area");
const subject = byId("mensagem");
const consent = byId("consentimento");
const draft = byId("draft");
const email = byId("email-link").getAttribute("href");
const openEmail = byId("open-email");

function validContact(value) {
  if (/^[^\s@,;<>]+@[^\s@,;<>.]+(?:\.[^\s@,;<>.]+)+$/u.test(value)) {
    const field = document.createElement("input");
    field.type = "email";
    field.value = value;
    return field.validity.valid;
  }
  const digits = value.replace(/[\s().-]/g, "");
  if (/^(?:\+351|00351)/.test(digits)) return /^(?:\+351|00351)[2-9]\d{8}$/.test(digits);
  return /^(?:[2-9]\d{8}|(?:\+|00)[1-9]\d{6,14})$/.test(digits);
}

function showError(field, message) {
  const error = byId(field.getAttribute("aria-describedby"));
  error.textContent = message;
  if (message) field.setAttribute("aria-invalid", "true");
  else field.removeAttribute("aria-invalid");
}

function clearDraft() {
  draft.hidden = true;
  byId("draft-body").value = "";
  openEmail.href = email;
}
form.addEventListener("input", event => {
  if (event.target.hasAttribute("aria-invalid")) showError(event.target, "");
  clearDraft();
});

form.addEventListener("submit", event => {
  event.preventDefault();
  clearDraft();
  const name = nameInput.value.trim();
  const reply = contact.value.trim();
  const note = subject.value.trim();
  showError(nameInput, /\p{L}/u.test(name) ? "" : "Indique o seu nome.");
  showError(contact, validContact(reply) ? "" : "Indique um email válido ou um telefone com 9 algarismos. Para outro país, inclua o indicativo.");
  showError(subject, note.length <= 180 ? "" : "Reduza o assunto a 180 caracteres.");
  showError(consent, consent.checked ? "" : "Confirme a autorização para contacto.");
  const invalid = form.querySelector('[aria-invalid="true"]');
  if (invalid) {
    invalid.focus();
    return;
  }

  const lines = ["Bom dia,", "", "Gostaria de marcar uma consulta."];
  if (area.value) lines.push("Área: " + area.value);
  if (note) lines.push("Assunto: " + note);
  lines.push("", "Nome: " + name, "Contacto: " + reply, "Autorizo o contacto para resposta a este pedido.");
  const body = lines.join("\r\n");
  byId("draft-body").value = body;
  openEmail.href = email + "?subject=Pedido%20de%20consulta&body=" + encodeURIComponent(body);
  draft.hidden = false;
  byId("draft-title").focus();
});
byId("draft-panel").hidden = false;
