import { useState } from "react";
import Modal from "./Modal";

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Clipboard API blocked (http page, old browser): fall back to a hidden textarea
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

// Shows login details that the server generated. The password exists ONLY in
// this response: it is never stored in plain text, so it cannot be shown again.
export default function CredentialsModal({ title = "Login details", name, email, password, onClose }) {
  const [copied, setCopied] = useState("");

  async function copy(label, text) {
    setCopied((await copyText(text)) ? label : "Copy failed. Select the text and copy it by hand.");
  }

  return (
    <Modal title={title} onClose={onClose}>
      <p className="notice notice--warn" role="alert">
        Save these details now. For security the password is shown only once and cannot be recovered later
        (you can always reset it).
      </p>
      {name && <p className="muted-line">For <strong>{name}</strong></p>}
      <dl className="details">
        <div><dt>Email</dt><dd data-testid="cred-email">{email}</dd></div>
        <div><dt>Temporary password</dt><dd className="mono" data-testid="cred-password">{password}</dd></div>
      </dl>
      <div className="actions actions--start">
        <button className="btn btn--outline btn--sm" onClick={() => copy("Email copied", email)}>Copy email</button>
        <button className="btn btn--outline btn--sm" onClick={() => copy("Password copied", password)}>Copy password</button>
        <button className="btn btn--outline btn--sm"
          onClick={() => copy("Both copied", `Email: ${email}\nPassword: ${password}`)}>Copy both</button>
      </div>
      <p className="muted-line" role="status">{copied}</p>
      <div className="actions">
        <button className="btn btn--primary" onClick={onClose}>I have saved it</button>
      </div>
    </Modal>
  );
}
