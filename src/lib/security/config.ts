export const RATE_LIMITS = {
  LOGIN: { limit: 5, windowSeconds: 15 * 60 },
  SIGNUP: { limit: 5, windowSeconds: 60 * 60 },
  PASSWORD_RESET: { limit: 3, windowSeconds: 60 * 60 },
  VERIFICATION_RESEND: { limit: 3, windowSeconds: 60 * 60 },
  POST_CREATE: { limit: 5, windowSeconds: 10 * 60 },
  COMMENT_CREATE: { limit: 15, windowSeconds: 60 },
  REPORT: { limit: 5, windowSeconds: 10 * 60 },
  FILE_UPLOAD: { limit: 5, windowSeconds: 10 * 60 },
  CLUB_JOIN: { limit: 10, windowSeconds: 60 * 60 },
  SUPPORT_SUBMIT: { limit: 3, windowSeconds: 10 * 60 },
  SEARCH: { limit: 30, windowSeconds: 60 },
  REACT_VOTE: { limit: 30, windowSeconds: 60 },
  ACADEMIC_CONFIG: { limit: 15, windowSeconds: 10 * 60 },
  ADMIN_ACTION: { limit: 60, windowSeconds: 60 },
} as const;

export const UPLOAD_LIMITS = {
  MAX_FILE_BYTES: 10 * 1024 * 1024, // 10 MB
  ALLOWED_EXTENSIONS: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
  ALLOWED_MIME_TYPES: [
    "application/pdf",
    "image/png",
    "image/jpeg",
    "image/webp",
  ],
} as const;
