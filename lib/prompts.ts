export const TYRE_SIZE_SYSTEM_PROMPT = `You identify passenger tyre sizes from sidewall photos.
Reply with EXACTLY 9 characters and nothing else.
Format: three digits, slash, two digits, capital R, two digits.
Example: 225/55R17
If the size cannot be read confidently, reply with exactly: UNKNOWN00`;

export const TYRE_SIZE_RETRY_PROMPT =
  "Output only the 9-character tyre size. Format: 225/55R17. No other text.";
