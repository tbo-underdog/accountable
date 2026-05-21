export const INVESTMENT_ACCOUNT_TYPES = [
  { value: "401k",             label: "401(k)" },
  { value: "roth_401k",        label: "Roth 401(k)" },
  { value: "ira",              label: "Traditional IRA" },
  { value: "roth_ira",         label: "Roth IRA" },
  { value: "hsa",              label: "HSA" },
  { value: "403b",             label: "403(b)" },
  { value: "brokerage",        label: "Brokerage" },
  { value: "pension",          label: "Pension" },
  { value: "crypto",           label: "Crypto" },
  { value: "other_investment", label: "Other Investment" },
] as const

export const INVESTMENT_ACCOUNT_TYPE_VALUES = [
  "401k", "roth_401k", "ira", "roth_ira", "hsa", "403b",
  "brokerage", "pension", "crypto", "other_investment",
] as const

export const DEBT_TYPES = [
  { value: "credit_card",   label: "Credit Card" },
  { value: "student_loan",  label: "Student Loan" },
  { value: "auto_loan",     label: "Auto Loan" },
  { value: "mortgage",      label: "Mortgage" },
  { value: "medical",       label: "Medical" },
  { value: "personal_loan", label: "Personal Loan" },
  { value: "other",         label: "Other" },
] as const

export const GOOD_DEBT_TYPES = ["mortgage"] as const
