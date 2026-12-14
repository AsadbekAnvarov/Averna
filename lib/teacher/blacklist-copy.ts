export const BLACKLIST_REASON_LIMIT = 500;
export const BLACKLIST_TITLE = "Your teacher added a conduct flag";
export const blacklistNotice = (reason: string) => `Reason: ${reason}${/[.!?]$/.test(reason) ? "" : "."} Please speak to your teacher.`;
