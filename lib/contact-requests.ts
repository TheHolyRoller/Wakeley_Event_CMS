const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+0-9][0-9\s().-]{6,}$/;

export type ContactRequestInput = {
  name: string;
  email: string;
  phone: string | null;
  message: string;
};

function optionalValue(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function parseContactRequestForm(
  formData: FormData,
): ContactRequestInput | { error: string } | { skip: true } {
  const honeypot = optionalValue(formData.get("company"));
  if (honeypot) {
    return { skip: true };
  }

  const name = optionalValue(formData.get("name"));
  const email = optionalValue(formData.get("email"));
  const phone = optionalValue(formData.get("phone"));
  const message = optionalValue(formData.get("message"));

  if (!name) {
    return { error: "Please enter your name." };
  }
  if (name.length > 120) {
    return { error: "Name must be 120 characters or fewer." };
  }
  if (!email) {
    return { error: "Please enter your email address." };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 200) {
    return { error: "Please enter a valid email address." };
  }
  if (phone && (!PHONE_PATTERN.test(phone) || phone.length > 40)) {
    return { error: "Please enter a valid phone number." };
  }
  if (!message) {
    return { error: "Please write your message." };
  }
  if (message.length > 4000) {
    return { error: "Message must be 4000 characters or fewer." };
  }

  return { name, email, phone, message };
}
