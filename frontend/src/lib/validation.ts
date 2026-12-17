export const emailError = (value: string) => {
  if (!value.trim()) return "Enter an email address";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) {
    return "Enter an email like name@company.com";
  }
  return "";
};

export const PASSWORD_HINT =
  "At least 8 characters, with upper and lower case letters, a number and a symbol.";

// Names exactly what is missing instead of "Weak password".
export const newPasswordError = (value: string) => {
  if (!value) return "Enter a password";

  const missing = [
    value.length < 8 && "8 or more characters",
    !/[a-z]/.test(value) && "a lower case letter",
    !/[A-Z]/.test(value) && "an upper case letter",
    !/\d/.test(value) && "a number",
    !/[^A-Za-z0-9\s]/.test(value) && "a symbol",
  ].filter(Boolean);

  return missing.length ? `Still needs ${missing.join(", ")}` : "";
};
